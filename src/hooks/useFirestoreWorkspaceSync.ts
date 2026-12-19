import { useEffect, useMemo, useRef } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ALL_DISCIPLINES } from '../data/editalVerticalizado';
import { resolveCareerIdFromCargo } from '../data/careersConfig';
import { getMondayWeekKey } from '../data/weeklyCronograma';
import { db, logFirestoreError, OperationType } from '../lib/firebase';
import {
  AuthUserRecord,
  CareerId,
  ChatMessage,
  DidacticGuideData,
  Discipline,
  EditalTopic,
  ErrorNotebookEntry,
  MateriaSubject,
  OperacaoProgressState,
  QuestionItem,
  ReferenceSourceItem,
  ReviewScheduleItem,
  SimuladoAttempt,
  StudyStage,
  ThemeMode,
  WeeklyCronogramaState,
  WeeklySkillProgress,
  UserStats,
} from '../types/pcmg';
import { TimerPersistedState } from './usePcmgStore';

type WorkspaceDocId =
  | 'progress'
  | 'study_records'
  | 'simulados_bank'
  | 'fox_chat'
  | 'learning_resources';

export interface SyncableStore {
  theme: ThemeMode;
  soundEnabled: boolean;
  activeStage: StudyStage;
  activeCareerId: CareerId;
  stats: UserStats;
  weeklySkillProgress: WeeklySkillProgress;
  operacaoState: OperacaoProgressState;
  weeklyCronograma: WeeklyCronogramaState;
  timerState: TimerPersistedState;
  errorNotebook: ErrorNotebookEntry[];
  reviews: ReviewScheduleItem[];
  editalTopics: EditalTopic[];
  simuladoHistory: SimuladoAttempt[];
  customQuestions: QuestionItem[];
  chatHistory: ChatMessage[];
  materiasCatalog: MateriaSubject[];
  referenceSources: ReferenceSourceItem[];
  didacticGuides: Record<string, DidacticGuideData>;
  applyRemoteWorkspaceProgress: (payload: Record<string, unknown>) => void;
  applyRemoteStudyRecords: (payload: Record<string, unknown>) => void;
  applyRemoteSimuladosBank: (payload: Record<string, unknown>) => void;
  applyRemoteFoxChat: (payload: Record<string, unknown>) => void;
  applyRemoteLearningResources: (payload: Record<string, unknown>) => void;
  applyRemoteMaterias: (subjects: unknown[]) => void;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined).map(sortKeysDeep);
  }
  if (isPlainObject(value)) {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const val = value[key];
      if (val !== undefined) {
        sorted[key] = sortKeysDeep(val);
      }
    }
    return sorted;
  }
  return value;
}

function stableHash(value: unknown): string {
  return JSON.stringify(sortKeysDeep(value));
}

function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : fallbackPrefix;
}

function buildProgressComparable(uid: string, src: Record<string, unknown>) {
  const rawStats = isPlainObject(src.stats) ? src.stats : {};
  const rawByDisc = isPlainObject(rawStats.byDiscipline) ? rawStats.byDiscipline : {};
  const byDiscipline: Record<string, { answered: number; correct: number }> = {};
  for (const disc of ALL_DISCIPLINES) {
    const entry = isPlainObject(rawByDisc[disc]) ? rawByDisc[disc] : {};
    byDiscipline[disc] = {
      answered: Math.max(0, Number(entry.answered) || 0),
      correct: Math.max(0, Number(entry.correct) || 0),
    };
  }
  for (const [discKey, entry] of Object.entries(rawByDisc)) {
    if (!byDiscipline[discKey] && isPlainObject(entry)) {
      byDiscipline[discKey] = {
        answered: Math.max(0, Number(entry.answered) || 0),
        correct: Math.max(0, Number(entry.correct) || 0),
      };
    }
  }

  const stats = {
    totalAnswered: Math.max(0, Number(rawStats.totalAnswered) || 0),
    totalCorrect: Math.max(0, Number(rawStats.totalCorrect) || 0),
    streakDays: Math.max(0, Number(rawStats.streakDays) || 0),
    lastActiveDate: typeof rawStats.lastActiveDate === 'string' ? rawStats.lastActiveDate : null,
    totalStudySeconds: Math.max(0, Number(rawStats.totalStudySeconds) || 0),
    studyDaysHistory: Array.isArray(rawStats.studyDaysHistory)
      ? rawStats.studyDaysHistory.filter((d): d is string => typeof d === 'string').slice(-1095)
      : [],
    byDiscipline,
  };

  const currentWeekKey = getMondayWeekKey();
  const rawWeekly = isPlainObject(src.weeklySkillProgress) ? src.weeklySkillProgress : {};
  const rawCorrectByDisc = isPlainObject(rawWeekly.correctByDiscipline)
    ? rawWeekly.correctByDiscipline
    : {};
  const correctByDiscipline: Record<string, number> = {};
  for (const disc of ALL_DISCIPLINES) {
    correctByDiscipline[disc] = Math.max(0, Number(rawCorrectByDisc[disc as Discipline]) || 0);
  }
  for (const [discKey, val] of Object.entries(rawCorrectByDisc)) {
    if (!(discKey in correctByDiscipline)) {
      correctByDiscipline[discKey] = Math.max(0, Number(val) || 0);
    }
  }

  const weeklySkillProgress = {
    weekKey:
      typeof rawWeekly.weekKey === 'string' && rawWeekly.weekKey.length > 0
        ? rawWeekly.weekKey.slice(0, 24)
        : currentWeekKey,
    correctByDiscipline,
  };

  const rawOp = isPlainObject(src.operacaoState) ? src.operacaoState : {};
  const operacaoState = stripUndefined({
    bonusUnlockedCount: Math.max(0, Number(rawOp.bonusUnlockedCount) || 0),
    openedClueIds: Array.isArray(rawOp.openedClueIds)
      ? rawOp.openedClueIds.filter((id): id is number => typeof id === 'number').slice(0, 10)
      : [],
    interrogatedByClue: {},
    acknowledgedUnlockedCount: Math.max(0, Number(rawOp.acknowledgedUnlockedCount) || 0),
    caseSolved: Boolean(rawOp.caseSolved),
    flagranteWeekKey:
      typeof rawOp.flagranteWeekKey === 'string' && rawOp.flagranteWeekKey.length > 0
        ? rawOp.flagranteWeekKey.slice(0, 24)
        : currentWeekKey,
    flagranteConfirmed: Boolean(rawOp.flagranteConfirmed),
    lastFlagraDefeatStudySeconds:
      typeof rawOp.lastFlagraDefeatStudySeconds === 'number'
        ? rawOp.lastFlagraDefeatStudySeconds
        : null,
  });

  const rawCron = isPlainObject(src.weeklyCronograma) ? src.weeklyCronograma : {};
  const weeklyCronograma = stripUndefined({
    weekKey:
      typeof rawCron.weekKey === 'string' && rawCron.weekKey.length > 0
        ? rawCron.weekKey.slice(0, 24)
        : currentWeekKey,
    rows: Array.isArray(rawCron.rows) ? rawCron.rows.filter(isPlainObject).slice(0, 14) : [],
    executionRules: Array.isArray(rawCron.executionRules)
      ? rawCron.executionRules.filter(isPlainObject).slice(0, 14)
      : [],
    ...(typeof rawCron.aiRationale === 'string'
      ? { aiRationale: rawCron.aiRationale.slice(0, 1000) }
      : {}),
    ...(typeof rawCron.aiGeneratedAt === 'string' ? { aiGeneratedAt: rawCron.aiGeneratedAt } : {}),
    ...(typeof rawCron.aiCareerId === 'string' ? { aiCareerId: rawCron.aiCareerId } : {}),
  });

  const rawTimer = isPlainObject(src.timerState) ? src.timerState : {};
  const longMins =
    rawTimer.longBreakMinutes === 15 ||
    rawTimer.longBreakMinutes === 20 ||
    rawTimer.longBreakMinutes === 25 ||
    rawTimer.longBreakMinutes === 30
      ? rawTimer.longBreakMinutes
      : 20;
  const phase =
    rawTimer.pomodoroPhase === 'focus' ||
    rawTimer.pomodoroPhase === 'short_break' ||
    rawTimer.pomodoroPhase === 'long_break'
      ? rawTimer.pomodoroPhase
      : 'focus';

  const timerState = stripUndefined({
    longBreakMinutes: longMins,
    pomodoroPhase: phase,
    pomodoroCompletedBlocks: Math.max(0, Math.min(4, Number(rawTimer.pomodoroCompletedBlocks) || 0)),
    pomodoroRunning: Boolean(rawTimer.pomodoroRunning),
    pomodoroTargetEndAt:
      typeof rawTimer.pomodoroTargetEndAt === 'number' && Number.isFinite(rawTimer.pomodoroTargetEndAt)
        ? rawTimer.pomodoroTargetEndAt
        : null,
    pomodoroPausedSecondsLeft: Math.max(
      0,
      Math.floor(Number(rawTimer.pomodoroPausedSecondsLeft) || 0)
    ),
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
  });

  const activeStage =
    typeof src.activeStage === 'number' && src.activeStage >= 1 && src.activeStage <= 5
      ? src.activeStage
      : 1;

  return stripUndefined({
    uid,
    docType: 'progress' as const,
    stats,
    weeklySkillProgress,
    operacaoState,
    weeklyCronograma,
    timerState,
    activeStage,
    soundEnabled: typeof src.soundEnabled === 'boolean' ? src.soundEnabled : true,
    theme: src.theme === 'dark' ? 'dark' : 'light',
  });
}

function trimQuestionForCloud(raw: Record<string, unknown>, maxDissectionLen = 450, maxStemLen = 1800) {
  const rawDiss = isPlainObject(raw.dissection) ? raw.dissection : {};
  const dissection: Record<string, string> = {};
  for (const key of ['A', 'B', 'C', 'D', 'E']) {
    if (typeof rawDiss[key] === 'string') {
      dissection[key] = String(rawDiss[key]).slice(0, maxDissectionLen);
    }
  }
  return stripUndefined({
    ...raw,
    enunciado: typeof raw.enunciado === 'string' ? raw.enunciado.slice(0, maxStemLen) : '',
    bizu: typeof raw.bizu === 'string' ? raw.bizu.slice(0, 400) : '',
    dissection,
  });
}

function buildStudyRecordsComparable(uid: string, src: Record<string, unknown>) {
  const rawErrors = Array.isArray(src.errorNotebook)
    ? src.errorNotebook.filter(isPlainObject).slice(0, 250)
    : [];
  const errorNotebook = rawErrors.map((e) =>
    stripUndefined({
      ...e,
      question: isPlainObject(e.question) ? trimQuestionForCloud(e.question, 350, 1400) : e.question,
    })
  );
  // Keep study_records safely below Firestore 1 MB document limit
  const safeErrors: Record<string, unknown>[] = [];
  let bytes = 0;
  for (const e of errorNotebook) {
    const sz = JSON.stringify(e).length;
    if (bytes + sz > 720_000) break;
    safeErrors.push(e);
    bytes += sz;
  }

  return stripUndefined({
    uid,
    docType: 'study_records' as const,
    errorNotebook: safeErrors,
    reviews: Array.isArray(src.reviews) ? src.reviews.filter(isPlainObject).slice(0, 300) : [],
    editalTopics: Array.isArray(src.editalTopics)
      ? src.editalTopics.filter(isPlainObject).slice(0, 200)
      : [],
  });
}

function buildSimuladosBankComparable(uid: string, src: Record<string, unknown>) {
  const rawCustom = Array.isArray(src.customQuestions)
    ? src.customQuestions.filter(isPlainObject).slice(0, 200)
    : [];
  const customQuestions = rawCustom.map((q) => trimQuestionForCloud(q, 420, 1600));

  const rawSimulados = Array.isArray(src.simuladoHistory)
    ? src.simuladoHistory.filter(isPlainObject).slice(0, 20)
    : [];
  const safeSimulados: Record<string, unknown>[] = [];
  let bytes = JSON.stringify(customQuestions).length;
  for (const sim of rawSimulados) {
    const trimmedQuestions = Array.isArray(sim.questions)
      ? sim.questions
          .filter(isPlainObject)
          .slice(0, 60)
          .map((q) => trimQuestionForCloud(q, 320, 1200))
      : [];
    const candidate = stripUndefined({
      ...sim,
      questions: trimmedQuestions,
    });
    const sz = JSON.stringify(candidate).length;
    if (bytes + sz > 820_000 && safeSimulados.length >= 1) break;
    safeSimulados.push(candidate);
    bytes += sz;
  }

  return stripUndefined({
    uid,
    docType: 'simulados_bank' as const,
    simuladoHistory: safeSimulados,
    customQuestions,
  });
}

function buildFoxChatComparable(uid: string, src: Record<string, unknown>) {
  return stripUndefined({
    uid,
    docType: 'fox_chat' as const,
    chatHistory: Array.isArray(src.chatHistory)
      ? src.chatHistory.filter(isPlainObject).slice(-40)
      : [],
  });
}

function buildLearningResourcesComparable(uid: string, src: Record<string, unknown>) {
  const careerId = resolveCareerIdFromCargo(String(src.activeCareerId || 'pcmg_investigador'));
  const rawSources = Array.isArray(src.referenceSources) ? src.referenceSources : [];
  const referenceSources = rawSources
    .filter(isPlainObject)
    .slice(0, 30)
    .map((s) =>
      stripUndefined({
        id: String(s.id || `src-${Date.now()}`).slice(0, 100),
        title: String(s.title || 'Fonte de Estudo').slice(0, 180),
        kind:
          s.kind === 'drive_folder' || s.kind === 'pdf' || s.kind === 'link'
            ? s.kind
            : 'link',
        ...(typeof s.url === 'string' && s.url ? { url: s.url.slice(0, 600) } : {}),
        ...(typeof s.fileName === 'string' && s.fileName ? { fileName: s.fileName.slice(0, 200) } : {}),
        extractedText: String(s.extractedText || '').slice(0, 3200),
        active: s.active !== false,
        extractedQuestionCount: Math.max(0, Number(s.extractedQuestionCount) || 0),
        ...(typeof s.statusNote === 'string' ? { statusNote: s.statusNote.slice(0, 300) } : {}),
        addedAt: typeof s.addedAt === 'string' ? s.addedAt : new Date().toISOString(),
        updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : new Date().toISOString(),
      })
    );

  let guidesList: Record<string, unknown>[] = [];
  if (Array.isArray(src.didacticGuides)) {
    guidesList = src.didacticGuides.filter(isPlainObject).slice(0, 50);
  } else if (isPlainObject(src.didacticGuides)) {
    guidesList = Object.values(src.didacticGuides).filter(isPlainObject).slice(0, 50);
  }

  return stripUndefined({
    uid,
    docType: 'learning_resources' as const,
    activeCareerId: careerId,
    referenceSources,
    didacticGuides: guidesList,
  });
}

function buildMateriaComparable(
  uid: string,
  subj: Record<string, unknown>,
  fallbackOrderIndex: number
) {
  const id = sanitizeFirestoreId(String(subj.id || ''), `subj-${fallbackOrderIndex}`);
  const rawName = String(subj.name || 'Disciplina').trim().slice(0, 140) || 'Disciplina';
  const categoria =
    subj.categoria === 'Conhecimentos Básicos' ||
    subj.categoria === 'Conhecimentos Específicos' ||
    subj.categoria === 'Personalizada'
      ? subj.categoria
      : 'Conhecimentos Específicos';
  const rawItems = Array.isArray(subj.items) ? subj.items : [];
  const items = rawItems
    .filter(
      (item): item is Record<string, unknown> =>
        isPlainObject(item) && typeof item.id === 'string' && typeof item.title === 'string'
    )
    .slice(0, 250)
    .map((item) =>
      stripUndefined({
        id: String(item.id),
        code: String(item.code || ''),
        title: String(item.title),
        bodyText: typeof item.bodyText === 'string' ? item.bodyText : '',
        visto: Boolean(item.visto),
        revisionado: Boolean(item.revisionado),
        ...(typeof item.naProva === 'string' && item.naProva.trim()
          ? { naProva: item.naProva.trim() }
          : {}),
        isCustom: Boolean(item.isCustom),
      })
    );

  const rawOrder = Number(subj.orderIndex);
  const orderIndex =
    Number.isFinite(rawOrder) && rawOrder >= 0 && rawOrder <= 500
      ? Math.floor(rawOrder)
      : Math.max(0, Math.min(500, fallbackOrderIndex));

  return stripUndefined({
    uid,
    id,
    name: rawName,
    questoesProva: Math.max(0, Math.min(200, Math.floor(Number(subj.questoesProva) || 0))),
    categoria,
    resumo: typeof subj.resumo === 'string' ? subj.resumo.slice(0, 500) : '',
    orderIndex,
    isCustom: Boolean(subj.isCustom),
    items,
  });
}

export function useFirestoreWorkspaceSync(params: {
  firebaseUser: FirebaseUser | null;
  authUser: AuthUserRecord | null;
  store: SyncableStore;
}) {
  const { firebaseUser, authUser, store } = params;

  const deviceId = useMemo(
    () => `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    []
  );

  const isEnabled = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      authUser &&
      firebaseUser.uid === authUser.uid &&
      (authUser.role === 'admin' || authUser.status === 'approved')
  );
  const uid = isEnabled && firebaseUser ? firebaseUser.uid : null;

  const storeRef = useRef(store);
  storeRef.current = store;

  const workspaceReadyRef = useRef(false);
  const materiasReadyRef = useRef(false);

  const lastWorkspaceHashesRef = useRef<Partial<Record<WorkspaceDocId, string>>>({});
  const lastMateriaHashesRef = useRef<Map<string, string>>(new Map());
  const lastMateriasSummaryRef = useRef<string>('');

  const pendingTimersRef = useRef<Record<string, number>>({});
  const pendingFlushesRef = useRef<Record<string, () => void>>({});

  useEffect(() => {
    if (!uid) {
      workspaceReadyRef.current = false;
      materiasReadyRef.current = false;
      lastWorkspaceHashesRef.current = {};
      lastMateriaHashesRef.current = new Map();
      lastMateriasSummaryRef.current = '';
      return;
    }

    const activeUid = uid;
    workspaceReadyRef.current = false;
    materiasReadyRef.current = false;
    lastWorkspaceHashesRef.current = {};
    lastMateriaHashesRef.current = new Map();
    lastMateriasSummaryRef.current = '';

    const writeWorkspaceDoc = async (
      docId: WorkspaceDocId,
      comparable: Record<string, unknown>
    ) => {
      try {
        await setDoc(doc(db, 'users', activeUid, 'workspace', docId), {
          ...comparable,
          updatedByDeviceId: deviceId,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        logFirestoreError(err, OperationType.WRITE, `users/${activeUid}/workspace/${docId}`);
      }
    };

    const flushAllPendingWrites = () => {
      const flushes = Object.entries(pendingFlushesRef.current);
      for (const [key, flushFn] of flushes) {
        if (pendingTimersRef.current[key]) {
          window.clearTimeout(pendingTimersRef.current[key]);
          delete pendingTimersRef.current[key];
        }
        delete pendingFlushesRef.current[key];
        flushFn();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushAllPendingWrites();
      }
    };
    const handlePageHide = () => {
      flushAllPendingWrites();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    const workspaceQuery = query(
      collection(db, 'users', activeUid, 'workspace'),
      where('uid', '==', activeUid),
      limit(10)
    );

    const unsubWorkspace = onSnapshot(
      workspaceQuery,
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;

        const isInitial = !workspaceReadyRef.current;
        const docsById = new Map<string, Record<string, unknown>>();
        for (const d of snap.docs) {
          docsById.set(d.id, d.data());
        }

        const applyDocIfNeeded = (docId: WorkspaceDocId, data: Record<string, unknown>) => {
          if (data.updatedByDeviceId === deviceId && !isInitial) return;

          if (docId === 'progress') {
            const comparable = buildProgressComparable(activeUid, data);
            const hash = stableHash(comparable);
            if (lastWorkspaceHashesRef.current.progress === hash) return;
            lastWorkspaceHashesRef.current.progress = hash;
            storeRef.current.applyRemoteWorkspaceProgress(comparable);
          } else if (docId === 'study_records') {
            const comparable = buildStudyRecordsComparable(activeUid, data);
            const hash = stableHash(comparable);
            if (lastWorkspaceHashesRef.current.study_records === hash) return;
            lastWorkspaceHashesRef.current.study_records = hash;
            storeRef.current.applyRemoteStudyRecords(comparable);
          } else if (docId === 'simulados_bank') {
            const comparable = buildSimuladosBankComparable(activeUid, data);
            const hash = stableHash(comparable);
            if (lastWorkspaceHashesRef.current.simulados_bank === hash) return;
            lastWorkspaceHashesRef.current.simulados_bank = hash;
            storeRef.current.applyRemoteSimuladosBank(comparable);
          } else if (docId === 'fox_chat') {
            const comparable = buildFoxChatComparable(activeUid, data);
            const hash = stableHash(comparable);
            if (lastWorkspaceHashesRef.current.fox_chat === hash) return;
            lastWorkspaceHashesRef.current.fox_chat = hash;
            storeRef.current.applyRemoteFoxChat(comparable);
          } else if (docId === 'learning_resources') {
            const comparable = buildLearningResourcesComparable(activeUid, data);
            const hash = stableHash(comparable);
            if (lastWorkspaceHashesRef.current.learning_resources === hash) return;
            lastWorkspaceHashesRef.current.learning_resources = hash;
            storeRef.current.applyRemoteLearningResources(comparable);
          }
        };

        if (isInitial) {
          workspaceReadyRef.current = true;
          const current = storeRef.current;

          const pData = docsById.get('progress');
          const localProgress = buildProgressComparable(activeUid, {
            stats: current.stats,
            weeklySkillProgress: current.weeklySkillProgress,
            operacaoState: current.operacaoState,
            weeklyCronograma: current.weeklyCronograma,
            timerState: current.timerState,
            activeStage: current.activeStage,
            soundEnabled: current.soundEnabled,
            theme: current.theme,
          });
          const pRemoteComparable = pData ? buildProgressComparable(activeUid, pData) : null;
          const remoteProgressEmpty =
            !pRemoteComparable ||
            (pRemoteComparable.stats.totalAnswered === 0 &&
              pRemoteComparable.stats.totalStudySeconds === 0);
          const localHasProgress =
            localProgress.stats.totalAnswered > 0 || localProgress.stats.totalStudySeconds > 0;
          if (pData && !(remoteProgressEmpty && localHasProgress)) {
            applyDocIfNeeded('progress', pData);
          } else {
            lastWorkspaceHashesRef.current.progress = stableHash(localProgress);
            void writeWorkspaceDoc('progress', localProgress);
          }

          const srData = docsById.get('study_records');
          const localStudyRecords = buildStudyRecordsComparable(activeUid, {
            errorNotebook: current.errorNotebook,
            reviews: current.reviews,
            editalTopics: current.editalTopics,
          });
          const srRemoteComparable = srData ? buildStudyRecordsComparable(activeUid, srData) : null;
          const remoteStudyRecordsEmpty =
            !srRemoteComparable ||
            (srRemoteComparable.errorNotebook.length === 0 &&
              srRemoteComparable.reviews.length === 0);
          const localHasStudyRecords =
            localStudyRecords.errorNotebook.length > 0 || localStudyRecords.reviews.length > 0;
          if (srData && !(remoteStudyRecordsEmpty && localHasStudyRecords)) {
            applyDocIfNeeded('study_records', srData);
          } else {
            lastWorkspaceHashesRef.current.study_records = stableHash(localStudyRecords);
            void writeWorkspaceDoc('study_records', localStudyRecords);
          }

          const sbData = docsById.get('simulados_bank');
          const localSimulados = buildSimuladosBankComparable(activeUid, {
            simuladoHistory: current.simuladoHistory,
            customQuestions: current.customQuestions,
          });
          const sbRemoteComparable = sbData ? buildSimuladosBankComparable(activeUid, sbData) : null;
          const remoteSimuladosEmpty =
            !sbRemoteComparable ||
            (sbRemoteComparable.simuladoHistory.length === 0 &&
              sbRemoteComparable.customQuestions.length === 0);
          const localHasSimulados =
            localSimulados.simuladoHistory.length > 0 || localSimulados.customQuestions.length > 0;
          if (sbData && !(remoteSimuladosEmpty && localHasSimulados)) {
            applyDocIfNeeded('simulados_bank', sbData);
          } else {
            lastWorkspaceHashesRef.current.simulados_bank = stableHash(localSimulados);
            void writeWorkspaceDoc('simulados_bank', localSimulados);
          }

          const fcData = docsById.get('fox_chat');
          const localFoxChat = buildFoxChatComparable(activeUid, {
            chatHistory: current.chatHistory,
          });
          const fcRemoteComparable = fcData ? buildFoxChatComparable(activeUid, fcData) : null;
          const remoteChatEmpty = !fcRemoteComparable || fcRemoteComparable.chatHistory.length === 0;
          const localHasChat = localFoxChat.chatHistory.length > 0;
          if (fcData && !(remoteChatEmpty && localHasChat)) {
            applyDocIfNeeded('fox_chat', fcData);
          } else {
            lastWorkspaceHashesRef.current.fox_chat = stableHash(localFoxChat);
            void writeWorkspaceDoc('fox_chat', localFoxChat);
          }

          const lrData = docsById.get('learning_resources');
          if (lrData) {
            applyDocIfNeeded('learning_resources', lrData);
          } else {
            const comparable = buildLearningResourcesComparable(activeUid, {
              activeCareerId: current.activeCareerId,
              referenceSources: current.referenceSources,
              didacticGuides: current.didacticGuides,
            });
            lastWorkspaceHashesRef.current.learning_resources = stableHash(comparable);
            void writeWorkspaceDoc('learning_resources', comparable);
          }
          return;
        }

        for (const change of snap.docChanges()) {
          if (change.type === 'removed') continue;
          const docId = change.doc.id as WorkspaceDocId;
          if (
            docId === 'progress' ||
            docId === 'study_records' ||
            docId === 'simulados_bank' ||
            docId === 'fox_chat' ||
            docId === 'learning_resources'
          ) {
            applyDocIfNeeded(docId, change.doc.data());
          }
        }
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, `users/${activeUid}/workspace`);
      }
    );

    const materiasQuery = query(
      collection(db, 'users', activeUid, 'materias'),
      where('uid', '==', activeUid),
      limit(60)
    );

    const unsubMaterias = onSnapshot(
      materiasQuery,
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;

        const isInitial = !materiasReadyRef.current;

        if (isInitial && snap.empty) {
          materiasReadyRef.current = true;
          const catalog = storeRef.current.materiasCatalog.slice(0, 60);
          const batch = writeBatch(db);
          const nextHashes = new Map<string, string>();
          const comparables: Record<string, unknown>[] = [];

          catalog.forEach((subj, index) => {
            const comparable = buildMateriaComparable(
              activeUid,
              subj as unknown as Record<string, unknown>,
              index
            );
            const subjId = String(comparable.id);
            nextHashes.set(subjId, stableHash(comparable));
            comparables.push(comparable);
            batch.set(doc(db, 'users', activeUid, 'materias', subjId), {
              ...comparable,
              updatedByDeviceId: deviceId,
              updatedAt: serverTimestamp(),
            });
          });

          lastMateriaHashesRef.current = nextHashes;
          lastMateriasSummaryRef.current = stableHash(comparables);
          batch.commit().catch((err) => {
            logFirestoreError(err, OperationType.WRITE, `users/${activeUid}/materias`);
          });
          return;
        }

        if (!isInitial) {
          const changes = snap.docChanges();
          const allFromThisDevice =
            changes.length > 0 &&
            changes.every(
              (c) => c.type !== 'removed' && c.doc.data().updatedByDeviceId === deviceId
            );
          if (allFromThisDevice) return;
        }

        materiasReadyRef.current = true;

        const sortedDocs = snap.docs
          .map((d, idx) => ({ docId: d.id, data: d.data(), idx }))
          .sort((a, b) => {
            const oa = Number(a.data.orderIndex ?? a.idx);
            const ob = Number(b.data.orderIndex ?? b.idx);
            return oa - ob;
          });

        const nextHashes = new Map<string, string>();
        const remoteSubjects = sortedDocs.map((entry, idx) => {
          const comparable = buildMateriaComparable(activeUid, entry.data, idx);
          nextHashes.set(String(comparable.id), stableHash(comparable));
          return comparable;
        });

        const summaryHash = stableHash(remoteSubjects);
        if (lastMateriasSummaryRef.current === summaryHash) return;

        lastMateriaHashesRef.current = nextHashes;
        lastMateriasSummaryRef.current = summaryHash;
        storeRef.current.applyRemoteMaterias(remoteSubjects);
      },
      (err) => {
        logFirestoreError(err, OperationType.LIST, `users/${activeUid}/materias`);
      }
    );

    return () => {
      flushAllPendingWrites();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      unsubWorkspace();
      unsubMaterias();
      for (const timerId of Object.values(pendingTimersRef.current)) {
        window.clearTimeout(timerId);
      }
      pendingTimersRef.current = {};
      pendingFlushesRef.current = {};
      workspaceReadyRef.current = false;
      materiasReadyRef.current = false;
    };
  }, [uid, deviceId]);

  useEffect(() => {
    if (!uid || !workspaceReadyRef.current) return;

    const comparable = buildProgressComparable(uid, {
      stats: store.stats,
      weeklySkillProgress: store.weeklySkillProgress,
      operacaoState: store.operacaoState,
      weeklyCronograma: store.weeklyCronograma,
      timerState: store.timerState,
      activeStage: store.activeStage,
      soundEnabled: store.soundEnabled,
      theme: store.theme,
    });
    const hash = stableHash(comparable);
    if (lastWorkspaceHashesRef.current.progress === hash) return;

    if (pendingTimersRef.current.progress) {
      window.clearTimeout(pendingTimersRef.current.progress);
    }
    const flush = () => {
      delete pendingTimersRef.current.progress;
      delete pendingFlushesRef.current.progress;
      if (!workspaceReadyRef.current) return;
      lastWorkspaceHashesRef.current.progress = hash;
      setDoc(doc(db, 'users', uid, 'workspace', 'progress'), {
        ...comparable,
        updatedByDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        logFirestoreError(err, OperationType.WRITE, `users/${uid}/workspace/progress`);
      });
    };
    pendingFlushesRef.current.progress = flush;
    pendingTimersRef.current.progress = window.setTimeout(flush, 350);
  }, [
    uid,
    deviceId,
    store.stats,
    store.weeklySkillProgress,
    store.operacaoState,
    store.weeklyCronograma,
    store.timerState,
    store.activeStage,
    store.soundEnabled,
    store.theme,
  ]);

  useEffect(() => {
    if (!uid || !workspaceReadyRef.current) return;

    const comparable = buildStudyRecordsComparable(uid, {
      errorNotebook: store.errorNotebook,
      reviews: store.reviews,
      editalTopics: store.editalTopics,
    });
    const hash = stableHash(comparable);
    if (lastWorkspaceHashesRef.current.study_records === hash) return;

    if (pendingTimersRef.current.study_records) {
      window.clearTimeout(pendingTimersRef.current.study_records);
    }
    const flush = () => {
      delete pendingTimersRef.current.study_records;
      delete pendingFlushesRef.current.study_records;
      if (!workspaceReadyRef.current) return;
      lastWorkspaceHashesRef.current.study_records = hash;
      setDoc(doc(db, 'users', uid, 'workspace', 'study_records'), {
        ...comparable,
        updatedByDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        logFirestoreError(err, OperationType.WRITE, `users/${uid}/workspace/study_records`);
      });
    };
    pendingFlushesRef.current.study_records = flush;
    pendingTimersRef.current.study_records = window.setTimeout(flush, 400);
  }, [uid, deviceId, store.errorNotebook, store.reviews, store.editalTopics]);

  useEffect(() => {
    if (!uid || !workspaceReadyRef.current) return;

    const comparable = buildSimuladosBankComparable(uid, {
      simuladoHistory: store.simuladoHistory,
      customQuestions: store.customQuestions,
    });
    const hash = stableHash(comparable);
    if (lastWorkspaceHashesRef.current.simulados_bank === hash) return;

    if (pendingTimersRef.current.simulados_bank) {
      window.clearTimeout(pendingTimersRef.current.simulados_bank);
    }
    const flush = () => {
      delete pendingTimersRef.current.simulados_bank;
      delete pendingFlushesRef.current.simulados_bank;
      if (!workspaceReadyRef.current) return;
      lastWorkspaceHashesRef.current.simulados_bank = hash;
      setDoc(doc(db, 'users', uid, 'workspace', 'simulados_bank'), {
        ...comparable,
        updatedByDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        logFirestoreError(err, OperationType.WRITE, `users/${uid}/workspace/simulados_bank`);
      });
    };
    pendingFlushesRef.current.simulados_bank = flush;
    pendingTimersRef.current.simulados_bank = window.setTimeout(flush, 450);
  }, [uid, deviceId, store.simuladoHistory, store.customQuestions]);

  useEffect(() => {
    if (!uid || !workspaceReadyRef.current) return;

    const comparable = buildFoxChatComparable(uid, {
      chatHistory: store.chatHistory,
    });
    const hash = stableHash(comparable);
    if (lastWorkspaceHashesRef.current.fox_chat === hash) return;

    if (pendingTimersRef.current.fox_chat) {
      window.clearTimeout(pendingTimersRef.current.fox_chat);
    }
    const flush = () => {
      delete pendingTimersRef.current.fox_chat;
      delete pendingFlushesRef.current.fox_chat;
      if (!workspaceReadyRef.current) return;
      lastWorkspaceHashesRef.current.fox_chat = hash;
      setDoc(doc(db, 'users', uid, 'workspace', 'fox_chat'), {
        ...comparable,
        updatedByDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        logFirestoreError(err, OperationType.WRITE, `users/${uid}/workspace/fox_chat`);
      });
    };
    pendingFlushesRef.current.fox_chat = flush;
    pendingTimersRef.current.fox_chat = window.setTimeout(flush, 450);
  }, [uid, deviceId, store.chatHistory]);

  useEffect(() => {
    if (!uid || !workspaceReadyRef.current) return;

    const comparable = buildLearningResourcesComparable(uid, {
      activeCareerId: store.activeCareerId,
      referenceSources: store.referenceSources,
      didacticGuides: store.didacticGuides,
    });
    const hash = stableHash(comparable);
    if (lastWorkspaceHashesRef.current.learning_resources === hash) return;

    if (pendingTimersRef.current.learning_resources) {
      window.clearTimeout(pendingTimersRef.current.learning_resources);
    }
    const flush = () => {
      delete pendingTimersRef.current.learning_resources;
      delete pendingFlushesRef.current.learning_resources;
      if (!workspaceReadyRef.current) return;
      lastWorkspaceHashesRef.current.learning_resources = hash;
      setDoc(doc(db, 'users', uid, 'workspace', 'learning_resources'), {
        ...comparable,
        updatedByDeviceId: deviceId,
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        logFirestoreError(err, OperationType.WRITE, `users/${uid}/workspace/learning_resources`);
      });
    };
    pendingFlushesRef.current.learning_resources = flush;
    pendingTimersRef.current.learning_resources = window.setTimeout(flush, 450);
  }, [uid, deviceId, store.activeCareerId, store.referenceSources, store.didacticGuides]);

  useEffect(() => {
    if (!uid || !materiasReadyRef.current) return;

    const catalog = store.materiasCatalog.slice(0, 60);
    const comparables = catalog.map((subj, idx) =>
      buildMateriaComparable(uid, subj as unknown as Record<string, unknown>, idx)
    );
    const summaryHash = stableHash(comparables);
    if (lastMateriasSummaryRef.current === summaryHash) return;

    if (pendingTimersRef.current.materias) {
      window.clearTimeout(pendingTimersRef.current.materias);
    }
    const flush = () => {
      delete pendingTimersRef.current.materias;
      delete pendingFlushesRef.current.materias;
      if (!materiasReadyRef.current) return;

      const currentIds = new Set<string>();
      const writes: Array<{ id: string; comparable: Record<string, unknown>; hash: string }> = [];

      for (const comparable of comparables) {
        const subjId = String(comparable.id);
        currentIds.add(subjId);
        const hash = stableHash(comparable);
        if (lastMateriaHashesRef.current.get(subjId) !== hash) {
          writes.push({ id: subjId, comparable, hash });
        }
      }

      const deletions: string[] = [];
      for (const prevId of lastMateriaHashesRef.current.keys()) {
        if (!currentIds.has(prevId)) {
          deletions.push(prevId);
        }
      }

      const nextHashes = new Map<string, string>();
      for (const comparable of comparables) {
        nextHashes.set(String(comparable.id), stableHash(comparable));
      }
      lastMateriaHashesRef.current = nextHashes;
      lastMateriasSummaryRef.current = summaryHash;

      void (async () => {
        try {
          if (writes.length > 1) {
            const batch = writeBatch(db);
            for (const w of writes) {
              batch.set(doc(db, 'users', uid, 'materias', w.id), {
                ...w.comparable,
                updatedByDeviceId: deviceId,
                updatedAt: serverTimestamp(),
              });
            }
            for (const delId of deletions) {
              batch.delete(doc(db, 'users', uid, 'materias', delId));
            }
            await batch.commit();
          } else {
            for (const w of writes) {
              await setDoc(doc(db, 'users', uid, 'materias', w.id), {
                ...w.comparable,
                updatedByDeviceId: deviceId,
                updatedAt: serverTimestamp(),
              });
            }
            for (const delId of deletions) {
              await deleteDoc(doc(db, 'users', uid, 'materias', delId));
            }
          }
        } catch (err) {
          logFirestoreError(err, OperationType.WRITE, `users/${uid}/materias`);
        }
      })();
    };
    pendingFlushesRef.current.materias = flush;
    pendingTimersRef.current.materias = window.setTimeout(flush, 550);
  }, [uid, deviceId, store.materiasCatalog]);
}
