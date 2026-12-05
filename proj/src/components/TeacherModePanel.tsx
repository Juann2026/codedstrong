import { useMemo, useState } from 'react';
import { BookOpenCheck, CheckCircle2, FileDown, GraduationCap, HelpCircle, RotateCcw, Trophy } from 'lucide-react';
import { PLANETARY_BODIES } from '../data/planetaryBodies';
import { useI18n } from '../i18n/I18nContext';
import type { AnalogSite, InfoDensity, TargetBodyId, UserProfile } from '../types/space';
import { exportTeacherGuidePdf } from '../utils/pdfReport';
import { getSiteSimilaritiesForTarget, isScientificMode } from '../utils/plainLanguage';
import { RankingBoard } from './RankingBoard';

interface TeacherModePanelProps {
  sites: AnalogSite[];
  selectedSiteId: string;
  targetBodyId: TargetBodyId;
  onSelectSite: (id: string) => void;
  onSelectTargetBody: (id: TargetBodyId) => void;
  infoDensity: InfoDensity;
  profiles: UserProfile[];
  activeProfile: UserProfile;
}

interface QuizQuestion {
  id: string;
  questionEs: string;
  questionEn: string;
  optionsEs: string[];
  optionsEn: string[];
  correctIndex: number;
  explanationEs: string;
  explanationEn: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    questionEs: '¿Por qué el Desierto de Atacama es un análogo clave para Marte?',
    questionEn: 'Why is the Atacama Desert a prime analog for Mars?',
    optionsEs: [
      'Por sus bosques húmedos tropicales',
      'Por su hiperaridez extrema, radiación UV, nitratos y percloratos naturales',
      'Porque tiene gravedad idéntica a 0.38 g',
    ],
    optionsEn: [
      'Because of its tropical rain forests',
      'Due to extreme hyperaridity, UV irradiance, natural nitrates & perchlorate crusts',
      'Because it has 0.38 g surface gravity',
    ],
    correctIndex: 1,
    explanationEs:
      'Atacama combina aridez extrema y sales oxidantes (nitratos/percloratos) que imitan la química superficial marciana.',
    explanationEn:
      'Atacama combines extreme aridity with oxidizing nitrate/perchlorate salts closely matching Martian soil chemistry.',
  },
  {
    id: 'q2',
    questionEs: '¿Qué valor de gravedad superficial experimentan los rovers en la Luna?',
    questionEn: 'What surface gravity do rovers experience on the Moon?',
    optionsEs: ['1.62 m/s² (~1/6 de la Tierra)', '3.72 m/s² (~38% de la Tierra)', '9.81 m/s²'],
    optionsEn: ['1.62 m/s² (~1/6 Earth)', '3.72 m/s² (~38% Earth)', '9.81 m/s²'],
    correctIndex: 0,
    explanationEs: 'La Luna tiene 1.622 m/s², lo que reduce 6 veces la fuerza normal de las ruedas sobre el regolito.',
    explanationEn: 'Lunar gravity is 1.622 m/s², reducing wheel normal force and traction sixfold.',
  },
  {
    id: 'q3',
    questionEs: '¿Qué sitio análogo terrestre reproduce el permafrost y las salmueras frías que se buscan en Marte?',
    questionEn: 'Which Earth analog mimics the permafrost and cold brines sought on Mars?',
    optionsEs: ['Valles Secos de McMurdo (Antártida)', 'Timanfaya (Lanzarote)', 'Wadi Rum (Jordania)'],
    optionsEn: ['McMurdo Dry Valleys (Antarctica)', 'Timanfaya (Lanzarote)', 'Wadi Rum (Jordan)'],
    correctIndex: 0,
    explanationEs:
      'McMurdo combina glaciares fríos, permafrost y salmueras hiper-salinas líquidas bajo cero como el Estanque Don Juan.',
    explanationEn:
      'McMurdo pairs cold polar glaciers, permafrost and sub-zero liquid brines such as Don Juan Pond.',
  },
  {
    id: 'q4',
    questionEs: '¿Qué fenómeno geológico muestra Rocas Coloradas (Patagonia) igual que el cráter Jezero en Marte?',
    questionEn: 'What geological feature links Patagonia’s Rocas Coloradas with Mars Jezero Crater?',
    optionsEs: [
      'Glaciares de nitrógeno sólido',
      'Paleocauces de relieve invertido y arcilitas ricas en óxidos de hierro',
      'Volcanes de azufre líquido',
    ],
    optionsEn: [
      'Solid nitrogen glaciers',
      'Inverted-relief paleochannels and oxidized iron-rich mudstones',
      'Liquid sulfur geysers',
    ],
    correctIndex: 1,
    explanationEs:
      'Cuando antiguos cauces de grava se endurecen más que el barro alrededor, terminan sobresaliendo como crestas invertidas.',
    explanationEn:
      'Cemented ancient riverbeds resist erosion better than surrounding clays, leaving raised inverted ridges.',
  },
  {
    id: 'q5',
    questionEs: '¿Por qué la NASA usa los cráteres y cenizas nocturnas de Arizona para Artemis?',
    questionEn: 'Why does NASA train Artemis astronauts at night in Arizona’s volcanic field?',
    optionsEs: [
      'Para ensayar iluminación de ángulo bajo del polo sur lunar sobre basalto suelto',
      'Para estudiar lagos de metano líquido',
      'Porque no existen rocas volcánicas en Arizona',
    ],
    optionsEn: [
      'To rehearse low-angle polar lunar lighting over loose basaltic tephra & craters',
      'To sample liquid methane lakes',
      'Because Arizona lacks volcanic deposits',
    ],
    correctIndex: 0,
    explanationEs:
      'Con focos rasantes nocturnos, la tefra oscura de Arizona imita las sombras largas y cráteres del polo sur lunar.',
    explanationEn:
      'Under low-angle night floodlights, Arizona’s dark tephra simulates the harsh shadows of the lunar south pole.',
  },
  {
    id: 'q6',
    questionEs: '¿Qué presión atmosférica media tiene la superficie de Marte comparada con la Tierra?',
    questionEn: 'How does the mean surface atmospheric pressure of Mars compare with Earth?',
    optionsEs: [
      'Aproximadamente 0.6% de la terrestre (~600 Pa)',
      'Aproximadamente 50% de la terrestre',
      'Igual que la Tierra',
    ],
    optionsEn: [
      'About 0.6% of Earth’s (~600 Pa)',
      'About 50% of Earth’s',
      'The same as Earth',
    ],
    correctIndex: 0,
    explanationEs:
      'La atmósfera marciana es muy delgada (~600 Pa frente a ~101 325 Pa), lo que dificulta el vuelo y no protege de la radiación.',
    explanationEn:
      'Mars’ atmosphere is very thin (~600 Pa versus ~101,325 Pa), which makes flight hard and offers little radiation shielding.',
  },
];

export function TeacherModePanel({
  sites,
  selectedSiteId,
  targetBodyId,
  onSelectSite,
  onSelectTargetBody,
  infoDensity,
  profiles,
  activeProfile,
}: TeacherModePanelProps) {
  const { language, t } = useI18n();
  const en = language === 'en';
  const scientific = isScientificMode(infoDensity);

  const [tab, setTab] = useState<'guides' | 'quiz' | 'ranking'>('guides');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [graded, setGraded] = useState(false);
  const [exporting, setExporting] = useState(false);

  const site = sites.find((s) => s.id === selectedSiteId) || sites[0];
  const targetBody = PLANETARY_BODIES[targetBodyId] || PLANETARY_BODIES.mars;

  const score = useMemo(() => {
    return QUIZ_QUESTIONS.reduce((acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc), 0);
  }, [answers]);

  if (!site) return null;

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await exportTeacherGuidePdf({
        site,
        targetBody,
        quizScore: graded ? score : undefined,
        totalQuestions: graded ? QUIZ_QUESTIONS.length : undefined,
        lang: language,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0D1119]/95 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-sky-400">
            <GraduationCap className="h-3.5 w-3.5" />
            STEM & CLASSROOM LAB
          </span>
          <h2 className="mt-1 text-2xl font-extrabold text-white">{t.education.teacherTitle}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">{t.education.teacherSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          disabled={exporting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-rose-600 disabled:opacity-50"
        >
          <FileDown className="h-4 w-4" />
          {exporting ? (en ? 'Generating PDF...' : 'Generando PDF...') : t.education.exportTeacherPdf}
        </button>
      </div>

      {/* Tabs + Site/Body Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#070A11] p-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'guides', label: t.education.activitiesTab, Icon: BookOpenCheck },
              { id: 'quiz', label: t.education.quizTab, Icon: HelpCircle },
              { id: 'ranking', label: t.education.rankingTab, Icon: Trophy },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === id
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label={t.comparison.earthTerrain}
            value={site.id}
            onChange={(e) => onSelectSite(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-100"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <span className="text-slate-500">vs</span>
          <select
            aria-label={t.comparison.spaceTarget}
            value={targetBody.id}
            onChange={(e) => onSelectTargetBody(e.target.value as TargetBodyId)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-100"
          >
            {(Object.keys(PLANETARY_BODIES) as TargetBodyId[]).map((bodyId) => (
              <option key={bodyId} value={bodyId}>
                {PLANETARY_BODIES[bodyId].name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {tab === 'guides' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1119]/90 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              {en ? 'Step 1 · Visual Inquiry (10 min)' : 'Paso 1 · Indagación Visual (10 min)'}
            </p>
            <h3 className="mt-1 text-base font-bold text-white">
              {en ? `Compare ${site.name} vs ${targetBody.name}` : `Comparar ${site.name} y ${targetBody.name}`}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {en
                ? `Have students use the Split-Screen Slider in Terrain Explorer and record 2 shared surface features (${getSiteSimilaritiesForTarget(site, targetBody.id, 'en')[0]}).`
                : `Pide al grupo usar el Deslizador en Pantalla Dividida y anotar 2 rasgos compartidos (${getSiteSimilaritiesForTarget(site, targetBody.id, 'es')[0]}).`}
            </p>
            {scientific && (
              <p className="mt-3 rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 text-[11px] text-slate-400">
                {site.soilSummary}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D1119]/90 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              {en ? 'Step 2 · 3D Rover Lab (15 min)' : 'Paso 2 · Laboratorio Rover 3D (15 min)'}
            </p>
            <h3 className="mt-1 text-base font-bold text-white">
              {en ? 'Gravity & Slope Field Experiment' : 'Experimento de Gravedad y Pendientes'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {en
                ? `Students drive in 3D Game Mode at ${site.name} and compare wheel slip or braking distance against ${targetBody.gravityEarthRatio}.`
                : `En Modo Juego 3D sobre ${site.name}, el alumnado observa el frenado en pendiente y lo contrasta con ${targetBody.gravityEarthRatio}.`}
            </p>
            <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 font-mono text-[11px] text-sky-300">
              g = {targetBody.gravityMs2} m/s² | P = {targetBody.pressureDisplay}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0D1119]/90 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              {en ? 'Step 3 · Synthesis & Rubric (10 min)' : 'Paso 3 · Síntesis y Evaluación (10 min)'}
            </p>
            <h3 className="mt-1 text-base font-bold text-white">
              {en ? 'Deliverable & Critical Thinking' : 'Entregable y Pensamiento Crítico'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {en
                ? `Teams answer the Interactive Quiz or export a Scientific PDF Report stating key analog limitations (${site.limitations[0]}).`
                : `Cada equipo resuelve el Cuestionario Interactivo o exporta un Informe PDF señalando limitaciones reales (${site.limitations[0]}).`}
            </p>
          </div>
        </div>
      )}

      {tab === 'quiz' && (
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#0D1119]/95 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white">{t.education.quizTab}</h3>
              <p className="text-xs text-slate-400">
                {en
                  ? 'Self-grading formative assessment included when you export the Teacher Guide PDF.'
                  : 'Evaluación formativa autocorregible; su puntaje se incluye al exportar la Guía Docente en PDF.'}
              </p>
            </div>
            {graded && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-sm font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {t.education.quizScoreLabel}: {score} / {QUIZ_QUESTIONS.length}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {QUIZ_QUESTIONS.map((q, qIdx) => {
              const selected = answers[q.id];
              const options = en ? q.optionsEn : q.optionsEs;
              return (
                <div key={q.id} className="rounded-xl border border-slate-800 bg-[#070A11] p-4">
                  <p className="text-sm font-semibold text-white">
                    {qIdx + 1}. {en ? q.questionEn : q.questionEs}
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {options.map((opt, optIdx) => {
                      const isPicked = selected === optIdx;
                      const isRight = graded && optIdx === q.correctIndex;
                      const isWrong = graded && isPicked && optIdx !== q.correctIndex;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            if (graded) return;
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                          }}
                          className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                            isRight
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-100'
                              : isWrong
                                ? 'border-rose-500 bg-rose-500/20 text-rose-100'
                                : isPicked
                                  ? 'border-sky-500 bg-sky-500/20 text-sky-100'
                                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {graded && (
                    <p className="mt-2.5 text-xs text-sky-300">
                      {en ? q.explanationEn : q.explanationEs}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setGraded(true)}
              className="rounded-xl bg-[#38BDF8] px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-sky-300"
            >
              {t.education.checkAnswers}
            </button>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setGraded(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.education.resetQuiz}
            </button>
          </div>
        </div>
      )}

      {tab === 'ranking' && <RankingBoard profiles={profiles} activeProfile={activeProfile} />}
    </section>
  );
}
