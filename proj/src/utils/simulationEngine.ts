import type {
  AnalogSite,
  ComparisonVariableRow,
  MissionActivityId,
  MissionEvaluationResult,
  PlanetaryBody,
  TargetBodyId,
} from '../types/space';
import { MISSION_ACTIVITIES } from '../data/planetaryBodies';

/**
 * Converts geographic latitude/longitude (degrees) to 3D Cartesian coordinates on a sphere of radius R.
 * Matches standard Three.js SphereGeometry equirectangular UV mapping.
 */
export function latLngToVector3(latDeg: number, lngDeg: number, radius: number): [number, number, number] {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lngDeg + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return [x, y, z];
}

/**
 * Computes scaled horizontal distance (km) and elevation delta (m) between two points
 * along a terrain panorama using the site's calibrated elevation span.
 */
export function measureTerrainSpan(
  site: AnalogSite,
  pointA: { xPercent: number; yPercent: number },
  pointB: { xPercent: number; yPercent: number },
): {
  horizontalDistanceKm: number;
  elevationDeltaM: number;
  estimatedSlopeDeg: number;
} {
  const dxFrac = Math.abs(pointB.xPercent - pointA.xPercent) / 100;
  const horizontalDistanceKm = Number((dxFrac * site.elevationProfile.totalSpanKm).toFixed(2));

  const samples = site.elevationProfile.samples;
  const sampleElevationAt = (xPct: number): number => {
    if (samples.length === 0) return site.altitudeM;
    const clamped = Math.max(0, Math.min(100, xPct)) / 100;
    const pos = clamped * (samples.length - 1);
    const idx0 = Math.floor(pos);
    const idx1 = Math.min(samples.length - 1, idx0 + 1);
    const t = pos - idx0;
    return samples[idx0].elevationM * (1 - t) + samples[idx1].elevationM * t;
  };

  const elevA = sampleElevationAt(pointA.xPercent);
  const elevB = sampleElevationAt(pointB.xPercent);
  const elevationDeltaM = Math.round(Math.abs(elevB - elevA));

  const horizontalM = Math.max(10, horizontalDistanceKm * 1000);
  const estimatedSlopeDeg = Number(
    ((Math.atan2(elevationDeltaM, horizontalM) * 180) / Math.PI).toFixed(1),
  );

  return { horizontalDistanceKm, elevationDeltaM, estimatedSlopeDeg };
}

/**
 * Builds the 8-variable scientific comparison matrix between an Earth analog site and Mars or the Moon.
 */
export function buildScientificComparison(
  site: AnalogSite,
  target: PlanetaryBody,
): ComparisonVariableRow[] {
  const isMars = target.id === 'mars';
  const tempDiff = Math.abs(site.temperature.meanC - target.meanTempC);

  return [
    {
      variable: 'Temperatura superficial',
      earthValue: site.temperature.display,
      earthConfidence: site.temperature.confidence,
      targetValue: target.temperatureRangeDisplay,
      targetConfidence: 'verificado',
      similarityLevel: tempDiff <= 45 ? 'alta' : tempDiff <= 70 ? 'media' : 'baja',
      scientificNote:
        site.id === 'mcmurdo' && isMars
          ? 'Único sitio con régimen térmico criogénico sostenido cercano a latitudes medias marcianas.'
          : 'Los sitios cálidos replican procesos minerales o morfológicos, pero no el régimen térmico espacial.',
    },
    {
      variable: 'Gravedad superficial',
      earthValue: '9.81 m/s² (1.00 g)',
      earthConfidence: 'verificado',
      targetValue: `${target.gravityMs2} m/s² (${target.gravityEarthRatio})`,
      targetConfidence: 'verificado',
      similarityLevel: 'baja',
      scientificNote:
        'Ningún sitio terrestre replica la gravedad reducida; las pruebas de tracción de rovers requieren ajuste de masa en campo.',
    },
    {
      variable: 'Composición atmosférica',
      earthValue: '78% N₂, 21% O₂, 0.9% Ar, vapor de H₂O',
      earthConfidence: 'verificado',
      targetValue: target.atmosphereSummary,
      targetConfidence: 'verificado',
      similarityLevel: 'baja',
      scientificNote:
        isMars
          ? 'La ausencia de O₂ libre y ozono en Marte altera la oxidación y la estabilidad de compuestos orgánicos.'
          : 'Sin atmósfera densa o en vacío casi absoluto, impidiendo procesos eólicos y convección térmica.',
    },
    {
      variable: 'Presión atmosférica',
      earthValue: `${site.environmentalMetrics.pressureHpa.value} (~${Math.round(
        (parseFloat(site.environmentalMetrics.pressureHpa.value.replace(/[^\d.]/g, '')) || 1013) * 100,
      ).toLocaleString('es-ES')} Pa)`,
      earthConfidence: site.environmentalMetrics.pressureHpa.confidence,
      targetValue: target.pressureDisplay,
      targetConfidence: 'verificado',
      similarityLevel: 'baja',
      scientificNote:
        'La presión terrestre impide reproducir la sublimación al vacío o el vuelo aerodinámico en baja densidad (p. ej. Ingenuity).',
    },
    {
      variable: 'Composición del suelo',
      earthValue: site.soilSummary,
      earthConfidence: site.soilComposition.some((s) => s.confidence === 'verificado')
        ? 'verificado'
        : 'estimado',
      targetValue: target.surfaceComposition,
      targetConfidence: 'verificado',
      similarityLevel: site.radarScores.regolithSimilarity >= 80 ? 'alta' : 'media',
      scientificNote:
        site.id === 'timanfaya' || site.id === 'arizona'
          ? 'Basaltos ricos en plagioclasa, piroxeno y olivino muy próximos al regolito basáltico lunar/marciano.'
          : site.id === 'atacama'
            ? 'Presencia verificada de sulfatos y percloratos naturales altamente relevante para química marciana.'
            : 'Composición útil como análogo sedimentario o mecánico, aunque con minerales terrestres hidratados o cuarcíticos.',
    },
    {
      variable: 'Relieve y geomorfología',
      earthValue: site.keyGeologicalFeature,
      earthConfidence: 'verificado',
      targetValue: target.reliefSummary,
      targetConfidence: 'verificado',
      similarityLevel: site.radarScores.geomorphologyMatch >= 85 ? 'alta' : 'media',
      scientificNote:
        'La ausencia o escasez de cobertura vegetal permite validar cartografía orbital y rutas de superficie con fidelidad geométrica.',
    },
    {
      variable: 'Radiación superficial',
      earthValue: site.environmentalMetrics.radiationIndex.value,
      earthConfidence: site.environmentalMetrics.radiationIndex.confidence,
      targetValue: target.radiationEnvironment,
      targetConfidence: 'verificado',
      similarityLevel: site.radarScores.radiationExposure >= 80 ? 'media' : 'baja',
      scientificNote:
        'Aunque sitios de alta altitud como Atacama presentan UV extremo, la atmósfera y magnetosfera terrestres filtran rayos cósmicos y UV-C.',
    },
    {
      variable: 'Presencia de agua o hielo',
      earthValue: site.environmentalMetrics.waterPresence.value,
      earthConfidence: site.environmentalMetrics.waterPresence.confidence,
      targetValue: target.waterOrIceStatus,
      targetConfidence: 'verificado',
      similarityLevel:
        (site.id === 'atacama' || site.id === 'mcmurdo') && isMars
          ? 'alta'
          : !isMars && (site.id === 'rocascoloradas' || site.id === 'arizona' || site.id === 'timanfaya')
            ? 'baja'
            : 'media',
      scientificNote:
        site.id === 'mcmurdo'
          ? 'El permafrost seco superficial sobre hielo enterrado es uno de los mejores análogos terrestres de Marte.'
          : !isMars && (site.id === 'rocascoloradas' || site.id === 'arizona' || site.id === 'timanfaya')
            ? 'Los entornos terrestres con lluvia estacional o brisa oceánica difieren drásticamente del regolito ecuatorial lunar completamente anhidro.'
            : 'Los ambientes evaporíticos y áridos permiten calibrar detectores de humedad residual y minerales hidratados.',
    },
  ];
}

/**
 * Evaluates a user-configured space mission on a chosen analog site and planetary target.
 * Uses only explicit, deterministic site/body traits without inventing sensor measurements.
 */
export function evaluateMission(
  site: AnalogSite,
  targetBody: TargetBodyId,
  selectedActivities: MissionActivityId[],
): MissionEvaluationResult {
  const activities =
    selectedActivities.length > 0 ? selectedActivities : (['rover_navigation'] as MissionActivityId[]);

  const rawAvg =
    activities.reduce((acc, actId) => acc + (site.missionSuitability[actId] ?? 70), 0) /
    activities.length;

  // Apply realistic target alignment modifier based on geological domain match
  let alignmentBonus = -8;
  if (site.primaryAnalogTarget === 'both') alignmentBonus = 3;
  else if (site.primaryAnalogTarget === targetBody) alignmentBonus = 4;

  const overallScore = Math.max(35, Math.min(98, Math.round(rawAvg + alignmentBonus)));

  const verdictLabel: MissionEvaluationResult['verdictLabel'] =
    overallScore >= 82
      ? 'Altamente adecuado'
      : overallScore >= 65
        ? 'Adecuado con reservas'
        : 'Parcialmente adecuado';

  const activityObjects = MISSION_ACTIVITIES.filter((a) => activities.includes(a.id));

  const recommendedTests: string[] = [];
  if (activities.includes('rover_navigation')) {
    recommendedTests.push(
      `Ensayo de tracción y evasión de obstáculos sobre ${site.terrainType.toLowerCase()} en ${site.name}.`,
    );
  }
  if (activities.includes('rock_analysis')) {
    recommendedTests.push(
      `Espectroscopía de afloramientos (${site.keyGeologicalFeature.toLowerCase()}) para validar librerías minerales.`,
    );
  }
  if (activities.includes('soil_study')) {
    recommendedTests.push(
      `Muestreo y perforación somera para caracterizar ${site.soilComposition[0]?.mineral.toLowerCase() ?? 'el regolito local'}.`,
    );
  }
  if (activities.includes('water_search')) {
    recommendedTests.push(
      site.id === 'mcmurdo'
        ? 'Sondeo GPR y taladrado criogénico en horizontes de permafrost cementado.'
        : 'Detección de minerales hidratados, sales higroscópicas o redes paleofluviales secas.',
    );
  }
  if (activities.includes('geological_survey')) {
    recommendedTests.push(
      'Cartografía geológica de campo combinando interpretación orbital previa con recorrido en superficie.',
    );
  }
  if (activities.includes('sensor_testing')) {
    recommendedTests.push(
      `Calibración de cámaras estéreo, LiDAR y sellos ópticos frente a ${site.environmentalMetrics.windRegime.value.toLowerCase()}.`,
    );
  }
  if (activities.includes('route_evaluation')) {
    recommendedTests.push(
      `Planificación de transectos sobre un desnivel referencial de ${Math.abs(
        Math.max(...site.elevationProfile.samples.map((s) => s.elevationM)) -
          Math.min(...site.elevationProfile.samples.map((s) => s.elevationM)),
      )} m en ${site.elevationProfile.totalSpanKm} km.`,
    );
  }

  const siteAdvantages = [
    site.keySimilarity,
    ...site.scientificApplications.slice(0, 2),
  ];

  const operationalDifficulties = [
    ...site.limitations.slice(0, 2),
    `Condición local a considerar: ${site.environmentalMetrics.windRegime.value}.`,
  ];

  const testableTechnologies = [
    activities.includes('rover_navigation') || activities.includes('route_evaluation')
      ? 'Navegación autónoma (AutoNav), control de deslizamiento y planificación de rutas.'
      : null,
    activities.includes('rock_analysis') || activities.includes('soil_study')
      ? 'Espectrómetros Raman/LIBS, muestreadores rotativos y análisis mineralógico in situ.'
      : null,
    activities.includes('water_search')
      ? 'Radar de penetración terrestre (GPR) e higrómetros de subsuperficie.'
      : null,
    activities.includes('sensor_testing') || activities.includes('geological_survey')
      ? 'Cámaras multiespectrales de mástil, LiDAR y protocolos EVA de geología planetaria.'
      : null,
  ].filter((v): v is string => Boolean(v));

  const targetLabelMap: Record<TargetBodyId, string> = {
    mars: 'Marte',
    moon: 'la Luna',
  };
  const targetName = targetLabelMap[targetBody];
  const hasMatch =
    site.primaryAnalogTarget === targetBody || site.primaryAnalogTarget === 'both';
  const missionPreparationValue = [
    `Permite validar ${activityObjects.map((a) => a.label.toLowerCase()).join(', ')} antes del despliegue hacia ${targetName}.`,
    hasMatch
      ? `${site.name} posee afinidad directa documentada con entornos de ${targetName}.`
      : `Nota crítica: ${site.name} es primordialmente un análogo de ${
          site.primaryAnalogTarget === 'mars' ? 'Marte' : 'la Luna'
        }; para ${targetName} se aprovechan sus aspectos mecánicos o morfológicos, no su entorno químico completo.`,
  ];

  const verdictSummary =
    overallScore >= 82
      ? `${site.name} ofrece condiciones sobresalientes para los objetivos seleccionados rumbo a ${targetName}, combinando ${site.keyGeologicalFeature.toLowerCase()} con alta trazabilidad operativa. Recuerde compensar en el análisis la gravedad terrestre (1 g) y la presión atmosférica local.`
      : overallScore >= 65
        ? `${site.name} es útil para validar varias capacidades clave rumbo a ${targetName}, aunque presenta discrepancias en mineralogía, humedad o régimen térmico que deben acotarse mediante pruebas complementarias.`
        : `${site.name} presenta utilidad parcial para la combinación elegida hacia ${targetName}. Se recomienda utilizarlo únicamente para pruebas mecánicas o geomorfológicas puntuales y contrastar con un análogo más afín.`;

  return {
    siteId: site.id,
    siteName: site.name,
    targetBody,
    selectedActivities: activities,
    overallScore,
    verdictLabel,
    verdictSummary,
    recommendedTests,
    siteAdvantages,
    operationalDifficulties,
    testableTechnologies,
    missionPreparationValue,
  };
}
