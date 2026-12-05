export type AppLanguage = 'es' | 'en';

export interface TranslationDictionary {
  common: {
    languageLabel: string;
    loadingModule: string;
    loadingSites: string;
    retry: string;
    close: string;
    backToModes: string;
    modesBtn: string;
    simpleMode: string;
    scientificMode: string;
    simpleHint: string;
    scientificHint: string;
    earth: string;
    mars: string;
    moon: string;
    liveBadge: string;
    fallbackBadge: string;
    offlineBadge: string;
    installApp: string;
  };
  nav: {
    inicio: string;
    globo: string;
    sitios: string;
    explorar: string;
    planetas: string;
    comparacion: string;
    simulador: string;
    docente: string;
    informes: string;
    glossary: string;
    credits: string;
    gameMode: string;
    modeSelect: string;
    profileTooltip: string;
  };
  selector: {
    subtitleSimple: string;
    subtitleScientific: string;
    hello: string;
    levelPrefix: string;
    globalProgress: string;
    achievements: string;
    localGuest: string;
    personalProfile: string;
    progressCompleted: string;
    readyToExplore: string;
    continueBtn: string;
    createProfile: string;
    myProfile: string;
    customize: string;
    gameCardTagSimple: string;
    gameCardTagScientific: string;
    gameCardTitle: string;
    gameCardDescSimple: string;
    gameCardDescScientific: string;
    enterGameBtn: string;
    infoCardTagSimple: string;
    infoCardTagScientific: string;
    infoCardTitle: string;
    infoCardDescSimple: string;
    infoCardDescScientific: string;
    enterInfoBtn: string;
    problemTitle: string;
    problemDesc: string;
    solutionTitle: string;
    solutionDesc: string;
    previewGalleryTitle: string;
    teacherShortcut: string;
    glossaryShortcut: string;
    creditsShortcut: string;
  };
  hero: {
    badgeSimple: string;
    badgeScientific: string;
    horizonIss: string;
    planetEarth: string;
    descSimple: string;
    descScientific: string;
    startExploring: string;
    exploreAtacama: string;
    earthGlobeTitle: string;
    marsTitle: string;
    moonTitle: string;
    problemBannerTitle: string;
    problemBannerDesc: string;
    realPhotoCredit: string;
    showreelTitle: string;
    showreelSub: string;
  };
  globe: {
    dragHint: string;
    clouds: string;
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    loadingTextures: string;
    exploreTerrain: string;
    viewAllSites: string;
    worldTitleSimple: string;
    worldTitleScientific: string;
    orbitalTitlePrefix: string;
  };
  explorer: {
    backToGlobe: string;
    changeTerrain: string;
    whatYouSee: string;
    poisTool: string;
    measureTool: string;
    reliefTool: string;
    compareTool: string;
    timelineTool: string;
    aiAssistantTool: string;
    sliderLabel: string;
    toggleLabel: string;
    splitControl: string;
    fullComparison: string;
    similarities: string;
    differences: string;
    research: string;
    techPanels: string;
    geology: string;
    soilComp: string;
    envCond: string;
    applications: string;
    extraDiff: string;
  };
  comparison: {
    tagSimple: string;
    tagScientific: string;
    titleCompare: string;
    subtitleSimple: string;
    subtitleScientific: string;
    earthTerrain: string;
    spaceTarget: string;
    splitSliderTitle: string;
    splitSliderHint: string;
    easySummaryTitle: string;
    similarCol: string;
    diffCol: string;
    whyCol: string;
    gravityTitle: string;
    thermalTitle: string;
    tableTitle: string;
    tableSub: string;
    showTable: string;
    hideTable: string;
    simulateCta: string;
  };
  ai: {
    title: string;
    subtitle: string;
    levelBasic: string;
    levelIntermediate: string;
    levelExpert: string;
    placeholder: string;
    askBtn: string;
    explainSiteBtn: string;
    thinking: string;
    rateLimitMsg: string;
    errorBannerTitle: string;
    presetQ1: string;
    presetQ2: string;
    presetQ3: string;
  };
  nasa: {
    panelTitle: string;
    panelSubtitle: string;
    issTitle: string;
    marsWeatherTitle: string;
    marsPhotosTitle: string;
    refreshBtn: string;
    liveSource: string;
    fallbackSource: string;
    latitude: string;
    longitude: string;
    altitude: string;
    velocity: string;
    solLabel: string;
    roverLabel: string;
  };
  education: {
    teacherTitle: string;
    teacherSubtitle: string;
    activitiesTab: string;
    quizTab: string;
    rankingTab: string;
    exportTeacherPdf: string;
    quizScoreLabel: string;
    checkAnswers: string;
    resetQuiz: string;
    glossaryTitle: string;
    glossarySearchPlaceholder: string;
    shareTitle: string;
    shareSubtitle: string;
    copyLink: string;
    linkCopied: string;
    downloadCard: string;
    creditsTitle: string;
    creditsSubtitle: string;
  };
  coop: {
    title: string;
    roomCode: string;
    joinBtn: string;
    leaveBtn: string;
    connected: string;
    disconnected: string;
    peersOnline: string;
    vrEnter: string;
    vrExit: string;
    vrUnsupported: string;
  };
  game: {
    hubSubtitleSimple: string;
    hubSubtitleScientific: string;
    enterTerrain3d: string;
    loading3d: string;
    tierMissionsTitle: string;
    tierLevel1: string;
    tierLevel2: string;
    tierLevel3: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDictionary> = {
  es: {
    common: {
      languageLabel: 'Idioma',
      loadingModule: 'Cargando módulo...',
      loadingSites: 'Cargando base de datos de terrenos análogos...',
      retry: 'Reintentar',
      close: 'Cerrar',
      backToModes: 'Volver a Modos',
      modesBtn: 'Modos',
      simpleMode: 'Simple',
      scientificMode: 'Científico',
      simpleHint: 'Modo Simple: explicaciones claras y pantalla ligera para cualquier persona.',
      scientificHint: 'Modo Científico (NASA): métricas completas, mineralogía, coordenadas y tablas técnicas.',
      earth: 'Tierra',
      mars: 'Marte',
      moon: 'La Luna',
      liveBadge: 'EN VIVO',
      fallbackBadge: 'RESPALDO LOCAL',
      offlineBadge: 'Sin conexión (Modo PWA)',
      installApp: 'Instalar App',
    },
    nav: {
      inicio: 'Inicio',
      globo: 'Globo 3D',
      sitios: 'Sitios',
      explorar: 'Explorar',
      planetas: 'Mundos',
      comparacion: 'Comparar',
      simulador: 'Misiones',
      docente: 'Docente',
      informes: 'Informes',
      glossary: 'Glosario',
      credits: 'Créditos',
      gameMode: 'Modo Juego 3D',
      modeSelect: 'Selección de modo',
      profileTooltip: 'Abrir perfil personal, logros y preferencias',
    },
    selector: {
      subtitleSimple:
        'Viaja y explora lugares increíbles de la Tierra, Marte, la Luna y otros mundos en 3D. Aprende de forma clara cómo se sienten y por qué se parecen.',
      subtitleScientific:
        'Simulador planetario y laboratorio de análogos terrestres: 7 entornos extremos de la Tierra comparados con Marte y la Luna con física adaptada, datos NASA e IA científica.',
      hello: '¡Hola,',
      levelPrefix: 'Nivel',
      globalProgress: 'Progreso global 3D',
      achievements: 'Logros',
      localGuest: 'Invitado local',
      personalProfile: 'Perfil personal',
      progressCompleted: 'completado',
      readyToExplore: 'Todo listo para comenzar tu primera exploración',
      continueBtn: 'Continuar:',
      createProfile: 'Crear Perfil',
      myProfile: 'Mi Perfil',
      customize: 'Personalizar',
      gameCardTagSimple: 'VIAJA Y CONDUCE EN 3D',
      gameCardTagScientific: 'EXPEDICIÓN INTERACTIVA 3D (9 ESCENARIOS ACTIVOS)',
      gameCardTitle: 'Modo Juego · Exploración 3D',
      gameCardDescSimple:
        'Conduce por desiertos, glaciares, volcanes y cráteres. Encuentra puntos curiosos, recoge rocas y prueba la gravedad del espacio.',
      gameCardDescScientific:
        'Conduce 4x4, Rover Marciano y Rover Lunar Apollo LRV con física de gravedad real (9.81 / 3.72 / 1.62 m/s²), colisiones multipaso, multijugador cooperativo y WebXR.',
      enterGameBtn: 'Entrar a Exploración 3D',
      infoCardTagSimple: 'APRENDE CON FOTOS Y MAPAS',
      infoCardTagScientific: 'CENTRO CIENTÍFICO · TELEMETRÍA NASA E IA',
      infoCardTitle: 'Modo Información · Análogos Planetarios',
      infoCardDescSimple:
        'Descubre 7 lugares extremos de la Tierra y compáralos con otros mundos sin lenguaje complicado.',
      infoCardDescScientific:
        'Globo 3D orbital, análogos terrestres, Tierra, Marte y la Luna, telemetría NASA en vivo, asistente Gemini e informes PDF.',
      enterInfoBtn: 'Entrar a Modo Información',
      problemTitle: 'El problema que resuelve CODEDSTRONG',
      problemDesc:
        'Explorar otro planeta cuesta miles de millones y no permite errores mecánicos ni humanos. Los científicos e ingenieros entrenan primero en "análogos terrestres": desiertos, volcanes y valles helados cuya geología imita la de otros mundos.',
      solutionTitle: 'Nuestra solución abierta y bilingüe',
      solutionDesc:
        'Integramos física 3D realista, datos reales de misiones espaciales, comparación visual dividida, modo docente y asistencia inteligente adaptable desde nivel escolar hasta ingeniería NASA.',
      previewGalleryTitle: 'Vista previa de misiones y escenarios reales',
      teacherShortcut: 'Modo Docente y Quizzes',
      glossaryShortcut: 'Glosario Interactivo',
      creditsShortcut: 'Créditos y Licencias',
    },
    hero: {
      badgeSimple: 'GUÍA VISUAL PARA TODO PÚBLICO · TIERRA, MARTE Y LUNA',
      badgeScientific: 'LABORATORIO DE ANÁLOGOS PLANETARIOS · TELEMETRÍA MULTIMUNDO',
      horizonIss: 'Horizonte ISS',
      planetEarth: 'Planeta Tierra',
      descSimple:
        'Descubre en palabras simples 7 lugares reales de la Tierra tan extremos como Marte o la Luna: mira fotos reales, gira el globo en 3D y entiende cómo entrenan los astronautas.',
      descScientific:
        'Plataforma científica de comparación planetaria: analiza mineralogía, clima extremo, radiación, evolución geológica y telemetría NASA en vivo de 7 análogos terrestres junto a Marte y la Luna.',
      startExploring: 'Comenzar exploración',
      exploreAtacama: 'Explorar Atacama',
      earthGlobeTitle: 'Tierra · Globo 3D',
      marsTitle: 'Marte y la Luna',
      moonTitle: 'La Luna (Apollo / Artemis)',
      problemBannerTitle: '¿Por qué entrenar en la Tierra antes de viajar al espacio?',
      problemBannerDesc:
        'Cada kilómetro recorrido por un rover en Atacama, Lanzarote o Antártida ahorra riesgos críticos antes del lanzamiento real hacia Marte, la Luna o lunas heladas.',
      realPhotoCredit: 'Fotografía real:',
      showreelTitle: 'Recorrido visual del simulador',
      showreelSub: 'Secuencia en tiempo real de biomas terrestres, Marte y Tauris-Littrow lunar',
    },
    globe: {
      dragHint: 'Arrastra para rotar · Rueda para acercar/alejar · Selecciona un marcador para inspeccionar',
      clouds: 'Nubes',
      zoomIn: 'Acercar globo',
      zoomOut: 'Alejar globo',
      resetView: 'Restablecer vista del globo',
      loadingTextures: 'Cargando texturas satelitales optimizadas...',
      exploreTerrain: 'Explorar terreno',
      viewAllSites: 'Ver los 7 lugares',
      worldTitleSimple: 'Gira la Tierra y descubre 7 lugares sorprendentes',
      worldTitleScientific: 'Globo Terráqueo 3D con Imágenes Satelitales Reales',
      orbitalTitlePrefix: 'Globo Orbital 3D ·',
    },
    explorer: {
      backToGlobe: 'Volver al globo',
      changeTerrain: 'Cambiar terreno:',
      whatYouSee: 'Qué estás viendo:',
      poisTool: 'Puntos de interés',
      measureTool: 'Medir distancia',
      reliefTool: 'Relieve y elevación',
      compareTool: 'Comparar con espacio',
      timelineTool: 'Línea de tiempo',
      aiAssistantTool: 'Preguntar a IA',
      sliderLabel: 'Deslizador',
      toggleLabel: 'Alternar A/B',
      splitControl: 'División visual:',
      fullComparison: 'Abrir tabla científica completa',
      similarities: 'HASTA 3 SIMILITUDES',
      differences: 'HASTA 3 DIFERENCIAS',
      research: 'INVESTIGACIÓN POSIBLE',
      techPanels: 'Paneles técnicos desplegables',
      geology: 'Geología',
      soilComp: 'Composición del suelo',
      envCond: 'Condiciones ambientales',
      applications: 'Aplicaciones científicas',
      extraDiff: 'Diferencias con el ambiente extraterrestre',
    },
    comparison: {
      tagSimple: 'TIERRA VS. ESPACIO EN PALABRAS SIMPLES',
      tagScientific: 'ANÁLISIS COMPARATIVO MULTIVARIABLE',
      titleCompare: 'comparado con',
      subtitleSimple:
        'Elige cualquier lugar de la Tierra y usa el deslizador dividido para compararlo visualmente y en datos claros.',
      subtitleScientific:
        'Cambia el terreno terrestre o el destino espacial para actualizar indicadores físicos, deslizador visual dividido, gráficos radar y matriz científica.',
      earthTerrain: 'TERRENO TERRESTRE',
      spaceTarget: 'DESTINO ESPACIAL',
      splitSliderTitle: 'Comparación Visual en Pantalla Dividida',
      splitSliderHint: 'Arrastra o usa las flechas ← / → para comparar lado a lado la geología terrestre vs. la misión espacial.',
      easySummaryTitle: 'RESUMEN FÁCIL DE ENTENDER',
      similarCol: 'En qué sí se parecen',
      diffCol: 'Lo que cambia en el espacio',
      whyCol: 'Para qué sirve comparar',
      gravityTitle: 'Relación de Gravedad',
      thermalTitle: 'Comparación de Rango Térmico Superficial (°C)',
      tableTitle: 'Tabla Científica Detallada (8 Variables)',
      tableSub: 'Incluye valores medidos, similitud y nota técnica',
      showTable: 'Ver tabla completa',
      hideTable: 'Ocultar tabla técnica',
      simulateCta: 'Simular misión en este escenario',
    },
    ai: {
      title: 'Asistente Científico Gemini',
      subtitle: 'Explica cada sitio análogo y responde tus preguntas con profundidad adaptable.',
      levelBasic: 'Básico',
      levelIntermediate: 'Intermedio',
      levelExpert: 'Experto',
      placeholder: 'Pregunta sobre geología, agua, rocas o misiones en este sitio...',
      askBtn: 'Consultar',
      explainSiteBtn: 'Explicar este lugar',
      thinking: 'Consultando modelo científico...',
      rateLimitMsg: 'Límite temporal de consultas alcanzado. Espera unos segundos antes de volver a consultar.',
      errorBannerTitle: 'No se pudo obtener respuesta del servidor Gemini',
      presetQ1: '¿Por qué la NASA entrena aquí?',
      presetQ2: '¿Qué minerales o señales de agua existen?',
      presetQ3: '¿Qué limitaciones tiene frente al planeta real?',
    },
    nasa: {
      panelTitle: 'Telemetría Espacial NASA en Vivo',
      panelSubtitle: 'Datos en tiempo real de la ISS, clima marciano y cámaras de rovers en Marte (con respaldo local verificado).',
      issTitle: 'Posición Orbital ISS (En Vivo)',
      marsWeatherTitle: 'Clima Marciano (Cráter Jezero / Elysium)',
      marsPhotosTitle: 'Últimas Fotos de Rovers en Marte',
      refreshBtn: 'Actualizar datos',
      liveSource: 'API NASA / ISS en vivo',
      fallbackSource: 'Respaldo local verificado',
      latitude: 'Latitud',
      longitude: 'Longitud',
      altitude: 'Altitud',
      velocity: 'Velocidad',
      solLabel: 'Sol marciano',
      roverLabel: 'Rover',
    },
    education: {
      teacherTitle: 'Modo Docente · Guías, Cuestionarios y Reportes PDF',
      teacherSubtitle: 'Recursos listos para clase: actividades prácticas por sitio análogo, evaluación rápida y descarga en PDF.',
      activitiesTab: 'Guías de Actividad',
      quizTab: 'Cuestionario Interactivo',
      rankingTab: 'Ranking y Logros',
      exportTeacherPdf: 'Descargar Guía Docente en PDF',
      quizScoreLabel: 'Puntaje obtenido',
      checkAnswers: 'Corregir respuestas',
      resetQuiz: 'Reiniciar cuestionario',
      glossaryTitle: 'Glosario Científico Interactivo',
      glossarySearchPlaceholder: 'Buscar término (ej. regolito, perclorato, albedo, lava)...',
      shareTitle: 'Compartir Resultados de Misión',
      shareSubtitle: 'Genera un enlace directo con tu configuración o descarga una tarjeta visual lista para presentar.',
      copyLink: 'Copiar enlace',
      linkCopied: '¡Enlace copiado!',
      downloadCard: 'Descargar imagen PNG',
      creditsTitle: 'Créditos Científicos y Licencias',
      creditsSubtitle: 'Atribución completa de cada fotografía satelital, misión espacial y conjunto de datos usado en CODEDSTRONG.',
    },
    coop: {
      title: 'Cooperativo WebSocket',
      roomCode: 'Sala:',
      joinBtn: 'Conectar sala',
      leaveBtn: 'Desconectar',
      connected: 'En línea',
      disconnected: 'Local',
      peersOnline: 'exploradores conectados',
      vrEnter: 'Entrar a VR (WebXR)',
      vrExit: 'Salir de VR',
      vrUnsupported: 'WebXR inmersivo no detectado en este navegador (compatible con visores XR).',
    },
    game: {
      hubSubtitleSimple: 'Elige cualquier escenario 3D y sal a explorar en vehículo o caminando',
      hubSubtitleScientific: '9 escenarios 3D activos con física adaptada por gravedad, colisiones multipaso y multijugador cooperativo',
      enterTerrain3d: 'Iniciar expedición 3D',
      loading3d: 'Inicializando motor físico y entorno 3D...',
      tierMissionsTitle: 'Misiones por Niveles y Ranking',
      tierLevel1: 'Nivel 1 · Reconocimiento',
      tierLevel2: 'Nivel 2 · Muestreo',
      tierLevel3: 'Nivel 3 · Maestría',
    },
  },
  en: {
    common: {
      languageLabel: 'Language',
      loadingModule: 'Loading module...',
      loadingSites: 'Loading analog terrain database...',
      retry: 'Retry',
      close: 'Close',
      backToModes: 'Back to Modes',
      modesBtn: 'Modes',
      simpleMode: 'Simple',
      scientificMode: 'Scientific',
      simpleHint: 'Simple Mode: clear everyday explanations and clean screens for everyone.',
      scientificHint: 'Scientific Mode (NASA): full telemetry, mineralogy, coordinates, and technical tables.',
      earth: 'Earth',
      mars: 'Mars',
      moon: 'The Moon',
      liveBadge: 'LIVE',
      fallbackBadge: 'VERIFIED CACHE',
      offlineBadge: 'Offline (PWA Mode)',
      installApp: 'Install App',
    },
    nav: {
      inicio: 'Home',
      globo: '3D Globe',
      sitios: 'Sites',
      explorar: 'Explore',
      planetas: 'Worlds',
      comparacion: 'Compare',
      simulador: 'Missions',
      docente: 'Teacher',
      informes: 'Reports',
      glossary: 'Glossary',
      credits: 'Credits',
      gameMode: '3D Game Mode',
      modeSelect: 'Mode Selector',
      profileTooltip: 'Open personal profile, achievements and preferences',
    },
    selector: {
      subtitleSimple:
        'Explore amazing extreme places on Earth, Mars, the Moon and distant worlds in 3D. Learn clearly how they feel and why they resemble each other.',
      subtitleScientific:
        'Planetary simulator & analog lab: 7 extreme Earth environments compared with Mars and the Moon, with gravity-calibrated physics, NASA telemetry & Gemini AI.',
      hello: 'Hello,',
      levelPrefix: 'Level',
      globalProgress: 'Global 3D progress',
      achievements: 'Achievements',
      localGuest: 'Local Guest',
      personalProfile: 'Personal Profile',
      progressCompleted: 'completed',
      readyToExplore: 'All set to begin your first planetary expedition',
      continueBtn: 'Resume:',
      createProfile: 'Create Profile',
      myProfile: 'My Profile',
      customize: 'Customize',
      gameCardTagSimple: 'DRIVE & EXPLORE IN 3D',
      gameCardTagScientific: 'INTERACTIVE 3D EXPEDITION (9 ACTIVE SCENARIOS)',
      gameCardTitle: 'Game Mode · 3D Exploration',
      gameCardDescSimple:
        'Drive across deserts, glaciers, volcanoes and craters. Discover landmarks, collect samples and experience space gravity.',
      gameCardDescScientific:
        'Operate a 4x4 truck, Mars Rover & Apollo Lunar LRV with calibrated gravity (9.81 / 3.72 / 1.62 m/s²), multi-pass collisions, co-op multiplayer & WebXR.',
      enterGameBtn: 'Launch 3D Exploration',
      infoCardTagSimple: 'LEARN WITH PHOTOS & MAPS',
      infoCardTagScientific: 'SCIENCE CENTER · LIVE NASA & AI ASSISTANT',
      infoCardTitle: 'Information Mode · Planetary Analogs',
      infoCardDescSimple:
        'Discover 7 extreme Earth terrains and compare them visually against Mars, the Moon and ocean moons without jargon.',
      infoCardDescScientific:
        'Interactive 3D orbital globes, Earth analogs, Earth, Mars and the Moon, live NASA telemetry, Gemini AI & PDF reports.',
      enterInfoBtn: 'Open Science Center',
      problemTitle: 'The Problem CODEDSTRONG Solves',
      problemDesc:
        'Sending hardware to another world costs billions and leaves zero margin for mechanical failure. Space agencies test rovers and crew procedures first in terrestrial analog environments.',
      solutionTitle: 'Our Bilingual, Accessible Solution',
      solutionDesc:
        'We combine real NASA imagery, calibrated 3D physics, split-screen visual comparisons, classroom guides and an AI assistant tailored from general public to aerospace engineers.',
      previewGalleryTitle: 'Mission & Scenario Preview Reel',
      teacherShortcut: 'Teacher Mode & Quizzes',
      glossaryShortcut: 'Interactive Glossary',
      creditsShortcut: 'Credits & Licenses',
    },
    hero: {
      badgeSimple: 'VISUAL GUIDE FOR EVERYONE · EARTH, MARS & MOON',
      badgeScientific: 'PLANETARY ANALOG LABORATORY · MULTI-WORLD TELEMETRY',
      horizonIss: 'ISS Horizon',
      planetEarth: 'Planet Earth',
      descSimple:
        'Explore in plain words 7 real places on Earth as extreme as Mars or the Moon: inspect real mission photos, spin the 3D globe and see how astronauts train.',
      descScientific:
        'Scientific planetary comparison workspace: analyze mineralogy, extreme climate, radiation, geological timelines and live NASA telemetry across 7 Earth analogs and 6 target worlds.',
      startExploring: 'Start Exploring',
      exploreAtacama: 'Explore Atacama',
      earthGlobeTitle: 'Earth · 3D Globe',
      marsTitle: 'Mars & the Moon',
      moonTitle: 'The Moon (Apollo / Artemis)',
      problemBannerTitle: 'Why train on Earth before flying to space?',
      problemBannerDesc:
        'Every kilometer tested in Atacama, Lanzarote or Antarctica prevents mission-ending failures on Mars or the Moon.',
      realPhotoCredit: 'Real imagery:',
      showreelTitle: 'Interactive Mission Reel',
      showreelSub: 'Live sequence across Earth analog biomes, Mars Jezero Crater and Apollo 17 Taurus-Littrow',
    },
    globe: {
      dragHint: 'Drag to orbit · Scroll to zoom · Select a pin to inspect',
      clouds: 'Clouds',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      resetView: 'Reset globe view',
      loadingTextures: 'Loading optimized satellite textures...',
      exploreTerrain: 'Explore terrain',
      viewAllSites: 'View all 7 sites',
      worldTitleSimple: 'Spin Earth and discover 7 extreme worlds on our planet',
      worldTitleScientific: '3D Earth Globe with Real Satellite Imagery',
      orbitalTitlePrefix: '3D Orbital Globe ·',
    },
    explorer: {
      backToGlobe: 'Back to globe',
      changeTerrain: 'Switch terrain:',
      whatYouSee: 'What you are looking at:',
      poisTool: 'Points of interest',
      measureTool: 'Measure span',
      reliefTool: 'Elevation profile',
      compareTool: 'Compare vs Space',
      timelineTool: 'Timeline',
      aiAssistantTool: 'Ask AI',
      sliderLabel: 'Slider',
      toggleLabel: 'Toggle A/B',
      splitControl: 'Split divider:',
      fullComparison: 'Open full scientific matrix',
      similarities: 'KEY SIMILARITIES',
      differences: 'KEY DIFFERENCES',
      research: 'MISSION RESEARCH VALUE',
      techPanels: 'Collapsible technical panels',
      geology: 'Geology',
      soilComp: 'Soil composition',
      envCond: 'Environmental conditions',
      applications: 'Scientific applications',
      extraDiff: 'Differences vs extraterrestrial target',
    },
    comparison: {
      tagSimple: 'EARTH VS. SPACE IN PLAIN LANGUAGE',
      tagScientific: 'MULTI-VARIABLE SCIENTIFIC COMPARISON',
      titleCompare: 'compared against',
      subtitleSimple:
        'Pick any Earth site and drag the split-screen slider to compare landscapes and conditions side by side.',
      subtitleScientific:
        'Switch terrestrial analog or celestial body to dynamically recompute physical metrics, split-screen photography, radar capability indices and 8-variable matrix.',
      earthTerrain: 'EARTH ANALOG SITE',
      spaceTarget: 'CELESTIAL TARGET',
      splitSliderTitle: 'Split-Screen Visual Comparison Slider',
      splitSliderHint: 'Drag the handle or use ← / → keys to wipe between real Earth analog terrain and spacecraft photography.',
      easySummaryTitle: 'PLAIN-LANGUAGE SUMMARY',
      similarCol: 'How they match',
      diffCol: 'What changes in space',
      whyCol: 'Why engineers test here',
      gravityTitle: 'Surface Gravity Comparison',
      thermalTitle: 'Surface Thermal Range Comparison (°C)',
      tableTitle: 'Detailed Scientific Matrix (8 Variables)',
      tableSub: 'Measured ranges, similarity ratings, and engineering notes',
      showTable: 'Expand technical table',
      hideTable: 'Collapse table',
      simulateCta: 'Simulate mission on this pair',
    },
    ai: {
      title: 'Gemini Science Assistant',
      subtitle: 'Explains each analog site and answers questions at basic, intermediate or expert depth.',
      levelBasic: 'Basic',
      levelIntermediate: 'Intermediate',
      levelExpert: 'Expert',
      placeholder: 'Ask about geology, water signatures, minerals or missions here...',
      askBtn: 'Ask',
      explainSiteBtn: 'Explain this site',
      thinking: 'Querying Gemini assistant...',
      rateLimitMsg: 'Rate limit reached. Please wait a few seconds before sending another question.',
      errorBannerTitle: 'Could not retrieve Gemini assistant response',
      presetQ1: 'Why does NASA test here?',
      presetQ2: 'What water or mineral clues exist?',
      presetQ3: 'How does it differ from the real target world?',
    },
    nasa: {
      panelTitle: 'Live NASA Space Telemetry',
      panelSubtitle: 'Real-time ISS orbital tracking, Martian weather and Mars rover camera feeds (with verified local fallback).',
      issTitle: 'Live ISS Orbital Position',
      marsWeatherTitle: 'Martian Surface Weather',
      marsPhotosTitle: 'Latest Mars Rover Photography',
      refreshBtn: 'Refresh feeds',
      liveSource: 'Live NASA / ISS feed',
      fallbackSource: 'Verified local fallback',
      latitude: 'Latitude',
      longitude: 'Longitude',
      altitude: 'Altitude',
      velocity: 'Velocity',
      solLabel: 'Martian Sol',
      roverLabel: 'Rover',
    },
    education: {
      teacherTitle: 'Teacher Mode · Classroom Guides, Quizzes & PDF Reports',
      teacherSubtitle: 'Ready-to-teach field guides per analog site, interactive graded quizzes and downloadable PDF handouts.',
      activitiesTab: 'Activity Guides',
      quizTab: 'Interactive Quiz',
      rankingTab: 'Leaderboard & Badges',
      exportTeacherPdf: 'Export Teacher Guide PDF',
      quizScoreLabel: 'Score achieved',
      checkAnswers: 'Grade Quiz',
      resetQuiz: 'Reset Quiz',
      glossaryTitle: 'Interactive Planetary Glossary',
      glossarySearchPlaceholder: 'Search terms (e.g., regolith, perchlorate, albedo, basalt)...',
      shareTitle: 'Share Mission Results',
      shareSubtitle: 'Copy a direct share URL with your active site/score or download a crisp preview card image.',
      copyLink: 'Copy Link',
      linkCopied: 'Link copied!',
      downloadCard: 'Download PNG Card',
      creditsTitle: 'Scientific Credits & Image Licenses',
      creditsSubtitle: 'Full provenance and open-license attribution for every photograph, mission dataset and elevation source.',
    },
    coop: {
      title: 'Co-op WebSocket',
      roomCode: 'Room:',
      joinBtn: 'Join Room',
      leaveBtn: 'Disconnect',
      connected: 'Online',
      disconnected: 'Offline',
      peersOnline: 'explorers in room',
      vrEnter: 'Enter VR (WebXR)',
      vrExit: 'Exit VR',
      vrUnsupported: 'Immersive WebXR device not detected in this browser (supports WebXR headsets).',
    },
    game: {
      hubSubtitleSimple: 'Pick any 3D scenario and explore by rover, 4x4 truck or on foot',
      hubSubtitleScientific: '9 active 3D terrains with calibrated planetary gravity physics, multi-pass collisions & co-op sync',
      enterTerrain3d: 'Launch 3D Expedition',
      loading3d: 'Initializing physics engine & 3D world...',
      tierMissionsTitle: 'Tiered Missions & Leaderboard',
      tierLevel1: 'Tier 1 · Recon',
      tierLevel2: 'Tier 2 · Sampling',
      tierLevel3: 'Tier 3 · Mastery',
    },
  },
};

export function translateBodyName(id: string, lang: AppLanguage): string {
  const t = TRANSLATIONS[lang].common;
  switch (id) {
    case 'mars':
      return t.mars;
    case 'moon':
      return t.moon;
    default:
      return id;
  }
}
