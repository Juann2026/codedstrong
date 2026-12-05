import { MapPin, Navigation, RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { CodedStrongLogo } from '../../components/CodedStrongLogo';
import { localizeGameText, uiText } from '../../i18n/runtime';
import type { FootActivityDefinition } from '../../data/progressionCatalog';
import type { CustomMapWaypoint, InfoDensity } from '../../types/space';
import { isScientificMode, PLAIN_MAP_THEME_META } from '../../utils/plainLanguage';
import { EXPECTED_TERRAIN_SECTORS_PER_SITE, SECTOR_GRID_SIZE_M } from '../../utils/progressionEngine';
import { getAtacamaTerrainHeight } from '../earth/earthConfig';
import {
  getArizonaTerrainHeight,
  getDeathValleyTerrainHeight,
  getMcMurdoTerrainHeight,
  getRocasColoradasTerrainHeight,
  getTimanfayaTerrainHeight,
  getWadiRumTerrainHeight,
} from '../earth/earthScenarios';
import { getMarsTerrainHeight, MARS_CRATERS } from '../mars/marsTerrain';
import { getMoonTerrainHeight, MOON_CRATERS } from '../moon/moonTerrain';
import { getSiteLandmarks } from './realLandmarks';

export interface MapPoiMarker {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  z: number;
}

export interface MapLandformFeature {
  id: string;
  label: string;
  x: number;
  z: number;
  radiusX: number;
  radiusZ: number;
  kind?: string;
}

export interface MapLegendItem {
  label: string;
  swatchHex: string;
  shape: 'fill' | 'line' | 'crater' | 'diamond';
}

export interface DestinationMapTheme {
  id: string;
  titlePrefix: string;
  regionSubtitle: string;
  paperBgHex: string;
  borderHex: string;
  accentHex: string;
  contourHex: string;
  contourStepM: number;
  routeHex: string;
  exploredTintRgba: string;
  unexploredVeilRgba: string;
  heightRamp: Array<{ h: number; rgb: [number, number, number] }>;
  legendItems: MapLegendItem[];
}

export function getDestinationHeightFn(destinationId: string): (x: number, z: number) => number {
  switch (destinationId) {
    case 'atacama':
      return getAtacamaTerrainHeight;
    case 'mcmurdo':
      return getMcMurdoTerrainHeight;
    case 'wadirum':
      return getWadiRumTerrainHeight;
    case 'deathvalley':
      return getDeathValleyTerrainHeight;
    case 'timanfaya':
      return getTimanfayaTerrainHeight;
    case 'arizona':
      return getArizonaTerrainHeight;
    case 'rocascoloradas':
      return getRocasColoradasTerrainHeight;
    case 'mars':
      return getMarsTerrainHeight;
    case 'moon':
      return getMoonTerrainHeight;
    default:
      return getAtacamaTerrainHeight;
  }
}

export function getDestinationMapTheme(destinationId: string): DestinationMapTheme {
  switch (destinationId) {
    case 'atacama':
      return {
        id: 'atacama',
        titlePrefix: 'CARTA TOPOGRÁFICA HIPERÁRIDA',
        regionSubtitle: 'Salar de Atacama · Cordillera de la Sal · Yungay',
        paperBgHex: '#20160f',
        borderHex: '#d97706',
        accentHex: '#f59e0b',
        contourHex: 'rgba(254, 215, 170, 0.28)',
        contourStepM: 1.6,
        routeHex: 'rgba(251, 191, 36, 0.55)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.14)',
        unexploredVeilRgba: 'rgba(8, 10, 16, 0.34)',
        heightRamp: [
          { h: -3.0, rgb: [215, 208, 194] }, // Salar salt flat
          { h: 0.0, rgb: [168, 120, 82] }, // Alluvial plain
          { h: 3.5, rgb: [142, 92, 61] }, // Oxidized nitrate ridge
          { h: 9.0, rgb: [110, 68, 48] }, // Cordillera de la Sal
          { h: 24.0, rgb: [82, 54, 42] }, // Andean rim
        ],
        legendItems: [
          { label: 'Costra poligonal de salar', swatchHex: '#e2dcd0', shape: 'fill' },
          { label: 'Cordillera de la Sal (crestas)', swatchHex: '#8d563c', shape: 'fill' },
          { label: 'Quebrada Seca (cauce aluvial)', swatchHex: '#38bdf8', shape: 'line' },
          { label: 'Duna Mayor (arena eólica)', swatchHex: '#d9a46d', shape: 'fill' },
        ],
      };

    case 'mcmurdo':
      return {
        id: 'mcmurdo',
        titlePrefix: 'CARTA CRIOGÉNICA ANTÁRTICA',
        regionSubtitle: 'Valle de Wright · Glaciar Superior · El Laberinto',
        paperBgHex: '#0d1826',
        borderHex: '#38bdf8',
        accentHex: '#38bdf8',
        contourHex: 'rgba(186, 230, 253, 0.30)',
        contourStepM: 2.0,
        routeHex: 'rgba(56, 189, 248, 0.6)',
        exploredTintRgba: 'rgba(125, 211, 252, 0.16)',
        unexploredVeilRgba: 'rgba(6, 12, 22, 0.34)',
        heightRamp: [
          { h: -3.0, rgb: [165, 214, 238] }, // Frozen hypersaline lake
          { h: 0.5, rgb: [88, 86, 84] }, // Cold dolerite pavement
          { h: 4.0, rgb: [66, 74, 86] }, // Permafrost / Laberinto
          { h: 11.0, rgb: [186, 224, 248] }, // Wright Glacier ice sheet
          { h: 28.0, rgb: [44, 52, 66] }, // Transantarctic peaks
        ],
        legendItems: [
          { label: 'Frente Glaciar Wright (hielo azul)', swatchHex: '#bae6fd', shape: 'fill' },
          { label: 'Lago congelado hipersalino', swatchHex: '#7dd3fc', shape: 'fill' },
          { label: 'Cañones del Laberinto (dolerita)', swatchHex: '#475569', shape: 'line' },
          { label: 'Polígonos de permafrost', swatchHex: '#94a3b8', shape: 'fill' },
        ],
      };

    case 'wadirum':
      return {
        id: 'wadirum',
        titlePrefix: 'LEVANTAMIENTO DE ARENISCA ROJA',
        regionSubtitle: 'Wadi Rum · Macizos del Grupo Ram · Jordania',
        paperBgHex: '#24110c',
        borderHex: '#fb923c',
        accentHex: '#f97316',
        contourHex: 'rgba(253, 186, 116, 0.30)',
        contourStepM: 2.2,
        routeHex: 'rgba(251, 146, 60, 0.6)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.14)',
        unexploredVeilRgba: 'rgba(12, 6, 5, 0.34)',
        heightRamp: [
          { h: -1.0, rgb: [184, 102, 66] }, // Ferruginous red corridor
          { h: 2.5, rgb: [204, 118, 74] }, // Red wind-packed sand
          { h: 7.5, rgb: [148, 66, 44] }, // Sandstone talus apron
          { h: 16.0, rgb: [112, 46, 32] }, // Inselberg flat-top massif
          { h: 30.0, rgb: [78, 32, 24] }, // Outer canyon range
        ],
        legendItems: [
          { label: 'Inselberg de arenisca vertical', swatchHex: '#8d3b27', shape: 'fill' },
          { label: 'Falla del corredor tectónico', swatchHex: '#fb923c', shape: 'line' },
          { label: 'Dunas longitudinales ferruginosas', swatchHex: '#d97745', shape: 'fill' },
          { label: 'Zona estrecha exclusiva a pie', swatchHex: '#34d399', shape: 'diamond' },
        ],
      };

    case 'deathvalley':
      return {
        id: 'deathvalley',
        titlePrefix: 'CARTA DE CUENCA EVAPORÍTICA',
        regionSubtitle: 'Badwater (-86 m) · Zabriskie · Cráter Ubehebe',
        paperBgHex: '#1f1810',
        borderHex: '#eab308',
        accentHex: '#eab308',
        contourHex: 'rgba(254, 240, 138, 0.25)',
        contourStepM: 1.6,
        routeHex: 'rgba(250, 204, 21, 0.55)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.14)',
        unexploredVeilRgba: 'rgba(10, 8, 6, 0.34)',
        heightRamp: [
          { h: -5.0, rgb: [232, 228, 218] }, // Badwater salt pan
          { h: -1.5, rgb: [172, 146, 110] }, // Basin margin
          { h: 1.5, rgb: [162, 126, 86] }, // Alluvial piedmont
          { h: 5.5, rgb: [138, 96, 58] }, // Zabriskie golden badlands
          { h: 24.0, rgb: [86, 68, 52] }, // Panamint range
        ],
        legendItems: [
          { label: 'Salar de Badwater (-86 m ref.)', swatchHex: '#ece9e1', shape: 'fill' },
          { label: 'Cárcavas de Zabriskie Point', swatchHex: '#b58a58', shape: 'line' },
          { label: 'Cráter Maar Ubehebe', swatchHex: '#facc15', shape: 'crater' },
          { label: 'Dunas de arena Mesquite', swatchHex: '#d4b282', shape: 'fill' },
        ],
      };

    case 'timanfaya':
      return {
        id: 'timanfaya',
        titlePrefix: 'CARTOGRAFÍA VOLCÁNICA BASÁLTICA',
        regionSubtitle: 'Montañas del Fuego · Malpaís Aa · Lanzarote',
        paperBgHex: '#141112',
        borderHex: '#e11d2e',
        accentHex: '#ef4444',
        contourHex: 'rgba(248, 113, 113, 0.25)',
        contourStepM: 1.8,
        routeHex: 'rgba(248, 113, 113, 0.6)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.14)',
        unexploredVeilRgba: 'rgba(6, 6, 8, 0.36)',
        heightRamp: [
          { h: -4.0, rgb: [38, 35, 38] }, // Caldera depression
          { h: 0.0, rgb: [56, 51, 51] }, // Aa basalt lava plain
          { h: 3.5, rgb: [78, 62, 54] }, // Pahoehoe & tephra lobes
          { h: 8.5, rgb: [118, 48, 34] }, // Oxidized Hilario cinder cone
          { h: 22.0, rgb: [58, 42, 38] }, // Outer volcanic rim
        ],
        legendItems: [
          { label: 'Cono oxidado Islote de Hilario', swatchHex: '#9f3b26', shape: 'crater' },
          { label: 'Mar de lava basáltica Aa', swatchHex: '#3f3b3d', shape: 'fill' },
          { label: 'Caldera secundaria colapsada', swatchHex: '#f87171', shape: 'crater' },
          { label: 'Fisura eruptiva geotérmica', swatchHex: '#ef4444', shape: 'line' },
        ],
      };

    case 'arizona':
      return {
        id: 'arizona',
        titlePrefix: 'LEVANTAMIENTO VOLCÁNICO Y DE IMPACTO',
        regionSubtitle: 'SP Crater · Colada Basáltica · Barringer Análogo',
        paperBgHex: '#171513',
        borderHex: '#38bdf8',
        accentHex: '#38bdf8',
        contourHex: 'rgba(186, 230, 253, 0.24)',
        contourStepM: 2.0,
        routeHex: 'rgba(56, 189, 248, 0.6)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.14)',
        unexploredVeilRgba: 'rgba(8, 9, 12, 0.35)',
        heightRamp: [
          { h: -6.0, rgb: [176, 158, 132] }, // Shocked Barringer bowl
          { h: 0.0, rgb: [128, 110, 90] }, // Colorado plateau tephra
          { h: 3.5, rgb: [64, 58, 54] }, // Dark basalt lava tongue
          { h: 10.0, rgb: [52, 46, 44] }, // SP Crater cinder slope
          { h: 24.0, rgb: [86, 74, 62] }, // San Francisco volcanic rim
        ],
        legendItems: [
          { label: 'Cono volcánico SP Crater', swatchHex: '#524944', shape: 'crater' },
          { label: 'Lengua de colada basáltica', swatchHex: '#2b292c', shape: 'fill' },
          { label: 'Cráter de impacto (análogo Barringer)', swatchHex: '#c4b193', shape: 'crater' },
          { label: 'Llanura de tefra Artemis JETT', swatchHex: '#6e6258', shape: 'fill' },
        ],
      };

    case 'rocascoloradas':
      return {
        id: 'rocascoloradas',
        titlePrefix: 'CARTA SEDIMENTARIA PATAGÓNICA',
        regionSubtitle: 'Grupo Chubut · Cañadones del Valle Lunar · Tobas',
        paperBgHex: '#1f1210',
        borderHex: '#e11d2e',
        accentHex: '#f87171',
        contourHex: 'rgba(254, 202, 202, 0.24)',
        contourStepM: 1.6,
        routeHex: 'rgba(248, 113, 113, 0.6)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.14)',
        unexploredVeilRgba: 'rgba(10, 6, 6, 0.34)',
        heightRamp: [
          { h: -3.5, rgb: [98, 52, 40] }, // Incised cañadón floor
          { h: 0.0, rgb: [152, 102, 80] }, // Patagonian steppe gravel
          { h: 4.5, rgb: [164, 66, 48] }, // Grupo Chubut red claystone
          { h: 11.0, rgb: [188, 152, 122] }, // Pale Salamanca tuff cap
          { h: 24.0, rgb: [108, 62, 48] }, // Meseta horizon
        ],
        legendItems: [
          { label: 'Mesetas rojas (Grupo Chubut)', swatchHex: '#a33728', shape: 'fill' },
          { label: 'Cañadones del Valle Lunar', swatchHex: '#fb7185', shape: 'line' },
          { label: 'Horizonte de tobas pálidas', swatchHex: '#d6c3a5', shape: 'fill' },
          { label: 'Terraza de rodados patagónicos', swatchHex: '#b88565', shape: 'fill' },
        ],
      };

    case 'mars':
      return {
        id: 'mars',
        titlePrefix: 'CARTOGRAFÍA ORBITAL MARCIANA (HiRISE)',
        regionSubtitle: 'Cuenca Jezero · Paleodelta Norte · Cráter Belva',
        paperBgHex: '#1c0f0c',
        borderHex: '#e11d2e',
        accentHex: '#e11d2e',
        contourHex: 'rgba(253, 186, 116, 0.25)',
        contourStepM: 1.2,
        routeHex: 'rgba(248, 113, 113, 0.6)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.15)',
        unexploredVeilRgba: 'rgba(10, 5, 4, 0.36)',
        heightRamp: [
          { h: -3.0, rgb: [92, 52, 38] }, // Crater bowl basalt floor
          { h: 0.0, rgb: [166, 86, 54] }, // Oxidized iron-oxide plains
          { h: 2.5, rgb: [198, 134, 92] }, // Northern delta fan terrace
          { h: 7.0, rgb: [134, 62, 42] }, // Hematite ridge
          { h: 20.0, rgb: [86, 44, 34] }, // Jezero crater mountain rim
        ],
        legendItems: [
          { label: 'Terraza del paleodelta norte', swatchHex: '#d29a72', shape: 'fill' },
          { label: 'Paleocanal fluvial antiguo', swatchHex: '#38bdf8', shape: 'line' },
          { label: 'Cráteres de impacto (Belva/Kodiak)', swatchHex: '#f59e0b', shape: 'crater' },
          { label: 'Actividades EVA a pie', swatchHex: '#34d399', shape: 'diamond' },
        ],
      };

    case 'moon':
    default:
      return {
        id: 'moon',
        titlePrefix: 'CARTA SELENOGRÁFICA LROC · APOLLO 17',
        regionSubtitle: 'Valle Taurus-Littrow · Escarpe Lee-Lincoln · Macizos',
        paperBgHex: '#0d0f14',
        borderHex: '#94a3b8',
        accentHex: '#38bdf8',
        contourHex: 'rgba(226, 232, 240, 0.24)',
        contourStepM: 1.5,
        routeHex: 'rgba(56, 189, 248, 0.6)',
        exploredTintRgba: 'rgba(56, 189, 248, 0.15)',
        unexploredVeilRgba: 'rgba(4, 6, 10, 0.38)',
        heightRamp: [
          { h: -3.0, rgb: [72, 76, 84] }, // Deep mare basalt crater
          { h: 0.0, rgb: [108, 113, 122] }, // Basaltic mare regolith
          { h: 3.5, rgb: [134, 139, 148] }, // Lee-Lincoln compressive bench
          { h: 9.0, rgb: [176, 182, 192] }, // Highland anorthosite talus
          { h: 24.0, rgb: [204, 210, 220] }, // North & South Massifs
        ],
        legendItems: [
          { label: 'Macizos anortosíticos (Tierras Altas)', swatchHex: '#cbd5e1', shape: 'fill' },
          { label: 'Escarpe tectónico Lee-Lincoln', swatchHex: '#38bdf8', shape: 'line' },
          { label: 'Cráter Shorty (suelo naranja pirocl.)', swatchHex: '#ea580c', shape: 'crater' },
          { label: 'Cráteres de impacto (Camelot/Horatio)', swatchHex: '#e2e8f0', shape: 'crater' },
        ],
      };
  }
}

function interpolateRamp(
  ramp: Array<{ h: number; rgb: [number, number, number] }>,
  h: number,
): [number, number, number] {
  if (h <= ramp[0].h) return ramp[0].rgb;
  for (let i = 1; i < ramp.length; i++) {
    if (h <= ramp[i].h) {
      const a = ramp[i - 1];
      const b = ramp[i];
      const t = (h - a.h) / Math.max(0.001, b.h - a.h);
      return [
        a.rgb[0] + (b.rgb[0] - a.rgb[0]) * t,
        a.rgb[1] + (b.rgb[1] - a.rgb[1]) * t,
        a.rgb[2] + (b.rgb[2] - a.rgb[2]) * t,
      ];
    }
  }
  return ramp[ramp.length - 1].rgb;
}

/**
 * Generates an offscreen raster+vector base cartography canvas for any of the 9 destinations.
 * Cached once per destination + canvas size so runtime redraws take < 0.5 ms.
 */
export function buildDestinationBaseCanvas(
  destinationId: string,
  playableRadiusM: number,
  sizePx = 360,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const theme = getDestinationMapTheme(destinationId);
  const heightFn = getDestinationHeightFn(destinationId);

  // Sample terrain on a crisp grid for elevation hypsometry, NW hillshade, and isolines
  const gridRes = sizePx >= 300 ? 180 : 112;
  const heights = new Float32Array(gridRes * gridRes);
  const worldSpan = playableRadiusM * 2;

  for (let gy = 0; gy < gridRes; gy++) {
    const wz = -playableRadiusM + ((gy + 0.5) / gridRes) * worldSpan;
    for (let gx = 0; gx < gridRes; gx++) {
      const wx = -playableRadiusM + ((gx + 0.5) / gridRes) * worldSpan;
      heights[gy * gridRes + gx] = heightFn(wx, wz);
    }
  }

  const offscreen = document.createElement('canvas');
  offscreen.width = gridRes;
  offscreen.height = gridRes;
  const oCtx = offscreen.getContext('2d')!;
  const img = oCtx.createImageData(gridRes, gridRes);
  const cellM = worldSpan / gridRes;

  for (let gy = 0; gy < gridRes; gy++) {
    for (let gx = 0; gx < gridRes; gx++) {
      const idx = gy * gridRes + gx;
      const h = heights[idx];
      const hL = heights[gy * gridRes + Math.max(0, gx - 1)];
      const hR = heights[gy * gridRes + Math.min(gridRes - 1, gx + 1)];
      const hU = heights[Math.max(0, gy - 1) * gridRes + gx];
      const hD = heights[Math.min(gridRes - 1, gy + 1) * gridRes + gx];

      const dhdx = (hR - hL) / (2 * cellM);
      const dhdz = (hD - hU) / (2 * cellM);

      // NW directional sunlight hillshading (-0.65, -0.65)
      const nx = -dhdx;
      const nz = -dhdz;
      const ny = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      const shadeDot = (nx * -0.58 + ny * 0.62 + nz * -0.53) * invLen;
      const shade = 0.72 + Math.max(0, Math.min(1, shadeDot + 0.28)) * 0.44;

      const baseRgb = interpolateRamp(theme.heightRamp, h);

      // Crisp isoline contour edge detection
      const cIdx = Math.floor(h / theme.contourStepM);
      const isContour =
        Math.floor(hR / theme.contourStepM) !== cIdx ||
        Math.floor(hD / theme.contourStepM) !== cIdx;

      let r = baseRgb[0] * shade;
      let g = baseRgb[1] * shade;
      let b = baseRgb[2] * shade;

      if (isContour) {
        const major = Math.abs(cIdx) % 3 === 0;
        const mix = major ? 0.34 : 0.16;
        r = r * (1 - mix) + 245 * mix;
        g = g * (1 - mix) + 240 * mix;
        b = b * (1 - mix) + 230 * mix;
      }

      const wx = -playableRadiusM + ((gx + 0.5) / gridRes) * worldSpan;
      const wz = -playableRadiusM + ((gy + 0.5) / gridRes) * worldSpan;
      const distNorm = Math.hypot(wx, wz) / playableRadiusM;
      if (distNorm > 0.995) {
        r *= 0.42;
        g *= 0.44;
        b *= 0.48;
      }

      const p = idx * 4;
      img.data[p] = Math.max(0, Math.min(255, Math.round(r)));
      img.data[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      img.data[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      img.data[p + 3] = 255;
    }
  }
  oCtx.putImageData(img, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(offscreen, 0, 0, sizePx, sizePx);

  // Coordinate helper for biome-specific geological vector overlays
  const toPx = (wx: number) => ((wx + playableRadiusM) / worldSpan) * sizePx;
  const toPy = (wz: number) => ((wz + playableRadiusM) / worldSpan) * sizePx;
  const rToPx = (rM: number) => (rM / worldSpan) * sizePx;

  ctx.save();
  // Subtle coordinate graticule (100 m grid ticks)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let m = -150; m <= 150; m += 50) {
    if (Math.abs(m) >= playableRadiusM) continue;
    const p = toPx(m);
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, sizePx);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(sizePx, p);
    ctx.stroke();
  }

  // Destination-specific vector geological symbology
  if (destinationId === 'atacama') {
    // Salar crystalline polygon hatching
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(toPx(-64), toPy(-42), rToPx(36), rToPx(30), 0, 0, Math.PI * 2);
    ctx.stroke();
    // Quebrada Seca meandering watercourse trace
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let z = -88; z <= 72; z += 6) {
      const qx = 56 + 11 * Math.sin(z * 0.045);
      if (z === -88) ctx.moveTo(toPx(qx), toPy(z));
      else ctx.lineTo(toPx(qx), toPy(z));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // Duna Mayor wind crescent arcs
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(toPx(-34 + i * 10), toPy(68), rToPx(14), Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  } else if (destinationId === 'mcmurdo') {
    // Wright Glacier blue flow crevasse arcs
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(toPx(-82), toPy(-56), rToPx(24 + i * 11), -0.3, 1.3);
      ctx.stroke();
    }
    // Frozen Don Juan analog brine pond
    ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(toPx(54), toPy(58), rToPx(26), rToPx(21), 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Anastomosing Labyrinth dolerite channels
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 1.3;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(toPx(30), toPy(-50 + k * 14));
      ctx.bezierCurveTo(toPx(48), toPy(-62 + k * 10), toPx(66), toPy(-38 + k * 10), toPx(86), toPy(-50 + k * 12));
      ctx.stroke();
    }
  } else if (destinationId === 'wadirum') {
    // Stratified sandstone inselberg rim lines
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.55)';
    ctx.lineWidth = 1.6;
    [
      { x: -52, z: -48, rx: 24, rz: 19 },
      { x: 54, z: -44, rx: 22, rz: 22 },
      { x: -56, z: 52, rx: 20, rz: 16 },
    ].forEach((m) => {
      ctx.beginPath();
      ctx.ellipse(toPx(m.x), toPy(m.z), rToPx(m.rx), rToPx(m.rz), 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Tectonic fault corridor axis
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.65)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(toPx(-6), toPy(-95));
    ctx.lineTo(toPx(4), toPy(95));
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (destinationId === 'deathvalley') {
    // Badwater polygonal salt basin boundary
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(toPx(-28), toPy(54), rToPx(38), rToPx(29), 0, 0, Math.PI * 2);
    ctx.stroke();
    // Ubehebe maar crater hachure ring
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.beginPath();
    ctx.arc(toPx(-56), toPy(-54), rToPx(22), 0, Math.PI * 2);
    ctx.stroke();
    // Zabriskie dendritic gullies
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 1.2;
    for (let a = -2; a <= 2; a++) {
      ctx.beginPath();
      ctx.moveTo(toPx(48), toPy(-46));
      ctx.lineTo(toPx(48 + Math.cos(a * 0.7) * 28), toPy(-46 + Math.sin(a * 0.7) * 28));
      ctx.stroke();
    }
  } else if (destinationId === 'timanfaya') {
    // Hilario cone & Caldera Secundaria hachure rings
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
    ctx.lineWidth = 1.5;
    [
      { x: -48, z: -44, r: 16 },
      { x: -48, z: -44, r: 28 },
      { x: 56, z: -34, r: 22 },
    ].forEach((c) => {
      ctx.beginPath();
      ctx.arc(toPx(c.x), toPy(c.z), rToPx(c.r), 0, Math.PI * 2);
      ctx.stroke();
    });
    // Volcanic fissure spatter ridge trace
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let z = 14; z <= 90; z += 5) {
      const fx = -42 + Math.sin(z * 0.04) * 12;
      if (z === 14) ctx.moveTo(toPx(fx), toPy(z));
      else ctx.lineTo(toPx(fx), toPy(z));
    }
    ctx.stroke();
  } else if (destinationId === 'arizona') {
    // SP Crater cone & Barringer analog crater
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(toPx(-46), toPy(-54), rToPx(12), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(toPx(-46), toPy(-54), rToPx(25), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.78)';
    ctx.beginPath();
    ctx.arc(toPx(54), toPy(48), rToPx(26), 0, Math.PI * 2);
    ctx.stroke();
    // Lava tongue dashed perimeter
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(toPx(-34), toPy(-62));
    ctx.quadraticCurveTo(toPx(-10), toPy(-66), toPx(16), toPy(-54));
    ctx.quadraticCurveTo(toPx(-10), toPy(-42), toPx(-34), toPy(-46));
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (destinationId === 'rocascoloradas') {
    // Stepped Grupo Chubut mesas
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.6)';
    ctx.lineWidth = 1.5;
    [
      { x: -52, z: -46, rx: 32, rz: 24 },
      { x: 50, z: -48, rx: 26, rz: 22 },
      { x: -48, z: 50, rx: 22, rz: 18 },
    ].forEach((m) => {
      ctx.beginPath();
      ctx.ellipse(toPx(m.x), toPy(m.z), rToPx(m.rx), rToPx(m.rz), 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Incised Valle Lunar cañadón trace
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let z = -78; z <= 78; z += 6) {
      const cx = 12 + Math.sin(z * 0.045) * 14;
      if (z === -78) ctx.moveTo(toPx(cx), toPy(z));
      else ctx.lineTo(toPx(cx), toPy(z));
    }
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (destinationId === 'mars') {
    // Northern paleodelta scarp line
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = -110; x <= 110; x += 8) {
      const dz = -34 + Math.cos(x * 0.04) * 7;
      if (x === -110) ctx.moveTo(toPx(x), toPy(dz));
      else ctx.lineTo(toPx(x), toPy(dz));
    }
    ctx.stroke();
    // Meandering ancient paleochannel
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let z = -95; z <= -8; z += 5) {
      const cx = 12 * Math.sin(z * 0.035) - 4;
      if (z === -95) ctx.moveTo(toPx(cx), toPy(z));
      else ctx.lineTo(toPx(cx), toPy(z));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // Craters with directional hachures
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 1.4;
    for (const c of MARS_CRATERS) {
      ctx.beginPath();
      ctx.arc(toPx(c.x), toPy(c.z), rToPx(c.radius), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (destinationId === 'moon') {
    // Lee-Lincoln compressive scarp fault line with thrust ticks
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let z = -110; z <= 110; z += 6) {
      const sx = 62 + 8 * Math.sin(z * 0.032);
      if (z === -110) ctx.moveTo(toPx(sx), toPy(z));
      else ctx.lineTo(toPx(sx), toPy(z));
    }
    ctx.stroke();
    // Thrust fault ticks pointing East (+X)
    for (let z = -96; z <= 96; z += 18) {
      const sx = 62 + 8 * Math.sin(z * 0.032);
      ctx.beginPath();
      ctx.moveTo(toPx(sx), toPy(z));
      ctx.lineTo(toPx(sx + 5), toPy(z));
      ctx.stroke();
    }
    // Shorty pyroclastic orange halo
    const grad = ctx.createRadialGradient(
      toPx(56),
      toPy(-34),
      2,
      toPx(56),
      toPy(-34),
      rToPx(16),
    );
    grad.addColorStop(0, 'rgba(234, 88, 12, 0.55)');
    grad.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(toPx(56), toPy(-34), rToPx(16), 0, Math.PI * 2);
    ctx.fill();

    // Lunar crater rings
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.65)';
    ctx.lineWidth = 1.3;
    for (const c of MOON_CRATERS) {
      ctx.beginPath();
      ctx.arc(toPx(c.x), toPy(c.z), rToPx(c.radius), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Real-world iconic destination landmarks (ALMA, Polar Hut, Sandstone Arch, Apollo 17 LM, etc.)
  const landmarks = getSiteLandmarks(destinationId);
  if (landmarks.length > 0) {
    ctx.save();
    for (const lm of landmarks) {
      const lx = toPx(lm.x);
      const ly = toPy(lm.z);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#06070B';
      ctx.lineWidth = 1.5;
      ctx.fillRect(lx - 4, ly - 4, 8, 8);
      ctx.strokeRect(lx - 4, ly - 4, 8, 8);
    }
    ctx.restore();
  }

  // Playable perimeter circle outline
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(sizePx / 2, sizePx / 2, sizePx * 0.485, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  return canvas;
}

interface TacticalMapModalProps {
  testId: string;
  destinationId: string;
  destinationName: string;
  playableRadiusM: number;
  spawnX: number;
  spawnZ: number;
  playerX: number;
  playerZ: number;
  playerYawRad: number;
  vehicleX: number;
  vehicleZ: number;
  vehicleLabel: string;
  isOnFoot: boolean;
  pois: MapPoiMarker[];
  landforms: MapLandformFeature[];
  footActivities: FootActivityDefinition[];
  discoveredPoiIds: string[];
  collectedSampleIds: string[];
  completedFootIds: string[];
  exploredSectors: string[];
  customWaypoints: CustomMapWaypoint[];
  trackedPoiId: string | null;
  infoDensity?: InfoDensity;
  onTrackPoi: (poiId: string) => void;
  onSetCustomWaypoint?: (wp: CustomMapWaypoint | null) => void;
  onClose: () => void;
}

export function TacticalMapModal({
  testId,
  destinationId,
  destinationName,
  playableRadiusM,
  spawnX,
  spawnZ,
  playerX,
  playerZ,
  playerYawRad,
  vehicleX,
  vehicleZ,
  vehicleLabel,
  isOnFoot,
  pois,
  landforms,
  footActivities,
  discoveredPoiIds,
  collectedSampleIds,
  completedFootIds,
  exploredSectors,
  customWaypoints,
  trackedPoiId,
  infoDensity = 'compact',
  onTrackPoi,
  onSetCustomWaypoint,
  onClose,
}: TacticalMapModalProps) {
  const scientific = isScientificMode(infoDensity);
  const plainMeta = PLAIN_MAP_THEME_META[destinationId];
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = useMemo(() => getDestinationMapTheme(destinationId), [destinationId]);
  const activeWaypoint = customWaypoints[0] || null;

  const baseCanvas = useMemo(
    () => buildDestinationBaseCanvas(destinationId, playableRadiusM, 380),
    [destinationId, playableRadiusM],
  );

  const toPct = (v: number) => ((v + playableRadiusM) / (playableRadiusM * 2)) * 100;

  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 380;
    const worldSpan = playableRadiusM * 2;
    const toPx = (wx: number) => ((wx + playableRadiusM) / worldSpan) * size;
    const toPy = (wz: number) => ((wz + playableRadiusM) / worldSpan) * size;

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(baseCanvas, 0, 0, size, size);

    // Explored vs unexplored contrast layer
    const sectorPx = (SECTOR_GRID_SIZE_M / worldSpan) * size;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = size;
    maskCanvas.height = size;
    const mCtx = maskCanvas.getContext('2d')!;
    mCtx.fillStyle = theme.unexploredVeilRgba;
    mCtx.fillRect(0, 0, size, size);

    mCtx.globalCompositeOperation = 'destination-out';
    for (const key of exploredSectors) {
      const [gxStr, gzStr] = key.split(',');
      const sx = Number(gxStr) * SECTOR_GRID_SIZE_M;
      const sz = Number(gzStr) * SECTOR_GRID_SIZE_M;
      mCtx.fillStyle = 'rgba(0,0,0,0.85)';
      mCtx.fillRect(toPx(sx) - sectorPx / 2, toPy(sz) - sectorPx / 2, sectorPx + 1, sectorPx + 1);
    }
    // Always reveal immediate 40m vicinity around current player position
    mCtx.beginPath();
    mCtx.arc(toPx(playerX), toPy(playerZ), (42 / worldSpan) * size, 0, Math.PI * 2);
    mCtx.fill();

    ctx.drawImage(maskCanvas, 0, 0);

    // Subtle highlighted border on discovered sectors
    ctx.strokeStyle = theme.exploredTintRgba;
    ctx.lineWidth = 1;
    for (const key of exploredSectors) {
      const [gxStr, gzStr] = key.split(',');
      const sx = Number(gxStr) * SECTOR_GRID_SIZE_M;
      const sz = Number(gzStr) * SECTOR_GRID_SIZE_M;
      ctx.strokeRect(toPx(sx) - sectorPx / 2, toPy(sz) - sectorPx / 2, sectorPx, sectorPx);
    }

    // Expedition traverse route connecting base spawn -> POIs sequentially
    if (pois.length > 0) {
      ctx.save();
      ctx.strokeStyle = theme.routeHex;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toPx(spawnX), toPy(spawnZ));
      pois.forEach((p) => ctx.lineTo(toPx(p.x), toPy(p.z)));
      ctx.stroke();
      ctx.restore();
    }

    // Landform & real-world landmark labels etched gently onto terrain
    ctx.save();
    ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (const lf of landforms) {
      const lx = toPx(lf.x);
      const ly = toPy(lf.z);
      ctx.fillStyle = 'rgba(6, 7, 11, 0.75)';
      const w = ctx.measureText(lf.label.toUpperCase()).width + 8;
      ctx.fillRect(lx - w / 2, ly - 6, w, 12);
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.fillText(lf.label.toUpperCase(), lx, ly + 3);
    }
    for (const lm of getSiteLandmarks(destinationId)) {
      const lx = toPx(lm.x);
      const ly = toPy(lm.z) + 12;
      const lbl = lm.shortLabel.toUpperCase();
      ctx.fillStyle = 'rgba(20, 14, 4, 0.85)';
      const w = ctx.measureText(lbl).width + 8;
      ctx.fillRect(lx - w / 2, ly - 6, w, 12);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(lbl, lx, ly + 3);
    }
    ctx.restore();

    // Scale bar bottom-left (50 m metric)
    const barPx = (50 / worldSpan) * size;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 7, 11, 0.8)';
    ctx.fillRect(12, size - 26, barPx + 22, 16);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, size - 16);
    ctx.lineTo(18 + barPx, size - 16);
    ctx.moveTo(18, size - 19);
    ctx.lineTo(18, size - 13);
    ctx.moveTo(18 + barPx, size - 19);
    ctx.lineTo(18 + barPx, size - 13);
    ctx.stroke();
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 9px ui-monospace, monospace';
    ctx.fillText('50 m', 22 + barPx / 2 - 12, size - 20);
    ctx.restore();
  }, [baseCanvas, exploredSectors, landforms, playerX, playerZ, playableRadiusM, pois, spawnX, spawnZ, theme]);

  const handleMapClick = (ev: React.MouseEvent<HTMLDivElement>) => {
    if (!onSetCustomWaypoint) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const rx = (ev.clientX - rect.left) / rect.width;
    const rz = (ev.clientY - rect.top) / rect.height;
    const worldX = Math.max(-playableRadiusM, Math.min(playableRadiusM, (rx * 2 - 1) * playableRadiusM));
    const worldZ = Math.max(-playableRadiusM, Math.min(playableRadiusM, (rz * 2 - 1) * playableRadiusM));
    onSetCustomWaypoint({
      id: `wp-${destinationId}`,
      destinationId,
      label: 'Marcador personalizado',
      x: Math.round(worldX),
      z: Math.round(worldZ),
      color: 'rose',
      createdAtIso: new Date().toISOString(),
    });
  };

  // Player heading angle in screen space (North = -Z = 0 deg, East = +X = 90 deg)
  const headingCssDeg = 180 - (playerYawRad * 180) / Math.PI;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070B]/88 p-3 sm:p-5"
      data-testid={testId}
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-lg border border-slate-700/80 bg-[#0D1119] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#080B11] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <CodedStrongLogo size={28} />
            <div>
              {scientific ? (
                <p className="font-mono text-[10px] tracking-wider text-slate-400">
                  {localizeGameText(theme.titlePrefix)} · {exploredSectors.length}/{EXPECTED_TERRAIN_SECTORS_PER_SITE} {uiText('SECTORES EXPLORADOS', 'SECTORS EXPLORED')}
                </p>
              ) : (
                <p className="font-mono text-[10px] tracking-wider text-slate-400">
                  {uiText('MAPA GUÍA DEL LUGAR', 'LOCATION GUIDE MAP')}
                </p>
              )}
              <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                {scientific ? `${uiText('Mapa de', 'Map of')} ${destinationName}` : plainMeta?.title || `${uiText('Mapa de', 'Map of')} ${destinationName}`}
              </h2>
              <p className="text-[11px] text-slate-400">
                {scientific ? theme.regionSubtitle : plainMeta?.subtitle || theme.regionSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={uiText("Cerrar mapa", "Close map")}
            className="rounded border border-slate-700 bg-[#06070B] p-1.5 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-5">
          {/* Left: Custom Topographic Canvas Map */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div
              onClick={handleMapClick}
              title="Haz clic sobre el relieve para fijar marcador personalizado"
              style={{ borderColor: theme.borderHex, backgroundColor: theme.paperBgHex }}
              className="relative w-full max-w-[380px] aspect-square rounded-lg border-2 overflow-hidden cursor-crosshair shadow-xl"
            >
              <canvas ref={mapCanvasRef} width={380} height={380} className="block h-full w-full" />

              {/* Foot-only exclusive activity diamonds */}
              {footActivities.map((act) => {
                const done = completedFootIds.includes(act.id);
                return (
                  <div
                    key={act.id}
                    style={{ left: `${toPct(act.x)}%`, top: `${toPct(act.z)}%` }}
                    className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-3 w-3 rotate-45 border ${
                      done
                        ? 'border-emerald-200 bg-emerald-400'
                        : 'border-emerald-300 bg-emerald-950/95'
                    }`}
                    title={`Exclusivo a pie: ${act.title}`}
                  />
                );
              })}

              {/* Custom waypoint */}
              {activeWaypoint && (
                <div
                  style={{ left: `${toPct(activeWaypoint.x)}%`, top: `${toPct(activeWaypoint.z)}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-4 w-4 rounded-sm border-2 border-white bg-[#E11D2E] shadow-lg"
                  title="Marcador personalizado"
                />
              )}

              {/* Clickable Scientific POIs */}
              {pois.map((poi) => {
                const discovered = discoveredPoiIds.includes(poi.id);
                const sampled = collectedSampleIds.includes(poi.id);
                const tracked = trackedPoiId === poi.id;
                return (
                  <button
                    key={poi.id}
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onTrackPoi(poi.id);
                    }}
                    style={{ left: `${toPct(poi.x)}%`, top: `${toPct(poi.z)}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 group z-10"
                    title={localizeGameText(poi.name)}
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-md border text-[10px] shadow ${
                        sampled
                          ? 'border-emerald-200 bg-emerald-500 text-slate-950'
                          : discovered
                            ? 'border-amber-200 bg-amber-500 text-slate-950'
                            : 'border-[#38BDF8] bg-[#06070B]/95 text-[#38BDF8]'
                      } ${tracked ? 'ring-2 ring-white scale-110' : ''}`}
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}

              {/* Vehicle marker */}
              <div
                style={{ left: `${toPct(vehicleX)}%`, top: `${toPct(vehicleZ)}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10 flex h-4.5 w-4.5 items-center justify-center rounded-sm border border-white bg-amber-400 px-1 text-[9px] font-bold text-slate-950 shadow"
                title={vehicleLabel}
              >
                V
              </div>

              {/* Player directional chevron */}
              <div
                style={{
                  left: `${toPct(playerX)}%`,
                  top: `${toPct(playerZ)}%`,
                  transform: `translate(-50%, -50%) rotate(${headingCssDeg}deg)`,
                }}
                className="pointer-events-none absolute z-20 flex h-5 w-5 items-center justify-center text-white drop-shadow"
                title={isOnFoot ? 'Explorador a pie' : vehicleLabel}
              >
                <Navigation className="h-4 w-4 fill-[#38BDF8] text-white" />
              </div>

              {/* Compass Rose Cardinals */}
              <span className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 rounded bg-[#06070B]/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#F1F5F9]">
                N
              </span>
              <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded bg-[#06070B]/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                S
              </span>
              <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 rounded bg-[#06070B]/80 px-1 py-0.5 font-mono text-[10px] text-slate-400">
                E
              </span>
              <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 rounded bg-[#06070B]/80 px-1 py-0.5 font-mono text-[10px] text-slate-400">
                O
              </span>
            </div>

            {/* Universal Map Key */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono text-slate-300">
              <span className="text-amber-300">■ {vehicleLabel}</span>
              <span className="text-[#38BDF8]">▲ {uiText('Posición actual', 'Current position')}</span>
              <span className="text-yellow-300">■ {uiText('Monumento / equipo real', 'Landmark / real equipment')}</span>
              <span className="text-emerald-400">◆ {uiText('Solo a pie', 'On foot only')}</span>
              <span className="text-[#E11D2E]">■ {uiText('Marcador (clic mapa)', 'Waypoint (click map)')}</span>
            </div>
            {activeWaypoint && onSetCustomWaypoint && (
              <button
                type="button"
                onClick={() => onSetCustomWaypoint(null)}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-mono text-rose-400 hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                <span>
                  {scientific
                    ? `${uiText('Quitar marcador', 'Remove waypoint')} (X ${activeWaypoint.x} · Z ${activeWaypoint.z})`
                    : uiText('Quitar marcador personalizado', 'Remove custom waypoint')}
                </span>
              </button>
            )}
          </div>

          {/* Right: Destination Legend + Interactive POIs */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="rounded border border-slate-800 bg-[#06070B] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-slate-400 truncate">
                  {scientific
                    ? `${uiText('LEYENDA', 'LEGEND')} · ${destinationName.toUpperCase()}`
                    : (plainMeta?.legendTitle || uiText('Qué hay en el mapa', 'Map features')).toUpperCase()}
                </span>
                {scientific && (
                  <span className="text-[#38BDF8] tabular-nums shrink-0">
                    X {playerX.toFixed(0)} · Z {playerZ.toFixed(0)} m
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 text-[11px]">
                {theme.legendItems.map((item, idx) => {
                  const displayLabel = localizeGameText(scientific
                    ? item.label
                    : plainMeta?.legendItems[idx] || item.label);
                  return (
                    <div key={item.label} className="flex items-center gap-2 text-slate-300">
                      {item.shape === 'fill' && (
                        <span
                          className="h-3 w-3 shrink-0 rounded-sm border border-white/25"
                          style={{ backgroundColor: item.swatchHex }}
                        />
                      )}
                      {item.shape === 'line' && (
                        <span
                          className="h-0.5 w-3.5 shrink-0"
                          style={{ backgroundColor: item.swatchHex }}
                        />
                      )}
                      {item.shape === 'crater' && (
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border-2"
                          style={{ borderColor: item.swatchHex }}
                        />
                      )}
                      {item.shape === 'diamond' && (
                        <span
                          className="h-2.5 w-2.5 shrink-0 rotate-45"
                          style={{ backgroundColor: item.swatchHex }}
                        />
                      )}
                      <span className="truncate">{displayLabel}</span>
                    </div>
                  );
                })}
              </div>
              {getSiteLandmarks(destinationId).length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-800 space-y-1">
                  <p className="font-mono text-[10px] text-yellow-300">
                    {uiText('LUGARES REALES EN ESTE MAPA', 'REAL-WORLD LANDMARKS ON THIS MAP')}
                  </p>
                  {getSiteLandmarks(destinationId).map((lm) => (
                    <div key={lm.id} className="text-[11px] text-slate-300 leading-snug">
                      <span className="font-semibold text-yellow-200">■ {localizeGameText(lm.shortLabel)}: </span>
                      <span className="text-slate-400">{localizeGameText(lm.plainFact)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 flex flex-col min-h-0">
              <h3 className="font-mono text-[11px] text-slate-400 mb-2">
                {uiText('PUNTOS DE INTERÉS', 'POINTS OF INTEREST')} ({discoveredPoiIds.length}/{pois.length} {uiText('visitados', 'visited')})
              </h3>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {pois.map((poi) => {
                  const discovered = discoveredPoiIds.includes(poi.id);
                  const sampled = collectedSampleIds.includes(poi.id);
                  const tracked = trackedPoiId === poi.id;
                  const dist = Math.hypot(poi.x - playerX, poi.z - playerZ);
                  return (
                    <button
                      key={poi.id}
                      type="button"
                      onClick={() => onTrackPoi(poi.id)}
                      className={`w-full rounded border p-2.5 text-left transition-colors ${
                        tracked
                          ? 'border-[#E11D2E] bg-[#E11D2E]/10'
                          : 'border-slate-800 bg-[#06070B] hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F1F5F9]">{localizeGameText(poi.name)}</span>
                        {sampled ? (
                          <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                            Muestreado
                          </span>
                        ) : discovered ? (
                          <span className="font-mono text-[10px] text-amber-300 shrink-0">
                            Visitado
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-slate-500 shrink-0">
                            Sin visitar
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                        {localizeGameText(poi.subtitle)} · {dist.toFixed(0)} m
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
