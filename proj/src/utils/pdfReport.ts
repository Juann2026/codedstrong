import { jsPDF } from 'jspdf';
import type { AnalogSite, MissionEvaluationResult, PlanetaryBody, PlanetaryFeature } from '../types/space';
import { buildScientificComparison } from './simulationEngine';
import { getSiteSimilaritiesForTarget } from './plainLanguage';
import type { AppLanguage } from '../i18n/translations';

/**
 * Sanitizes Unicode characters unsupported by built-in PDF Helvetica (WinAnsi encoding)
 * so chemical formulas, coordinate primes, dashes, and scientific notation never render garbled.
 */
export function sanitizePdfText(input: string): string {
  const supMap: Record<string, string> = {
    '\u2070': '0',
    '\u00B9': '1',
    '\u00B2': '2',
    '\u00B3': '3',
    '\u2074': '4',
    '\u2075': '5',
    '\u2076': '6',
    '\u2077': '7',
    '\u2078': '8',
    '\u2079': '9',
    '\u207B': '-',
  };

  return input
    .replace(/[\u2070\u00B9\u00B2\u00B3\u2074-\u2079\u207B]+/g, (seq) => {
      const mapped = [...seq].map((ch) => supMap[ch] ?? ch).join('');
      return `^${mapped}`;
    })
    .replace(/\u2080/g, '0')
    .replace(/\u2081/g, '1')
    .replace(/\u2082/g, '2')
    .replace(/\u2083/g, '3')
    .replace(/\u2084/g, '4')
    .replace(/\u2212/g, '-')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '-')
    .replace(/\u2032/g, "'")
    .replace(/\u2033/g, '"')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2194/g, '<->')
    .replace(/\u2022/g, '-')
    .replace(/·/g, '|');
}

async function loadImageAsDataUrl(
  url: string,
  format: 'jpeg' | 'png' = 'jpeg',
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = url;
    });

    const maxW = 1000;
    const scale = Math.min(1, maxW / (img.naturalWidth || 1000));
    const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 450) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    return {
      dataUrl: format === 'png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88),
      width: w,
      height: h,
    };
  } catch {
    return null;
  }
}

export function computeAspectFitBox(
  naturalW: number,
  naturalH: number,
  maxBoxW: number,
  maxBoxH: number,
): { w: number; h: number; offsetX: number; offsetY: number } {
  const safeW = Math.max(1, naturalW);
  const safeH = Math.max(1, naturalH);
  const ratio = Math.min(maxBoxW / safeW, maxBoxH / safeH);
  const w = Number((safeW * ratio).toFixed(2));
  const h = Number((safeH * ratio).toFixed(2));
  return {
    w,
    h,
    offsetX: Number(((maxBoxW - w) / 2).toFixed(2)),
    offsetY: Number(((maxBoxH - h) / 2).toFixed(2)),
  };
}

export async function exportMissionReportPdf(params: {
  site: AnalogSite;
  targetBody: PlanetaryBody;
  targetFeature?: PlanetaryFeature;
  evaluation: MissionEvaluationResult;
  explorerName?: string;
}): Promise<void> {
  const { site, targetBody, evaluation, explorerName } = params;
  const targetPhoto = params.targetFeature || targetBody.features[0];
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const drawFooter = () => {
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        sanitizePdfText(
          `Generado localmente por CODEDSTRONG - Earth to Mars & Moon Simulator | ${new Date().toLocaleDateString('es-ES')} | Pag. ${i}/${pageCount}`,
        ),
        margin,
        pageHeight - 8,
      );
    }
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  // Embedded photographs & official logo preserving true aspect ratio
  const sitePhoto = site.images[0];
  const [logoImgData, siteImgData, targetImgData] = await Promise.all([
    loadImageAsDataUrl('/assets/branding/codedstrong-logo.png', 'png'),
    sitePhoto ? loadImageAsDataUrl(sitePhoto.url) : Promise.resolve(null),
    targetPhoto ? loadImageAsDataUrl(targetPhoto.imageUrl) : Promise.resolve(null),
  ]);

  // Header band with official CODEDSTRONG logo
  doc.setFillColor(10, 14, 23);
  doc.rect(0, 0, pageWidth, 30, 'F');
  const textX = logoImgData ? margin + 23 : margin;
  if (logoImgData) {
    const fitLogo = computeAspectFitBox(logoImgData.width, logoImgData.height, 20, 20);
    doc.addImage(logoImgData.dataUrl, 'PNG', margin + fitLogo.offsetX, 5 + fitLogo.offsetY, fitLogo.w, fitLogo.h);
  }
  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    sanitizePdfText(
      `CODEDSTRONG - EARTH TO MARS & MOON SIMULATOR${explorerName ? ` | Explorador: ${explorerName}` : ''}`,
    ),
    textX,
    10.5,
  );
  doc.setTextColor(248, 250, 252);
  doc.setFontSize(14);
  doc.text(sanitizePdfText(`Informe Cientifico de Terreno Analogo: ${site.name}`), textX, 18.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(148, 163, 184);
  doc.text(
    sanitizePdfText(
      `Ubicacion: ${site.location}, ${site.country}  |  Coordenadas: ${site.coordinates.display}  |  Destino: ${targetBody.name}`,
    ),
    textX,
    24.5,
  );

  y = 37;

  if (siteImgData || targetImgData) {
    const imgBoxW = (contentWidth - 6) / 2;
    const imgBoxH = 44;

    if (siteImgData) {
      doc.setFillColor(7, 9, 14);
      doc.rect(margin, y, imgBoxW, imgBoxH, 'F');
      const fit = computeAspectFitBox(siteImgData.width, siteImgData.height, imgBoxW, imgBoxH);
      doc.addImage(siteImgData.dataUrl, 'JPEG', margin + fit.offsetX, y + fit.offsetY, fit.w, fit.h);
      doc.setFontSize(7.3);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(`${sitePhoto.title} (${sitePhoto.credit})`), margin, y + imgBoxH + 4, {
        maxWidth: imgBoxW,
      });
    }

    if (targetImgData) {
      const rx = margin + imgBoxW + 6;
      doc.setFillColor(7, 9, 14);
      doc.rect(rx, y, imgBoxW, imgBoxH, 'F');
      const fit = computeAspectFitBox(targetImgData.width, targetImgData.height, imgBoxW, imgBoxH);
      doc.addImage(targetImgData.dataUrl, 'JPEG', rx + fit.offsetX, y + fit.offsetY, fit.w, fit.h);
      doc.setFontSize(7.3);
      doc.setTextColor(71, 85, 105);
      doc.text(sanitizePdfText(`${targetPhoto.name} (${targetPhoto.missionSource})`), rx, y + imgBoxH + 4, {
        maxWidth: imgBoxW,
      });
    }
    y += imgBoxH + 14;
  }

  const addSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(title), margin, y);
    y += 1.5;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  const addParagraph = (text: string, fontSize = 9.5) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(51, 65, 85);
    const clean = sanitizePdfText(text);
    const lines = doc.splitTextToSize(clean, contentWidth);
    ensureSpace(lines.length * 4.5 + 3);
    doc.text(lines, margin, y);
    y += lines.length * 4.3 + 3;
  };

  addSectionTitle('1. Sintesis Geologica y Ambiental');
  addParagraph(
    `Tipo de terreno: ${site.terrainType} | Altitud referencial: ${site.altitudeM} m | Temperatura: ${site.temperature.display} (${site.temperature.confidence.toUpperCase()}).`,
  );
  addParagraph(site.geologySummary);
  addParagraph(`Composicion del suelo: ${site.soilSummary}`);

  addSectionTitle(`2. Comparacion Cientifica: ${site.name} vs. ${targetBody.name}`);
  const rows = buildScientificComparison(site, targetBody);
  for (const row of rows) {
    const earthLines = doc.splitTextToSize(
      sanitizePdfText(`Tierra (${row.earthConfidence}): ${row.earthValue}`),
      contentWidth - 4,
    );
    const targetLines = doc.splitTextToSize(
      sanitizePdfText(`${targetBody.name} (${row.targetConfidence}): ${row.targetValue}`),
      contentWidth - 4,
    );
    const blockH = 7.5 + earthLines.length * 4 + targetLines.length * 4;
    ensureSpace(blockH + 3);

    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y - 3.5, contentWidth, blockH, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(`${row.variable} - Similitud ${row.similarityLevel.toUpperCase()}`), margin + 2, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(earthLines, margin + 2, y);
    y += earthLines.length * 3.9;
    doc.text(targetLines, margin + 2, y);
    y += targetLines.length * 3.9 + 3;
  }

  addSectionTitle('3. Similitudes y Limitaciones de la Comparacion');
  const sims = getSiteSimilaritiesForTarget(site, targetBody.id, 'es');
  for (const sim of sims) {
    addParagraph(`- Similitud: ${sim}`, 9);
  }
  for (const lim of site.limitations) {
    addParagraph(`- Limitacion: ${lim}`, 9);
  }

  addSectionTitle('4. Aplicaciones y Veredicto del Simulador de Mision');
  addParagraph(
    `Evaluacion operativa (indice heuristico): ${evaluation.verdictLabel} (${evaluation.overallScore}/100).`,
    9.5,
  );
  addParagraph(evaluation.verdictSummary, 9);
  for (const testItem of evaluation.recommendedTests) {
    addParagraph(`- Prueba recomendada: ${testItem}`, 9);
  }

  addSectionTitle('5. Fuentes y Trazabilidad Documental');
  addParagraph(
    `Temperatura: ${site.temperature.source}. Precipitacion: ${site.environmentalMetrics.precipitationMmYear.source}. Perfil topografico (${site.elevationProfile.dataConfidence}): ${site.elevationProfile.sourceNote}.`,
    8.5,
  );
  addParagraph(
    `Fotografia terrestre: ${sitePhoto?.credit || 'Archivo local'}. Referencia planetaria (${targetPhoto.name}): ${targetPhoto.missionSource} (${targetPhoto.credit}).`,
    8.5,
  );

  drawFooter();
  doc.save(`CODEDSTRONG_Informe_${site.id}_${targetBody.id}.pdf`);
}

export async function exportTeacherGuidePdf(params: {
  site: AnalogSite;
  targetBody: PlanetaryBody;
  quizScore?: number;
  totalQuestions?: number;
  lang?: AppLanguage;
}): Promise<void> {
  const { site, targetBody, quizScore, totalQuestions, lang = 'es' } = params;
  const en = lang === 'en';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const logoImgData = await loadImageAsDataUrl('/assets/branding/codedstrong-logo.png', 'png');
  doc.setFillColor(10, 14, 23);
  doc.rect(0, 0, pageWidth, 28, 'F');
  const textX = logoImgData ? margin + 22 : margin;
  if (logoImgData) {
    const fitLogo = computeAspectFitBox(logoImgData.width, logoImgData.height, 18, 18);
    doc.addImage(logoImgData.dataUrl, 'PNG', margin + fitLogo.offsetX, 5 + fitLogo.offsetY, fitLogo.w, fitLogo.h);
  }
  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    sanitizePdfText(`CODEDSTRONG | ${en ? 'TEACHER FIELD GUIDE' : 'GUIA DOCENTE DE AULA'}`),
    textX,
    10.5,
  );
  doc.setTextColor(248, 250, 252);
  doc.setFontSize(13.5);
  doc.text(
    sanitizePdfText(`${site.name} <-> ${targetBody.name}`),
    textX,
    18.5,
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    sanitizePdfText(`${site.location}, ${site.country} | ${site.coordinates.display}`),
    textX,
    24,
  );

  y = 36;
  const addHeading = (txt: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(txt), margin, y);
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };
  const addBody = (txt: string, size = 9.5) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(sanitizePdfText(txt), contentWidth);
    doc.text(lines, margin, y);
    y += lines.length * 4.3 + 3;
  };

  addHeading(en ? '1. Learning Objectives & Analogy Summary' : '1. Objetivos de Aprendizaje y Resumen del Analogo');
  addBody(site.geologySummary);
  addBody(`${en ? 'Key soil composition' : 'Composicion clave del suelo'}: ${site.soilSummary}`);

  addHeading(en ? '2. Guided Classroom & 3D Lab Activities' : '2. Actividades Guiadas de Aula y Laboratorio 3D');
  const activities = en
    ? [
        `Activity A (Simple Comparison): Inspect the Split-Screen Slider comparing ${site.name} with ${targetBody.name} and list 2 surface similarities and 2 hazards.`,
        `Activity B (3D Physics Observation): Enter 3D Game Mode at ${site.name} and measure how slope angle and loose grains affect rover braking.`,
        `Activity C (Environmental Audit): Record surface temperature (${site.temperature.display}) and compare gravity (${targetBody.gravityEarthRatio}) against Earth (9.81 m/s^2).`,
      ]
    : [
        `Actividad A (Comparacion Visual): Usa el deslizador en pantalla dividida entre ${site.name} y ${targetBody.name} para anotar 2 similitudes y 2 riesgos.`,
        `Actividad B (Laboratorio 3D): Ingresa al Modo Juego 3D en ${site.name} y registra como influyen la pendiente y el tipo de suelo en el frenado del vehiculo.`,
        `Actividad C (Auditoría Ambiental): Anota la temperatura local (${site.temperature.display}) y compara la gravedad de ${targetBody.name} (${targetBody.gravityEarthRatio}) con la Tierra (9.81 m/s^2).`,
      ];
  for (const act of activities) addBody(`- ${act}`, 9);

  addHeading(en ? '3. Analog Similarities to Discuss in Class' : '3. Similitudes Clave para Debatir en Clase');
  for (const sim of getSiteSimilaritiesForTarget(site, targetBody.id, lang)) {
    addBody(`- ${sim}`, 9);
  }

  addHeading(en ? '4. Evaluation Rubric & Quiz Record' : '4. Rubrica Rapida y Registro de Cuestionario');
  if (typeof quizScore === 'number' && typeof totalQuestions === 'number' && totalQuestions > 0) {
    addBody(
      en
        ? `Student/Class Quiz Score recorded: ${quizScore}/${totalQuestions} (${Math.round((quizScore / totalQuestions) * 100)}%).`
        : `Puntaje registrado en el cuestionario interactivo: ${quizScore}/${totalQuestions} (${Math.round((quizScore / totalQuestions) * 100)}%).`,
      9.5,
    );
  }
  addBody(
    en
      ? 'Rubric: [Beginner] Identifies desert/volcanic/polar analog trait | [Proficient] Connects soil composition with rover limits | [Advanced] Evaluates limitations of the Earth analog vs space target.'
      : 'Rubrica: [Inicial] Identifica el rasgo fisico principal | [Competente] Conecta mineralogia/pendiente con desafios del rover | [Avanzado] Argumenta limitaciones del analogo frente al entorno espacial.',
    9,
  );

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    sanitizePdfText(`CODEDSTRONG Teacher Export | ${new Date().toLocaleDateString(en ? 'en-US' : 'es-ES')}`),
    margin,
    doc.internal.pageSize.getHeight() - 8,
  );
  doc.save(`CODEDSTRONG_TeacherGuide_${site.id}_${targetBody.id}.pdf`);
}
