import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import express, { type Request, type Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

// ---------------------------------------------------------------------------
// Per-IP sliding-window rate limiter for Gemini AI explanations
// ---------------------------------------------------------------------------
const AI_WINDOW_MS = 5 * 60 * 1000;
const AI_MAX_REQUESTS = 15;
const aiRateBuckets = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'local';
}

function checkAiRateLimit(ip: string): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const prev = (aiRateBuckets.get(ip) || []).filter((ts) => now - ts < AI_WINDOW_MS);
  if (prev.length >= AI_MAX_REQUESTS) {
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((AI_WINDOW_MS - (now - oldest)) / 1000));
    aiRateBuckets.set(ip, prev);
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  prev.push(now);
  aiRateBuckets.set(ip, prev);
  if (aiRateBuckets.size > 500) {
    for (const [k, list] of aiRateBuckets.entries()) {
      const fresh = list.filter((ts) => now - ts < AI_WINDOW_MS);
      if (fresh.length === 0) aiRateBuckets.delete(k);
      else aiRateBuckets.set(k, fresh);
    }
  }
  return { allowed: true, remaining: Math.max(0, AI_MAX_REQUESTS - prev.length), retryAfterSec: 0 };
}

// ---------------------------------------------------------------------------
// Live NASA / ISS caching & verified local fallback datasets
// ---------------------------------------------------------------------------
interface CachedEntry<T> {
  source: 'live' | 'fallback';
  fetchedAt: string;
  expiresAt: number;
  data: T;
}

const issCache: { entry: CachedEntry<unknown> | null } = { entry: null };
const marsWeatherCache: { entry: CachedEntry<unknown> | null } = { entry: null };
const marsPhotosCache: { entry: CachedEntry<unknown> | null } = { entry: null };

async function fetchJsonWithTimeout(url: string, timeoutMs = 5000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const FALLBACK_MARS_PHOTOS = [
  {
    id: 'local-jezero-pano',
    rover: 'Perseverance',
    camera: 'Mastcam-Z',
    sol: 1120,
    earthDate: '2024-04-14',
    title: 'Cráter Jezero y delta fluvial antiguo',
    imgSrc: '/assets/mars/jezero_pano.jpg',
    credit: 'NASA/JPL-Caltech/ASU/MSSS',
  },
  {
    id: 'local-jezero-delta',
    rover: 'Perseverance',
    camera: 'Mastcam-Z',
    sol: 1082,
    earthDate: '2024-03-06',
    title: 'Frente estratificado del delta de Jezero',
    imgSrc: '/assets/mars/jezero_delta.jpg',
    credit: 'NASA/JPL-Caltech/ASU/MSSS',
  },
  {
    id: 'local-gale-sharp',
    rover: 'Curiosity',
    camera: 'Mastcam',
    sol: 4100,
    earthDate: '2024-02-18',
    title: 'Aeolis Mons (Monte Sharp) en Cráter Gale',
    imgSrc: '/assets/mars/gale_mount_sharp.jpg',
    credit: 'NASA/JPL-Caltech/MSSS',
  },
  {
    id: 'local-hirise-dunes',
    rover: 'MRO Orbiter',
    camera: 'HiRISE',
    sol: 0,
    earthDate: '2024-01-20',
    title: 'Dunas basálticas y óndulas eólicas',
    imgSrc: '/assets/mars/hirise_dunes.jpg',
    credit: 'NASA/JPL-Caltech/University of Arizona',
  },
  {
    id: 'local-valles-marineris',
    rover: 'Viking Orbiter',
    camera: 'VIS Mosaic',
    sol: 0,
    earthDate: '1978-08-12',
    title: 'Candor Chasma · Valles Marineris',
    imgSrc: '/assets/mars/valles_marineris.jpg',
    credit: 'NASA/JPL-Caltech',
  },
  {
    id: 'local-tharsis',
    rover: 'Viking Orbiter',
    camera: 'VIS Mosaic',
    sol: 0,
    earthDate: '1978-09-04',
    title: 'Provincia volcánica de Tharsis',
    imgSrc: '/assets/mars/tharsis_volcanoes.jpg',
    credit: 'NASA/JPL-Caltech',
  },
];

// ---------------------------------------------------------------------------
// Express App + Endpoints
// ---------------------------------------------------------------------------
async function createAppAndServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'codedstrong-server' });
  });

  app.get('/api/nasa/iss', async (_req: Request, res: Response) => {
    const now = Date.now();
    if (issCache.entry && issCache.entry.expiresAt > now) {
      res.json(issCache.entry);
      return;
    }
    try {
      const raw = (await fetchJsonWithTimeout('https://api.wheretheiss.at/v1/satellites/25544', 5000)) as {
        latitude: number;
        longitude: number;
        altitude: number;
        velocity: number;
        visibility: string;
        timestamp: number;
      };
      const entry: CachedEntry<unknown> = {
        source: 'live',
        fetchedAt: new Date().toISOString(),
        expiresAt: now + 15_000,
        data: {
          latitude: Number(raw.latitude.toFixed(4)),
          longitude: Number(raw.longitude.toFixed(4)),
          altitudeKm: Number(raw.altitude.toFixed(2)),
          velocityKmh: Number(raw.velocity.toFixed(1)),
          visibility: raw.visibility || 'daylight',
        },
      };
      issCache.entry = entry;
      res.json(entry);
    } catch {
      const entry: CachedEntry<unknown> = {
        source: 'fallback',
        fetchedAt: new Date().toISOString(),
        expiresAt: now + 10_000,
        data: {
          latitude: -23.863,
          longitude: -69.132,
          altitudeKm: 418.6,
          velocityKmh: 27580.4,
          visibility: 'orbital-baseline',
        },
      };
      issCache.entry = entry;
      res.json(entry);
    }
  });

  app.get('/api/nasa/mars-weather', async (_req: Request, res: Response) => {
    const now = Date.now();
    if (marsWeatherCache.entry && marsWeatherCache.entry.expiresAt > now) {
      res.json(marsWeatherCache.entry);
      return;
    }
    const nasaKey = process.env.NASA_API_KEY || 'DEMO_KEY';
    try {
      const raw = (await fetchJsonWithTimeout(
        `https://api.nasa.gov/insight_weather/?api_key=${encodeURIComponent(nasaKey)}&feedtype=json&ver=1.0`,
        5000,
      )) as Record<string, unknown>;
      const solKeys = Array.isArray(raw.sol_keys) ? (raw.sol_keys as string[]) : [];
      const latestSolKey = solKeys[solKeys.length - 1];
      const solData = latestSolKey ? (raw[latestSolKey] as Record<string, unknown>) : undefined;
      if (!solData) throw new Error('No active InSight sol telemetry');

      const at = solData.AT as { av?: number; mn?: number; mx?: number } | undefined;
      const pre = solData.PRE as { av?: number } | undefined;
      const hws = solData.HWS as { av?: number } | undefined;

      const entry: CachedEntry<unknown> = {
        source: 'live',
        fetchedAt: new Date().toISOString(),
        expiresAt: now + 5 * 60 * 1000,
        data: {
          station: 'NASA InSight / Elysium Planitia',
          sol: Number(latestSolKey),
          minTempC: Math.round(at?.mn ?? -96),
          maxTempC: Math.round(at?.mx ?? -17),
          avgTempC: Math.round(at?.av ?? -63),
          pressurePa: Math.round(pre?.av ?? 725),
          windSpeedMs: Number((hws?.av ?? 5.4).toFixed(1)),
          season: String(solData.Season || 'Northern Spring'),
        },
      };
      marsWeatherCache.entry = entry;
      res.json(entry);
    } catch {
      const entry: CachedEntry<unknown> = {
        source: 'fallback',
        fetchedAt: new Date().toISOString(),
        expiresAt: now + 60_000,
        data: {
          station: 'Perseverance MEDA / Cráter Jezero (referencia local)',
          sol: 1142,
          minTempC: -84,
          maxTempC: -11,
          avgTempC: -56,
          pressurePa: 685,
          windSpeedMs: 4.8,
          season: 'Late Southern Summer (Ls ~342°)',
        },
      };
      marsWeatherCache.entry = entry;
      res.json(entry);
    }
  });

  app.get('/api/nasa/mars-photos', async (_req: Request, res: Response) => {
    const now = Date.now();
    if (marsPhotosCache.entry && marsPhotosCache.entry.expiresAt > now) {
      res.json(marsPhotosCache.entry);
      return;
    }
    const nasaKey = process.env.NASA_API_KEY || 'DEMO_KEY';
    try {
      const raw = (await fetchJsonWithTimeout(
        `https://api.nasa.gov/mars-photos/api/v1/rovers/perseverance/latest_photos?api_key=${encodeURIComponent(nasaKey)}`,
        5000,
      )) as {
        latest_photos?: Array<{
          id: number;
          sol: number;
          earth_date: string;
          img_src: string;
          camera?: { full_name?: string; name?: string };
          rover?: { name?: string };
        }>;
      };
      const list = (raw.latest_photos || []).slice(0, 6);
      if (list.length === 0) throw new Error('Empty Mars photos response');

      const entry: CachedEntry<unknown> = {
        source: 'live',
        fetchedAt: new Date().toISOString(),
        expiresAt: now + 5 * 60 * 1000,
        data: list.map((p) => ({
          id: String(p.id),
          rover: p.rover?.name || 'Perseverance',
          camera: p.camera?.name || 'Mastcam-Z',
          sol: p.sol,
          earthDate: p.earth_date,
          title: p.camera?.full_name || 'Perseverance Surface Camera',
          imgSrc: p.img_src,
          credit: 'NASA/JPL-Caltech',
        })),
      };
      marsPhotosCache.entry = entry;
      res.json(entry);
    } catch {
      const entry: CachedEntry<unknown> = {
        source: 'fallback',
        fetchedAt: new Date().toISOString(),
        expiresAt: now + 60_000,
        data: FALLBACK_MARS_PHOTOS,
      };
      marsPhotosCache.entry = entry;
      res.json(entry);
    }
  });

  app.post('/api/ai/explain', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rate = checkAiRateLimit(ip);
    res.setHeader('X-RateLimit-Remaining', String(rate.remaining));
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Rate limit exceeded. Wait before sending more questions.',
        code: 'RATE_LIMITED',
        retryAfterSec: rate.retryAfterSec,
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = (req.body || {}) as {
      question?: string;
      siteId?: string;
      siteName?: string;
      bodyId?: string;
      level?: 'basic' | 'intermediate' | 'expert';
      language?: 'es' | 'en';
      contextSummary?: string;
    };

    const question = String(body.question || '').trim().slice(0, 600);
    if (!question) {
      res.status(400).json({ error: 'Question cannot be empty.', code: 'BAD_REQUEST' });
      return;
    }

    const level =
      body.level === 'expert' || body.level === 'intermediate' || body.level === 'basic'
        ? body.level
        : 'basic';
    const lang = body.language === 'en' ? 'en' : 'es';
    const siteLabel = String(body.siteName || body.siteId || 'Atacama Desert').slice(0, 120);
    const targetLabel = String(body.bodyId || 'mars').slice(0, 60);
    const contextSummary = String(body.contextSummary || '').slice(0, 1400);

    const depthRule =
      level === 'basic'
        ? lang === 'en'
          ? 'Explain simply for ages 10-16 or general public using clear everyday analogies and max 160 words.'
          : 'Explica en lenguaje sencillo para todo público con analogías cotidianas claras y máximo 160 palabras.'
        : level === 'intermediate'
          ? lang === 'en'
            ? 'Explain at undergraduate/STEM level covering key minerals, climate and engineering limits in ~200 words.'
            : 'Explica a nivel educativo STEM detallando minerales clave, clima y pruebas de ingeniería en ~200 palabras.'
          : lang === 'en'
            ? 'Respond at aerospace/planetary-science engineering depth with mineral formulas, gravities and mission instrumentation trade-offs in ~240 words.'
            : 'Responde con rigor técnico aeroespacial y planetario (fórmulas minerales, física superficial, instrumentación y limitaciones reales) en ~240 palabras.';

    const systemInstruction = [
      'You are the scientific field guide inside CODEDSTRONG, a planetary analog simulator.',
      lang === 'en' ? 'Always answer in English.' : 'Responde siempre en español.',
      depthRule,
      'Ground every factual claim strictly in verified Earth-analog geology and real NASA/ESA planetary missions. Never invent fake measurements.',
    ].join(' ');

    const userPrompt = [
      `Site / Context: ${siteLabel} (Target world: ${targetLabel}).`,
      contextSummary ? `Verified context: ${contextSummary}` : '',
      `User question: ${question}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = (response.text || '').trim();
      if (!answer) {
        res.status(502).json({
          error: 'Model returned an empty response.',
          code: 'UPSTREAM_ERROR',
        });
        return;
      }

      res.json({
        answer,
        level,
        remainingRequests: rate.remaining,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini upstream failure';
      res.status(502).json({
        error: message,
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  const server = http.createServer(app);

  // Frontend middleware / static production server
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server, path: '/__vite_hmr' },
        ws: { server, path: '/__vite_hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use((_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  // -------------------------------------------------------------------------
  // WebSocket Co-op Multiplayer Server (/ws/coop)
  // -------------------------------------------------------------------------
  interface WsPeerRecord {
    id: string;
    room: string;
    ws: WebSocket;
    state: Record<string, unknown>;
    lastSeen: number;
  }

  const rooms = new Map<string, Map<string, WsPeerRecord>>();
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (req, socket, head) => {
    const reqPath = (req.url || '').split('?')[0];
    if (reqPath === '/ws/coop') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  const broadcastRoom = (roomId: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const peers = Array.from(room.values()).map((r) => r.state);
    const payload = JSON.stringify({ type: 'peers', room: roomId, peers });
    for (const rec of room.values()) {
      if (rec.ws.readyState === WebSocket.OPEN) {
        rec.ws.send(payload);
      }
    }
  };

  wss.on('connection', (ws) => {
    let joinedRoom = '';
    let peerId = '';

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as {
          type?: string;
          room?: string;
          peer?: Record<string, unknown> & { id?: string };
        };
        if (msg.type === 'join' || msg.type === 'state') {
          const roomId = String(msg.room || 'PUBLIC-ALPHA')
            .toUpperCase()
            .replace(/[^A-Z0-9_-]/g, '')
            .slice(0, 20) || 'PUBLIC-ALPHA';
          const incomingId = String(msg.peer?.id || '').slice(0, 48);
          if (!incomingId) return;

          if (joinedRoom && joinedRoom !== roomId && peerId) {
            rooms.get(joinedRoom)?.delete(peerId);
            broadcastRoom(joinedRoom);
          }

          joinedRoom = roomId;
          peerId = incomingId;
          if (!rooms.has(roomId)) {
            rooms.set(roomId, new Map());
          }
          const roomMap = rooms.get(roomId)!;
          if (!roomMap.has(peerId) && roomMap.size >= 32) {
            return;
          }
          roomMap.set(peerId, {
            id: peerId,
            room: roomId,
            ws,
            state: {
              ...msg.peer,
              id: peerId,
              updatedAt: Date.now(),
            },
            lastSeen: Date.now(),
          });
          broadcastRoom(roomId);
        } else if (msg.type === 'ping') {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
          }
        } else if (msg.type === 'leave') {
          if (joinedRoom && peerId) {
            rooms.get(joinedRoom)?.delete(peerId);
            broadcastRoom(joinedRoom);
          }
        }
      } catch {
        /* ignore malformed ws frame */
      }
    });

    ws.on('close', () => {
      if (joinedRoom && peerId) {
        const roomMap = rooms.get(joinedRoom);
        roomMap?.delete(peerId);
        if (roomMap && roomMap.size === 0) {
          rooms.delete(joinedRoom);
        } else {
          broadcastRoom(joinedRoom);
        }
      }
    });
  });

  // Periodic stale peer GC every 20s
  setInterval(() => {
    const cutoff = Date.now() - 45_000;
    for (const [roomId, roomMap] of rooms.entries()) {
      let changed = false;
      for (const [id, rec] of roomMap.entries()) {
        if (rec.lastSeen < cutoff || rec.ws.readyState !== WebSocket.OPEN) {
          roomMap.delete(id);
          changed = true;
        }
      }
      if (roomMap.size === 0) {
        rooms.delete(roomId);
      } else if (changed) {
        broadcastRoom(roomId);
      }
    }
  }, 20_000).unref();

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CODEDSTRONG server listening on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

createAppAndServer().catch((err) => {
  console.error('Failed to start CODEDSTRONG server:', err);
  process.exit(1);
});
