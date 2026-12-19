import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ALL_DISCIPLINES,
  INITIAL_EDITAL_TOPICS,
  getEditalTopicsForCareer,
} from '../data/editalVerticalizado';
import { getInitialMateriasForCareer } from '../data/careerCatalogs';
import {
  DEFAULT_CAREER_ID,
  DEFAULT_DRIVE_REFERENCE_URL,
  buildWeightedCronogramaForCareer,
  getCareerConfig,
  resolveCareerIdFromCargo,
} from '../data/careersConfig';
import { INITIAL_MATERIAS_CATALOG } from '../data/materiasEdital';
import {
  DEFAULT_EXECUTION_RULES,
  DEFAULT_WEEKLY_CRONOGRAMA_ROWS,
  getMondayWeekKey,
} from '../data/weeklyCronograma';
import {
  CareerId,
  ChatMessage,
  DidacticGuideData,
  Discipline,
  EditalTopic,
  ErrorNotebookEntry,
  ExecutionRuleRow,
  MateriaSubject,
  MateriaSubtopic,
  OperacaoProgressState,
  PomodoroCompletionAlert,
  PomodoroPhase,
  QuestionItem,
  QuestionLetter,
  ReferenceSourceItem,
  ReviewScheduleItem,
  SimuladoAttempt,
  StudyStage,
  ThemeMode,
  UserProfile,
  UserStats,
  WeeklyCronogramaRow,
  WeeklyCronogramaState,
  WeeklySkillProgress,
  WeeklyStudyBlock,
} from '../types/pcmg';
import { playPomodoroAlarmSound, playTacticalAlertSound } from '../utils/sound';

const STORAGE_KEYS = {
  theme: 'estudo_pcmg_theme',
  profile: 'estudo_pcmg_profile_v1',
  stats: 'estudo_pcmg_stats_v1',
  weeklySkills: 'estudo_pcmg_weekly_skills_v1',
  errors: 'estudo_pcmg_errors_v1',
  reviews: 'estudo_pcmg_reviews_v1',
  schedule: 'estudo_pcmg_schedule_v1',
  weeklyCronograma: 'estudo_pcmg_weekly_cronograma_v1',
  edital: 'estudo_pcmg_edital_v1',
  materias: 'estudo_pcmg_materias_v1',
  materiasByCareer: 'tutor_fox_materias_by_career_v1',
  referenceSources: 'tutor_fox_reference_sources_v1',
  didacticGuides: 'tutor_fox_didactic_guides_v1',
  timerState: 'estudo_pcmg_timer_v1',
  chat: 'estudo_pcmg_chat_v1',
  stage: 'estudo_pcmg_stage_v1',
  sound: 'estudo_pcmg_sound_v1',
  autoTabTime: 'tutor_fox_auto_tab_time_v1',
  simulados: 'estudo_pcmg_simulados_v1',
  customQuestions: 'estudo_pcmg_custom_questions_v1',
  operacao: 'estudo_pcmg_operacao_v1',
};

const FOCUS_SECONDS = 25 * 60;
const SHORT_BREAK_SECONDS = 5 * 60;

function createInitialReferenceSources(): ReferenceSourceItem[] {
  const now = new Date().toISOString();
  const base = (
    id: string,
    title: string,
    kind: ReferenceSourceItem['kind'],
    extractedText: string,
    extractedQuestionCount: number,
    statusNote: string,
    extra: Partial<ReferenceSourceItem> = {}
  ): ReferenceSourceItem => ({
    id,
    title,
    kind,
    extractedText,
    active: true,
    extractedQuestionCount,
    statusNote,
    addedAt: now,
    updatedAt: now,
    ...extra,
  });

  return [
    base(
      'src-drive-default',
      'Drive Oficial de Materiais & Referências',
      'drive_folder',
      'Pasta Google Drive principal pré-carregada com materiais de apoio, apostilas, editais e resumos estratégicos para os concursos PCMG, PMMG e CBMMG.',
      0,
      'Fonte principal pré-carregada. Sincronize para buscar arquivos públicos ou anexe PDFs diretamente.',
      { url: DEFAULT_DRIVE_REFERENCE_URL, isDefault: true }
    ),
    base(
      'src-pmmg-caveira-1a7',
      'Projeto Caveira — Simulados 1 a 7 Comentados (PMMG)',
      'pdf',
      'Sete simulados completos pós-edital para Soldado PMMG com comentários de professores cobrindo Língua Portuguesa, Literatura (Vidas Secas e Campo Geral), Inglês, CF/88, LINDB, DUDH, CADH e RLM/Estatística.',
      338,
      '338 questões comentadas e 7 simulados prontos carregados no banco da plataforma.',
      {
        fileName: 'Simulados 1–7 Comentados — Projeto Caveira.pdf',
        url: '/assets/aistudio/_Comentado__1__Simulado_PMMG__P_s-edital__-_Projeto_Caveira_7c0b340f.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-apostila-2023',
      'Apostila de Exercícios CFSd 2023 (39 tópicos)',
      'pdf',
      'Apostila temática completa de exercícios com gabaritos verificados em Língua Portuguesa, Literatura, Inglês, Direito Constitucional, LINDB, DUDH, CADH e RLM/Estatística.',
      1007,
      '1.007 questões extraídas e 4 cadernos temáticos prontos (LINDB, DUDH, CADH e Constitucional).',
      {
        fileName: 'APOSTILA_DE_EXERCICIOS_CFSD_2023.pdf',
        url: '/assets/aistudio/APOSTILA_DE_EXERCICIOS_CFSD_2023_acimadetudobrasil_unlocked__1__42e3449c.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-monster-2024',
      'Simulado Completo PMMG 2024 (Monster Concursos)',
      'pdf',
      'Simulado completo pós-edital de Soldado PMMG com 50 questões e gabarito oficial verificado.',
      50,
      '50 questões e simulado pronto carregados no banco.',
      {
        fileName: 'pmmg_2__1__c3474f49.pdf',
        url: '/assets/aistudio/pmmg_2__1__c3474f49.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-oficial-2022',
      'Prova Oficial PMMG CFSd/2022 (Q1–Q20 verificadas)',
      'pdf',
      'Prova oficial de Soldado PMMG CFSd/2022 — extraídas exclusivamente as 20 questões com gabarito destacado em vermelho no PDF oficial.',
      20,
      '20 questões oficiais verificadas e simulado pronto carregados.',
      {
        fileName: '16082021170526179_83a0b91c.pdf',
        url: '/assets/aistudio/16082021170526179_83a0b91c.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-edital-2022',
      'Edital DRH/CRS nº 11/2022 — Anexo B (Programa PMMG)',
      'pdf',
      'Programa oficial de matérias (Anexo B, pp. 57–59): Língua Portuguesa (1.1–1.27), Literatura (Memórias Póstumas de Brás Cubas e Triste Fim de Policarpo Quaresma), Inglês, Noções de Direito (CF/88, LINDB, DUDH, CADH) e RLM (5.1–5.10).',
      0,
      'Estrutura oficial aplicada ao Edital Verticalizado de PMMG Soldado.',
      {
        fileName: '30122022182137440_7ff9f471.pdf',
        url: '/assets/aistudio/30122022182137440_7ff9f471.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-minis-diretriz',
      'Mini Simulados Diretriz (Inglês, DUDH e LP Morfologia)',
      'pdf',
      'Três mini simulados comentados com gabarito verificado: Mini 01 (Inglês), Mini 02 (DUDH) e Mini 03 (Língua Portuguesa — Morfologia).',
      14,
      '14 questões comentadas e 3 mini simulados prontos.',
      {
        fileName: 'Mini_01_02_03_Diretriz.pdf',
        url: '/assets/aistudio/Mini_01_-_Ingl_s_e4b6ac2e.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-cadernos-oba',
      'Cadernos OBA (Vidas Secas, Campo Geral, DUDH, CADH e Direito)',
      'pdf',
      'Cadernos de questões de múltipla escolha para Soldado PMMG: Vidas Secas (46Q), Campo Geral (25Q), CADH (9Q), DUDH (8Q), Adjunto Adnominal x Complemento Nominal (8Q) e Noções de Direito (60Q).',
      156,
      '156 questões extraídas + 2 cadernos temáticos prontos (Vidas Secas e Campo Geral).',
      {
        fileName: 'CADERNOS_OBA_PMMG.pdf',
        url: '/assets/aistudio/CADERNO_VIDAS_SECAS_OBA_45ed43a1.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-rlm-acertando',
      'RLM Acertando a Prova 2024 (#3, #4, #5, #6 e #8)',
      'pdf',
      'Série de simulados focados em Raciocínio Lógico-Matemático para PMMG (cadernos #3, #4, #5, #6 e #8 com gabarito verificado).',
      46,
      '46 questões e 5 mini simulados de RLM prontos.',
      {
        fileName: 'Simulados_RLM_Acertando_a_Prova_2024.pdf',
        url: '/assets/aistudio/3_simulado_2024___acertando_a_prova__e6dc287c.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-lindb-mapa',
      'LINDB Comentada + Mapa Mental (Arts. 1º a 30)',
      'pdf',
      'Decreto-Lei nº 4.657/1942 atualizado pela Lei 12.376/2010 e Lei 13.655/2018: vigência (45d/3m), ab-rogação x derrogação, obrigatoriedade, analogia/costumes/princípios gerais, fins sociais e segurança jurídica.',
      0,
      'Síntese integrada à matéria LINDB e ao conhecimento do Tutor Fox.',
      {
        fileName: 'LIND_COMPLETA_PMMG.pdf / bg1_093ece3e.png',
        url: '/assets/aistudio/bg1_093ece3e.png',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-av-psico',
      'Guia de Avaliação Psicológica PMMG',
      'pdf',
      'Orientações sobre a etapa eliminatória de Avaliação Psicológica dos concursos PMMG: avaliação de personalidade, inteligência, atenção e controle emocional compatíveis com o serviço policial.',
      0,
      'Resumo integrado à aba Matérias e ao Tutor Fox.',
      {
        fileName: 'AV__PSICOTENICO_PMMG.pdf',
        url: '/assets/aistudio/AV__PSICOTENICO_6f651d1a.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-cfo2025-fotos',
      'Questões CFO/2025 (Registros Fotográficos)',
      'link',
      'Conjunto de 5 questões reais transcritas e verificadas visualmente (Inglês Q9 e RLM Q10–Q13) do CFO/2025.',
      5,
      '5 questões transcritas e integradas ao banco.',
      {
        fileName: 'cffo_2024_rlm_*.jpg',
        url: '/assets/aistudio/cffo_2024_rlm_b1dd318d.jpg',
        isDefault: true,
      }
    ),
    base(
      'src-ate-a-farda',
      'Projeto Até a Farda — Simulados 01 e 04–15 (PMMG)',
      'pdf',
      'Treze simulados completos pós-edital com gabarito oficial verificado cobrindo todas as 8 disciplinas do edital de Soldado PMMG.',
      611,
      '611 questões únicas e 13 simulados prontos carregados no banco.',
      {
        fileName: 'Simulados_Projeto_Ate_a_Farda_PMMG.pdf',
        url: '/assets/aistudio/SIMULADO_01_-_PROJETO_AT__A_FARDA_P_S_EDITAL_GABARITADO_83eeb383.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-pmmg-estrategia',
      'Simulados Comentados PMMG (#1, #2, #4, #5 e #6)',
      'pdf',
      'Cinco simulados completos com resolução e comentários de professores e gabaritos verificados em Língua Portuguesa, Literatura, Inglês, Direito e RLM.',
      197,
      '197 questões únicas comentadas e 5 simulados prontos carregados no banco.',
      {
        fileName: 'simulado-01-a-06-pm-mg.pdf',
        url: '/assets/aistudio/simulado-01-pm-mg_9f71963d.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-gabaritando-2024',
      'Simulado Completo Gabaritando CFSd PMMG 2024',
      'pdf',
      'Simulado completo pós-edital de Soldado PMMG pareado com seu caderno de gabarito oficial.',
      48,
      '48 questões únicas e simulado pronto carregados no banco.',
      {
        fileName: 'SIMULADO_COMPLETO_GABARITANDO_CFSD_PMMG_2024.pdf',
        url: '/assets/aistudio/SIMULADO_COMPLETO_GABARITANDO_CFSD_PMMG_2024___1__d03b5e61.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-surpresa-35',
      'Simulado Especial Surpresa (35Q) — PMMG 2024',
      'pdf',
      'Caderno especial com 35 questões de nível oficial pareado com o gabarito definitivo verificado.',
      34,
      '34 questões únicas e simulado pronto carregados no banco.',
      {
        fileName: 'Simulado_35_questoes_SURPRESA.pdf',
        url: '/assets/aistudio/Simulado_35_quest_es_-_Caderno_de_resposta__SURPRESA___1__0cd23d70.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-amostras-pmmg',
      'Simulados PMMG 2024 (Ed. 1 & 4) e Amostras 2023/2024',
      'pdf',
      'Quatro simulados completos com gabarito oficial verificado: duas edições de 50Q PMMG 2024 e amostras Soldado 2023 e 2024.',
      166,
      '166 questões únicas e 4 simulados prontos carregados no banco.',
      {
        fileName: 'Simulados_PMMG_2023_2024_Extras.pdf',
        url: '/assets/aistudio/Simulado-Amostra-PMMG-2024-Soldado_349378e2.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-oba-simulados',
      'Simulados OBA 2024/2025 (Comentados e Gabaritados)',
      'pdf',
      'Cinco simulados completos inéditos da série OBA (incluindo edições comentadas 2024 e 04, além de 2024(2), 2025 e 24 #02).',
      232,
      '232 questões únicas e 5 simulados prontos carregados no banco.',
      {
        fileName: 'Simulados_OBA_2024_2025.pdf',
        url: '/assets/aistudio/SIMULADO_OBA_2024_f1cb8ba9.pdf',
        isDefault: true,
      }
    ),
    base(
      'src-cadernos-tematicos',
      'Cadernos Temáticos Extras — LP, LINDB e RLM 2025',
      'pdf',
      'Cadernos focados com gabarito verificado: Português (43Q e Flávio Souza OBA 23Q), LINDB (19Q) e Simuladão Revisional de RLM PMMG 2025 (40Q). Síntese de fórmulas RLM adicionada ao Tutor Fox.',
      125,
      '125 questões únicas e 4 cadernos temáticos prontos carregados no banco.',
      {
        fileName: 'Cadernos_LP_LINDB_RLM2025.pdf',
        url: '/assets/aistudio/Simulad_o_Revisional_de_RLM_-_PMMG_2025_d498503c.pdf',
        isDefault: true,
      }
    ),
  ];
}

export interface TimerPersistedState {
  longBreakMinutes: 15 | 20 | 25 | 30;
  pomodoroPhase: PomodoroPhase;
  pomodoroCompletedBlocks: number;
  pomodoroRunning: boolean;
  pomodoroTargetEndAt: number | null;
  pomodoroPausedSecondsLeft: number;
  studySessionActive: boolean;
  studySessionAccumulatedSeconds: number;
  studySessionUnsavedFocusSeconds: number;
  studySessionRunningSince: number | null;
  lastStudySummary: { addedSeconds: number; at: string } | null;
}

function getPhaseTotalSecondsStatic(
  phase: PomodoroPhase,
  longMins: 15 | 20 | 25 | 30
): number {
  if (phase === 'focus') return FOCUS_SECONDS;
  if (phase === 'short_break') return SHORT_BREAK_SECONDS;
  return longMins * 60;
}

function createInitialOperacaoState(weekKey = getMondayWeekKey()): OperacaoProgressState {
  return {
    bonusUnlockedCount: 0,
    openedClueIds: [],
    interrogatedByClue: {},
    acknowledgedUnlockedCount: 0,
    caseSolved: false,
    flagranteWeekKey: weekKey,
    flagranteConfirmed: false,
    lastFlagraDefeatStudySeconds: null,
  };
}

function getTodayIso(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}

function addDaysIso(baseDate: Date, days: number): string {
  const d = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}

function getDateIsoForCronogramaRow(weekKey: string, dayIndex: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(weekKey || '').trim());
  const baseDate = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0)
    : new Date();
  if (!match) {
    // Fallback to today if weekKey is malformed
    return getTodayIso();
  }
  baseDate.setDate(baseDate.getDate() + Math.max(0, Math.min(6, Math.floor(dayIndex))));
  const y = baseDate.getFullYear();
  const m = String(baseDate.getMonth() + 1).padStart(2, '0');
  const day = String(baseDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shiftIsoDate(dateIso: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!match) return dateIso;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function computeStreakFromHistory(history: string[], todayIso: string): number {
  if (!Array.isArray(history) || history.length === 0) return 0;
  const dateSet = new Set(history.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  if (dateSet.size === 0) return 0;
  const yesterdayIso = shiftIsoDate(todayIso, -1);
  let cursor = dateSet.has(todayIso) ? todayIso : dateSet.has(yesterdayIso) ? yesterdayIso : null;
  if (!cursor) {
    // If the user marked past days in the current week before today, count nothing broken silently -> return streak ending at max consecutive if >= 1
    return 0;
  }
  let streak = 0;
  while (cursor && dateSet.has(cursor)) {
    streak++;
    cursor = shiftIsoDate(cursor, -1);
  }
  return streak;
}

const LEGACY_DISCIPLINE_MAP: Record<string, Discipline> = {
  'Processo Penal': 'Direito Processual Penal',
  'Legislação Extravagante': 'Legislação Penal e Processual Extravagante',
  'Noções de Informática': 'Informática Básica',
  'Raciocínio Lógico': 'Raciocínio Lógico Matemático',
};

function normalizeDiscipline(raw: string): Discipline {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'Língua Portuguesa';
  if (trimmed in LEGACY_DISCIPLINE_MAP) {
    return LEGACY_DISCIPLINE_MAP[trimmed];
  }
  return trimmed;
}

function createInitialStats(): UserStats {
  const byDiscipline = {} as UserStats['byDiscipline'];
  for (const disc of ALL_DISCIPLINES) {
    byDiscipline[disc] = { answered: 0, correct: 0 };
  }
  return {
    totalAnswered: 0,
    totalCorrect: 0,
    streakDays: 0,
    lastActiveDate: null,
    totalStudySeconds: 0,
    studyDaysHistory: [],
    byDiscipline,
  };
}

function createInitialWeeklySkills(weekKey = getMondayWeekKey()): WeeklySkillProgress {
  const correctByDiscipline = {} as Record<Discipline, number>;
  for (const disc of ALL_DISCIPLINES) {
    correctByDiscipline[disc] = 0;
  }
  return {
    weekKey,
    correctByDiscipline,
  };
}

export function generateBalancedWeeklySchedule(horasPorDia: number): WeeklyStudyBlock[] {
  const safeHoras = Math.max(1, Number(horasPorDia) || 3);
  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const coreWeights: Discipline[] = [
    'Língua Portuguesa',
    'Direito Penal',
    'Direito Processual Penal',
    'Direito Constitucional',
    'Direito Administrativo',
    'Lei Orgânica da PCMG',
    'Legislação Penal e Processual Extravagante',
    'Direitos Humanos',
    'Informática Básica',
    'Raciocínio Lógico Matemático',
    'Medicina Legal',
    'Criminologia',
  ];

  const blocksPerDay = Math.max(2, Math.min(4, Math.round(safeHoras)));
  const minutesPerBlock = Math.max(45, Math.round((safeHoras * 60) / blocksPerDay));
  const result: WeeklyStudyBlock[] = [];
  let cursor = 0;

  for (let d = 0; d < 7; d++) {
    for (let b = 0; b < blocksPerDay; b++) {
      const discipline = d === 6 && b === blocksPerDay - 1
        ? 'Medicina Legal'
        : coreWeights[cursor % coreWeights.length];
      cursor++;

      const stageFocus: StudyStage =
        d === 6 ? 5 : b === 0 ? 2 : b === 1 ? 3 : 4;

      result.push({
        id: `sched-${d}-${b}`,
        dayIndex: d,
        dayLabel: days[d],
        discipline,
        durationMinutes: minutesPerBlock,
        stageFocus,
        completed: false,
      });
    }
  }
  return result;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback)) {
      return (Array.isArray(parsed) ? parsed : fallback) as T;
    }
    if (isPlainObject(fallback)) {
      return (isPlainObject(parsed) ? parsed : fallback) as T;
    }
    if (typeof parsed !== typeof fallback) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

function readArrayJson<T>(key: string, fallback: T[]): T[] {
  const loaded = readJson<T[]>(key, fallback);
  return Array.isArray(loaded) ? loaded : fallback;
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

function sanitizeMateriasCatalog(raw: unknown): MateriaSubject[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return INITIAL_MATERIAS_CATALOG;
  }
  const cleaned: MateriaSubject[] = [];
  for (const subj of raw) {
    if (!isPlainObject(subj) || typeof subj.id !== 'string' || typeof subj.name !== 'string') {
      continue;
    }
    const rawItems = Array.isArray(subj.items) ? subj.items : [];
    const items: MateriaSubtopic[] = rawItems
      .filter(
        (item): item is Record<string, unknown> =>
          isPlainObject(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string'
      )
      .map((item) => ({
        id: String(item.id),
        code: String(item.code || ''),
        title: String(item.title),
        bodyText: typeof item.bodyText === 'string' ? item.bodyText : '',
        visto: Boolean(item.visto),
        revisionado: Boolean(item.revisionado),
        naProva: typeof item.naProva === 'string' ? item.naProva : undefined,
        isCustom: Boolean(item.isCustom),
      }));

    const cat =
      subj.categoria === 'Conhecimentos Básicos' ||
      subj.categoria === 'Conhecimentos Específicos' ||
      subj.categoria === 'Personalizada'
        ? subj.categoria
        : 'Conhecimentos Específicos';

    cleaned.push({
      id: String(subj.id),
      name: String(subj.name),
      questoesProva: Math.max(0, Number(subj.questoesProva) || 0),
      categoria: cat,
      resumo: typeof subj.resumo === 'string' ? subj.resumo : '',
      items,
      isCustom: Boolean(subj.isCustom),
    });
  }
  return cleaned.length > 0 ? cleaned : INITIAL_MATERIAS_CATALOG;
}

function ensureCareerCatalogSchema(
  catalog: MateriaSubject[],
  careerId: CareerId
): MateriaSubject[] {
  if (careerId !== 'pmmg_soldado') {
    return catalog;
  }
  const defaults = getInitialMateriasForCareer('pmmg_soldado');
  const defaultById = new Map(defaults.map((s) => [s.id, s]));
  const legacyDh = catalog.find((s) => s.id === 'pmmg-sd-dh');
  const legacyDudhItem = legacyDh?.items.find((i) => i.id === 'pmmg-sd-dh-2');
  const legacyCadhItem = legacyDh?.items.find((i) => i.id === 'pmmg-sd-dh-3');

  const updated = catalog
    .filter((s) => s.id !== 'pmmg-sd-dh')
    .map((s) => {
      const def = defaultById.get(s.id);
      const nextQ =
        s.id === 'pmmg-sd-portugues' && s.questoesProva === 15
          ? 12
          : s.id === 'pmmg-sd-constitucional' && s.questoesProva === 10
            ? 8
            : s.questoesProva;

      if (!def) {
        return nextQ === s.questoesProva ? s : { ...s, questoesProva: nextQ };
      }

      const defItemById = new Map(def.items.map((it) => [it.id, it]));
      let itemsChanged = false;
      const mergedItems = s.items.map((it) => {
        const defIt = defItemById.get(it.id);
        if (defIt && (!it.bodyText || !it.bodyText.trim()) && defIt.bodyText) {
          itemsChanged = true;
          return { ...it, bodyText: defIt.bodyText };
        }
        return it;
      });

      const existingItemIds = new Set(mergedItems.map((it) => it.id));
      for (const defIt of def.items) {
        if (!existingItemIds.has(defIt.id)) {
          itemsChanged = true;
          mergedItems.push({ ...defIt });
        }
      }

      if (!itemsChanged && nextQ === s.questoesProva) return s;
      return {
        ...s,
        questoesProva: nextQ,
        resumo: s.resumo || def.resumo,
        items: mergedItems,
      };
    });

  const idsToEnsure = ['pmmg-sd-lindb', 'pmmg-sd-dudh', 'pmmg-sd-cadh'];
  for (const id of idsToEnsure) {
    const alreadyExists = updated.some((s) => {
      const def = defaultById.get(id);
      return s.id === id || (def && s.name.toUpperCase() === def.name.toUpperCase());
    });
    if (alreadyExists) continue;
    const def = defaultById.get(id);
    if (!def) continue;
    const cloned: MateriaSubject = JSON.parse(JSON.stringify(def));
    if (id === 'pmmg-sd-dudh' && legacyDudhItem && cloned.items[0]) {
      cloned.items[0] = {
        ...cloned.items[0],
        visto: legacyDudhItem.visto,
        revisionado: legacyDudhItem.revisionado,
        bodyText: legacyDudhItem.bodyText || cloned.items[0].bodyText,
      };
    }
    if (id === 'pmmg-sd-cadh' && legacyCadhItem && cloned.items[0]) {
      cloned.items[0] = {
        ...cloned.items[0],
        visto: legacyCadhItem.visto,
        revisionado: legacyCadhItem.revisionado,
        bodyText: legacyCadhItem.bodyText || cloned.items[0].bodyText,
      };
    }
    updated.push(cloned);
  }

  return updated;
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // fallback
  }
  return 'light';
}

export function usePcmgStore() {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    readJson(STORAGE_KEYS.sound, true)
  );
  const [autoTabTimeEnabled, setAutoTabTimeEnabled] = useState<boolean>(() =>
    readJson(STORAGE_KEYS.autoTabTime, true)
  );
  const [activeStage, setActiveStage] = useState<StudyStage>(() =>
    readJson(STORAGE_KEYS.stage, 1 as StudyStage)
  );

  const [profile, setProfile] = useState<UserProfile>(() =>
    readJson<UserProfile>(STORAGE_KEYS.profile, {
      nomeGuerra: 'Guerreiro',
      cargoAlvo: 'PCMG — Investigador de Polícia I',
      horasPorDia: 3,
      turnoHorario: '07:00',
      onboardingDone: false,
    })
  );

  const activeCareerId: CareerId = resolveCareerIdFromCargo(profile.cargoAlvo);
  const activeCareerConfig = getCareerConfig(activeCareerId);
  const activeCareerIdRef = useRef<CareerId>(activeCareerId);
  activeCareerIdRef.current = activeCareerId;

  const [materiasByCareer, setMateriasByCareer] = useState<Partial<Record<CareerId, MateriaSubject[]>>>(() => {
    const loaded = readJson<Partial<Record<CareerId, MateriaSubject[]>>>(STORAGE_KEYS.materiasByCareer, {});
    if (loaded.pmmg_soldado && Array.isArray(loaded.pmmg_soldado)) {
      return {
        ...loaded,
        pmmg_soldado: ensureCareerCatalogSchema(loaded.pmmg_soldado, 'pmmg_soldado'),
      };
    }
    return loaded;
  });
  const materiasByCareerRef = useRef(materiasByCareer);
  materiasByCareerRef.current = materiasByCareer;

  const [referenceSources, setReferenceSources] = useState<ReferenceSourceItem[]>(() => {
    const defaults = createInitialReferenceSources();
    const loaded = readArrayJson<ReferenceSourceItem>(
      STORAGE_KEYS.referenceSources,
      defaults
    ).filter((s) => isPlainObject(s) && typeof s.id === 'string');
    if (loaded.length === 0) return defaults;
    const existingIds = new Set(loaded.map((s) => s.id));
    const hasDefaultDrive = loaded.some(
      (s) => s.id === 'src-drive-default' || (s.url && s.url.includes('1EPq25Kfcq8-tJC36J9rB7gf5TX659DIR'))
    );
    const missingDefaults = defaults.filter((d) => {
      if (d.id === 'src-drive-default' && hasDefaultDrive) return false;
      return !existingIds.has(d.id);
    });
    if (missingDefaults.length === 0) return loaded;
    return [...loaded, ...missingDefaults].slice(0, 30);
  });

  const [didacticGuides, setDidacticGuides] = useState<Record<string, DidacticGuideData>>(() =>
    readJson<Record<string, DidacticGuideData>>(STORAGE_KEYS.didacticGuides, {})
  );

  const [stats, setStats] = useState<UserStats>(() => {
    const base = createInitialStats();
    const loaded = readJson<UserStats>(STORAGE_KEYS.stats, base);
    const mergedByDiscipline = { ...base.byDiscipline };
    if (loaded.byDiscipline) {
      for (const [rawKey, val] of Object.entries(loaded.byDiscipline)) {
        const normKey = normalizeDiscipline(rawKey);
        const existing = mergedByDiscipline[normKey] || { answered: 0, correct: 0 };
        mergedByDiscipline[normKey] = {
          answered: existing.answered + (val?.answered || 0),
          correct: existing.correct + (val?.correct || 0),
        };
      }
    }
    return {
      ...base,
      ...loaded,
      totalStudySeconds: typeof loaded.totalStudySeconds === 'number' ? loaded.totalStudySeconds : 0,
      studyDaysHistory: Array.isArray(loaded.studyDaysHistory) ? loaded.studyDaysHistory : [],
      byDiscipline: mergedByDiscipline,
    };
  });

  const [weeklySkillProgress, setWeeklySkillProgress] = useState<WeeklySkillProgress>(() => {
    const currentWeekKey = getMondayWeekKey();
    const base = createInitialWeeklySkills(currentWeekKey);
    const loaded = readJson<WeeklySkillProgress>(STORAGE_KEYS.weeklySkills, base);
    if (!loaded || loaded.weekKey !== currentWeekKey) {
      return base;
    }
    const merged = { ...base.correctByDiscipline };
    if (loaded.correctByDiscipline) {
      for (const [rawKey, val] of Object.entries(loaded.correctByDiscipline)) {
        const normKey = normalizeDiscipline(rawKey);
        merged[normKey] = (merged[normKey] || 0) + (Number(val) || 0);
      }
    }
    return {
      weekKey: currentWeekKey,
      correctByDiscipline: merged,
    };
  });

  const [errorNotebook, setErrorNotebook] = useState<ErrorNotebookEntry[]>(() =>
    readArrayJson<ErrorNotebookEntry>(STORAGE_KEYS.errors, [])
      .filter((entry) => isPlainObject(entry) && isPlainObject(entry.question))
      .map((entry) => ({
        ...entry,
        question: {
          ...entry.question,
          discipline: normalizeDiscipline(String(entry.question.discipline || '')),
        },
      }))
  );

  const [reviews, setReviews] = useState<ReviewScheduleItem[]>(() =>
    readArrayJson<ReviewScheduleItem>(STORAGE_KEYS.reviews, [])
      .filter((rev) => isPlainObject(rev) && typeof rev.id === 'string')
      .map((rev) => ({
        ...rev,
        discipline: normalizeDiscipline(String(rev.discipline || '')),
      }))
  );

  const [weeklySchedule, setWeeklySchedule] = useState<WeeklyStudyBlock[]>(() =>
    readArrayJson<WeeklyStudyBlock>(
      STORAGE_KEYS.schedule,
      generateBalancedWeeklySchedule(3)
    )
      .filter((blk) => isPlainObject(blk) && typeof blk.id === 'string')
      .map((blk) => ({
        ...blk,
        discipline: normalizeDiscipline(String(blk.discipline || '')),
      }))
  );

  const [weeklyCronograma, setWeeklyCronograma] = useState<WeeklyCronogramaState>(() => {
    const currentWeekKey = getMondayWeekKey();
    const fallback: WeeklyCronogramaState = {
      weekKey: currentWeekKey,
      rows: DEFAULT_WEEKLY_CRONOGRAMA_ROWS,
      executionRules: DEFAULT_EXECUTION_RULES,
    };
    const loaded = readJson<WeeklyCronogramaState>(STORAGE_KEYS.weeklyCronograma, fallback);
    const rows =
      Array.isArray(loaded.rows) && loaded.rows.length === 7 && loaded.rows.every(isPlainObject)
        ? loaded.rows
        : DEFAULT_WEEKLY_CRONOGRAMA_ROWS;
    const executionRules =
      Array.isArray(loaded.executionRules) &&
      loaded.executionRules.length > 0 &&
      loaded.executionRules.every(isPlainObject)
        ? loaded.executionRules
        : DEFAULT_EXECUTION_RULES;

    // Auto-reset checks when entering a new week (Monday)
    if (loaded.weekKey !== currentWeekKey) {
      return {
        weekKey: currentWeekKey,
        rows: rows.map((r) => ({ ...r, check1: false, check2: false })),
        executionRules,
      };
    }
    return {
      weekKey: currentWeekKey,
      rows,
      executionRules,
    };
  });

  const [editalTopics, setEditalTopics] = useState<EditalTopic[]>(() => {
    const loaded = readArrayJson<EditalTopic>(STORAGE_KEYS.edital, INITIAL_EDITAL_TOPICS)
      .filter((t) => isPlainObject(t) && typeof t.id === 'string')
      .map((t) => ({
        ...t,
        discipline: normalizeDiscipline(String(t.discipline || '')),
      }));
    const existingIds = new Set(loaded.map((t) => t.id));
    const missing = INITIAL_EDITAL_TOPICS.filter((t) => !existingIds.has(t.id));
    return [...loaded, ...missing];
  });

  const [materiasCatalog, setMateriasCatalog] = useState<MateriaSubject[]>(() =>
    ensureCareerCatalogSchema(
      sanitizeMateriasCatalog(readJson<unknown>(STORAGE_KEYS.materias, INITIAL_MATERIAS_CATALOG)),
      activeCareerId
    )
  );

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() =>
    readArrayJson<ChatMessage>(STORAGE_KEYS.chat, []).filter(
      (msg) => isPlainObject(msg) && typeof msg.id === 'string'
    )
  );

  const [simuladoHistory, setSimuladoHistory] = useState<SimuladoAttempt[]>(() =>
    readArrayJson<SimuladoAttempt>(STORAGE_KEYS.simulados, [])
      .filter((attempt) => isPlainObject(attempt) && typeof attempt.id === 'string')
      .map((attempt) => ({
        ...attempt,
        questions: (Array.isArray(attempt.questions) ? attempt.questions : [])
          .filter((q) => isPlainObject(q))
          .map((q) => ({
            ...q,
            discipline: normalizeDiscipline(String(q.discipline || '')),
          })),
      }))
  );

  const [customQuestions, setCustomQuestions] = useState<QuestionItem[]>(() =>
    readArrayJson<QuestionItem>(STORAGE_KEYS.customQuestions, [])
      .filter((q) => isPlainObject(q) && typeof q.id === 'string')
      .map((q) => ({
        ...q,
        discipline: normalizeDiscipline(String(q.discipline || '')),
      }))
  );

  const [operacaoState, setOperacaoState] = useState<OperacaoProgressState>(() => {
    const currentWeekKey = getMondayWeekKey();
    const fallback = createInitialOperacaoState(currentWeekKey);
    const loaded = readJson<OperacaoProgressState>(STORAGE_KEYS.operacao, fallback);
    const sameWeek = loaded.flagranteWeekKey === currentWeekKey;
    return {
      bonusUnlockedCount: Math.max(0, Number(loaded.bonusUnlockedCount) || 0),
      openedClueIds: Array.isArray(loaded.openedClueIds) ? loaded.openedClueIds : [],
      interrogatedByClue:
        loaded.interrogatedByClue && typeof loaded.interrogatedByClue === 'object'
          ? loaded.interrogatedByClue
          : {},
      acknowledgedUnlockedCount: Math.max(0, Number(loaded.acknowledgedUnlockedCount) || 0),
      caseSolved: Boolean(loaded.caseSolved),
      solvedAt: loaded.solvedAt,
      flagranteWeekKey: currentWeekKey,
      flagranteConfirmed: sameWeek ? Boolean(loaded.flagranteConfirmed) : false,
      lastFlagraDefeatStudySeconds:
        typeof loaded.lastFlagraDefeatStudySeconds === 'number'
          ? loaded.lastFlagraDefeatStudySeconds
          : null,
    };
  });

  // Full Pomodoro Cycle: 25m focus -> 5m short break -> after 4 blocks -> 15-30m long break
  // Persisted with wall-clock timestamps so background tabs & closing/reopening never lose progress
  const [timerState, setTimerState] = useState<TimerPersistedState>(() => {
    const fallback: TimerPersistedState = {
      longBreakMinutes: 20,
      pomodoroPhase: 'focus',
      pomodoroCompletedBlocks: 0,
      pomodoroRunning: false,
      pomodoroTargetEndAt: null,
      pomodoroPausedSecondsLeft: FOCUS_SECONDS,
      studySessionActive: false,
      studySessionAccumulatedSeconds: 0,
      studySessionUnsavedFocusSeconds: 0,
      studySessionRunningSince: null,
      lastStudySummary: null,
    };
    const loaded = readJson<TimerPersistedState>(STORAGE_KEYS.timerState, fallback);
    const longMins: 15 | 20 | 25 | 30 =
      loaded.longBreakMinutes === 15 ||
      loaded.longBreakMinutes === 20 ||
      loaded.longBreakMinutes === 25 ||
      loaded.longBreakMinutes === 30
        ? loaded.longBreakMinutes
        : 20;
    const phase: PomodoroPhase =
      loaded.pomodoroPhase === 'focus' ||
      loaded.pomodoroPhase === 'short_break' ||
      loaded.pomodoroPhase === 'long_break'
        ? loaded.pomodoroPhase
        : 'focus';

    return {
      longBreakMinutes: longMins,
      pomodoroPhase: phase,
      pomodoroCompletedBlocks: Math.max(0, Math.min(4, Number(loaded.pomodoroCompletedBlocks) || 0)),
      pomodoroRunning: Boolean(loaded.pomodoroRunning),
      pomodoroTargetEndAt:
        typeof loaded.pomodoroTargetEndAt === 'number' && Number.isFinite(loaded.pomodoroTargetEndAt)
          ? loaded.pomodoroTargetEndAt
          : null,
      pomodoroPausedSecondsLeft:
        typeof loaded.pomodoroPausedSecondsLeft === 'number' &&
        Number.isFinite(loaded.pomodoroPausedSecondsLeft)
          ? Math.max(0, Math.floor(loaded.pomodoroPausedSecondsLeft))
          : getPhaseTotalSecondsStatic(phase, longMins),
      studySessionActive: Boolean(loaded.studySessionActive),
      studySessionAccumulatedSeconds: Math.max(
        0,
        Math.floor(Number(loaded.studySessionAccumulatedSeconds) || 0)
      ),
      studySessionUnsavedFocusSeconds: Math.max(
        0,
        Math.floor(Number(loaded.studySessionUnsavedFocusSeconds) || 0)
      ),
      studySessionRunningSince:
        typeof loaded.studySessionRunningSince === 'number' &&
        Number.isFinite(loaded.studySessionRunningSince)
          ? loaded.studySessionRunningSince
          : null,
      lastStudySummary:
        isPlainObject(loaded.lastStudySummary) &&
        typeof loaded.lastStudySummary.addedSeconds === 'number' &&
        typeof loaded.lastStudySummary.at === 'string'
          ? {
              addedSeconds: loaded.lastStudySummary.addedSeconds,
              at: loaded.lastStudySummary.at,
            }
          : null,
    };
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [pomodoroAlert, setPomodoroAlert] = useState<PomodoroCompletionAlert | null>(null);
  const [liveTabDeltaSeconds, setLiveTabDeltaSeconds] = useState<number>(0);
  const timerStateRef = useRef(timerState);
  timerStateRef.current = timerState;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const autoTabTimeEnabledRef = useRef(autoTabTimeEnabled);
  autoTabTimeEnabledRef.current = autoTabTimeEnabled;
  const tabTrackAnchorRef = useRef<number | null>(null);
  const weeklyCronogramaRef = useRef(weeklyCronograma);
  weeklyCronogramaRef.current = weeklyCronograma;
  const weeklyScheduleRef = useRef(weeklySchedule);
  weeklyScheduleRef.current = weeklySchedule;

  const getPhaseTotalSeconds = useCallback(
    (phase: PomodoroPhase, longMins = timerState.longBreakMinutes) => {
      return getPhaseTotalSecondsStatic(phase, longMins);
    },
    [timerState.longBreakMinutes]
  );

  const commitStudyProgress = useCallback((secondsToAdd: number) => {
    const safeSeconds = Math.max(0, Math.floor(secondsToAdd));
    if (safeSeconds === 0) return;
    const today = getTodayIso();
    setStats((prev) => {
      const nextHistory = prev.studyDaysHistory.includes(today)
        ? prev.studyDaysHistory
        : [...prev.studyDaysHistory, today];
      const nextLastActive =
        !prev.lastActiveDate || today > prev.lastActiveDate ? today : prev.lastActiveDate;
      const nextStreak = computeStreakFromHistory(nextHistory, today);
      return {
        ...prev,
        streakDays: Math.max(1, nextStreak),
        lastActiveDate: nextLastActive,
        totalStudySeconds: (prev.totalStudySeconds || 0) + safeSeconds,
        studyDaysHistory: nextHistory,
      };
    });
  }, []);

  const recordStudiedDay = useCallback((dateIso: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return;
    const today = getTodayIso();
    setStats((prev) => {
      const nextHistory = prev.studyDaysHistory.includes(dateIso)
        ? prev.studyDaysHistory
        : [...prev.studyDaysHistory, dateIso];
      const nextLastActive =
        !prev.lastActiveDate || dateIso > prev.lastActiveDate ? dateIso : prev.lastActiveDate;
      const computedStreak = computeStreakFromHistory(nextHistory, today);
      if (
        nextHistory.length === prev.studyDaysHistory.length &&
        nextLastActive === prev.lastActiveDate &&
        computedStreak === prev.streakDays
      ) {
        return prev;
      }
      return {
        ...prev,
        streakDays: Math.max(prev.streakDays, computedStreak),
        lastActiveDate: nextLastActive,
        studyDaysHistory: nextHistory,
      };
    });
  }, []);

  const flushPassiveTabTime = useCallback(
    (now = Date.now(), keepAnchor = true) => {
      const anchor = tabTrackAnchorRef.current;
      if (anchor === null) {
        tabTrackAnchorRef.current = keepAnchor ? now : null;
        setLiveTabDeltaSeconds(0);
        return;
      }
      const elapsed = Math.floor((now - anchor) / 1000);
      if (elapsed > 0 && elapsed <= 120) {
        commitStudyProgress(elapsed);
      }
      tabTrackAnchorRef.current = keepAnchor ? now : null;
      setLiveTabDeltaSeconds(0);
    },
    [commitStudyProgress]
  );

  const flushActiveStudyCheckpoint = useCallback(
    (now = Date.now()) => {
      const cur = timerStateRef.current;
      if (!cur.studySessionActive || !cur.pomodoroRunning || cur.studySessionRunningSince === null) {
        return;
      }
      const delta = Math.max(0, Math.floor((now - cur.studySessionRunningSince) / 1000));
      if (delta <= 0) return;

      const focusSecondsToCommit =
        cur.studySessionUnsavedFocusSeconds + (cur.pomodoroPhase === 'focus' ? delta : 0);

      if (focusSecondsToCommit > 0) {
        commitStudyProgress(focusSecondsToCommit);
      }

      const next: TimerPersistedState = {
        ...cur,
        studySessionAccumulatedSeconds: cur.studySessionAccumulatedSeconds + delta,
        studySessionUnsavedFocusSeconds: 0,
        studySessionRunningSince: now,
      };
      writeJson(STORAGE_KEYS.timerState, next);
      timerStateRef.current = next;
      setTimerState(next);
      setNowMs(now);
    },
    [commitStudyProgress]
  );

  const reconcileTimers = useCallback(
    (currentNow = Date.now()) => {
      setNowMs(currentNow);
      const cur = timerStateRef.current;
      if (!cur.pomodoroRunning || cur.pomodoroTargetEndAt === null) {
        return;
      }
      if (currentNow < cur.pomodoroTargetEndAt) {
        return;
      }

      // Advance phase(s) accurately from persisted wall-clock timestamps
      let working = { ...cur };
      let pendingFocusSecondsToCommit = 0;
      let alertToEmit: PomodoroCompletionAlert | null = null;
      let breakFinishedSound = false;
      let guard = 0;

      while (
        working.pomodoroRunning &&
        working.pomodoroTargetEndAt !== null &&
        currentNow >= working.pomodoroTargetEndAt &&
        guard < 12
      ) {
        guard++;
        const phaseEndedAt = working.pomodoroTargetEndAt;

        if (working.pomodoroPhase === 'focus') {
          const runSeconds =
            working.studySessionActive && working.studySessionRunningSince !== null
              ? Math.max(0, Math.floor((phaseEndedAt - working.studySessionRunningSince) / 1000))
              : 0;
          const totalFocus = working.studySessionUnsavedFocusSeconds + runSeconds;
          pendingFocusSecondsToCommit += totalFocus;

          const nextBlocks = working.pomodoroCompletedBlocks + 1;
          const nextPhase: Exclude<PomodoroPhase, 'focus'> =
            nextBlocks >= 4 ? 'long_break' : 'short_break';
          const nextMinutes = nextBlocks >= 4 ? working.longBreakMinutes : 5;

          working = {
            ...working,
            pomodoroCompletedBlocks: nextBlocks >= 4 ? 4 : nextBlocks,
            pomodoroPhase: nextPhase,
            pomodoroRunning: false,
            pomodoroTargetEndAt: null,
            pomodoroPausedSecondsLeft: nextMinutes * 60,
            studySessionAccumulatedSeconds: working.studySessionAccumulatedSeconds + runSeconds,
            studySessionUnsavedFocusSeconds: 0,
            studySessionRunningSince: null,
          };

          alertToEmit = {
            id: `pomo-alert-${phaseEndedAt}`,
            blockNumber: Math.min(4, nextBlocks),
            nextPhase,
            nextDurationMinutes: nextMinutes,
            triggeredAt: new Date(phaseEndedAt).toISOString(),
          };
          break;
        } else {
          // short_break or long_break finished -> transition directly to running focus phase
          const runBreakSeconds =
            working.studySessionActive && working.studySessionRunningSince !== null
              ? Math.max(0, Math.floor((phaseEndedAt - working.studySessionRunningSince) / 1000))
              : 0;
          const wasLongBreak = working.pomodoroPhase === 'long_break';
          breakFinishedSound = true;

          working = {
            ...working,
            pomodoroCompletedBlocks: wasLongBreak ? 0 : working.pomodoroCompletedBlocks,
            pomodoroPhase: 'focus',
            pomodoroRunning: true,
            pomodoroTargetEndAt: phaseEndedAt + FOCUS_SECONDS * 1000,
            pomodoroPausedSecondsLeft: FOCUS_SECONDS,
            studySessionAccumulatedSeconds: working.studySessionAccumulatedSeconds + runBreakSeconds,
            studySessionRunningSince: working.studySessionActive ? phaseEndedAt : null,
          };
        }
      }

      if (pendingFocusSecondsToCommit > 0) {
        commitStudyProgress(pendingFocusSecondsToCommit);
      }

      writeJson(STORAGE_KEYS.timerState, working);
      timerStateRef.current = working;
      setTimerState(working);

      if (alertToEmit) {
        playPomodoroAlarmSound(soundEnabledRef.current);
        setPomodoroAlert(alertToEmit);
      } else if (breakFinishedSound) {
        playTacticalAlertSound('success', soundEnabledRef.current);
      }
    },
    [commitStudyProgress]
  );

  // Reconcile immediately on mount (restores time elapsed while page was closed)
  // + keep ticking reliably in background via Blob Web Worker + fallback interval + visibility/focus events
  useEffect(() => {
    reconcileTimers(Date.now());

    const onVisibilityOrFocus = () => {
      reconcileTimers(Date.now());
    };
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);

    let worker: Worker | null = null;
    let workerUrl: string | null = null;
    let fallbackInterval: number | null = null;

    if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
      try {
        const workerCode = `
          let timer = setInterval(() => {
            self.postMessage(Date.now());
          }, 500);
          self.onmessage = (e) => {
            if (e.data === 'stop' && timer) {
              clearInterval(timer);
              timer = null;
            }
          };
        `;
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        workerUrl = URL.createObjectURL(blob);
        worker = new Worker(workerUrl);
        worker.onmessage = () => {
          reconcileTimers(Date.now());
        };
      } catch {
        worker = null;
      }
    }

    if (!worker) {
      fallbackInterval = window.setInterval(() => {
        reconcileTimers(Date.now());
      }, 500);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      if (worker) {
        try {
          worker.postMessage('stop');
          worker.terminate();
        } catch {
          // ignore
        }
      }
      if (workerUrl) {
        URL.revokeObjectURL(workerUrl);
      }
      if (fallbackInterval !== null) {
        window.clearInterval(fallbackInterval);
      }
    };
  }, [reconcileTimers]);

  // Continuous auto-saved cumulative study time:
  // 1) When an active study session is running -> checkpoint every 30s into stats.totalStudySeconds (zero double-counting).
  // 2) When the tab is visible and autoTabTimeEnabled is true (and timer is NOT running) -> accumulate passive open time and flush every 30s.
  // 3) Flush immediately when tab hides, closes, or component unmounts.
  useEffect(() => {
    writeJson(STORAGE_KEYS.autoTabTime, autoTabTimeEnabled);
  }, [autoTabTimeEnabled]);

  useEffect(() => {
    const isVisible = () =>
      typeof document === 'undefined' || document.visibilityState === 'visible';

    const syncAnchor = () => {
      const now = Date.now();
      const cur = timerStateRef.current;
      const timerActive = cur.studySessionActive && cur.pomodoroRunning;
      if (!isVisible() || !autoTabTimeEnabledRef.current || timerActive) {
        if (!timerActive && tabTrackAnchorRef.current !== null) {
          flushPassiveTabTime(now, false);
        } else {
          tabTrackAnchorRef.current = null;
          setLiveTabDeltaSeconds(0);
        }
        return;
      }
      if (tabTrackAnchorRef.current === null) {
        tabTrackAnchorRef.current = now;
        setLiveTabDeltaSeconds(0);
      }
    };

    syncAnchor();

    const tickInterval = window.setInterval(() => {
      const now = Date.now();
      const cur = timerStateRef.current;
      const timerActive = cur.studySessionActive && cur.pomodoroRunning;

      if (timerActive) {
        // Active study session checkpoint every 30s
        if (tabTrackAnchorRef.current !== null) {
          flushPassiveTabTime(now, false);
        }
        if (
          cur.studySessionRunningSince !== null &&
          now - cur.studySessionRunningSince >= 30_000
        ) {
          flushActiveStudyCheckpoint(now);
        }
        return;
      }

      if (!isVisible() || !autoTabTimeEnabledRef.current) {
        if (tabTrackAnchorRef.current !== null) {
          flushPassiveTabTime(now, false);
        }
        return;
      }

      if (tabTrackAnchorRef.current === null) {
        tabTrackAnchorRef.current = now;
        setLiveTabDeltaSeconds(0);
        return;
      }

      const elapsed = Math.floor((now - tabTrackAnchorRef.current) / 1000);
      if (elapsed > 120) {
        // Guard against computer sleep / suspend phantom jumps
        tabTrackAnchorRef.current = now;
        setLiveTabDeltaSeconds(0);
        return;
      }
      if (elapsed >= 30) {
        commitStudyProgress(elapsed);
        tabTrackAnchorRef.current = now;
        setLiveTabDeltaSeconds(0);
      } else {
        setLiveTabDeltaSeconds(Math.max(0, elapsed));
      }
    }, 1000);

    const onVisibilityChange = () => {
      const now = Date.now();
      if (document.visibilityState === 'hidden') {
        const cur = timerStateRef.current;
        if (cur.studySessionActive && cur.pomodoroRunning) {
          flushActiveStudyCheckpoint(now);
        } else {
          flushPassiveTabTime(now, false);
        }
      } else {
        syncAnchor();
      }
    };

    const onPageHide = () => {
      const now = Date.now();
      const cur = timerStateRef.current;
      if (cur.studySessionActive && cur.pomodoroRunning) {
        flushActiveStudyCheckpoint(now);
      } else {
        flushPassiveTabTime(now, false);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(tickInterval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      const now = Date.now();
      const cur = timerStateRef.current;
      if (cur.studySessionActive && cur.pomodoroRunning) {
        flushActiveStudyCheckpoint(now);
      } else {
        flushPassiveTabTime(now, false);
      }
    };
  }, [commitStudyProgress, flushActiveStudyCheckpoint, flushPassiveTabTime]);

  const toggleAutoTabTime = useCallback(() => {
    const now = Date.now();
    setAutoTabTimeEnabled((prev) => {
      const next = !prev;
      if (!next) {
        flushPassiveTabTime(now, false);
      } else {
        const cur = timerStateRef.current;
        if (!(cur.studySessionActive && cur.pomodoroRunning)) {
          tabTrackAnchorRef.current = now;
          setLiveTabDeltaSeconds(0);
        }
      }
      return next;
    });
  }, [flushPassiveTabTime]);

  // Compute live display seconds from wall clock
  const activeRunDeltaSeconds =
    timerState.studySessionActive &&
    timerState.pomodoroRunning &&
    timerState.studySessionRunningSince !== null
      ? Math.max(0, Math.floor((nowMs - timerState.studySessionRunningSince) / 1000))
      : 0;

  const pomodoroSecondsLeft =
    timerState.pomodoroRunning && timerState.pomodoroTargetEndAt !== null
      ? Math.max(0, Math.ceil((timerState.pomodoroTargetEndAt - nowMs) / 1000))
      : timerState.pomodoroPausedSecondsLeft;

  const studySessionElapsedSeconds =
    timerState.studySessionAccumulatedSeconds + activeRunDeltaSeconds;

  const activeFocusDeltaSeconds =
    timerState.studySessionActive &&
    timerState.pomodoroRunning &&
    timerState.pomodoroPhase === 'focus' &&
    timerState.studySessionRunningSince !== null
      ? Math.max(0, Math.floor((nowMs - timerState.studySessionRunningSince) / 1000))
      : 0;

  const liveStudyDeltaSeconds =
    timerState.studySessionActive && timerState.pomodoroRunning
      ? timerState.studySessionUnsavedFocusSeconds + activeFocusDeltaSeconds
      : liveTabDeltaSeconds;

  const unsavedFocusSeconds =
    timerState.studySessionUnsavedFocusSeconds +
    (timerState.pomodoroPhase === 'focus' ? activeRunDeltaSeconds : 0);

  const updateTimerState = useCallback(
    (updater: (prev: TimerPersistedState, now: number) => TimerPersistedState) => {
      const now = Date.now();
      setTimerState((prev) => {
        const next = updater(prev, now);
        writeJson(STORAGE_KEYS.timerState, next);
        timerStateRef.current = next;
        return next;
      });
      setNowMs(now);
    },
    []
  );

  const logManualStudyTime = useCallback(
    (minutes: number): boolean => {
      const safeMins = Math.round(Number(minutes) || 0);
      if (safeMins < 1 || safeMins > 1440) return false;
      const secs = safeMins * 60;
      commitStudyProgress(secs);
      updateTimerState((prev, now) => ({
        ...prev,
        lastStudySummary: {
          addedSeconds: secs,
          at: new Date(now).toISOString(),
        },
      }));
      return true;
    },
    [commitStudyProgress, updateTimerState]
  );

  const dismissPomodoroAlert = useCallback(() => {
    setPomodoroAlert(null);
  }, []);

  const confirmStartPomodoroBreak = useCallback(() => {
    flushPassiveTabTime(Date.now(), false);
    setPomodoroAlert(null);
    updateTimerState((prev, now) => {
      const secs =
        prev.pomodoroPausedSecondsLeft > 0
          ? prev.pomodoroPausedSecondsLeft
          : getPhaseTotalSecondsStatic(prev.pomodoroPhase, prev.longBreakMinutes);
      return {
        ...prev,
        pomodoroRunning: true,
        pomodoroTargetEndAt: now + secs * 1000,
        studySessionRunningSince: prev.studySessionActive ? now : null,
      };
    });
  }, [flushPassiveTabTime, updateTimerState]);

  const restartPomodoroFocusFromAlert = useCallback(() => {
    flushPassiveTabTime(Date.now(), false);
    setPomodoroAlert(null);
    updateTimerState((prev, now) => ({
      ...prev,
      pomodoroPhase: 'focus',
      pomodoroRunning: true,
      pomodoroPausedSecondsLeft: FOCUS_SECONDS,
      pomodoroTargetEndAt: now + FOCUS_SECONDS * 1000,
      studySessionRunningSince: prev.studySessionActive ? now : null,
    }));
  }, [flushPassiveTabTime, updateTimerState]);

  const startStudySession = useCallback(() => {
    flushPassiveTabTime(Date.now(), false);
    setPomodoroAlert(null);
    updateTimerState((prev, now) => {
      const secs =
        prev.pomodoroPausedSecondsLeft > 0
          ? prev.pomodoroPausedSecondsLeft
          : getPhaseTotalSecondsStatic(prev.pomodoroPhase, prev.longBreakMinutes);
      return {
        ...prev,
        lastStudySummary: null,
        studySessionActive: true,
        pomodoroRunning: true,
        pomodoroPausedSecondsLeft: secs,
        pomodoroTargetEndAt: now + secs * 1000,
        studySessionRunningSince: now,
      };
    });
  }, [flushPassiveTabTime, updateTimerState]);

  const toggleStudyPause = useCallback(() => {
    if (!timerStateRef.current.studySessionActive) {
      startStudySession();
      return;
    }
    const nowClick = Date.now();
    const cur = timerStateRef.current;
    if (cur.pomodoroRunning) {
      const delta =
        cur.studySessionRunningSince !== null
          ? Math.max(0, Math.floor((nowClick - cur.studySessionRunningSince) / 1000))
          : 0;
      const focusToCommit =
        cur.studySessionUnsavedFocusSeconds + (cur.pomodoroPhase === 'focus' ? delta : 0);
      if (focusToCommit > 0) {
        commitStudyProgress(focusToCommit);
      }
      updateTimerState((prev, now) => {
        const remaining =
          prev.pomodoroTargetEndAt !== null
            ? Math.max(0, Math.ceil((prev.pomodoroTargetEndAt - now) / 1000))
            : prev.pomodoroPausedSecondsLeft;
        const stepDelta =
          prev.studySessionRunningSince !== null
            ? Math.max(0, Math.floor((now - prev.studySessionRunningSince) / 1000))
            : 0;
        return {
          ...prev,
          pomodoroRunning: false,
          pomodoroTargetEndAt: null,
          pomodoroPausedSecondsLeft: remaining,
          studySessionAccumulatedSeconds: prev.studySessionAccumulatedSeconds + stepDelta,
          studySessionUnsavedFocusSeconds: 0,
          studySessionRunningSince: null,
        };
      });
      if (autoTabTimeEnabledRef.current) {
        tabTrackAnchorRef.current = nowClick;
        setLiveTabDeltaSeconds(0);
      }
      return;
    }

    flushPassiveTabTime(nowClick, false);
    updateTimerState((prev, now) => {
      const secs =
        prev.pomodoroPausedSecondsLeft > 0
          ? prev.pomodoroPausedSecondsLeft
          : getPhaseTotalSecondsStatic(prev.pomodoroPhase, prev.longBreakMinutes);
      return {
        ...prev,
        pomodoroRunning: true,
        pomodoroPausedSecondsLeft: secs,
        pomodoroTargetEndAt: now + secs * 1000,
        studySessionRunningSince: now,
      };
    });
  }, [commitStudyProgress, flushPassiveTabTime, startStudySession, updateTimerState]);

  const endStudySession = useCallback(() => {
    const now = Date.now();
    const cur = timerStateRef.current;
    const activeDelta =
      cur.studySessionActive && cur.pomodoroRunning && cur.studySessionRunningSince !== null
        ? Math.max(0, Math.floor((now - cur.studySessionRunningSince) / 1000))
        : 0;
    const totalElapsed = cur.studySessionAccumulatedSeconds + activeDelta;
    // Commit ONLY uncommitted focus seconds (avoids double-counting previously checkpointed blocks)
    const currentUnsavedFocus =
      cur.studySessionUnsavedFocusSeconds + (cur.pomodoroPhase === 'focus' ? activeDelta : 0);

    let nextSummary: { addedSeconds: number; at: string } | null = cur.lastStudySummary;
    if (currentUnsavedFocus > 0) {
      commitStudyProgress(currentUnsavedFocus);
    }
    if (totalElapsed > 0 || cur.studySessionActive) {
      nextSummary = {
        addedSeconds: totalElapsed,
        at: new Date(now).toISOString(),
      };
    }

    setPomodoroAlert(null);
    updateTimerState((prev) => ({
      ...prev,
      pomodoroRunning: false,
      pomodoroTargetEndAt: null,
      pomodoroPhase: 'focus',
      pomodoroPausedSecondsLeft: FOCUS_SECONDS,
      studySessionActive: false,
      studySessionAccumulatedSeconds: 0,
      studySessionUnsavedFocusSeconds: 0,
      studySessionRunningSince: null,
      lastStudySummary: nextSummary,
    }));

    if (autoTabTimeEnabledRef.current) {
      tabTrackAnchorRef.current = now;
      setLiveTabDeltaSeconds(0);
    }
  }, [commitStudyProgress, updateTimerState]);

  const togglePomodoro = useCallback(() => {
    const nowClick = Date.now();
    const cur = timerStateRef.current;
    if (cur.pomodoroRunning) {
      const delta =
        cur.studySessionActive && cur.studySessionRunningSince !== null
          ? Math.max(0, Math.floor((nowClick - cur.studySessionRunningSince) / 1000))
          : 0;
      const focusToCommit =
        cur.studySessionUnsavedFocusSeconds + (cur.pomodoroPhase === 'focus' ? delta : 0);
      if (focusToCommit > 0) {
        commitStudyProgress(focusToCommit);
      }
      updateTimerState((prev, now) => {
        const remaining =
          prev.pomodoroTargetEndAt !== null
            ? Math.max(0, Math.ceil((prev.pomodoroTargetEndAt - now) / 1000))
            : prev.pomodoroPausedSecondsLeft;
        const stepDelta =
          prev.studySessionActive && prev.studySessionRunningSince !== null
            ? Math.max(0, Math.floor((now - prev.studySessionRunningSince) / 1000))
            : 0;
        return {
          ...prev,
          pomodoroRunning: false,
          pomodoroTargetEndAt: null,
          pomodoroPausedSecondsLeft: remaining,
          studySessionAccumulatedSeconds: prev.studySessionAccumulatedSeconds + stepDelta,
          studySessionUnsavedFocusSeconds: 0,
          studySessionRunningSince: null,
        };
      });
      if (autoTabTimeEnabledRef.current) {
        tabTrackAnchorRef.current = nowClick;
        setLiveTabDeltaSeconds(0);
      }
      return;
    }

    flushPassiveTabTime(nowClick, false);
    updateTimerState((prev, now) => {
      const secs =
        prev.pomodoroPausedSecondsLeft > 0
          ? prev.pomodoroPausedSecondsLeft
          : getPhaseTotalSecondsStatic(prev.pomodoroPhase, prev.longBreakMinutes);
      return {
        ...prev,
        lastStudySummary: !prev.studySessionActive ? null : prev.lastStudySummary,
        studySessionActive: true,
        pomodoroRunning: true,
        pomodoroPausedSecondsLeft: secs,
        pomodoroTargetEndAt: now + secs * 1000,
        studySessionRunningSince: now,
      };
    });
  }, [commitStudyProgress, flushPassiveTabTime, updateTimerState]);

  const resetPomodoro = useCallback(() => {
    const nowClick = Date.now();
    const cur = timerStateRef.current;
    const delta =
      cur.studySessionActive && cur.pomodoroRunning && cur.studySessionRunningSince !== null
        ? Math.max(0, Math.floor((nowClick - cur.studySessionRunningSince) / 1000))
        : 0;
    const focusToCommit =
      cur.studySessionUnsavedFocusSeconds + (cur.pomodoroPhase === 'focus' ? delta : 0);
    if (focusToCommit > 0) {
      commitStudyProgress(focusToCommit);
    }
    updateTimerState((prev, now) => {
      const stepDelta =
        prev.studySessionActive && prev.pomodoroRunning && prev.studySessionRunningSince !== null
          ? Math.max(0, Math.floor((now - prev.studySessionRunningSince) / 1000))
          : 0;
      const totalSecs = getPhaseTotalSecondsStatic(prev.pomodoroPhase, prev.longBreakMinutes);
      return {
        ...prev,
        pomodoroRunning: false,
        pomodoroTargetEndAt: null,
        pomodoroPausedSecondsLeft: totalSecs,
        studySessionAccumulatedSeconds: prev.studySessionAccumulatedSeconds + stepDelta,
        studySessionUnsavedFocusSeconds: 0,
        studySessionRunningSince: null,
      };
    });
    if (autoTabTimeEnabledRef.current) {
      tabTrackAnchorRef.current = nowClick;
      setLiveTabDeltaSeconds(0);
    }
  }, [commitStudyProgress, updateTimerState]);

  const switchPomodoroPhase = useCallback(
    (phase: PomodoroPhase) => {
      const nowClick = Date.now();
      const cur = timerStateRef.current;
      const delta =
        cur.studySessionActive && cur.pomodoroRunning && cur.studySessionRunningSince !== null
          ? Math.max(0, Math.floor((nowClick - cur.studySessionRunningSince) / 1000))
          : 0;
      const focusToCommit =
        cur.studySessionUnsavedFocusSeconds + (cur.pomodoroPhase === 'focus' ? delta : 0);
      if (focusToCommit > 0) {
        commitStudyProgress(focusToCommit);
      }
      updateTimerState((prev, now) => {
        const stepDelta =
          prev.studySessionActive && prev.pomodoroRunning && prev.studySessionRunningSince !== null
            ? Math.max(0, Math.floor((now - prev.studySessionRunningSince) / 1000))
            : 0;
        const totalSecs = getPhaseTotalSecondsStatic(phase, prev.longBreakMinutes);
        return {
          ...prev,
          pomodoroRunning: false,
          pomodoroPhase: phase,
          pomodoroTargetEndAt: null,
          pomodoroPausedSecondsLeft: totalSecs,
          studySessionAccumulatedSeconds: prev.studySessionAccumulatedSeconds + stepDelta,
          studySessionUnsavedFocusSeconds: 0,
          studySessionRunningSince: null,
        };
      });
      if (autoTabTimeEnabledRef.current) {
        tabTrackAnchorRef.current = nowClick;
        setLiveTabDeltaSeconds(0);
      }
    },
    [commitStudyProgress, updateTimerState]
  );

  const setLongBreakMinutes = useCallback(
    (mins: 15 | 20 | 25 | 30) => {
      updateTimerState((prev) => ({
        ...prev,
        longBreakMinutes: mins,
        pomodoroPausedSecondsLeft:
          prev.pomodoroPhase === 'long_break' && !prev.pomodoroRunning
            ? mins * 60
            : prev.pomodoroPausedSecondsLeft,
      }));
    },
    [updateTimerState]
  );

  // Sync theme attribute + class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {}
  }, [theme]);

  useEffect(() => writeJson(STORAGE_KEYS.sound, soundEnabled), [soundEnabled]);
  useEffect(() => writeJson(STORAGE_KEYS.stage, activeStage), [activeStage]);
  useEffect(() => writeJson(STORAGE_KEYS.profile, profile), [profile]);
  useEffect(() => writeJson(STORAGE_KEYS.stats, stats), [stats]);
  useEffect(() => writeJson(STORAGE_KEYS.weeklySkills, weeklySkillProgress), [weeklySkillProgress]);
  useEffect(() => writeJson(STORAGE_KEYS.errors, errorNotebook), [errorNotebook]);
  useEffect(() => writeJson(STORAGE_KEYS.reviews, reviews), [reviews]);
  useEffect(() => writeJson(STORAGE_KEYS.schedule, weeklySchedule), [weeklySchedule]);
  useEffect(() => writeJson(STORAGE_KEYS.weeklyCronograma, weeklyCronograma), [weeklyCronograma]);
  useEffect(() => writeJson(STORAGE_KEYS.edital, editalTopics), [editalTopics]);
  useEffect(() => writeJson(STORAGE_KEYS.materias, materiasCatalog), [materiasCatalog]);
  useEffect(() => writeJson(STORAGE_KEYS.timerState, timerState), [timerState]);
  useEffect(() => writeJson(STORAGE_KEYS.chat, chatHistory), [chatHistory]);
  useEffect(() => writeJson(STORAGE_KEYS.simulados, simuladoHistory), [simuladoHistory]);
  useEffect(() => writeJson(STORAGE_KEYS.customQuestions, customQuestions), [customQuestions]);
  useEffect(() => writeJson(STORAGE_KEYS.operacao, operacaoState), [operacaoState]);

  // Also check for week rollover if tab stays open across Sunday midnight -> Monday
  useEffect(() => {
    const checkWeekRollover = () => {
      const currentWeekKey = getMondayWeekKey();
      setWeeklyCronograma((prev) => {
        if (prev.weekKey === currentWeekKey) return prev;
        return {
          ...prev,
          weekKey: currentWeekKey,
          rows: prev.rows.map((r) => ({ ...r, check1: false, check2: false })),
        };
      });
      setWeeklySkillProgress((prev) => {
        if (prev.weekKey === currentWeekKey) return prev;
        return createInitialWeeklySkills(currentWeekKey);
      });
      setOperacaoState((prev) => {
        if (prev.flagranteWeekKey === currentWeekKey) return prev;
        return {
          ...prev,
          flagranteWeekKey: currentWeekKey,
          flagranteConfirmed: false,
        };
      });
    };
    window.addEventListener('focus', checkWeekRollover);
    const interval = window.setInterval(checkWeekRollover, 60_000);
    return () => {
      window.removeEventListener('focus', checkWeekRollover);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    writeJson(STORAGE_KEYS.materiasByCareer, materiasByCareer);
  }, [materiasByCareer]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.referenceSources, referenceSources);
  }, [referenceSources]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.didacticGuides, didacticGuides);
  }, [didacticGuides]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const switchCareer = useCallback(
    (nextCareerId: CareerId) => {
      const targetConfig = getCareerConfig(nextCareerId);
      setProfile((prev) => ({
        ...prev,
        cargoAlvo: targetConfig.label,
      }));

      setMateriasByCareer((prevMap) => {
        const updatedMap = {
          ...prevMap,
          [activeCareerId]: materiasCatalog,
        };
        const targetSubjects =
          updatedMap[nextCareerId] && updatedMap[nextCareerId]!.length > 0
            ? ensureCareerCatalogSchema(updatedMap[nextCareerId]!, nextCareerId)
            : getInitialMateriasForCareer(nextCareerId);
        setMateriasCatalog(targetSubjects);
        return {
          ...updatedMap,
          [nextCareerId]: targetSubjects,
        };
      });

      const careerTopics = getEditalTopicsForCareer(nextCareerId);
      setEditalTopics((prevTopics) => {
        const byId = new Map(prevTopics.map((t) => [t.id, t]));
        return careerTopics.map((t) => byId.get(t.id) || t);
      });

      setWeeklyCronograma((prev) => ({
        ...prev,
        weekKey: getMondayWeekKey(),
        rows: buildWeightedCronogramaForCareer(nextCareerId),
        aiCareerId: nextCareerId,
      }));
    },
    [activeCareerId, materiasCatalog]
  );

  const updateProfile = useCallback(
    (next: UserProfile) => {
      const prevCareerId = resolveCareerIdFromCargo(profile.cargoAlvo);
      const nextCareerId = resolveCareerIdFromCargo(next.cargoAlvo);
      setProfile(next);
      setWeeklySchedule(generateBalancedWeeklySchedule(next.horasPorDia));
      if (nextCareerId !== prevCareerId) {
        setMateriasByCareer((prevMap) => {
          const updatedMap = {
            ...prevMap,
            [prevCareerId]: materiasCatalog,
          };
          const targetSubjects =
            updatedMap[nextCareerId] && updatedMap[nextCareerId]!.length > 0
              ? ensureCareerCatalogSchema(updatedMap[nextCareerId]!, nextCareerId)
              : getInitialMateriasForCareer(nextCareerId);
          setMateriasCatalog(targetSubjects);
          return {
            ...updatedMap,
            [nextCareerId]: targetSubjects,
          };
        });
        const careerTopics = getEditalTopicsForCareer(nextCareerId);
        setEditalTopics((prevTopics) => {
          const byId = new Map(prevTopics.map((t) => [t.id, t]));
          return careerTopics.map((t) => byId.get(t.id) || t);
        });
        setWeeklyCronograma((prev) => ({
          ...prev,
          weekKey: getMondayWeekKey(),
          rows: buildWeightedCronogramaForCareer(nextCareerId),
          aiCareerId: nextCareerId,
        }));
      }
    },
    [profile.cargoAlvo, materiasCatalog]
  );

  const scheduleSpacedReviews = useCallback(
    (discipline: Discipline, topic: string, questionId?: string) => {
      const now = new Date();
      const intervals: Array<{ label: '24h' | '7 dias' | '30 dias'; days: number }> = [
        { label: '24h', days: 1 },
        { label: '7 dias', days: 7 },
        { label: '30 dias', days: 30 },
      ];

      setReviews((prev) => {
        const newItems: ReviewScheduleItem[] = [];
        for (const iv of intervals) {
          const dueDate = addDaysIso(now, iv.days);
          const duplicate = prev.some(
            (r) =>
              r.discipline === discipline &&
              r.topic === topic &&
              r.intervalLabel === iv.label &&
              !r.completed
          );
          if (!duplicate) {
            newItems.push({
              id: `rev-${Date.now()}-${iv.days}-${Math.random().toString(36).slice(2, 6)}`,
              questionId,
              discipline,
              topic,
              intervalLabel: iv.label,
              dueDate,
              completed: false,
            });
          }
        }
        return [...newItems, ...prev];
      });
    },
    []
  );

  const recordQuestionAnswer = useCallback(
    (question: QuestionItem, selectedLetter: QuestionLetter) => {
      const isCorrect = selectedLetter === question.correctLetter;
      const today = getTodayIso();

      setStats((prev) => {
        let nextStreak = prev.streakDays;
        if (!prev.lastActiveDate) {
          nextStreak = 1;
        } else if (prev.lastActiveDate !== today) {
          const yesterday = addDaysIso(new Date(), -1);
          nextStreak = prev.lastActiveDate === yesterday ? prev.streakDays + 1 : 1;
        }

        const prevDisc = prev.byDiscipline[question.discipline] || { answered: 0, correct: 0 };
        const nextHistory = prev.studyDaysHistory.includes(today)
          ? prev.studyDaysHistory
          : [...prev.studyDaysHistory, today];
        return {
          ...prev,
          totalAnswered: prev.totalAnswered + 1,
          totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
          streakDays: nextStreak,
          lastActiveDate: today,
          studyDaysHistory: nextHistory,
          byDiscipline: {
            ...prev.byDiscipline,
            [question.discipline]: {
              answered: prevDisc.answered + 1,
              correct: prevDisc.correct + (isCorrect ? 1 : 0),
            },
          },
        };
      });

      if (isCorrect) {
        const currentWeekKey = getMondayWeekKey();
        setWeeklySkillProgress((prev) => {
          const base =
            prev.weekKey === currentWeekKey
              ? prev
              : createInitialWeeklySkills(currentWeekKey);
          return {
            weekKey: currentWeekKey,
            correctByDiscipline: {
              ...base.correctByDiscipline,
              [question.discipline]: (base.correctByDiscipline[question.discipline] || 0) + 1,
            },
          };
        });
      }

      const nowIso = new Date().toISOString();
      if (!isCorrect) {
        setErrorNotebook((prev) => {
          const existingIdx = prev.findIndex((e) => e.questionId === question.id);
          if (existingIdx >= 0) {
            const updated = [...prev];
            updated[existingIdx] = {
              ...updated[existingIdx],
              wrongCount: updated[existingIdx].wrongCount + 1,
              status: 'pendente',
              lastAttemptAt: nowIso,
              lastSelectedLetter: selectedLetter,
            };
            return updated;
          }
          return [
            {
              questionId: question.id,
              question,
              wrongCount: 1,
              status: 'pendente',
              firstWrongAt: nowIso,
              lastAttemptAt: nowIso,
              lastSelectedLetter: selectedLetter,
            },
            ...prev,
          ];
        });
        scheduleSpacedReviews(question.discipline, question.topic, question.id);
      } else {
        // If it was in error notebook as pendente, mark as abatido!
        setErrorNotebook((prev) =>
          prev.map((entry) =>
            entry.questionId === question.id && entry.status === 'pendente'
              ? {
                  ...entry,
                  status: 'abatido',
                  lastAttemptAt: nowIso,
                  lastSelectedLetter: selectedLetter,
                }
              : entry
          )
        );
      }

      return isCorrect;
    },
    [scheduleSpacedReviews]
  );

  const addCustomQuestion = useCallback((q: QuestionItem) => {
    setCustomQuestions((prev) => {
      if (prev.some((item) => item.id === q.id)) return prev;
      return [q, ...prev];
    });
  }, []);

  const addCustomQuestions = useCallback((questions: QuestionItem[]) => {
    setCustomQuestions((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const fresh = questions.filter((q) => !existingIds.has(q.id));
      return [...fresh, ...prev];
    });
  }, []);

  const toggleScheduleBlock = useCallback(
    (blockId: string) => {
      const prevList = weeklyScheduleRef.current;
      const nextList = prevList.map((b) =>
        b.id === blockId ? { ...b, completed: !b.completed } : b
      );
      setWeeklySchedule(nextList);

      const toggled = nextList.find((b) => b.id === blockId);
      if (toggled && toggled.completed) {
        const dayBlocks = nextList.filter((b) => b.dayIndex === toggled.dayIndex);
        if (dayBlocks.length > 0 && dayBlocks.every((b) => b.completed)) {
          recordStudiedDay(getDateIsoForCronogramaRow(getMondayWeekKey(), toggled.dayIndex));
        }
      }
    },
    [recordStudiedDay]
  );

  const toggleReviewComplete = useCallback((reviewId: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, completed: !r.completed } : r))
    );
  }, []);

  const toggleEditalTopicField = useCallback(
    (topicId: string, field: 'entender' | 'praticar' | 'revisar') => {
      setEditalTopics((prev) => {
        const next = prev.map((t) =>
          t.id === topicId ? { ...t, [field]: !t[field] } : t
        );
        const changed = next.find((t) => t.id === topicId);
        if (changed && changed[field] && field === 'entender') {
          scheduleSpacedReviews(changed.discipline, changed.title);
        }
        return next;
      });
    },
    [scheduleSpacedReviews]
  );

  const markErrorReviewed = useCallback((questionId: string, reviewed?: boolean) => {
    const nowIso = new Date().toISOString();
    let becameReviewed = false;

    setErrorNotebook((prev) =>
      prev.map((e) => {
        if (e.questionId !== questionId) return e;
        const targetReviewed = reviewed !== undefined ? reviewed : e.status === 'pendente';
        becameReviewed = targetReviewed;
        return {
          ...e,
          status: targetReviewed ? 'abatido' : 'pendente',
          reviewedAt: targetReviewed ? nowIso : undefined,
        };
      })
    );

    if (becameReviewed) {
      setReviews((prev) =>
        prev.map((r) => (r.questionId === questionId && !r.completed ? { ...r, completed: true } : r))
      );
    }
  }, []);

  const toggleErrorStatus = useCallback(
    (questionId: string) => {
      markErrorReviewed(questionId);
    },
    [markErrorReviewed]
  );

  const updateErrorDifficultyNote = useCallback((questionId: string, note: string) => {
    setErrorNotebook((prev) =>
      prev.map((e) =>
        e.questionId === questionId ? { ...e, personalDifficultyNote: note } : e
      )
    );
  }, []);

  const saveSimuladoAttempt = useCallback((attempt: SimuladoAttempt) => {
    setSimuladoHistory((prev) => [attempt, ...prev].slice(0, 20));
  }, []);

  // Compute bottlenecks for active career disciplines with >= 2 answered and accuracy < 65%
  const activeCareerDisciplineNames = activeCareerConfig.disciplines.map((d) => d.discipline);
  const bottlenecks = activeCareerDisciplineNames
    .map((disc) => {
      const s = stats.byDiscipline[disc] || { answered: 0, correct: 0 };
      const rate = s.answered > 0 ? Math.round((s.correct / s.answered) * 100) : null;
      return { discipline: disc, answered: s.answered, correct: s.correct, rate };
    })
    .filter((d) => d.answered >= 2 && d.rate !== null && d.rate < 65);

  const accuracyRate =
    stats.totalAnswered > 0
      ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
      : 0;

  const pendingErrorsCount = errorNotebook.filter((e) => e.status === 'pendente').length;
  const todayIso = getTodayIso();
  const dueReviewsCount = reviews.filter((r) => !r.completed && r.dueDate <= todayIso).length;

  const toggleWeeklyCronogramaCheck = useCallback(
    (rowId: string, block: 1 | 2) => {
      const prevState = weeklyCronogramaRef.current;
      const prevRow = prevState.rows.find((r) => r.id === rowId);
      const nextRows = prevState.rows.map((r) =>
        r.id === rowId
          ? { ...r, [block === 1 ? 'check1' : 'check2']: !r[block === 1 ? 'check1' : 'check2'] }
          : r
      );
      setWeeklyCronograma({
        ...prevState,
        rows: nextRows,
      });

      const nextRow = nextRows.find((r) => r.id === rowId);
      if (
        prevRow &&
        nextRow &&
        !(prevRow.check1 && prevRow.check2) &&
        nextRow.check1 &&
        nextRow.check2
      ) {
        recordStudiedDay(getDateIsoForCronogramaRow(prevState.weekKey, nextRow.dayIndex));
      }
    },
    [recordStudiedDay]
  );

  const updateWeeklyCronogramaField = useCallback(
    (
      rowId: string,
      field: keyof Pick<WeeklyCronogramaRow, 'dia' | 'bloco1' | 'meta1' | 'bloco2' | 'meta2'>,
      value: string
    ) => {
      setWeeklyCronograma((prev) => ({
        ...prev,
        rows: prev.rows.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)),
      }));
    },
    []
  );

  const updateExecutionRuleField = useCallback(
    (
      ruleId: string,
      field: keyof Pick<ExecutionRuleRow, 'etapa' | 'tempoProporcional' | 'pratica'>,
      value: string
    ) => {
      setWeeklyCronograma((prev) => ({
        ...prev,
        executionRules: prev.executionRules.map((rule) =>
          rule.id === ruleId ? { ...rule, [field]: value } : rule
        ),
      }));
    },
    []
  );

  const resetWeeklyChecks = useCallback(() => {
    const currentWeekKey = getMondayWeekKey();
    setWeeklyCronograma((prev) => ({
      ...prev,
      weekKey: currentWeekKey,
      rows: prev.rows.map((r) => ({ ...r, check1: false, check2: false })),
    }));
  }, []);

  const restoreDefaultCronograma = useCallback(() => {
    setWeeklyCronograma({
      weekKey: getMondayWeekKey(),
      rows:
        activeCareerId === DEFAULT_CAREER_ID
          ? DEFAULT_WEEKLY_CRONOGRAMA_ROWS
          : buildWeightedCronogramaForCareer(activeCareerId),
      executionRules: DEFAULT_EXECUTION_RULES,
    });
  }, [activeCareerId]);

  const applySuggestedCronograma = useCallback(
    (rows: WeeklyCronogramaRow[], rationale: string, careerId: CareerId) => {
      setWeeklyCronograma((prev) => ({
        ...prev,
        weekKey: getMondayWeekKey(),
        rows,
        aiRationale: rationale,
        aiGeneratedAt: new Date().toISOString(),
        aiCareerId: careerId,
      }));
    },
    []
  );

  const addOrUpdateReferenceSource = useCallback(
    (source: ReferenceSourceItem, extractedQuestions: QuestionItem[] = []) => {
      setReferenceSources((prev) => {
        const existsIdx = prev.findIndex((s) => s.id === source.id);
        if (existsIdx >= 0) {
          const next = [...prev];
          next[existsIdx] = { ...prev[existsIdx], ...source };
          return next;
        }
        return [source, ...prev];
      });
      if (extractedQuestions.length > 0) {
        addCustomQuestions(extractedQuestions);
      }
    },
    [addCustomQuestions]
  );

  const toggleReferenceSourceActive = useCallback((id: string) => {
    setReferenceSources((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, active: !s.active, updatedAt: new Date().toISOString() } : s
      )
    );
  }, []);

  const deleteReferenceSource = useCallback((id: string) => {
    setReferenceSources((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const saveDidacticGuide = useCallback((guide: DidacticGuideData) => {
    const key = `${guide.careerId}::${guide.subtopicId}`;
    setDidacticGuides((prev) => ({
      ...prev,
      [key]: guide,
    }));
  }, []);

  const saveGuideToSubtopicNotebook = useCallback(
    (subjectId: string, subtopicId: string, guide: DidacticGuideData) => {
      const formattedText = [
        `📘 GUIA DIDÁTICO (${guide.banca}) — ${guide.topicTitle}`,
        '',
        `1) ENTENDA SEM COMPLICAÇÃO:`,
        guide.entendaSemComplicacao,
        '',
        `2) PONTOS ESSENCIAIS (O QUE CAI):`,
        ...guide.pontosEssenciais.topicos.map(
          (t) => `• ${t.titulo}: ${t.explicacao}${t.termosChave.length ? ` [Termos: ${t.termosChave.join(', ')}]` : ''}`
        ),
        ...(guide.pontosEssenciais.tabelaComparativa
          ? [
              '',
              `📊 ${guide.pontosEssenciais.tabelaComparativa.titulo}:`,
              guide.pontosEssenciais.tabelaComparativa.colunas.join(' | '),
              ...guide.pontosEssenciais.tabelaComparativa.linhas.map((r) => r.join(' | ')),
            ]
          : []),
        '',
        `3) EXEMPLO PRÁTICO:`,
        guide.exemploPratico,
        '',
        `4) RADAR DE PEGADINHAS (${guide.banca}):`,
        ...guide.radarPegadinhas.map((p) => `⚠️ ${p}`),
        '',
        `5) RESUMO DE BOLSO:`,
        ...guide.resumoBolso.slice(0, 3).map((b) => `✓ ${b}`),
      ].join('\n');

      setMateriasCatalog((prev) =>
        prev.map((subj) => {
          if (subj.id !== subjectId) return subj;
          return {
            ...subj,
            items: subj.items.map((item) =>
              item.id === subtopicId ? { ...item, bodyText: formattedText } : item
            ),
          };
        })
      );
    },
    []
  );

  // Matérias (Edital Verticalizado completo + edição/adição/exclusão)
  const toggleMateriaCheck = useCallback(
    (subjectId: string, itemId: string, field: 'visto' | 'revisionado') => {
      setMateriasCatalog((prev) =>
        prev.map((subj) => {
          if (subj.id !== subjectId) return subj;
          return {
            ...subj,
            items: subj.items.map((item) =>
              item.id === itemId ? { ...item, [field]: !item[field] } : item
            ),
          };
        })
      );
    },
    []
  );

  const addMateriaSubject = useCallback(
    (input: {
      name: string;
      questoesProva: number;
      categoria: MateriaSubject['categoria'];
      resumo: string;
    }): string => {
      const id = `mat-subj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const cleanName = input.name.trim() || 'Nova Disciplina';
      const newSubj: MateriaSubject = {
        id,
        name: cleanName,
        questoesProva: Math.max(0, Number(input.questoesProva) || 0),
        categoria: input.categoria || 'Personalizada',
        resumo: input.resumo.trim(),
        items: [],
        isCustom: true,
      };
      setMateriasCatalog((prev) => [...prev, newSubj]);
      return id;
    },
    []
  );

  const updateMateriaSubject = useCallback(
    (
      subjectId: string,
      updates: Partial<Pick<MateriaSubject, 'name' | 'questoesProva' | 'categoria' | 'resumo'>>
    ) => {
      setMateriasCatalog((prev) =>
        prev.map((subj) => {
          if (subj.id !== subjectId) return subj;
          return {
            ...subj,
            ...(typeof updates.name === 'string' ? { name: updates.name } : {}),
            ...(typeof updates.questoesProva === 'number'
              ? { questoesProva: Math.max(0, updates.questoesProva) }
              : {}),
            ...(updates.categoria ? { categoria: updates.categoria } : {}),
            ...(typeof updates.resumo === 'string' ? { resumo: updates.resumo } : {}),
          };
        })
      );
    },
    []
  );

  const deleteMateriaSubject = useCallback((subjectId: string) => {
    setMateriasCatalog((prev) => prev.filter((subj) => subj.id !== subjectId));
  }, []);

  const addMateriaItem = useCallback(
    (
      subjectId: string,
      input: { code: string; title: string; bodyText?: string; naProva?: string }
    ) => {
      const newItem: MateriaSubtopic = {
        id: `mat-item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code: input.code.trim(),
        title: input.title.trim() || 'Novo Tópico',
        bodyText: (input.bodyText || '').trim(),
        visto: false,
        revisionado: false,
        naProva: input.naProva?.trim() || undefined,
        isCustom: true,
      };
      setMateriasCatalog((prev) =>
        prev.map((subj) =>
          subj.id === subjectId ? { ...subj, items: [...subj.items, newItem] } : subj
        )
      );
    },
    []
  );

  const updateMateriaItem = useCallback(
    (
      subjectId: string,
      itemId: string,
      updates: Partial<Pick<MateriaSubtopic, 'code' | 'title' | 'bodyText' | 'naProva'>>
    ) => {
      setMateriasCatalog((prev) =>
        prev.map((subj) => {
          if (subj.id !== subjectId) return subj;
          return {
            ...subj,
            items: subj.items.map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    ...(typeof updates.code === 'string' ? { code: updates.code } : {}),
                    ...(typeof updates.title === 'string' ? { title: updates.title } : {}),
                    ...(typeof updates.bodyText === 'string'
                      ? { bodyText: updates.bodyText }
                      : {}),
                    ...(updates.naProva !== undefined
                      ? { naProva: updates.naProva.trim() || undefined }
                      : {}),
                  }
                : item
            ),
          };
        })
      );
    },
    []
  );

  const deleteMateriaItem = useCallback((subjectId: string, itemId: string) => {
    setMateriasCatalog((prev) =>
      prev.map((subj) =>
        subj.id === subjectId
          ? { ...subj, items: subj.items.filter((item) => item.id !== itemId) }
          : subj
      )
    );
  }, []);

  const restoreDefaultMaterias = useCallback(() => {
    setMateriasCatalog(getInitialMateriasForCareer(activeCareerId));
  }, [activeCareerId]);

  const applyRemoteWorkspaceProgress = useCallback(
    (payload: Record<string, unknown>) => {
      const currentWeekKey = getMondayWeekKey();

      if (payload.theme === 'light' || payload.theme === 'dark') {
        setThemeState(payload.theme);
      }
      if (typeof payload.soundEnabled === 'boolean') {
        setSoundEnabled(payload.soundEnabled);
      }
      if (
        typeof payload.activeStage === 'number' &&
        payload.activeStage >= 1 &&
        payload.activeStage <= 5
      ) {
        setActiveStage(payload.activeStage as StudyStage);
      }

      if (isPlainObject(payload.stats)) {
        const rawStats = payload.stats;
        const base = createInitialStats();
        const mergedByDiscipline = { ...base.byDiscipline };
        if (isPlainObject(rawStats.byDiscipline)) {
          for (const [rawKey, val] of Object.entries(rawStats.byDiscipline)) {
            if (!isPlainObject(val)) continue;
            const normKey = normalizeDiscipline(rawKey);
            const existing = mergedByDiscipline[normKey] || { answered: 0, correct: 0 };
            mergedByDiscipline[normKey] = {
              answered: existing.answered + Math.max(0, Number(val.answered) || 0),
              correct: existing.correct + Math.max(0, Number(val.correct) || 0),
            };
          }
        }
        setStats({
          totalAnswered: Math.max(0, Number(rawStats.totalAnswered) || 0),
          totalCorrect: Math.max(0, Number(rawStats.totalCorrect) || 0),
          streakDays: Math.max(0, Number(rawStats.streakDays) || 0),
          lastActiveDate:
            typeof rawStats.lastActiveDate === 'string' ? rawStats.lastActiveDate : null,
          totalStudySeconds: Math.max(0, Number(rawStats.totalStudySeconds) || 0),
          studyDaysHistory: Array.isArray(rawStats.studyDaysHistory)
            ? rawStats.studyDaysHistory.filter((d): d is string => typeof d === 'string')
            : [],
          byDiscipline: mergedByDiscipline,
        });
      }

      if (isPlainObject(payload.weeklySkillProgress)) {
        const rawSkills = payload.weeklySkillProgress;
        const base = createInitialWeeklySkills(currentWeekKey);
        if (rawSkills.weekKey === currentWeekKey && isPlainObject(rawSkills.correctByDiscipline)) {
          const merged = { ...base.correctByDiscipline };
          for (const [rawKey, val] of Object.entries(rawSkills.correctByDiscipline)) {
            const normKey = normalizeDiscipline(rawKey);
            merged[normKey] = (merged[normKey] || 0) + Math.max(0, Number(val) || 0);
          }
          setWeeklySkillProgress({
            weekKey: currentWeekKey,
            correctByDiscipline: merged,
          });
        } else {
          setWeeklySkillProgress(base);
        }
      }

      if (isPlainObject(payload.operacaoState)) {
        const rawOp = payload.operacaoState;
        setOperacaoState({
          bonusUnlockedCount: Math.max(0, Number(rawOp.bonusUnlockedCount) || 0),
          openedClueIds: Array.isArray(rawOp.openedClueIds)
            ? rawOp.openedClueIds.filter((id): id is number => typeof id === 'number')
            : [],
          interrogatedByClue: {},
          acknowledgedUnlockedCount: Math.max(0, Number(rawOp.acknowledgedUnlockedCount) || 0),
          caseSolved: Boolean(rawOp.caseSolved),
          flagranteWeekKey: currentWeekKey,
          flagranteConfirmed: Boolean(rawOp.flagranteConfirmed),
          lastFlagraDefeatStudySeconds:
            typeof rawOp.lastFlagraDefeatStudySeconds === 'number'
              ? rawOp.lastFlagraDefeatStudySeconds
              : null,
        });
      }

      if (isPlainObject(payload.weeklyCronograma)) {
        const rawCron = payload.weeklyCronograma;
        const rows =
          Array.isArray(rawCron.rows) &&
          rawCron.rows.length === 7 &&
          rawCron.rows.every(isPlainObject)
            ? (rawCron.rows as unknown as WeeklyCronogramaRow[])
            : DEFAULT_WEEKLY_CRONOGRAMA_ROWS;
        const executionRules =
          Array.isArray(rawCron.executionRules) &&
          rawCron.executionRules.length > 0 &&
          rawCron.executionRules.every(isPlainObject)
            ? (rawCron.executionRules as unknown as ExecutionRuleRow[])
            : DEFAULT_EXECUTION_RULES;
        const aiMeta = {
          ...(typeof rawCron.aiRationale === 'string' ? { aiRationale: rawCron.aiRationale } : {}),
          ...(typeof rawCron.aiGeneratedAt === 'string' ? { aiGeneratedAt: rawCron.aiGeneratedAt } : {}),
          ...(typeof rawCron.aiCareerId === 'string' ? { aiCareerId: rawCron.aiCareerId as CareerId } : {}),
        };
        if (rawCron.weekKey !== currentWeekKey) {
          setWeeklyCronograma({
            weekKey: currentWeekKey,
            rows: rows.map((r) => ({ ...r, check1: false, check2: false })),
            executionRules,
            ...aiMeta,
          });
        } else {
          setWeeklyCronograma({
            weekKey: currentWeekKey,
            rows,
            executionRules,
            ...aiMeta,
          });
        }
      }

      if (isPlainObject(payload.timerState)) {
        const rawTimer = payload.timerState;
        const longMins: 15 | 20 | 25 | 30 =
          rawTimer.longBreakMinutes === 15 ||
          rawTimer.longBreakMinutes === 20 ||
          rawTimer.longBreakMinutes === 25 ||
          rawTimer.longBreakMinutes === 30
            ? rawTimer.longBreakMinutes
            : 20;
        const phase: PomodoroPhase =
          rawTimer.pomodoroPhase === 'focus' ||
          rawTimer.pomodoroPhase === 'short_break' ||
          rawTimer.pomodoroPhase === 'long_break'
            ? rawTimer.pomodoroPhase
            : 'focus';

        const nextTimer: TimerPersistedState = {
          longBreakMinutes: longMins,
          pomodoroPhase: phase,
          pomodoroCompletedBlocks: Math.max(
            0,
            Math.min(4, Number(rawTimer.pomodoroCompletedBlocks) || 0)
          ),
          pomodoroRunning: Boolean(rawTimer.pomodoroRunning),
          pomodoroTargetEndAt:
            typeof rawTimer.pomodoroTargetEndAt === 'number' &&
            Number.isFinite(rawTimer.pomodoroTargetEndAt)
              ? rawTimer.pomodoroTargetEndAt
              : null,
          pomodoroPausedSecondsLeft:
            typeof rawTimer.pomodoroPausedSecondsLeft === 'number' &&
            Number.isFinite(rawTimer.pomodoroPausedSecondsLeft)
              ? Math.max(0, Math.floor(rawTimer.pomodoroPausedSecondsLeft))
              : getPhaseTotalSecondsStatic(phase, longMins),
          studySessionActive: Boolean(rawTimer.studySessionActive),
          studySessionAccumulatedSeconds: Math.max(
            0,
            Math.floor(Number(rawTimer.studySessionAccumulatedSeconds) || 0)
          ),
          studySessionUnsavedFocusSeconds: Math.max(
            0,
            Math.floor(Number(rawTimer.studySessionUnsavedFocusSeconds) || 0)
          ),
          studySessionRunningSince:
            typeof rawTimer.studySessionRunningSince === 'number' &&
            Number.isFinite(rawTimer.studySessionRunningSince)
              ? rawTimer.studySessionRunningSince
              : null,
          lastStudySummary:
            isPlainObject(rawTimer.lastStudySummary) &&
            typeof rawTimer.lastStudySummary.addedSeconds === 'number' &&
            typeof rawTimer.lastStudySummary.at === 'string'
              ? {
                  addedSeconds: rawTimer.lastStudySummary.addedSeconds,
                  at: rawTimer.lastStudySummary.at,
                }
              : null,
        };

        const now = Date.now();
        writeJson(STORAGE_KEYS.timerState, nextTimer);
        timerStateRef.current = nextTimer;
        setTimerState(nextTimer);
        setNowMs(now);

        if (
          nextTimer.pomodoroRunning &&
          nextTimer.pomodoroTargetEndAt !== null &&
          now >= nextTimer.pomodoroTargetEndAt
        ) {
          reconcileTimers(now);
        } else if (!nextTimer.pomodoroRunning && nextTimer.pomodoroPhase === 'focus') {
          setPomodoroAlert(null);
        }
      }
    },
    [reconcileTimers]
  );

  const applyRemoteStudyRecords = useCallback((payload: Record<string, unknown>) => {
    if (Array.isArray(payload.errorNotebook)) {
      const cleanedErrors = payload.errorNotebook
        .filter((entry): entry is ErrorNotebookEntry => isPlainObject(entry) && isPlainObject(entry.question))
        .map((entry) => ({
          ...entry,
          question: {
            ...entry.question,
            discipline: normalizeDiscipline(String(entry.question.discipline || '')),
          },
        }));
      setErrorNotebook(cleanedErrors);
    }

    if (Array.isArray(payload.reviews)) {
      const cleanedReviews = payload.reviews
        .filter((rev): rev is ReviewScheduleItem => isPlainObject(rev) && typeof rev.id === 'string')
        .map((rev) => ({
          ...rev,
          discipline: normalizeDiscipline(String(rev.discipline || '')),
        }));
      setReviews(cleanedReviews);
    }

    if (Array.isArray(payload.editalTopics)) {
      const cleanedEdital = payload.editalTopics
        .filter((t): t is EditalTopic => isPlainObject(t) && typeof t.id === 'string')
        .map((t) => ({
          ...t,
          discipline: normalizeDiscipline(String(t.discipline || '')),
        }));
      const existingIds = new Set(cleanedEdital.map((t) => t.id));
      const careerTopics = getEditalTopicsForCareer(activeCareerIdRef.current);
      const missing = careerTopics.filter((t) => !existingIds.has(t.id));
      setEditalTopics([...cleanedEdital, ...missing]);
    }
  }, []);

  const applyRemoteSimuladosBank = useCallback((payload: Record<string, unknown>) => {
    if (Array.isArray(payload.simuladoHistory)) {
      const cleanedSimulados = payload.simuladoHistory
        .filter((attempt): attempt is SimuladoAttempt => isPlainObject(attempt) && typeof attempt.id === 'string')
        .map((attempt) => ({
          ...attempt,
          questions: (Array.isArray(attempt.questions) ? attempt.questions : [])
            .filter((q) => isPlainObject(q))
            .map((q) => ({
              ...q,
              discipline: normalizeDiscipline(String(q.discipline || '')),
            })),
        }));
      setSimuladoHistory(cleanedSimulados);
    }

    if (Array.isArray(payload.customQuestions)) {
      const cleanedQuestions = payload.customQuestions
        .filter((q): q is QuestionItem => isPlainObject(q) && typeof q.id === 'string')
        .map((q) => ({
          ...q,
          discipline: normalizeDiscipline(String(q.discipline || '')),
        }));
      setCustomQuestions(cleanedQuestions);
    }
  }, []);

  const applyRemoteFoxChat = useCallback((payload: Record<string, unknown>) => {
    if (Array.isArray(payload.chatHistory)) {
      const cleanedChat = payload.chatHistory.filter(
        (msg): msg is ChatMessage => isPlainObject(msg) && typeof msg.id === 'string'
      );
      setChatHistory(cleanedChat);
    }
  }, []);

  const applyRemoteMaterias = useCallback((subjects: unknown[]) => {
    const currentCareer = activeCareerIdRef.current;
    const sanitized = ensureCareerCatalogSchema(sanitizeMateriasCatalog(subjects), currentCareer);
    setMateriasCatalog(sanitized);
    setMateriasByCareer((prev) => ({
      ...prev,
      [currentCareer]: sanitized,
    }));
  }, []);

  const applyRemoteLearningResources = useCallback((payload: Record<string, unknown>) => {
    if (typeof payload.activeCareerId === 'string') {
      const remoteCareerId = resolveCareerIdFromCargo(payload.activeCareerId);
      const prevCareerId = activeCareerIdRef.current;
      const cfg = getCareerConfig(remoteCareerId);
      setProfile((prev) =>
        resolveCareerIdFromCargo(prev.cargoAlvo) === remoteCareerId
          ? prev
          : { ...prev, cargoAlvo: cfg.label }
      );
      if (remoteCareerId !== prevCareerId) {
        const careerTopics = getEditalTopicsForCareer(remoteCareerId);
        setEditalTopics((prevTopics) => {
          const byId = new Map(prevTopics.map((t) => [t.id, t]));
          return careerTopics.map((t) => byId.get(t.id) || t);
        });
        const cachedForCareer = materiasByCareerRef.current[remoteCareerId];
        if (cachedForCareer && cachedForCareer.length > 0) {
          setMateriasCatalog(ensureCareerCatalogSchema(cachedForCareer, remoteCareerId));
        }
      }
    }

    if (Array.isArray(payload.referenceSources)) {
      const cleaned = payload.referenceSources
        .filter((s): s is ReferenceSourceItem => isPlainObject(s) && typeof s.id === 'string');
      if (cleaned.length > 0) {
        setReferenceSources(cleaned);
      }
    }

    const rawGuides = Array.isArray(payload.didacticGuides)
      ? payload.didacticGuides
      : isPlainObject(payload.didacticGuides)
        ? Object.values(payload.didacticGuides)
        : null;
    if (rawGuides) {
      const nextGuides: Record<string, DidacticGuideData> = {};
      for (const g of rawGuides) {
        if (isPlainObject(g) && typeof g.subtopicId === 'string') {
          const cid = resolveCareerIdFromCargo(String(g.careerId || 'pcmg_investigador'));
          nextGuides[`${cid}::${g.subtopicId}`] = g as unknown as DidacticGuideData;
        }
      }
      setDidacticGuides((prev) => ({ ...prev, ...nextGuides }));
    }
  }, []);

  return {
    theme,
    toggleTheme,
    soundEnabled,
    setSoundEnabled,
    activeStage,
    setActiveStage,
    profile,
    activeCareerId,
    activeCareerConfig,
    switchCareer,
    updateProfile,
    stats,
    weeklySkillProgress,
    accuracyRate,
    bottlenecks,
    errorNotebook,
    pendingErrorsCount,
    toggleErrorStatus,
    markErrorReviewed,
    updateErrorDifficultyNote,
    reviews,
    dueReviewsCount,
    scheduleSpacedReviews,
    toggleReviewComplete,
    weeklySchedule,
    toggleScheduleBlock,
    regenerateSchedule: () =>
      setWeeklySchedule(generateBalancedWeeklySchedule(profile.horasPorDia)),
    weeklyCronograma,
    toggleWeeklyCronogramaCheck,
    updateWeeklyCronogramaField,
    updateExecutionRuleField,
    resetWeeklyChecks,
    restoreDefaultCronograma,
    applySuggestedCronograma,
    editalTopics,
    toggleEditalTopicField,
    materiasCatalog,
    toggleMateriaCheck,
    addMateriaSubject,
    updateMateriaSubject,
    deleteMateriaSubject,
    addMateriaItem,
    updateMateriaItem,
    deleteMateriaItem,
    restoreDefaultMaterias,
    referenceSources,
    addOrUpdateReferenceSource,
    toggleReferenceSourceActive,
    deleteReferenceSource,
    didacticGuides,
    saveDidacticGuide,
    saveGuideToSubtopicNotebook,
    chatHistory,
    setChatHistory,
    simuladoHistory,
    saveSimuladoAttempt,
    customQuestions,
    addCustomQuestion,
    addCustomQuestions,
    recordQuestionAnswer,
    timerState,
    pomodoroPhase: timerState.pomodoroPhase,
    pomodoroCompletedBlocks: timerState.pomodoroCompletedBlocks,
    pomodoroSecondsLeft,
    pomodoroTotalSeconds: getPhaseTotalSeconds(timerState.pomodoroPhase),
    pomodoroRunning: timerState.pomodoroRunning,
    pomodoroAlert,
    dismissPomodoroAlert,
    confirmStartPomodoroBreak,
    restartPomodoroFocusFromAlert,
    longBreakMinutes: timerState.longBreakMinutes,
    setLongBreakMinutes,
    togglePomodoro,
    resetPomodoro,
    switchPomodoroPhase,
    studySessionActive: timerState.studySessionActive,
    studySessionElapsedSeconds,
    liveStudyDeltaSeconds,
    autoTabTimeEnabled,
    toggleAutoTabTime,
    logManualStudyTime,
    lastStudySummary: timerState.lastStudySummary,
    startStudySession,
    toggleStudyPause,
    endStudySession,
    operacaoState,
    applyRemoteWorkspaceProgress,
    applyRemoteStudyRecords,
    applyRemoteSimuladosBank,
    applyRemoteFoxChat,
    applyRemoteLearningResources,
    applyRemoteMaterias,
  };
}
