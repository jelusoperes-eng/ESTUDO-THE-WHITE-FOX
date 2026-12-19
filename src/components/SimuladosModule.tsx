import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Flag,
  Lock,
  Play,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getDisciplineEffectiveWeight } from '../data/careersConfig';
import {
  PmmgSimuladosIndex,
  SimuladoPackCategory,
  SimuladoPackMeta,
  careerUsesExtractedPmmgBank,
  loadAllExtractedQuestions,
  loadPackQuestions,
  loadSimuladosIndex,
} from '../data/pmmgExtractedLoader';
import { CURATED_QUESTION_BANK } from '../data/questionBank';
import {
  CareerProfileConfig,
  Discipline,
  QuestionItem,
  QuestionLetter,
  ReferenceSourceItem,
  SimuladoAttempt,
  UserProfile,
} from '../types/pcmg';
import { HighlightedText } from '../utils/highlightText';
import {
  QuestionBaseTextToggle,
  resolveQuestionBaseText,
} from './QuestionBaseTextToggle';

interface SimuladosModuleProps {
  profile: UserProfile;
  careerConfig: CareerProfileConfig;
  referenceSources: ReferenceSourceItem[];
  customQuestions: QuestionItem[];
  simuladoHistory: SimuladoAttempt[];
  onSaveAttempt: (attempt: SimuladoAttempt) => void;
  onRecordAnswer: (question: QuestionItem, letter: QuestionLetter) => boolean;
  onLockChange: (locked: boolean) => void;
}

function pickExamQuestions(
  count: number,
  disciplineFilter: Discipline | 'Misto',
  pool: QuestionItem[],
  careerConfig: CareerProfileConfig
): QuestionItem[] {
  const careerDisciplines = [...careerConfig.disciplines].sort(
    (a, b) => getDisciplineEffectiveWeight(b) - getDisciplineEffectiveWeight(a)
  );

  if (disciplineFilter !== 'Misto') {
    return pool.filter((q) => q.discipline === disciplineFilter).slice(0, count);
  }

  // Weighted proportional distribution based on careerConfig.disciplines effective weight (questoesProva * peso)
  const totalWeight = careerDisciplines.reduce(
    (sum, d) => sum + Math.max(1, getDisciplineEffectiveWeight(d)),
    0
  );
  const byDisc = new Map<Discipline, QuestionItem[]>();
  for (const d of careerDisciplines) {
    byDisc.set(
      d.discipline,
      pool.filter((q) => q.discipline === d.discipline)
    );
  }

  const ordered: QuestionItem[] = [];
  const usedIds = new Set<string>();
  const cursors = new Map<Discipline, number>();

  // First pass: proportional quota per discipline (highest-weight disciplines get more slots)
  for (const d of careerDisciplines) {
    const quota = Math.max(
      1,
      Math.round((getDisciplineEffectiveWeight(d) / Math.max(1, totalWeight)) * count)
    );
    const list = byDisc.get(d.discipline) || [];
    let added = 0;
    let idx = cursors.get(d.discipline) || 0;
    while (idx < list.length && added < quota && ordered.length < count) {
      const candidate = list[idx++];
      if (!usedIds.has(candidate.id)) {
        ordered.push(candidate);
        usedIds.add(candidate.id);
        added++;
      }
    }
    cursors.set(d.discipline, idx);
  }

  // Second pass: weighted round-robin to fill remaining slots cleanly
  let safety = 0;
  while (ordered.length < count && safety < 25) {
    let progressed = false;
    for (const d of careerDisciplines) {
      if (ordered.length >= count) break;
      const list = byDisc.get(d.discipline) || [];
      let idx = cursors.get(d.discipline) || 0;
      while (idx < list.length && usedIds.has(list[idx].id)) {
        idx++;
      }
      if (idx < list.length) {
        ordered.push(list[idx]);
        usedIds.add(list[idx].id);
        cursors.set(d.discipline, idx + 1);
        progressed = true;
      }
    }
    if (!progressed) break;
    safety++;
  }

  // Fallback top-up from general pool if career-specific items are fewer than count
  if (ordered.length < count) {
    for (const q of pool) {
      if (ordered.length >= count) break;
      if (!usedIds.has(q.id)) {
        ordered.push(q);
        usedIds.add(q.id);
      }
    }
  }

  return ordered.slice(0, count);
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SimuladosModule: React.FC<SimuladosModuleProps> = ({
  profile,
  careerConfig,
  referenceSources,
  customQuestions,
  simuladoHistory,
  onSaveAttempt,
  onRecordAnswer,
  onLockChange,
}) => {
  const weightedDisciplines = useMemo(
    () =>
      [...careerConfig.disciplines].sort(
        (a, b) => getDisciplineEffectiveWeight(b) - getDisciplineEffectiveWeight(a)
      ),
    [careerConfig.disciplines]
  );

  const [miniDiscipline, setMiniDiscipline] = useState<Discipline | 'Misto'>('Misto');
  const [useAiForMini, setUseAiForMini] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [simuladosIndex, setSimuladosIndex] = useState<PmmgSimuladosIndex | null>(null);
  const [extractedPool, setExtractedPool] = useState<QuestionItem[]>([]);
  const [packCategoryFilter, setPackCategoryFilter] = useState<'Todos' | SimuladoPackCategory>('Todos');
  const [loadingPackId, setLoadingPackId] = useState<string | null>(null);

  useEffect(() => {
    setMiniDiscipline('Misto');
    setPrepError(null);
  }, [careerConfig.id]);

  // Load index & extracted pool for PMMG careers
  useEffect(() => {
    if (!careerUsesExtractedPmmgBank(careerConfig.id)) {
      setSimuladosIndex(null);
      setExtractedPool([]);
      return;
    }
    let cancelled = false;
    loadSimuladosIndex().then((idx) => {
      if (!cancelled) setSimuladosIndex(idx);
    });
    loadAllExtractedQuestions().then((items) => {
      if (!cancelled) setExtractedPool(items);
    });
    return () => {
      cancelled = true;
    };
  }, [careerConfig.id]);

  const [activeExam, setActiveExam] = useState<{
    mode: 'mini' | 'completo';
    title: string;
    questions: QuestionItem[];
    answers: Record<string, QuestionLetter>;
    currentIndex: number;
    secondsLeft: number;
    totalDurationSeconds: number;
    startedAt: string;
  } | null>(null);

  const [completedReport, setCompletedReport] = useState<SimuladoAttempt | null>(null);

  const pool = useMemo(() => {
    const careerDiscSet = new Set(careerConfig.disciplines.map((d) => d.discipline));
    const combined = [...customQuestions, ...extractedPool, ...CURATED_QUESTION_BANK];
    const matched = combined.filter(
      (q) => q.careerIds?.includes(careerConfig.id) || careerDiscSet.has(q.discipline)
    );
    return matched.length >= 5 ? matched : combined;
  }, [customQuestions, extractedPool, careerConfig]);

  const activeSourcesPayload = useMemo(
    () =>
      referenceSources
        .filter((s) => s.active !== false)
        .map((s) => ({
          title: s.title,
          url: s.url,
          extractedText: s.extractedText,
          active: s.active,
        })),
    [referenceSources]
  );

  // Sync chat lock when Simulado Completo is active
  useEffect(() => {
    const isFullActive = Boolean(activeExam && activeExam.mode === 'completo');
    onLockChange(isFullActive);
    return () => onLockChange(false);
  }, [activeExam, onLockChange]);

  // Countdown timer for Simulado Completo
  useEffect(() => {
    if (!activeExam || activeExam.mode !== 'completo') return;
    if (activeExam.secondsLeft <= 0) {
      finishExam();
      return;
    }
    const timer = window.setInterval(() => {
      setActiveExam((prev) =>
        prev ? { ...prev, secondsLeft: Math.max(0, prev.secondsLeft - 1) } : null
      );
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam?.mode, activeExam?.secondsLeft]);

  const startMiniSimulado = async () => {
    setPrepError(null);
    let questions: QuestionItem[] = [];

    if (useAiForMini) {
      setIsPreparing(true);
      try {
        const disc =
          miniDiscipline === 'Misto'
            ? weightedDisciplines[0]?.discipline || 'Língua Portuguesa'
            : miniDiscipline;
        const res = await fetch('/api/fox/generate-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            discipline: disc,
            banca: careerConfig.bancaStyle,
            careerLabel: careerConfig.label,
            careerId: careerConfig.id,
            isTrapFocus: false,
            count: 5,
            nomeGuerra: profile.nomeGuerra,
            referenceSources: activeSourcesPayload,
          }),
        });
        const rawBody = await res.text();
        let data: { error?: string; questions?: QuestionItem[] } = {};
        try {
          data = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          data = {};
        }
        if (!res.ok) throw new Error(data.error || 'Erro temporário ao gerar mini simulado IA.');
        questions = data.questions || [];
      } catch (err) {
        setPrepError(err instanceof Error ? err.message : 'Erro ao montar simulado.');
        setIsPreparing(false);
        return;
      } finally {
        setIsPreparing(false);
      }
    } else {
      questions = pickExamQuestions(5, miniDiscipline, pool, careerConfig);
      if (questions.length < 5) {
        // Fill remaining from filtered pool so mini simulado always has 5 items
        const extras = pool.filter((p) => !questions.some((q) => q.id === p.id));
        questions = [...questions, ...extras].slice(0, 5);
      }
    }

    setCompletedReport(null);
    setActiveExam({
      mode: 'mini',
      title: `Mini Simulado Tático (5Q) · ${careerConfig.shortLabel} · ${miniDiscipline}`,
      questions,
      answers: {},
      currentIndex: 0,
      secondsLeft: 0,
      totalDurationSeconds: 0,
      startedAt: new Date().toISOString(),
    });
  };

  const startSimuladoCompleto = (totalQ: 10 | 20 | 30 | 50) => {
    setPrepError(null);
    const questions = pickExamQuestions(totalQ, 'Misto', pool, careerConfig);
    const duration = questions.length * 150; // 2.5 minutes per question
    setCompletedReport(null);
    setActiveExam({
      mode: 'completo',
      title: `Simulado Completo ${careerConfig.shortLabel} (${questions.length}Q · ${careerConfig.banca})`,
      questions,
      answers: {},
      currentIndex: 0,
      secondsLeft: duration,
      totalDurationSeconds: duration,
      startedAt: new Date().toISOString(),
    });
  };

  const startReadyPack = async (pack: SimuladoPackMeta) => {
    setPrepError(null);
    setLoadingPackId(pack.id);
    try {
      const questions = await loadPackQuestions(pack);
      if (questions.length === 0) {
        setPrepError('Não foi possível carregar as questões deste simulado.');
        return;
      }
      const isMini = pack.category === 'Mini Simulado' || questions.length <= 10;
      const duration = Math.max(15, pack.durationMinutes || Math.round(questions.length * 2.5)) * 60;
      setCompletedReport(null);
      setActiveExam({
        mode: isMini ? 'mini' : 'completo',
        title: `${pack.title} (${questions.length}Q)`,
        questions,
        answers: {},
        currentIndex: 0,
        secondsLeft: isMini ? 0 : duration,
        totalDurationSeconds: isMini ? 0 : duration,
        startedAt: new Date().toISOString(),
      });
    } catch {
      setPrepError('Erro ao carregar o simulado selecionado.');
    } finally {
      setLoadingPackId(null);
    }
  };

  const finishExam = () => {
    if (!activeExam) return;
    // Grade and record all answered questions into global stats & Caderno de Erros
    for (const q of activeExam.questions) {
      const ans = activeExam.answers[q.id];
      if (ans) {
        onRecordAnswer(q, ans);
      }
    }

    const attempt: SimuladoAttempt = {
      id: `sim-${Date.now()}`,
      mode: activeExam.mode,
      title: activeExam.title,
      startedAt: activeExam.startedAt,
      finishedAt: new Date().toISOString(),
      durationSeconds:
        activeExam.mode === 'completo'
          ? activeExam.totalDurationSeconds - activeExam.secondsLeft
          : 0,
      questions: activeExam.questions,
      answers: activeExam.answers,
    };

    onSaveAttempt(attempt);
    setCompletedReport(attempt);
    setActiveExam(null);
  };

  // ACTIVE EXAM VIEW (No immediate feedback!)
  if (activeExam) {
    const q = activeExam.questions[activeExam.currentIndex];
    const answeredCount = Object.keys(activeExam.answers).length;
    const selected = activeExam.answers[q.id];

    return (
      <div className="space-y-5">
        {/* Exam Top Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: activeExam.mode === 'completo' ? 'var(--erro)' : 'var(--primaria)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--primaria)' }}>
              {activeExam.mode === 'completo' && (
                <span className="inline-flex items-center gap-1" style={{ color: 'var(--erro)' }}>
                  <Lock className="h-3.5 w-3.5" /> Chat Tutor Fox Bloqueado ·
                </span>
              )}
              <span>Sem gabarito imediato · Modo Prova Real</span>
            </div>
            <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--marca)' }}>
              {activeExam.title}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {activeExam.mode === 'completo' && (
              <div
                className="font-mono-tabular flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-extrabold"
                style={{
                  backgroundColor:
                    activeExam.secondsLeft < 180 ? 'var(--erro-bg)' : 'var(--bg-superficie)',
                  borderColor:
                    activeExam.secondsLeft < 180 ? 'var(--erro)' : 'var(--borda)',
                  color:
                    activeExam.secondsLeft < 180 ? 'var(--erro)' : 'var(--marca)',
                }}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>{formatSeconds(activeExam.secondsLeft)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={finishExam}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: '#B91C1C' }}
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>Finalizar ({answeredCount}/{activeExam.questions.length})</span>
            </button>
          </div>
        </div>

        {/* Question Palette */}
        <div
          className="flex flex-wrap gap-1.5 rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
          }}
        >
          {activeExam.questions.map((item, idx) => {
            const isCurr = idx === activeExam.currentIndex;
            const isMarked = Boolean(activeExam.answers[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setActiveExam((prev) => (prev ? { ...prev, currentIndex: idx } : null))
                }
                className="font-mono-tabular h-8 w-8 rounded-lg border text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: isCurr
                    ? '#0B2545'
                    : isMarked
                      ? 'var(--destaque-suave)'
                      : 'var(--bg-superficie)',
                  borderColor: isCurr ? '#0B2545' : 'var(--borda)',
                  color: isCurr ? '#FFFFFF' : 'var(--marca)',
                }}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Current Exam Question Card */}
        <div
          className="rounded-2xl border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            <span className="font-mono-tabular font-bold" style={{ color: 'var(--marca)' }}>
              Questão {activeExam.currentIndex + 1} de {activeExam.questions.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold" style={{ color: 'var(--primaria)' }}>
              {q.discipline}
            </span>
            <span aria-hidden="true">·</span>
            <span>{q.topic}</span>
          </div>

          {(() => {
            const resolvedText = resolveQuestionBaseText(q);
            return (
              <>
                <QuestionBaseTextToggle
                  key={q.id}
                  baseText={resolvedText.baseText}
                  baseTextTitle={resolvedText.baseTextTitle}
                />
                <p className="mb-5 text-[15px] leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
                  <HighlightedText text={resolvedText.displayEnunciado} highlights={q.highlights} />
                </p>
              </>
            );
          })()}

          <div className="space-y-2.5">
            {q.alternatives.map((alt) => {
              const isSelected = selected === alt.letter;
              return (
                <button
                  key={alt.letter}
                  type="button"
                  onClick={() =>
                    setActiveExam((prev) =>
                      prev
                        ? {
                            ...prev,
                            answers: { ...prev.answers, [q.id]: alt.letter },
                          }
                        : null
                    )
                  }
                  className="flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--destaque-suave)'
                      : 'var(--bg-superficie)',
                    borderColor: isSelected ? 'var(--primaria)' : 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                >
                  <span
                    className="font-mono-tabular mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold"
                    style={{
                      backgroundColor: isSelected ? 'var(--primaria)' : 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: isSelected ? '#FFFFFF' : 'var(--marca)',
                    }}
                  >
                    {alt.letter}
                  </span>
                  <span className="flex-1">{alt.text}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between pt-4 border-t" style={{ borderColor: 'var(--borda)' }}>
            <button
              type="button"
              disabled={activeExam.currentIndex === 0}
              onClick={() =>
                setActiveExam((prev) =>
                  prev ? { ...prev, currentIndex: Math.max(0, prev.currentIndex - 1) } : null
                )
              }
              className="rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-40"
              style={{
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            >
              ← Anterior
            </button>

            {activeExam.currentIndex < activeExam.questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setActiveExam((prev) =>
                    prev
                      ? {
                          ...prev,
                          currentIndex: Math.min(
                            prev.questions.length - 1,
                            prev.currentIndex + 1
                          ),
                        }
                      : null
                  )
                }
                className="rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: '#0B2545' }}
              >
                Próxima →
              </button>
            ) : (
              <button
                type="button"
                onClick={finishExam}
                className="rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: '#B91C1C' }}
              >
                Entregar Cartão-Resposta
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // COMPLETED TACTICAL REPORT VIEW
  if (completedReport) {
    const total = completedReport.questions.length;
    const correctCount = completedReport.questions.filter(
      (q) => completedReport.answers[q.id] === q.correctLetter
    ).length;
    const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    // Breakdown per discipline ordered by career weight
    const seenDiscs = Array.from(
      new Set([
        ...weightedDisciplines.map((d) => d.discipline),
        ...completedReport.questions.map((q) => q.discipline),
      ])
    );

    const discBreakdown = seenDiscs
      .map((disc) => {
        const items = completedReport.questions.filter((q) => q.discipline === disc);
        if (items.length === 0) return null;
        const right = items.filter(
          (q) => completedReport.answers[q.id] === q.correctLetter
        ).length;
        const discPct = Math.round((right / items.length) * 100);
        const weightInfo = careerConfig.disciplines.find((d) => d.discipline === disc);
        return {
          discipline: disc,
          total: items.length,
          right,
          pct: discPct,
          priority: weightInfo?.priority || 'Base',
          isMinor: weightInfo ? weightInfo.priority !== 'Alta' : true,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const draggingMinor = discBreakdown.filter((d) => d.pct < 65);

    return (
      <div className="space-y-6">
        <section
          aria-label="Relatório Tático do Simulado"
          className="rounded-2xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold" style={{ color: 'var(--primaria)' }}>
                📊 Relatório Tático Finalizado · {careerConfig.shortLabel}
              </p>
              <h1 className="font-display text-2xl font-extrabold" style={{ color: 'var(--marca)' }}>
                {completedReport.title}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setCompletedReport(null)}
              className="rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: '#0B2545' }}
            >
              Voltar à Arena de Simulados
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div
              className="rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-superficie)', borderColor: 'var(--borda)' }}
            >
              <span className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Desempenho Geral
              </span>
              <p className="font-mono-tabular mt-1 text-3xl font-extrabold" style={{ color: 'var(--marca)' }}>
                {pct}%
              </p>
              <span className="font-mono-tabular text-xs" style={{ color: 'var(--texto-secundario)' }}>
                {correctCount} de {total} acertos
              </span>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-superficie)', borderColor: 'var(--borda)' }}
            >
              <span className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Diagnóstico do Tutor Fox
              </span>
              <p className="mt-1 text-sm font-bold" style={{ color: pct >= 70 ? 'var(--sucesso)' : 'var(--erro)' }}>
                {pct >= 70
                  ? `🎯 Padrão ${careerConfig.shortLabel}, ${profile.nomeGuerra}! Continue afiando os detalhes da banca ${careerConfig.banca}!`
                  : `🚨 Abaixo da linha de corte, ${profile.nomeGuerra}! Hora de dissecar cada erro no Caderno!`}
              </p>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{ backgroundColor: 'var(--bg-superficie)', borderColor: 'var(--borda)' }}
            >
              <span className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Tempo de Execução
              </span>
              <p className="font-mono-tabular mt-1 text-2xl font-extrabold" style={{ color: 'var(--marca)' }}>
                {completedReport.durationSeconds > 0
                  ? formatSeconds(completedReport.durationSeconds)
                  : 'Livre'}
              </p>
            </div>
          </div>

          {draggingMinor.length > 0 && (
            <div
              className="mt-4 flex items-start gap-2.5 rounded-xl border p-4 text-sm"
              style={{
                backgroundColor: 'var(--alerta-bg)',
                borderColor: 'var(--alerta)',
              }}
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--alerta)' }} />
              <div>
                <p className="font-bold" style={{ color: 'var(--alerta)' }}>
                  ⚠️ Alerta de Disciplinas Puxando a Nota para Baixo:
                </p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--texto-principal)' }}>
                  {draggingMinor.map((d) => `${d.discipline} (${d.pct}%)`).join(', ')}. Em provas disputadas da banca {careerConfig.banca}, perder pontos nessas matérias custa a classificação!
                </p>
              </div>
            </div>
          )}

          {/* Breakdown Table */}
          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {discBreakdown.map((d) => (
              <div
                key={d.discipline}
                className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                }}
              >
                <span className="font-semibold" style={{ color: 'var(--texto-principal)' }}>
                  {d.discipline} {d.priority === 'Alta' ? '(Peso Alto)' : `(${d.priority})`}
                </span>
                <span
                  className="font-mono-tabular font-bold"
                  style={{
                    color: d.pct >= 70 ? 'var(--sucesso)' : d.pct >= 50 ? 'var(--alerta)' : 'var(--erro)',
                  }}
                >
                  {d.right}/{d.total} ({d.pct}%)
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Item-by-Item Commented Correction */}
        <section className="space-y-4" aria-label="Correção Comentada Item a Item">
          <h2 className="font-display text-lg font-bold" style={{ color: 'var(--marca)' }}>
            📚 Correção Comentada Item por Item
          </h2>

          {completedReport.questions.map((q, idx) => {
            const userAns = completedReport.answers[q.id];
            const isRight = userAns === q.correctLetter;
            return (
              <div
                key={q.id}
                className="rounded-2xl border p-5"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: isRight ? 'var(--sucesso)' : 'var(--erro)',
                }}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold" style={{ color: 'var(--primaria)' }}>
                    Item {idx + 1} · {q.discipline} · {q.topic}
                  </span>
                  <span
                    className="font-mono-tabular font-bold"
                    style={{ color: isRight ? 'var(--sucesso)' : 'var(--erro)' }}
                  >
                    {isRight
                      ? `✓ Acertou (${userAns})`
                      : userAns
                        ? `✕ Marcou ${userAns} | Gabarito: ${q.correctLetter}`
                        : `Em branco | Gabarito: ${q.correctLetter}`}
                  </span>
                </div>

                {(() => {
                  const resolvedText = resolveQuestionBaseText(q);
                  return (
                    <>
                      <QuestionBaseTextToggle
                        key={`review-${q.id}`}
                        baseText={resolvedText.baseText}
                        baseTextTitle={resolvedText.baseTextTitle}
                        compact
                      />
                      <p className="mb-3 text-sm leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
                        <HighlightedText text={resolvedText.displayEnunciado} highlights={q.highlights} />
                      </p>
                    </>
                  );
                })()}

                <div className="space-y-1 text-xs mb-3">
                  {q.alternatives.map((alt) => {
                    const text = q.dissection?.[alt.letter];
                    if (!text) return null;
                    return (
                      <div
                        key={alt.letter}
                        className="rounded px-2.5 py-1.5 whitespace-pre-line"
                        style={{
                          backgroundColor:
                            alt.letter === q.correctLetter
                              ? 'var(--sucesso-bg)'
                              : 'var(--bg-superficie)',
                        }}
                      >
                        <strong className="font-mono-tabular">{alt.letter})</strong>{' '}
                        {text}
                      </div>
                    );
                  })}
                </div>

                <div
                  className="rounded-lg border p-3 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                  }}
                >
                  <strong>Bizu:</strong> {q.bizu}
                </div>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // ARENA LOBBY
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Mini Simulado Rápido (5 Questões) */}
        <section
          aria-label="Mini Simulado Rápido"
          className="flex flex-col justify-between rounded-2xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--primaria)' }}>
              ⚡ Etapa 05 · Ciclo Ativo ({careerConfig.shortLabel})
            </p>
            <h1 className="font-display mt-1 text-xl font-extrabold" style={{ color: 'var(--marca)' }}>
              Mini Simulado Rápido (5 Questões)
            </h1>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
              Sem explicação durante a execução. Ao entregar as 5 questões, o Tutor Fox gera um
              relatório estratégico completo com dissecação item por item.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="mini-disc"
                  className="mb-1 block text-xs font-semibold"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  Disciplina do Mini Simulado (ordenadas por peso)
                </label>
                <select
                  id="mini-disc"
                  value={miniDiscipline}
                  onChange={(e) => setMiniDiscipline(e.target.value as Discipline | 'Misto')}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                >
                  <option value="Misto">
                    Misto {careerConfig.shortLabel} (Peso Proporcional da Prova)
                  </option>
                  {weightedDisciplines.map((d) => (
                    <option key={d.discipline} value={d.discipline}>
                      {d.discipline} ({d.questoesProva}q · {d.priority})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={useAiForMini}
                  onChange={(e) => setUseAiForMini(e.target.checked)}
                />
                <span>Gerar 5 questões inéditas com IA (Tutor Fox · {careerConfig.banca})</span>
              </label>

              {prepError && (
                <p className="text-xs font-semibold" style={{ color: 'var(--erro)' }}>
                  🚨 {prepError}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={isPreparing}
            onClick={startMiniSimulado}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: '#0B2545' }}
          >
            {isPreparing ? (
              <Sparkles className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            <span>
              {isPreparing ? 'Gerando 5 Questões Inéditas...' : 'Iniciar Mini Simulado (5Q)'}
            </span>
          </button>
        </section>

        {/* Simulado Completo (Modo Prova Real) */}
        <section
          aria-label={`Simulado Completo ${careerConfig.shortLabel}`}
          className="flex flex-col justify-between rounded-2xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--erro)' }}>
              🛡️ Modo Prova Real · Cronômetro + Bloqueio de Chat
            </p>
            <h2 className="font-display mt-1 text-xl font-extrabold" style={{ color: 'var(--marca)' }}>
              Simulado Completo {careerConfig.shortLabel} ({careerConfig.banca})
            </h2>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
              Cronômetro regressivo real e bloqueio automático de consulta ao chat do Tutor Fox
              durante a prova. Questões distribuídas proporcionalmente pelo peso das disciplinas do
              edital de <strong>{careerConfig.label}</strong>.
            </p>

            <div
              className="mt-4 rounded-xl border p-3.5 text-xs space-y-1"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            >
              <p className="font-bold">Regras de Prova Real:</p>
              <p>• 2min30s por questão no cronômetro regressivo.</p>
              <p>• Gabarito oculto até a entrega do cartão-resposta.</p>
              <p>• Questões erradas vão direto para seu Caderno de Erros.</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => startSimuladoCompleto(10)}
              className="rounded-xl border px-4 py-3 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--primaria)',
                color: 'var(--marca)',
              }}
            >
              Simulado Tático (10Q · 25 min)
            </button>
            <button
              type="button"
              onClick={() => startSimuladoCompleto(careerUsesExtractedPmmgBank(careerConfig.id) ? 50 : 30)}
              className="rounded-xl px-4 py-3 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: '#B91C1C' }}
            >
              {careerUsesExtractedPmmgBank(careerConfig.id)
                ? `Simulado Geral ${careerConfig.shortLabel} (50Q · 125 min)`
                : `Simulado Geral ${careerConfig.shortLabel} (30Q · 75 min)`}
            </button>
          </div>
        </section>
      </div>

      {/* Prebuilt Simulados & Cadernos from Attached Sources */}
      {simuladosIndex && simuladosIndex.packs.length > 0 && (
        <section
          aria-label="Simulados e Cadernos das Fontes Anexadas"
          className="rounded-2xl border p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold" style={{ color: 'var(--primaria)' }}>
                📂 Extraído das fontes anexadas · {simuladosIndex.totalQuestions} questões verificadas
              </p>
              <h2 className="font-display mt-0.5 flex items-center gap-2 text-lg font-extrabold" style={{ color: 'var(--marca)' }}>
                <BookOpenCheck className="h-5 w-5" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
                <span>Simulados e Cadernos Prontos ({simuladosIndex.packs.length})</span>
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['Todos', 'Simulado Completo', 'Prova Oficial', 'Mini Simulado', 'Caderno Temático'] as const).map(
                (cat) => {
                  const active = packCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPackCategoryFilter(cat)}
                      className="rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? '#0B2545' : 'var(--bg-superficie)',
                        borderColor: active ? '#0B2545' : 'var(--borda)',
                        color: active ? '#FFFFFF' : 'var(--texto-secundario)',
                      }}
                    >
                      {cat}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {simuladosIndex.packs
              .filter((p) => packCategoryFilter === 'Todos' || p.category === packCategoryFilter)
              .map((pack) => {
                const isLoadingThis = loadingPackId === pack.id;
                return (
                  <div
                    key={pack.id}
                    className="flex flex-col justify-between rounded-xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                        <span style={{ color: 'var(--primaria)' }}>{pack.category}</span>
                        <span className="font-mono-tabular" style={{ color: 'var(--texto-secundario)' }}>
                          {pack.questionCount}Q · {pack.durationMinutes} min
                        </span>
                      </div>
                      <h3 className="font-display mt-1.5 text-sm font-extrabold leading-snug" style={{ color: 'var(--marca)' }}>
                        {pack.title}
                      </h3>
                      <p className="mt-1 text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                        {pack.banca}
                        {pack.hasComments ? ' · Com comentários do professor' : ' · Com gabarito verificado'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(loadingPackId)}
                      onClick={() => startReadyPack(pack)}
                      className="mt-3.5 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                      style={{ backgroundColor: pack.category === 'Simulado Completo' || pack.category === 'Prova Oficial' ? '#B91C1C' : '#0B2545' }}
                    >
                      {isLoadingThis ? (
                        <Sparkles className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isLoadingThis ? 'Carregando...' : 'Iniciar Prova Real'}</span>
                    </button>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Previous Attempts */}
      {simuladoHistory.length > 0 && (
        <section
          aria-label="Histórico de Simulados"
          className="rounded-2xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold" style={{ color: 'var(--marca)' }}>
            <Trophy className="h-4 w-4" style={{ color: 'var(--primaria)' }} />
            <span>Histórico de Simulados Executados</span>
          </h3>
          <div className="space-y-2">
            {simuladoHistory.map((s) => {
              const total = s.questions.length;
              const right = s.questions.filter(
                (q) => s.answers[q.id] === q.correctLetter
              ).length;
              const pct = total > 0 ? Math.round((right / total) * 100) : 0;
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                  }}
                >
                  <div>
                    <span className="font-bold" style={{ color: 'var(--texto-principal)' }}>
                      {s.title}
                    </span>
                    <span className="ml-2" style={{ color: 'var(--texto-secundario)' }}>
                      {new Date(s.startedAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-bold" style={{ color: pct >= 70 ? 'var(--sucesso)' : 'var(--erro)' }}>
                      {right}/{total} ({pct}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => setCompletedReport(s)}
                      className="inline-flex items-center gap-1 font-bold cursor-pointer"
                      style={{ color: 'var(--primaria)' }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Ver Relatório</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
