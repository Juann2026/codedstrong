export interface LandmarkColliderSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface SiteLandmarkMeta {
  id: string;
  siteId: string;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  /** Physical collider circles blocking both vehicle & player without clipping */
  colliders: LandmarkColliderSpec[];
  plainFact: string;
}

export const SITE_LANDMARKS: Record<string, SiteLandmarkMeta[]> = {
  atacama: [
    {
      id: 'ata-alma-dish',
      siteId: 'atacama',
      label: 'Radiotelescopio ALMA (Análogo)',
      shortLabel: 'Antena ALMA',
      x: 22,
      z: -4,
      colliders: [{ id: 'ata-alma-dish-col', x: 22, z: -4, radius: 2.5, height: 6.2 }],
      plainFact:
        'En el norte de Chile, el cielo más seco y despejado del planeta alberga antenas gigantes que observan el nacimiento de estrellas y planetas.',
    },
    {
      id: 'ata-arads-rig',
      siteId: 'atacama',
      label: 'Estación Robótica NASA ARADS',
      shortLabel: 'Sonda ARADS',
      x: -14,
      z: 2,
      colliders: [{ id: 'ata-arads-rig-col', x: -14, z: 2, radius: 1.05, height: 2.3 }],
      plainFact:
        'Trípode de sensores y taladro que la NASA prueba en Atacama para buscar vida oculta bajo suelos extremadamente secos.',
    },
  ],
  mcmurdo: [
    {
      id: 'mcm-polar-hut',
      siteId: 'mcmurdo',
      label: 'Refugio Polar Antártico Wright',
      shortLabel: 'Refugio Polar',
      x: -18,
      z: -6,
      colliders: [{ id: 'mcm-polar-hut-col', x: -18, z: -6, radius: 2.9, height: 3.6 }],
      plainFact:
        'Cabaña naranja de alta visibilidad elevada sobre pilotes para soportar vientos helados sin quedar enterrada por la escarcha.',
    },
    {
      id: 'mcm-weather-mast',
      siteId: 'mcmurdo',
      label: 'Torre Meteorológica Catabática',
      shortLabel: 'Torre Clima',
      x: 16,
      z: -8,
      colliders: [{ id: 'mcm-weather-mast-col', x: 16, z: -8, radius: 0.9, height: 4.2 }],
      plainFact:
        'Mide vientos polares secos que bajan a gran velocidad por el valle y evaporan el hielo directamente.',
    },
  ],
  wadirum: [
    {
      id: 'wadi-arch',
      siteId: 'wadirum',
      label: 'Puente Natural de Arenisca',
      shortLabel: 'Arco Arenisca',
      x: -20,
      z: -4,
      // Two lateral pillars leave a ~4.7 m wide central tunnel you can drive or walk right through!
      colliders: [
        { id: 'wadi-arch-leg-w', x: -24.2, z: -4, radius: 1.85, height: 5.4 },
        { id: 'wadi-arch-leg-e', x: -15.8, z: -4, radius: 1.85, height: 5.4 },
      ],
      plainFact:
        'Arco de roca roja esculpido por millones de años de viento y arena: puedes atravesarlo por debajo con el 4x4 o a pie.',
    },
    {
      id: 'wadi-amadee-mast',
      siteId: 'wadirum',
      label: 'Repetidor Solar AMADEE',
      shortLabel: 'Base AMADEE',
      x: 16,
      z: 4,
      colliders: [{ id: 'wadi-amadee-mast-col', x: 16, z: 4, radius: 1.0, height: 3.8 }],
      plainFact:
        'Antena de comunicaciones usada en misiones simuladas de astronautas entre cañones de roca que bloquean la señal.',
    },
  ],
  deathvalley: [
    {
      id: 'dv-badwater-sign',
      siteId: 'deathvalley',
      label: 'Mirador Badwater (−86 m Nivel del Mar)',
      shortLabel: 'Cartel -86 m',
      x: -16,
      z: 30,
      colliders: [{ id: 'dv-badwater-sign-col', x: -16, z: 30, radius: 1.3, height: 2.5 }],
      plainFact:
        'El punto más bajo de Norteamérica: una llanura blanca de sal donde antes hubo un lago gigante.',
    },
    {
      id: 'dv-sailing-stone',
      siteId: 'deathvalley',
      label: 'Piedra Navegante (Racetrack Playa)',
      shortLabel: 'Piedra Móvil',
      x: 18,
      z: -14,
      colliders: [{ id: 'dv-sailing-stone-col', x: 18, z: -14, radius: 1.05, height: 1.2 }],
      plainFact:
        'Roca pesada que deja un surco largo en el barro seco cuando finas placas de hielo y viento la empujan en invierno.',
    },
  ],
  timanfaya: [
    {
      id: 'tim-fumarole-w',
      siteId: 'timanfaya',
      label: 'Fumarola Geotérmica con Azufre',
      shortLabel: 'Fumarola Oeste',
      x: -18,
      z: -4,
      colliders: [{ id: 'tim-fumarole-w-col', x: -18, z: -4, radius: 1.55, height: 1.4 }],
      plainFact:
        'Grieta volcánica real donde el calor atrapado bajo la lava aún emite vapor y tiñe la roca negra de amarillo azufre.',
    },
    {
      id: 'tim-fumarole-e',
      siteId: 'timanfaya',
      label: 'Respiradero Térmico Este',
      shortLabel: 'Fumarola Este',
      x: 20,
      z: -14,
      colliders: [{ id: 'tim-fumarole-e-col', x: 20, z: -14, radius: 1.45, height: 1.4 }],
      plainFact:
        'A pocos centímetros bajo la superficie la temperatura supera los 200 °C, ayudando a calibrar cámaras térmicas espaciales.',
    },
    {
      id: 'tim-pangaea-rig',
      siteId: 'timanfaya',
      label: 'Trípode ESA PANGAEA',
      shortLabel: 'ESA PANGAEA',
      x: 13,
      z: 6,
      colliders: [{ id: 'tim-pangaea-rig-col', x: 13, z: 6, radius: 0.95, height: 2.2 }],
      plainFact:
        'Equipo de entrenamiento geológico donde astronautas europeos aprenden a reconocer rocas volcánicas antes de ir a la Luna.',
    },
  ],
  arizona: [
    {
      id: 'ari-jett-camp',
      siteId: 'arizona',
      label: 'Campamento Lunar Artemis JETT',
      shortLabel: 'Base Artemis',
      x: -22,
      z: 6,
      colliders: [{ id: 'ari-jett-camp-col', x: -22, z: 6, radius: 2.55, height: 3.8 }],
      plainFact:
        'Tienda geodésica y torre de reflectores que la NASA usa de noche para ensayar caminatas lunares reales.',
    },
    {
      id: 'ari-crater-overlook',
      siteId: 'arizona',
      label: 'Mirador del Cráter Barringer',
      shortLabel: 'Mirador Cráter',
      x: 28,
      z: 22,
      colliders: [{ id: 'ari-crater-overlook-col', x: 28, z: 22, radius: 2.05, height: 2.1 }],
      plainFact:
        'Plataforma de observación frente al cráter excavado por un meteorito metálico hace unos 50 000 años.',
    },
  ],
  rocascoloradas: [
    {
      id: 'roc-petrified-log-1',
      siteId: 'rocascoloradas',
      label: 'Tronco Petrificado de Araucaria',
      shortLabel: 'Bosque Petr.',
      x: -20,
      z: 4,
      colliders: [{ id: 'roc-petrified-log-1-col', x: -20, z: 4, radius: 1.65, height: 1.3 }],
      plainFact:
        'Árbol prehistórico de hace millones de años cuyos tejidos se convirtieron lentamente en piedra de cuarzo.',
    },
    {
      id: 'roc-petrified-log-2',
      siteId: 'rocascoloradas',
      label: 'Troncos Fosilizados del Cañadón',
      shortLabel: 'Fósil Sur',
      x: -18,
      z: 30,
      colliders: [{ id: 'roc-petrified-log-2-col', x: -18, z: 30, radius: 1.55, height: 1.3 }],
      plainFact:
        'Restos de antiguos bosques patagónicos cubiertos por ceniza volcánica cuando el clima era cálido y húmedo.',
    },
    {
      id: 'roc-coastal-lookout',
      siteId: 'rocascoloradas',
      label: 'Hito Paleontológico Golfo San Jorge',
      shortLabel: 'Hito Costero',
      x: 24,
      z: 10,
      colliders: [{ id: 'roc-coastal-lookout-col', x: 24, z: 10, radius: 1.0, height: 2.2 }],
      plainFact:
        'Señal de área natural protegida en la costa de Chubut, donde afloran arcillas rojas parecidas a Marte.',
    },
  ],
  mars: [
    {
      id: 'mars-ingenuity',
      siteId: 'mars',
      label: 'Helicóptero Marciano Ingenuity',
      shortLabel: 'Ingenuity',
      x: 14,
      z: -8,
      colliders: [{ id: 'mars-ingenuity-col', x: 14, z: -8, radius: 1.25, height: 1.4 }],
      plainFact:
        'Primer dron en volar en otro planeta: usó hélices ultrarrápidas para despegar en el aire casi vacío de Marte.',
    },
    {
      id: 'mars-sample-depot',
      siteId: 'mars',
      label: 'Depósito de Tubos Perseverance',
      shortLabel: 'Tubos Muestra',
      x: -14,
      z: -10,
      colliders: [{ id: 'mars-sample-depot-col', x: -14, z: -10, radius: 1.15, height: 1.1 }],
      plainFact:
        'Cápsulas metálicas selladas que el rover Perseverance dejó sobre el suelo marciano para que una futura misión las traiga a la Tierra.',
    },
  ],
  moon: [
    {
      id: 'moon-lm-challenger',
      siteId: 'moon',
      label: 'Módulo Lunar Apollo 17 "Challenger"',
      shortLabel: 'Módulo Apollo 17',
      x: -16,
      z: -6,
      colliders: [{ id: 'moon-lm-challenger-col', x: -16, z: -6, radius: 3.1, height: 3.8 }],
      plainFact:
        'Base dorada de descenso que llevó a los astronautas de Apollo 17 hasta el valle Taurus-Littrow en 1972 y aún permanece allí.',
    },
    {
      id: 'moon-alsep-flag',
      siteId: 'moon',
      label: 'Estación ALSEP y Bandera Lunar',
      shortLabel: 'ALSEP + Bandera',
      x: 15,
      z: -4,
      colliders: [{ id: 'moon-alsep-flag-col', x: 15, z: -4, radius: 1.35, height: 2.6 }],
      plainFact:
        'Instrumentos científicos y espejo láser colocados en la superficie lunar junto a una bandera sostenida por una barra rígida porque no hay viento.',
    },
  ],
};

export function getSiteLandmarks(siteId: string): SiteLandmarkMeta[] {
  return SITE_LANDMARKS[siteId] || [];
}
