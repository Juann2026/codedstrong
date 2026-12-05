import type { AnalogSite, MissionEvaluationResult, NavSection, PlanetaryBody } from '../types/space';

export function buildShareableMissionUrl(params: {
  mode: 'information' | 'game';
  section?: NavSection;
  siteId?: string;
  bodyId?: string;
}): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.searchParams.set('mode', params.mode);
  if (params.section) url.searchParams.set('section', params.section);
  if (params.siteId) url.searchParams.set('site', params.siteId);
  if (params.bodyId) url.searchParams.set('body', params.bodyId);
  return url.toString();
}

export async function renderSharePreviewCardPng(params: {
  site: AnalogSite;
  targetBody: PlanetaryBody;
  evaluation?: MissionEvaluationResult;
  explorerName?: string;
  lang: 'es' | 'en';
}): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { site, targetBody, evaluation, explorerName, lang } = params;
  const en = lang === 'en';

  // Background gradient matching CODEDSTRONG obsidian palette
  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, '#06070B');
  grad.addColorStop(0.55, '#0D1119');
  grad.addColorStop(1, '#160B10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 630);

  // Accent top rule
  ctx.fillStyle = '#E11D2E';
  ctx.fillRect(0, 0, 1200, 8);

  // Load site thumbnail safely if available
  const imgUrl = site.images[0]?.url;
  if (imgUrl) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
        img.src = imgUrl;
      });
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(720, 90, 420, 450, 20);
      ctx.clip();
      ctx.drawImage(img, 720, 90, 420, 450);
      ctx.restore();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(720, 90, 420, 450, 20);
      ctx.stroke();
    } catch {
      // Fallback cleanly without image
    }
  }

  // Brand tag
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('CODEDSTRONG · EARTH TO SPACE SIMULATOR', 64, 105);

  // Main Headline
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
  ctx.fillText(site.name.slice(0, 26), 64, 178);

  ctx.fillStyle = '#E11D2E';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(`↔ ${targetBody.name}`, 64, 226);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${site.location}, ${site.country} · ${site.coordinates.display}`, 64, 276);

  // Metrics box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(64, 325, 610, 175, 16);
  ctx.fill();
  ctx.stroke();

  if (evaluation) {
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 64px monospace';
    ctx.fillText(`${evaluation.overallScore}/100`, 96, 412);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(evaluation.verdictLabel, 330, 385);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '19px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      en
        ? `Gravity ${targetBody.gravityEarthRatio} | T: ${site.temperature.display}`
        : `Gravedad ${targetBody.gravityEarthRatio} | T: ${site.temperature.display}`,
      330,
      425,
    );
  } else {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(site.terrainType, 96, 392);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '20px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `${en ? 'Gravity' : 'Gravedad'}: ${targetBody.gravityEarthRatio}`,
      96,
      436,
    );
  }

  ctx.fillStyle = '#64748B';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${explorerName ? `${en ? 'Explorer' : 'Explorador'}: ${explorerName} · ` : ''}${new Date().toLocaleDateString(en ? 'en-US' : 'es-ES')}`,
    64,
    555,
  );

  return canvas.toDataURL('image/png');
}
