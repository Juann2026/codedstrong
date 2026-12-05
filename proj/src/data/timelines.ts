export interface TimelineEvent {
  id: string;
  eraLabel: string;
  eraLabelEn: string;
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  kind: 'geology' | 'mission';
}

export const SITE_AND_BODY_TIMELINES: Record<string, TimelineEvent[]> = {
  atacama: [
    {
      id: 'ata-t1',
      eraLabel: '15–10 Ma (Mioceno)',
      eraLabelEn: '15–10 Ma (Miocene)',
      titleEs: 'Levantamiento andino y sombra de lluvia extrema',
      titleEn: 'Andean uplift & hyperarid rain shadow',
      descriptionEs:
        'La cordillera bloquea la humedad amazónica mientras la corriente de Humboldt enfría el Pacífico, sellando un núcleo hiperárido estable.',
      descriptionEn:
        'The Andes block Amazonian moisture while the Humboldt Current cools the Pacific coast, locking in long-term hyperaridity.',
      kind: 'geology',
    },
    {
      id: 'ata-t2',
      eraLabel: '3–1 Ma (Plio-Pleistoceno)',
      eraLabelEn: '3–1 Ma (Plio-Pleistocene)',
      titleEs: 'Evaporación de paleolagos y acumulación de percloratos',
      titleEn: 'Paleolake desiccation & perchlorate accumulation',
      descriptionEs:
        'Los salares cristalizan sulfatos, halita y nitratos que imitan el suelo oxidado de Marte.',
      descriptionEn:
        'Salars crystallize sulfates, halite and atmospheric nitrates mirroring oxidized Martian regolith.',
      kind: 'geology',
    },
    {
      id: 'ata-t3',
      eraLabel: '2003–2012',
      eraLabelEn: '2003–2012',
      titleEs: 'Campañas astrobiológicas NASA en Yungay (Rover Zoë)',
      titleEn: 'NASA Yungay astrobiology & Zoë Rover trials',
      descriptionEs:
        'NASA valida sensores de detección de biofirmas en suelos casi estériles antes de las misiones a Marte.',
      descriptionEn:
        'NASA tests autonomous life-detection spectrometers in Mars-like near-sterile nitrate crusts.',
      kind: 'mission',
    },
    {
      id: 'ata-t4',
      eraLabel: '2016–2024',
      eraLabelEn: '2016–2024',
      titleEs: 'NASA ARADS & prototipos autónomos rumbo a Artemis/Marte',
      titleEn: 'NASA ARADS & autonomous drilling field campaigns',
      descriptionEs:
        'Pruebas integradas de perforación robótica de 1 m, química húmeda y navegación autónoma bajo alta radiación UV.',
      descriptionEn:
        'Integrated 1 m robotic core drilling, wet chemistry lab tests and autonomous rover traversal under intense UV.',
      kind: 'mission',
    },
  ],
  mcmurdo: [
    {
      id: 'mcm-t1',
      eraLabel: '14 Ma (Mioceno Medio)',
      eraLabelEn: '14 Ma (Mid-Miocene)',
      titleEs: 'Mega-inundaciones subglaciales en el Laberinto',
      titleEn: 'Subglacial megaflood carving of The Labyrinth',
      descriptionEs:
        'Corrientes colosales de deshielo esculpen cañones anastomosados en dolerita similares a los canales de Marte.',
      descriptionEn:
        'Catastrophic meltwater outbursts carved anabranching channels in Ferrar dolerite resembling Martian outflow channels.',
      kind: 'geology',
    },
    {
      id: 'mcm-t2',
      eraLabel: '8 Ma – Actualidad',
      eraLabelEn: '8 Ma – Present',
      titleEs: 'Permafrost seco cementado y lagos hipersalinos',
      titleEn: 'Dry permafrost stabilization & hypersaline brines',
      descriptionEs:
        'Vientos catabáticos subliman la nieve dejando suelo congelado bajo grava seca (Don Juan Pond líquido a -30 °C).',
      descriptionEn:
        'Katabatic gales sublimate snow away, leaving ice-cemented permafrost beneath dry desert pavement and CaCl₂ brines.',
      kind: 'geology',
    },
    {
      id: 'mcm-t3',
      eraLabel: '2007–2009',
      eraLabelEn: '2007–2009',
      titleEs: 'Entrenamiento previo a NASA Phoenix Mars Lander',
      titleEn: 'Pre-flight permafrost analog studies for NASA Phoenix',
      descriptionEs:
        'Polígonos criogénicos en University Valley guiaron la excavación de hielo somero en el ártico marciano.',
      descriptionEn:
        'University Valley thermal-contraction polygons calibrated Phoenix scoop and icy regolith sampling strategies.',
      kind: 'mission',
    },
    {
      id: 'mcm-t4',
      eraLabel: '2015–Actualidad',
      eraLabelEn: '2015–Present',
      titleEs: 'Análogo de salmueras y permafrost rumbo a Marte',
      titleEn: 'Brine and permafrost analog campaigns for Mars',
      descriptionEs:
        'Sensores térmicos y radares GPR validan la detección de salmueras líquidas bajo capas glaciares.',
      descriptionEn:
        'GPR sounding and thermal drills validate liquid brine pocket detection beneath thick ice shelves.',
      kind: 'mission',
    },
  ],
  wadirum: [
    {
      id: 'wadi-t1',
      eraLabel: '500–350 Ma (Paleozoico)',
      eraLabelEn: '500–350 Ma (Paleozoic)',
      titleEs: 'Deposición de areniscas ferruginosas',
      titleEn: 'Ferruginous sandstone basin deposition',
      descriptionEs:
        'Capas fluviales y marinas cementadas con óxidos de hierro forman futuras torres y macizos rojos.',
      descriptionEn:
        'Fluvial and shallow-marine quartz sands cemented with hematite form massive future inselbergs.',
      kind: 'geology',
    },
    {
      id: 'wadi-t2',
      eraLabel: '20 Ma – Actualidad',
      eraLabelEn: '20 Ma – Present',
      titleEs: 'Erosión en cañones y arcos del Valle de la Luna',
      titleEn: 'Rift uplift, canyon incision & dune transport',
      descriptionEs:
        'El levantamiento tectónico del Rift del Mar Muerto abre cañones lineales y corredores de dunas rojas.',
      descriptionEn:
        'Dead Sea Transform tectonics sculpt steep sandstone massifs and sweeping red aeolian dune corridors.',
      kind: 'geology',
    },
    {
      id: 'wadi-t3',
      eraLabel: '2018',
      eraLabelEn: '2018',
      titleEs: 'Misión análoga AMADEE-18 (Austrian Space Forum)',
      titleEn: 'AMADEE-18 Mars analog field simulation',
      descriptionEs:
        'Simulación completa de trajes presurizados Aouda, retraso de comunicaciones de 10 minutos y rovers entre cañones.',
      descriptionEn:
        'Full spacesuit Aouda traverse trials, 10-minute Mars communication delay and drone-rover coordination.',
      kind: 'mission',
    },
  ],
  deathvalley: [
    {
      id: 'dv-t1',
      eraLabel: '10–3 Ma',
      eraLabelEn: '10–3 Ma',
      titleEs: 'Paleolago Manly y sedimentos evaporíticos',
      titleEn: 'Ancient Lake Manly & evaporite terraces',
      descriptionEs:
        'Sucesivos lagos profundos en la fosa tectónica depositan arcillas, boratos y costras de halita.',
      descriptionEn:
        'Recurrent pluvial lakes inside the pull-apart graben deposit mudstones, borates and thick halite crusts.',
      kind: 'geology',
    },
    {
      id: 'dv-t2',
      eraLabel: '2 100 años – Actualidad',
      eraLabelEn: '2,100 yrs – Present',
      titleEs: 'Cráter hidrovolcánico Ubehebe y cuenca Badwater (−86 m)',
      titleEn: 'Ubehebe maar eruption & Badwater salt flats (−86 m)',
      descriptionEs:
        'Explosión freatomagmática y desecación extrema crean polígonos salinos y cárcavas desnudas en Zabriskie.',
      descriptionEn:
        'Phreatomagmatic maar cratering combined with extreme evaporation carves bare mudstone badlands.',
      kind: 'geology',
    },
    {
      id: 'dv-t3',
      eraLabel: '1970s – Actualidad',
      eraLabelEn: '1970s – Present',
      titleEs: 'Calibración radar Viking, Mars Odyssey & Curiosity',
      titleEn: 'Viking, Mars Odyssey & Curiosity calibration tests',
      descriptionEs:
        'NASA utiliza los abanicos aluviales y el salar de Badwater para calibrar espectrómetros orbitales y ruedas de rover.',
      descriptionEn:
        'NASA validates orbital thermal/radar signatures and rover wheel abrasion resistance across salt polygons.',
      kind: 'mission',
    },
  ],
  timanfaya: [
    {
      id: 'tim-t1',
      eraLabel: '1730–1736',
      eraLabelEn: '1730–1736',
      titleEs: 'Gran erupción fisural histórica de Lanzarote',
      titleEn: 'Historic 6-year Lanzarote fissure eruption',
      descriptionEs:
        'Durante 6 años, coladas basálticas pahoehoe, aa y conos piroclásticos cubren un cuarto de la isla.',
      descriptionEn:
        'Six years of continuous basaltic volcanism blanket the island with fresh pahoehoe, aa malpaís and cinder cones.',
      kind: 'geology',
    },
    {
      id: 'tim-t2',
      eraLabel: '2016–2024',
      eraLabelEn: '2016–2024',
      titleEs: 'Campaña ESA PANGAEA de entrenamiento de astronautas',
      titleEn: 'ESA PANGAEA astronaut planetary geology training',
      descriptionEs:
        'Astronautas de ESA y NASA entrenan en Lanzarote identificación de basaltos, tubos de lava y espectrometría lunar.',
      descriptionEn:
        'ESA/NASA astronauts train field geology, lava tube reconnaissance and handheld spectroscopy for Moon/Mars EVAs.',
      kind: 'mission',
    },
  ],
  arizona: [
    {
      id: 'ari-t1',
      eraLabel: '50 000 años',
      eraLabelEn: '50,000 yrs ago',
      titleEs: 'Impacto del meteorito Barringer (Cráter Meteor)',
      titleEn: 'Barringer iron-nickel meteorite impact',
      descriptionEs:
        'Un asteroide metálico excava un cráter simple de 1.2 km con estratos invertidos análogo a cráteres lunares.',
      descriptionEn:
        'A ~50 m iron asteroid excavates a 1.2 km crisp simple crater with overturned ejecta blankets.',
      kind: 'geology',
    },
    {
      id: 'ari-t2',
      eraLabel: '70 000 – 900 años',
      eraLabelEn: '70,000 – 900 yrs ago',
      titleEs: 'Cono basáltico SP Crater y mantos de tefra negra',
      titleEn: 'SP Crater cinder cone & dark basaltic tephra sheets',
      descriptionEs:
        'Vulcanismo reciente produce pendientes vírgenes de ceniza oscura y coladas de bloques sobre caliza clara.',
      descriptionEn:
        'Monogenetic cinder volcanism places dark vesicular basalt flows directly over pale sedimentary strata.',
      kind: 'geology',
    },
    {
      id: 'ari-t3',
      eraLabel: '1963–1972 · Apollo EVAs',
      eraLabelEn: '1963–1972 · Apollo EVAs',
      titleEs: 'Campo de cráteres simulados para tripulaciones Apollo',
      titleEn: 'Apollo geology & LRV crew training ground',
      descriptionEs:
        'Todas las tripulaciones que alunizaron practicaron muestreo geológico y navegación entre cenizas en Flagstaff.',
      descriptionEn:
        'Every Moon-walking crew trained sample documentation, Hasselblad photography and LRV driving near Flagstaff.',
      kind: 'mission',
    },
    {
      id: 'ari-t4',
      eraLabel: '2022–Presente · NASA Artemis JETT',
      eraLabelEn: '2022–Present · NASA Artemis JETT',
      titleEs: 'Simulacros nocturnos Artemis Polo Sur Lunar',
      titleEn: 'Artemis JETT lunar South Pole night simulations',
      descriptionEs:
        'Ensayos bajo iluminación rasante artificial imitando las sombras eternas del Polo Sur lunar para Artemis III.',
      descriptionEn:
        'Low-angle artificial solar lighting drills replicate treacherous South Pole shadows ahead of Artemis III.',
      kind: 'mission',
    },
  ],
  rocascoloradas: [
    {
      id: 'roc-t1',
      eraLabel: '65–40 Ma (Paleógeno)',
      eraLabelEn: '65–40 Ma (Paleogene)',
      titleEs: 'Bosques húmedos de araucarias y ríos patagónicos',
      titleEn: 'Ancient Patagonian conifer forests & river floodplains',
      descriptionEs:
        'Llanuras fluviales depositan arcilitas rojas ricas en hierro mientras cenizas volcánicas silicifican troncos.',
      descriptionEn:
        'Floodplains accumulate oxidized red mudstones while volcanic silica permineralizes ancient trunks.',
      kind: 'geology',
    },
    {
      id: 'roc-t2',
      eraLabel: 'Actualidad',
      eraLabelEn: 'Present',
      titleEs: 'Relieve invertido de paleocauces y badlands',
      titleEn: 'Inverted paleochannels & wind-carved badlands',
      descriptionEs:
        'La erosión del Golfo San Jorge expone crestas de antiguos ríos y tobas blancas idénticas a Jezero y Gale.',
      descriptionEn:
        'Marine & wind erosion exposes inverted ancient riverbeds and pale tuff bands matching Jezero stratigraphy.',
      kind: 'geology',
    },
    {
      id: 'roc-t3',
      eraLabel: 'Campañas Patagonia',
      eraLabelEn: 'Patagonia Campaigns',
      titleEs: 'Estudios argentinos de análogos fluviales marcianos',
      titleEn: 'Argentine fluvial Mars-analog & sediment studies',
      descriptionEs:
        'Equipos geológicos sudamericanos documentan secuencias de arcilitas férricas e inversión de relieve.',
      descriptionEn:
        'Regional planetary geologists study inverted ridges and clay-rich mudstones as accessible Mars analogs.',
      kind: 'mission',
    },
  ],
  mars: [
    {
      id: 'mars-t1',
      eraLabel: '4.1–3.7 Ga (Noeico)',
      eraLabelEn: '4.1–3.7 Ga (Noachian)',
      titleEs: 'Océanos/lagos tempranos y delta fluvial de Jezero',
      titleEn: 'Surface liquid water, clay formation & Jezero Delta',
      descriptionEs:
        'Ríos permanentes alimentan lagos en cráteres y forman arcillas esmectíticas y carbonatos.',
      descriptionEn:
        'Persistent rivers fill crater basins, depositing clay minerals and carbonates friendly to microbial preservation.',
      kind: 'geology',
    },
    {
      id: 'mars-t2',
      eraLabel: '3.7–3.0 Ga (Hespérico)',
      eraLabelEn: '3.7–3.0 Ga (Hesperian)',
      titleEs: 'Desecación planetaria y grandes volcanes de Tharsis',
      titleEn: 'Global climate drying, sulfates & Tharsis volcanism',
      descriptionEs:
        'Pérdida atmosférica transforma lagos en cuencas ácidas ricas en sulfatos mientras Olympus Mons erupciona.',
      descriptionEn:
        'Atmospheric loss turns lakes acidic (sulfate strata at Gale) as mega-shield volcanoes resurface Tharsis.',
      kind: 'geology',
    },
    {
      id: 'mars-t3',
      eraLabel: '1976–2012',
      eraLabelEn: '1976–2012',
      titleEs: 'Viking, Pathfinder, Spirit, Opportunity, Phoenix & MRO',
      titleEn: 'Viking to MRO HiRISE & Curiosity MSL touchdown',
      descriptionEs:
        'Confirmación orbital de minerales hidratados, cartografía métrica HiRISE y descenso de Curiosity en Gale.',
      descriptionEn:
        'Orbital spectrometers prove past liquid water; HiRISE maps dunes while Curiosity climbs Mount Sharp.',
      kind: 'mission',
    },
    {
      id: 'mars-t4',
      eraLabel: '2021–Presente',
      eraLabelEn: '2021–Present',
      titleEs: 'Perseverance, Helicóptero Ingenuity & futuro retorno de muestras',
      titleEn: 'Perseverance, Ingenuity flights & Mars Sample Return prep',
      descriptionEs:
        '72 vuelos históricos de Ingenuity y sellado de tubos de testigos en el delta de Jezero.',
      descriptionEn:
        'Ingenuity completes 72 powered flights while Perseverance caches core tubes across Jezero Crater.',
      kind: 'mission',
    },
  ],
  moon: [
    {
      id: 'moon-t1',
      eraLabel: '4.5–4.3 Ga',
      eraLabelEn: '4.5–4.3 Ga',
      titleEs: 'Océano de magma lunar y corteza de anortosita',
      titleEn: 'Lunar magma ocean & primary anorthositic crust',
      descriptionEs:
        'Cristales ligeros de plagioclasa flotan formando las brillantes tierras altas montañosas.',
      descriptionEn:
        'Buoyant plagioclase crystals float to crystallize the pale, ancient lunar highlands.',
      kind: 'geology',
    },
    {
      id: 'moon-t2',
      eraLabel: '3.9–3.1 Ga',
      eraLabelEn: '3.9–3.1 Ga',
      titleEs: 'Bombardeo intenso e inundación basáltica de los mares',
      titleEn: 'Basin impacts & flood-basalt mare volcanism',
      descriptionEs:
        'Grandes impactos excavan cuencas rellenas luego por lava basáltica oscura (Mare Serenitatis / Taurus-Littrow).',
      descriptionEn:
        'Giant impacts excavate basins subsequently flooded by low-viscosity iron-rich basaltic lavas.',
      kind: 'geology',
    },
    {
      id: 'moon-t3',
      eraLabel: '1969–1972 · Apollo 11–17',
      eraLabelEn: '1969–1972 · Apollo 11–17',
      titleEs: 'Exploración humana y retorno de 382 kg de rocas lunares',
      titleEn: 'Crewed Apollo landings & 382 kg sample return',
      descriptionEs:
        'Apollo 17 recorre 35.9 km en LRV por Taurus-Littrow descubriendo suelo piroclástico naranja.',
      descriptionEn:
        'Apollo 17 drives 35.9 km across Taurus-Littrow and discovers pyroclastic orange volcanic glass.',
      kind: 'mission',
    },
    {
      id: 'moon-t4',
      eraLabel: '2009–Presente · LRO & Programa Artemis',
      eraLabelEn: '2009–Present · LRO & Artemis Program',
      titleEs: 'Detección de hielo en Polo Sur y retorno humano Artemis',
      titleEn: 'South Pole ice mapping & Artemis crewed return',
      descriptionEs:
        'LRO confirma hielo de agua en cráteres en sombra eterna como base para presencia humana sostenible.',
      descriptionEn:
        'LRO confirms water ice inside permanently shadowed polar craters targeting sustainable Artemis bases.',
      kind: 'mission',
    },
  ],
};
