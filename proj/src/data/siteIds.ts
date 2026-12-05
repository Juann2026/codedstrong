/**
 * Lightweight list of terrestrial analog site IDs and basic labels
 * kept separate from the 56 KB full dataset so initial boot chunks stay fast
 * while full AnalogSite records are loaded on demand from /data/analogSites.json.
 */
export const KNOWN_ANALOG_SITE_IDS = [
  'atacama',
  'mcmurdo',
  'wadirum',
  'deathvalley',
  'timanfaya',
  'arizona',
  'rocascoloradas',
] as const;

export const DEFAULT_ANALOG_SITE_ID = 'atacama';

export const KNOWN_ANALOG_SITE_LABELS: Record<string, { nameEs: string; nameEn: string }> = {
  atacama: { nameEs: 'Desierto de Atacama', nameEn: 'Atacama Desert' },
  mcmurdo: { nameEs: 'Valles Secos de McMurdo', nameEn: 'McMurdo Dry Valleys' },
  wadirum: { nameEs: 'Wadi Rum', nameEn: 'Wadi Rum' },
  deathvalley: { nameEs: 'Valle de la Muerte', nameEn: 'Death Valley' },
  timanfaya: { nameEs: 'Parque Nacional de Timanfaya', nameEn: 'Timanfaya National Park' },
  arizona: { nameEs: 'Campo Volcánico y Cráteres de Arizona', nameEn: 'Arizona Volcanic Field & Craters' },
  rocascoloradas: { nameEs: 'Rocas Coloradas (Patagonia)', nameEn: 'Rocas Coloradas (Patagonia)' },
};
