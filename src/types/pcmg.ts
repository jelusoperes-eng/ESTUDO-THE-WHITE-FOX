export type ThemeMode = 'light' | 'dark';

export type AppTab = 'overview' | 'fox' | 'bank' | 'simulados' | 'agenda' | 'materias' | 'caderno';

export type StudyStage = 1 | 2 | 3 | 4 | 5;

export type CareerId =
  | 'pcmg_investigador'
  | 'pmmg_soldado'
  | 'pmmg_oficial'
  | 'cbmmg_soldado'
  | 'cbmmg_oficial'
  | 'trt4_tecnico'
  | 'trt4_analista';

export type Discipline = string;

export type BancaStyle =
  | 'FGV (Casos Concretos)'
  | 'CRS / FUNDEP (PMMG)'
  | 'CRS (PMMG Oficial)'
  | 'IDECAN / AOCP (CBMMG)'
  | 'FCC (Literalidade e Casos)'
  | 'MG Histórico (FUMARC/FUNDEP)'
  | string;

export type QuestionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export interface QuestionAlternative {
  letter: QuestionLetter;
  text: string;
}

export interface QuestionItem {
  id: string;
  discipline: Discipline;
  topic: string;
  banca: BancaStyle;
  year?: string;
  isTrapFocus: boolean; // "Onde a banca derruba"
  enunciado: string;
  baseText?: string;
  baseTextTitle?: string;
  highlights: string[]; // Key terms to render bold + colored
  alternatives: QuestionAlternative[];
  correctLetter: QuestionLetter;
  dissection: Record<QuestionLetter, string>;
  bizu: string;
  shortcutTip?: string;
  militarySuccess?: string;
  militaryError?: string;
  source?: string;
  sourceId?: string;
  sourceTitle?: string;
  subitemId?: string;
  careerIds?: CareerId[];
}

export interface CareerDisciplineWeight {
  discipline: Discipline;
  questoesProva: number;
  peso?: number;
  priority: 'Alta' | 'Média' | 'Base';
  categoria: 'Conhecimentos Básicos' | 'Conhecimentos Específicos';
}

export interface CareerProfileConfig {
  id: CareerId;
  label: string;
  shortLabel: string;
  orgao: string;
  cargo: string;
  banca: string;
  bancaStyle: BancaStyle;
  totalQuestions: number;
  description: string;
  disciplines: CareerDisciplineWeight[];
}

export interface ReferenceSourceItem {
  id: string;
  title: string;
  kind: 'drive_folder' | 'link' | 'pdf';
  url?: string;
  fileName?: string;
  extractedText: string;
  active: boolean;
  extractedQuestionCount: number;
  statusNote?: string;
  isDefault?: boolean;
  addedAt: string;
  updatedAt: string;
}

export interface DidacticEssentialPoint {
  titulo: string;
  explicacao: string;
  termosChave: string[];
}

export interface DidacticTable {
  titulo: string;
  colunas: string[];
  linhas: string[][];
}

export interface DidacticGuideData {
  subtopicId: string;
  discipline: string;
  topicTitle: string;
  careerId: CareerId;
  banca: string;
  simplerMode: boolean;
  entendaSemComplicacao: string;
  pontosEssenciais: {
    topicos: DidacticEssentialPoint[];
    tabelaComparativa?: DidacticTable;
  };
  exemploPratico: string;
  radarPegadinhas: string[];
  resumoBolso: string[];
  sourcesUsed: string[];
  updatedAt: string;
}

export interface UserProfile {
  nomeGuerra: string;
  cargoAlvo: string;
  horasPorDia: number;
  turnoHorario: string; // e.g. "07:00"
  onboardingDone: boolean;
  avatarUrl?: string;
  bio?: string;
}

export type PomodoroPhase = 'focus' | 'short_break' | 'long_break';

export interface PomodoroCompletionAlert {
  id: string;
  blockNumber: number;
  nextPhase: Exclude<PomodoroPhase, 'focus'>;
  nextDurationMinutes: number;
  triggeredAt: string;
}

export interface DisciplineStat {
  answered: number;
  correct: number;
}

export interface UserStats {
  totalAnswered: number;
  totalCorrect: number;
  streakDays: number;
  lastActiveDate: string | null;
  totalStudySeconds: number;
  studyDaysHistory: string[];
  byDiscipline: Record<Discipline, DisciplineStat>;
}

export interface WeeklySkillProgress {
  weekKey: string;
  correctByDiscipline: Record<Discipline, number>;
}

export interface ErrorNotebookEntry {
  questionId: string;
  question: QuestionItem;
  wrongCount: number;
  status: 'pendente' | 'abatido';
  firstWrongAt: string;
  lastAttemptAt: string;
  lastSelectedLetter: QuestionLetter;
  reviewedAt?: string;
  personalDifficultyNote?: string;
}

export interface ReviewScheduleItem {
  id: string;
  questionId?: string;
  discipline: Discipline;
  topic: string;
  intervalLabel: '24h' | '7 dias' | '30 dias';
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface WeeklyStudyBlock {
  id: string;
  dayIndex: number; // 0 = Seg .. 6 = Dom
  dayLabel: string;
  discipline: Discipline;
  durationMinutes: number;
  stageFocus: StudyStage;
  completed: boolean;
}

export interface WeeklyCronogramaRow {
  id: string;
  dayIndex: number; // 0 = Segunda-feira .. 6 = Domingo
  dia: string;
  bloco1: string;
  meta1: string;
  check1: boolean;
  bloco2: string;
  meta2: string;
  check2: boolean;
}

export interface ExecutionRuleRow {
  id: string;
  etapa: string;
  tempoProporcional: string;
  pratica: string;
}

export interface WeeklyCronogramaState {
  weekKey: string;
  rows: WeeklyCronogramaRow[];
  executionRules: ExecutionRuleRow[];
  aiRationale?: string;
  aiGeneratedAt?: string;
  aiCareerId?: CareerId;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'fox';
  timestamp: string;
  content: string;
  stage?: StudyStage;
  discipline?: Discipline;
  question?: QuestionItem;
  questions?: QuestionItem[];
  answeredLetter?: QuestionLetter;
  answeredLetters?: Record<string, QuestionLetter>;
  miniSimuladoSubmitted?: boolean;
  isError?: boolean;
}

export interface SimuladoAttempt {
  id: string;
  mode: 'mini' | 'completo';
  title: string;
  startedAt: string;
  finishedAt?: string;
  durationSeconds: number;
  questions: QuestionItem[];
  answers: Record<string, QuestionLetter>;
}

export interface EditalTopic {
  id: string;
  discipline: Discipline;
  title: string;
  priority: 'Alta' | 'Média' | 'Essencial';
  entender: boolean;
  praticar: boolean;
  revisar: boolean;
}

export interface MateriaSubtopic {
  id: string;
  code: string;
  title: string;
  bodyText: string;
  visto: boolean;
  revisionado: boolean;
  naProva?: string;
  isCustom?: boolean;
}

export interface MateriaSubject {
  id: string;
  name: string;
  questoesProva: number;
  categoria: 'Conhecimentos Básicos' | 'Conhecimentos Específicos' | 'Personalizada';
  resumo: string;
  items: MateriaSubtopic[];
  isCustom?: boolean;
}

export type AccountStatus = 'pending' | 'approved' | 'rejected';

export type UserRole = 'student' | 'admin';

export interface AuthUserRecord {
  uid: string;
  fullName: string;
  email: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  cargoAlvo: string;
  horasPorDia: number;
  turnoHorario: string;
  role: UserRole;
  status: AccountStatus;
  onboardingDone: boolean;
  authProvider: 'google' | 'password';
  createdAt: string;
  updatedAt: string;
}

export interface RankingEntry {
  uid: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  cargoAlvo: string;
  questionsAnswered: number;
  questionsCorrect: number;
  streakDays: number;
  studyDaysCount: number;
  totalStudySeconds: number;
  tacticalLevel: number;
  tacticalClass: string;
  weeklyBadgeTitle: string;
  flagranteConfirmado?: boolean;
  updatedAt: string;
}

export type SuspectId = 'helena' | 'otavio' | 'lucas' | 'camila';

export interface OperacaoProgressState {
  bonusUnlockedCount: number;
  openedClueIds: number[];
  interrogatedByClue: Record<number, SuspectId[]>;
  acknowledgedUnlockedCount: number;
  caseSolved: boolean;
  solvedAt?: string;
  flagranteWeekKey: string;
  flagranteConfirmed: boolean;
  lastFlagraDefeatStudySeconds: number | null;
}

export interface EmailDispatchLog {
  id: string;
  toEmail: string;
  toName: string;
  subject: string;
  body: string;
  deliveryMode: 'resend' | 'outbox';
  sentAt: string;
}
