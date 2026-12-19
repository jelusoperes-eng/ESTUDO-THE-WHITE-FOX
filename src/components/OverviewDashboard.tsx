import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Pause,
  Play,
  Plus,
  Square,
  Target,
  TrendingUp,
} from 'lucide-react';
import { CAREERS_LIST, getDisciplineEffectiveWeight } from '../data/careersConfig';
import { getDailyQuoteIndex } from '../data/quotes';
import {
  computeWeeklySkillBadge,
  DEFAULT_TACTICAL_AVATAR,
} from '../data/rpgJourney';
import {
  AppTab,
  CareerId,
  CareerProfileConfig,
  Discipline,
  ExecutionRuleRow,
  PomodoroPhase,
  RankingEntry,
  UserProfile,
  UserStats,
  WeeklyCronogramaRow,
  WeeklyCronogramaState,
  WeeklySkillProgress,
} from '../types/pcmg';
import { RedMotivationalBanner } from './RedMotivationalBanner';
import { TacticalRankingCard } from './TacticalRankingCard';
import { WeeklyCronogramaTable } from './WeeklyCronogramaTable';

interface OverviewDashboardProps {
  profile: UserProfile;
  activeCareerConfig: CareerProfileConfig;
  onSaveProfile: (next: UserProfile) => void;
  stats: UserStats;
  weeklySkillProgress: WeeklySkillProgress;
  accuracyRate: number;
  pendingErrorsCount: number;
  dueReviewsCount: number;
  bottlenecks: Array<{
    discipline: Discipline;
    answered: number;
    correct: number;
    rate: number | null;
  }>;
  weeklyCronograma: WeeklyCronogramaState;
  onToggleWeeklyCheck: (rowId: string, block: 1 | 2) => void;
  onUpdateWeeklyRowField: (
    rowId: string,
    field: keyof Pick<WeeklyCronogramaRow, 'dia' | 'bloco1' | 'meta1' | 'bloco2' | 'meta2'>,
    value: string
  ) => void;
  onUpdateExecutionRuleField: (
    ruleId: string,
    field: keyof Pick<ExecutionRuleRow, 'etapa' | 'tempoProporcional' | 'pratica'>,
    value: string
  ) => void;
  onResetWeeklyChecks: () => void;
  onRestoreDefaultCronograma: () => void;
  onApplySuggestedCronograma: (
    rows: WeeklyCronogramaRow[],
    rationale: string,
    careerId: CareerId
  ) => void;
  onNavigate: (tab: AppTab) => void;
  onTrainDisciplineInBank: (discipline: Discipline) => void;
  onOpenProfile: (tab?: 'profile' | 'career' | 'sources') => void;
  pomodoroPhase: PomodoroPhase;
  pomodoroCompletedBlocks: number;
  pomodoroSecondsLeft: number;
  pomodoroTotalSeconds: number;
  pomodoroRunning: boolean;
  longBreakMinutes: 15 | 20 | 25 | 30;
  onSetLongBreakMinutes: (mins: 15 | 20 | 25 | 30) => void;
  onTogglePomodoro: () => void;
  onResetPomodoro: () => void;
  onSwitchPomodoroPhase: (phase: PomodoroPhase) => void;
  studySessionActive: boolean;
  studySessionElapsedSeconds: number;
  liveStudyDeltaSeconds: number;
  autoTabTimeEnabled: boolean;
  onToggleAutoTabTime: () => void;
  onLogManualStudyTime: (minutes: number) => boolean;
  lastStudySummary: { addedSeconds: number; at: string } | null;
  onStartStudySession: () => void;
  onToggleStudyPause: () => void;
  onEndStudySession: () => void;
  soundEnabled: boolean;
  ranking?: RankingEntry[];
  currentUserUid?: string;
}

function formatTimerMMSS(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatTimerHHMMSS(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatTotalStudyDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe === 0) return '0h 00min';
  if (safe < 60) return `${safe}s`;
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs === 0) {
    return secs > 0 ? `${mins}min ${secs}s` : `${mins}min`;
  }
  return `${hrs}h ${String(mins).padStart(2, '0')}min`;
}

function getBrasiliaDateTime(now: Date): { weekday: string; fullDate: string; time: string } {
  const tz = 'America/Sao_Paulo';
  try {
    const rawWeekday = now.toLocaleDateString('pt-BR', { weekday: 'long', timeZone: tz });
    const weekday = rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1);
    const parts = new Intl.DateTimeFormat('pt-BR', {
      timeZone: tz,
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).formatToParts(now);
    const day = parts.find((p) => p.type === 'day')?.value || '';
    const rawMonth = parts.find((p) => p.type === 'month')?.value || '';
    const month = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1);
    const year = parts.find((p) => p.type === 'year')?.value || '';
    const time = now.toLocaleTimeString('pt-BR', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return {
      weekday,
      fullDate: `${day} de ${month} de ${year}`,
      time,
    };
  } catch {
    const rawWeekday = now.toLocaleDateString('pt-BR', { weekday: 'long' });
    const weekday = rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1);
    const day = String(now.getDate()).padStart(2, '0');
    const rawMonth = now.toLocaleDateString('pt-BR', { month: 'long' });
    const month = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1);
    const year = now.getFullYear();
    const time = now.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return {
      weekday,
      fullDate: `${day} de ${month} de ${year}`,
      time,
    };
  }
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  profile,
  activeCareerConfig,
  onSaveProfile,
  stats,
  weeklySkillProgress,
  accuracyRate,
  pendingErrorsCount,
  dueReviewsCount,
  bottlenecks,
  weeklyCronograma,
  onToggleWeeklyCheck,
  onUpdateWeeklyRowField,
  onUpdateExecutionRuleField,
  onResetWeeklyChecks,
  onRestoreDefaultCronograma,
  onApplySuggestedCronograma,
  onNavigate,
  onTrainDisciplineInBank,
  onOpenProfile,
  pomodoroPhase,
  pomodoroCompletedBlocks,
  pomodoroSecondsLeft,
  pomodoroTotalSeconds,
  pomodoroRunning,
  longBreakMinutes,
  onSetLongBreakMinutes,
  onTogglePomodoro,
  onResetPomodoro,
  onSwitchPomodoroPhase,
  studySessionActive,
  studySessionElapsedSeconds,
  liveStudyDeltaSeconds,
  autoTabTimeEnabled,
  onToggleAutoTabTime,
  onLogManualStudyTime,
  lastStudySummary,
  onStartStudySession,
  onToggleStudyPause,
  onEndStudySession,
  soundEnabled,
  ranking = [],
  currentUserUid,
}) => {
  const [nomeInput, setNomeInput] = useState(
    profile.nomeGuerra === 'Guerreiro' ? '' : profile.nomeGuerra
  );
  const [cargoInput, setCargoInput] = useState(profile.cargoAlvo);
  const [horasInput, setHorasInput] = useState(profile.horasPorDia);
  const [now, setNow] = useState<Date>(() => new Date());
  const [showManualTime, setShowManualTime] = useState(false);
  const [manualHours, setManualHours] = useState('0');
  const [manualMinutes, setManualMinutes] = useState('30');
  const [manualFeedback, setManualFeedback] = useState<string | null>(null);

  // Live Brasília clock updating every 1 second
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dateDisplay = getBrasiliaDateTime(now);

  // Circular Pomodoro SVG geometry
  const ringRadius = 44;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const elapsedFraction =
    pomodoroTotalSeconds > 0
      ? Math.min(
          1,
          Math.max(0, (pomodoroTotalSeconds - pomodoroSecondsLeft) / pomodoroTotalSeconds)
        )
      : 0;
  const activeFraction =
    pomodoroSecondsLeft === pomodoroTotalSeconds && !pomodoroRunning
      ? 1
      : Math.max(0, 1 - elapsedFraction);
  const strokeDashoffset = ringCircumference * (1 - activeFraction);

  const phaseMeta: Record<
    PomodoroPhase,
    { label: string; subtitle: string; color: string }
  > = {
    focus: {
      label: 'Foco Total (25 min)',
      subtitle: `Bloco ${Math.min(4, pomodoroCompletedBlocks + 1)} de 4 antes da pausa longa`,
      color: 'var(--primaria)',
    },
    short_break: {
      label: 'Pausa Curta (5 min)',
      subtitle: `${pomodoroCompletedBlocks}/4 blocos concluídos · Descanse rápido`,
      color: 'var(--sucesso)',
    },
    long_break: {
      label: `Pausa Longa (${longBreakMinutes} min)`,
      subtitle: '4 blocos concluídos! Recarregue entre 15 e 30 min',
      color: 'var(--alerta)',
    },
  };

  const currentPhaseInfo = phaseMeta[pomodoroPhase];

  const [introPhraseSeed, setIntroPhraseSeed] = useState<number>(() => getDailyQuoteIndex());

  const careerFox = useMemo((): { src: string; alt: string } => {
    const id: CareerId = activeCareerConfig.id;
    if (id === 'pmmg_soldado' || id === 'pmmg_oficial') {
      return { src: '/assets/fox/pmmg.png', alt: 'Mascote Raposa PMMG' };
    }
    if (id === 'cbmmg_soldado' || id === 'cbmmg_oficial') {
      return { src: '/assets/fox/cbmmg.png', alt: 'Mascote Raposa CBMMG' };
    }
    if (id === 'pcmg_investigador') {
      return { src: '/assets/fox/pcmg.png', alt: 'Mascote Raposa PCMG' };
    }
    return { src: '/assets/fox/outro.png', alt: 'Mascote Raposa Tutor Fox' };
  }, [activeCareerConfig.id]);

  const careerHero = useMemo((): {
    greetingPrefix: string;
    greetingHighlight: string;
    phrases: string[];
  } => {
    const id: CareerId = activeCareerConfig.id;
    if (id === 'pmmg_soldado' || id === 'pmmg_oficial') {
      return {
        greetingPrefix: 'Olá,',
        greetingHighlight: 'Futuro Policial !',
        phrases: [
          'Boa Mike! Continue firme nos estudos! Sua preparação para a PMMG vale cada esforço. A farda cáqui te espera — você consegue!',
          'Continue firme nos estudos! Sua preparação para vestir a farda da Polícia Militar de Minas Gerais exige disciplina, mas a conquista será inesquecível. Mantenha o foco, você consegue!',
        ],
      };
    }
    if (id === 'pcmg_investigador') {
      return {
        greetingPrefix: 'Olá',
        greetingHighlight: 'futuro Policial Civil!',
        phrases: [
          'Continue firme nos estudos! Sua preparação para Investigador da Polícia Civil está construindo o seu futuro. Foco na missão, você consegue!',
          'Boa Papa Charlie! Continue firme nos estudos! Sua preparação para a Polícia Civil exige mente afiada e determinação. Cada hora estudada te deixa mais perto do distintivo — você consegue!',
        ],
      };
    }
    if (id === 'cbmmg_soldado' || id === 'cbmmg_oficial') {
      return {
        greetingPrefix: 'Olá,',
        greetingHighlight: 'futuro Bombeiro militar!',
        phrases: [
          'Continue firme nos estudos! Sua preparação para o Corpo de Bombeiros é o primeiro passo para salvar vidas. Não desanime, você consegue!',
          'Continue firme nos estudos! Sua preparação para o CBMMG pede coragem e persistência, mas o orgulho de ser um herói de farda laranja vai compensar tudo. Vai pra cima, você consegue!',
        ],
      };
    }
    return {
      greetingPrefix: 'Olá,',
      greetingHighlight: 'futuro concursado!',
      phrases: [
        'Continue firme nos estudos! Sua preparação exige foco e disciplina. Não desista — você consegue!',
        'Continue firme nos estudos! Cada esforço de hoje é a sua aprovação de amanhã. Você consegue!',
        'Continue firme nos estudos! A jornada até a aprovação pede constância e determinação. Siga em frente, você consegue!',
        'Continue firme nos estudos! Confie no seu processo e na sua dedicação. O seu resultado vai chegar — você consegue!',
      ],
    };
  }, [activeCareerConfig.id]);

  const activeIntroPhrase =
    careerHero.phrases[introPhraseSeed % careerHero.phrases.length];

  // Progress & Accuracy across active career disciplines sorted by weight/importance
  const disciplineRows = useMemo(() => {
    return [...activeCareerConfig.disciplines]
      .sort((a, b) => getDisciplineEffectiveWeight(b) - getDisciplineEffectiveWeight(a))
      .map((section) => {
        const s = stats.byDiscipline[section.discipline] || { answered: 0, correct: 0 };
        const rate = s.answered > 0 ? Math.round((s.correct / s.answered) * 100) : 0;
        const isStrong = s.answered > 0 && rate >= 70;
        return {
          discipline: section.discipline,
          questoesProva: section.questoesProva,
          peso: section.peso ?? 1,
          priority: section.priority,
          answered: s.answered,
          correct: s.correct,
          rate,
          isStrong,
        };
      });
  }, [activeCareerConfig.disciplines, stats.byDiscipline]);

  const strongestDiscipline = useMemo(() => {
    const withAnswers = disciplineRows.filter((r) => r.answered > 0);
    if (withAnswers.length === 0) {
      return { name: disciplineRows[0]?.discipline || 'Português', rate: 0 };
    }
    const best = [...withAnswers].sort((a, b) => {
      if (b.rate !== a.rate) return b.rate - a.rate;
      return b.answered - a.answered;
    })[0];
    const shortName =
      best.discipline === 'Língua Portuguesa' ? 'Português' : best.discipline;
    return { name: shortName, rate: best.rate };
  }, [disciplineRows]);

  const weeklyBadge = useMemo(
    () => computeWeeklySkillBadge(weeklySkillProgress),
    [weeklySkillProgress]
  );
  const earnedBadge = weeklyBadge.earnedBranch;

  const handleOnboardingSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...profile,
      nomeGuerra: nomeInput.trim() || 'Guerreiro',
      cargoAlvo: cargoInput,
      horasPorDia: Math.max(1, Math.min(12, Number(horasInput) || 3)),
      onboardingDone: true,
    });
  };

  const totalStudyDaysCount = Math.max(
    stats.streakDays,
    Array.isArray(stats.studyDaysHistory) ? stats.studyDaysHistory.length : 0
  );

  const displayTotalStudySeconds =
    (stats.totalStudySeconds || 0) + Math.max(0, liveStudyDeltaSeconds || 0);

  const handleQuickManualAdd = (mins: number) => {
    if (onLogManualStudyTime(mins)) {
      setManualFeedback(`+${formatTotalStudyDuration(mins * 60)} lançado!`);
      window.setTimeout(() => setManualFeedback(null), 3000);
    }
  };

  const handleCustomManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Math.max(0, Math.min(24, Math.floor(Number(manualHours) || 0)));
    const m = Math.max(0, Math.min(59, Math.floor(Number(manualMinutes) || 0)));
    const totalMins = h * 60 + m;
    if (totalMins < 1) {
      setManualFeedback('Informe pelo menos 1 minuto.');
      return;
    }
    if (onLogManualStudyTime(totalMins)) {
      setManualFeedback(`+${formatTotalStudyDuration(totalMins * 60)} lançado!`);
      setManualHours('0');
      setManualMinutes('30');
      setShowManualTime(false);
      window.setTimeout(() => setManualFeedback(null), 3000);
    }
  };

  return (
    <div className="space-y-8">
      {/* Inline Non-Blocking Onboarding Setup (fallback when no authenticated account gate) */}
      {!profile.onboardingDone && !currentUserUid && (
        <section
          aria-label="Personalização Inicial do Recruta"
          className="rounded-2xl border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--primaria)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold" style={{ color: 'var(--primaria)' }}>
                🛡️ Etapa 01 · Alistamento Operacional
              </p>
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--marca)' }}>
                Configure seu Nome de Guerra e Carreira Alvo
              </h2>
            </div>
            <span className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
              Salvo localmente no seu navegador
            </span>
          </div>

          <form
            onSubmit={handleOnboardingSave}
            className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
          >
            <div>
              <label
                htmlFor="onboard-nome"
                className="mb-1 block text-xs font-semibold"
                style={{ color: 'var(--texto-secundario)' }}
              >
                Nome de Guerra
              </label>
              <input
                id="onboard-nome"
                type="text"
                value={nomeInput}
                onChange={(e) => setNomeInput(e.target.value)}
                placeholder="Ex: Jefferson Lucas"
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="onboard-cargo"
                className="mb-1 block text-xs font-semibold"
                style={{ color: 'var(--texto-secundario)' }}
              >
                Cargo & Edital Alvo
              </label>
              <select
                id="onboard-cargo"
                value={cargoInput}
                onChange={(e) => setCargoInput(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              >
                {CAREERS_LIST.map((c) => (
                  <option key={c.id} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="onboard-horas"
                className="mb-1 block text-xs font-semibold"
                style={{ color: 'var(--texto-secundario)' }}
              >
                Horas disponíveis / dia
              </label>
              <input
                id="onboard-horas"
                type="number"
                min={1}
                max={12}
                value={horasInput}
                onChange={(e) => setHorasInput(Number(e.target.value))}
                className="font-mono-tabular w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              />
            </div>

            <button
              type="submit"
              className="rounded-lg px-4 py-2 text-sm font-bold text-white cursor-pointer transition-opacity hover:opacity-95"
              style={{ backgroundColor: '#0B2545' }}
            >
              Confirmar Missão
            </button>
          </form>
        </section>
      )}

      {/* 2 CAIXAS SUPERIORES */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Caixa Superior Esquerda: Saudação PC-MG + Pomodoro (25/5/15-30m) + Brasília & Estudo */}
        <section
          aria-label="Painel de Boas-Vindas e Pomodoro"
          className="lg:col-span-7 flex flex-col justify-between rounded-2xl border p-6 sm:p-7"
          style={{
            backgroundColor: 'var(--bg-card)',
            backgroundImage:
              'radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--primaria) 10%, transparent) 0%, transparent 65%)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          {/* Topo com Mascote da Carreira à esquerda e Saudação */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5 text-center sm:text-left">
            <img
              src={careerFox.src}
              alt={careerFox.alt}
              className="h-28 sm:h-36 w-auto shrink-0 object-contain select-none pointer-events-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.22)]"
              style={{ backgroundColor: 'transparent' }}
            />

            <div className="flex flex-col items-center sm:items-start">
              <div
                className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-bold tracking-wide"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--marca)',
                }}
              >
                <img
                  src="/assets/aistudio/Captura_de_tela_2026-12-02_092217_c016fbe3.png"
                  alt=""
                  aria-hidden="true"
                  className="h-4 w-4 rounded-sm bg-white object-contain"
                />
                <span>RUMO À APROVAÇÃO • {activeCareerConfig.shortLabel.toUpperCase()}</span>
              </div>

              <h1
                className="font-display mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight"
                style={{ color: 'var(--texto-principal)' }}
              >
                {careerHero.greetingPrefix}{' '}
                <span style={{ color: 'var(--primaria)' }}>{careerHero.greetingHighlight}</span>
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => onOpenProfile('profile')}
                  title="Clique para editar seu Nome de Guerra, Foto e Jornada"
                  className="inline-flex items-center gap-2 text-base font-bold cursor-pointer hover:underline"
                  style={{ color: 'var(--texto-principal)' }}
                >
                  <img
                    src={profile.avatarUrl || DEFAULT_TACTICAL_AVATAR}
                    alt={`Avatar de ${profile.nomeGuerra}`}
                    className="h-7 w-7 rounded-full border object-cover"
                    style={{ borderColor: 'var(--primaria)' }}
                  />
                  <span>{profile.nomeGuerra}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProfile('career')}
                  title="Clique para alterar seu Cargo e Edital"
                  className="rounded-md border px-2.5 py-0.5 text-xs font-semibold cursor-pointer hover:brightness-95"
                  style={{
                    backgroundColor: 'var(--destaque-suave)',
                    borderColor: 'color-mix(in srgb, var(--primaria) 30%, transparent)',
                    color: 'var(--marca)',
                  }}
                >
                  {activeCareerConfig.label} · {activeCareerConfig.banca}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIntroPhraseSeed((n) => n + 1)}
                title="Clique para alternar a mensagem de incentivo"
                className="mt-2.5 max-w-lg text-center sm:text-left text-xs sm:text-sm leading-relaxed cursor-pointer hover:opacity-85 transition-opacity"
                style={{ color: 'var(--texto-secundario)' }}
              >
                {activeIntroPhrase}
              </button>
            </div>
          </div>

          {/* Faixa Vermelha Motivacional Estática e Completa (abaixo da apresentação, acima do Pomodoro & Cronômetro) */}
          <div className="mt-5">
            <RedMotivationalBanner />
          </div>

          {/* Dois Sub-quadros Inferiores: POMODORO (25m / 5m / 15-30m) & Relógio Brasília + Estudo */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Sub-quadro 1: POMODORO */}
            <div
              className="flex flex-col items-center justify-between rounded-2xl border p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
              }}
            >
              <div className="w-full text-center">
                <span
                  className="text-xs font-extrabold tracking-widest uppercase"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  POMODORO
                </span>
                <p
                  className="mt-0.5 text-xs font-bold"
                  style={{ color: currentPhaseInfo.color }}
                >
                  {currentPhaseInfo.label}
                </p>

                {/* Seletor de Fase Pomodoro */}
                <div
                  className="mt-2 inline-flex items-center gap-1 rounded-lg border p-0.5 text-[11px]"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSwitchPomodoroPhase('focus')}
                    className="rounded-md px-2 py-1 font-bold cursor-pointer transition-colors whitespace-nowrap"
                    style={{
                      backgroundColor:
                        pomodoroPhase === 'focus' ? 'var(--destaque-suave)' : 'transparent',
                      color:
                        pomodoroPhase === 'focus' ? 'var(--marca)' : 'var(--texto-secundario)',
                    }}
                  >
                    25m Foco
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchPomodoroPhase('short_break')}
                    className="rounded-md px-2 py-1 font-bold cursor-pointer transition-colors whitespace-nowrap"
                    style={{
                      backgroundColor:
                        pomodoroPhase === 'short_break' ? 'var(--sucesso-bg)' : 'transparent',
                      color:
                        pomodoroPhase === 'short_break'
                          ? 'var(--sucesso)'
                          : 'var(--texto-secundario)',
                    }}
                  >
                    5m Pausa
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchPomodoroPhase('long_break')}
                    className="rounded-md px-2 py-1 font-bold cursor-pointer transition-colors whitespace-nowrap"
                    style={{
                      backgroundColor:
                        pomodoroPhase === 'long_break' ? 'var(--alerta-bg)' : 'transparent',
                      color:
                        pomodoroPhase === 'long_break'
                          ? 'var(--alerta)'
                          : 'var(--texto-secundario)',
                    }}
                  >
                    {longBreakMinutes}m Longa
                  </button>
                </div>
              </div>

              {/* Relógio Circular */}
              <div className="relative my-2.5 flex h-28 w-28 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--borda)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={ringRadius}
                    fill="none"
                    stroke={currentPhaseInfo.color}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: 'stroke-dashoffset 300ms linear' }}
                  />
                </svg>
                <span
                  className="font-mono-tabular absolute text-xl font-extrabold tracking-tight"
                  style={{ color: 'var(--texto-principal)' }}
                >
                  {formatTimerMMSS(pomodoroSecondsLeft)}
                </span>
              </div>

              {/* Indicador de 4 Blocos + Opção 15-30m na Pausa Longa */}
              <div className="w-full text-center space-y-1.5">
                <div className="flex items-center justify-center gap-1.5" aria-label="Ciclo de 4 blocos">
                  {[0, 1, 2, 3].map((idx) => {
                    const done = idx < pomodoroCompletedBlocks;
                    return (
                      <span
                        key={idx}
                        className="h-1.5 w-6 rounded-full transition-colors"
                        style={{
                          backgroundColor: done ? 'var(--sucesso)' : 'var(--borda)',
                        }}
                      />
                    );
                  })}
                </div>
                <p className="text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                  {currentPhaseInfo.subtitle}
                </p>

                {pomodoroPhase === 'long_break' && (
                  <div className="flex items-center justify-center gap-1 pt-0.5 text-[10px]">
                    <span style={{ color: 'var(--texto-secundario)' }}>Duração:</span>
                    {([15, 20, 25, 30] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onSetLongBreakMinutes(mins)}
                        className="font-mono-tabular rounded px-1.5 py-0.5 font-bold cursor-pointer"
                        style={{
                          backgroundColor:
                            longBreakMinutes === mins
                              ? 'var(--alerta-bg)'
                              : 'var(--bg-card)',
                          color:
                            longBreakMinutes === mins
                              ? 'var(--alerta)'
                              : 'var(--texto-secundario)',
                        }}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={onTogglePomodoro}
                    aria-label={pomodoroRunning ? 'Pausar Pomodoro' : 'Iniciar Pomodoro'}
                    title={pomodoroRunning ? 'Pausar Pomodoro' : 'Iniciar Pomodoro'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg transition-transform hover:scale-105 cursor-pointer"
                    style={{ color: 'var(--primaria)' }}
                  >
                    {pomodoroRunning ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onResetPomodoro}
                    aria-label="Reiniciar ciclo atual do Pomodoro"
                    title="Reiniciar fase atual"
                    className="flex h-8 w-8 items-center justify-center rounded-lg transition-transform hover:scale-105 cursor-pointer"
                    style={{ color: 'var(--primaria)' }}
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                </div>
              </div>
            </div>

            {/* Sub-quadro 2: Data, Hora de Brasília (HH:MM:SS) e Controles de Estudo */}
            <div
              className="flex flex-col items-center justify-between rounded-2xl border p-4 sm:p-5 text-center"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
              }}
            >
              <div className="mt-1">
                <p className="text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
                  {dateDisplay.weekday}
                </p>
                <p className="mt-0.5 text-xs font-medium" style={{ color: 'var(--texto-secundario)' }}>
                  {dateDisplay.fullDate}
                </p>
              </div>

              <div className="my-3">
                <p
                  className="font-mono-tabular text-3xl sm:text-[34px] font-extrabold tracking-tight"
                  style={{ color: 'var(--texto-principal)' }}
                >
                  {dateDisplay.time}
                </p>
                <p className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--texto-secundario)' }}>
                  Horário de Brasília (BRT)
                </p>
              </div>

              <div className="w-full space-y-2">
                {studySessionActive && (
                  <p
                    className="font-mono-tabular text-xs font-bold"
                    style={{ color: pomodoroRunning ? 'var(--sucesso)' : 'var(--alerta)' }}
                  >
                    {pomodoroRunning ? 'Estudando' : 'Pausado'} · Sessão:{' '}
                    {formatTimerHHMMSS(studySessionElapsedSeconds)}
                  </p>
                )}

                {!studySessionActive ? (
                  <button
                    type="button"
                    onClick={onStartStudySession}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-95 cursor-pointer"
                    style={{ backgroundColor: '#2563A8' }}
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Iniciar Estudo</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onToggleStudyPause}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap"
                      style={{ backgroundColor: '#2563A8' }}
                    >
                      {pomodoroRunning ? (
                        <>
                          <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Pausar Estudo</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Retomar</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onEndStudySession}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap"
                      style={{ backgroundColor: '#B91C1C' }}
                    >
                      <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>Encerrar Estudo</span>
                    </button>
                  </div>
                )}

                {!studySessionActive && lastStudySummary && (
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--sucesso)' }}>
                    Ciclo registrado (+{formatTotalStudyDuration(lastStudySummary.addedSeconds)})
                  </p>
                )}

                {manualFeedback && (
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--sucesso)' }}>
                    {manualFeedback}
                  </p>
                )}

                <div
                  className="mt-1.5 flex items-center justify-between gap-2 border-t pt-2 text-[11px]"
                  style={{ borderColor: 'var(--borda)' }}
                >
                  <button
                    type="button"
                    onClick={onToggleAutoTabTime}
                    title="Contar e salvar tempo automaticamente enquanto esta aba estiver aberta"
                    className="inline-flex items-center gap-1 font-semibold cursor-pointer hover:opacity-85 transition-opacity"
                    style={{
                      color: autoTabTimeEnabled ? 'var(--sucesso)' : 'var(--texto-secundario)',
                    }}
                  >
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>
                      Auto na aba: {autoTabTimeEnabled ? 'Ativo' : 'Pausado'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowManualTime((v) => !v);
                      setManualFeedback(null);
                    }}
                    className="inline-flex items-center gap-1 font-bold cursor-pointer hover:underline"
                    style={{ color: 'var(--primaria)' }}
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    <span>Lançar manual</span>
                  </button>
                </div>

                {showManualTime && (
                  <div
                    className="rounded-xl border p-2.5 text-left space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: '+30m', mins: 30 },
                        { label: '+1h', mins: 60 },
                        { label: '+2h', mins: 120 },
                      ].map((preset) => (
                        <button
                          key={preset.mins}
                          type="button"
                          onClick={() => handleQuickManualAdd(preset.mins)}
                          className="font-mono-tabular rounded-lg border py-1 text-[11px] font-bold cursor-pointer transition-colors hover:brightness-95"
                          style={{
                            backgroundColor: 'var(--destaque-suave)',
                            borderColor: 'color-mix(in srgb, var(--primaria) 30%, transparent)',
                            color: 'var(--marca)',
                          }}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={handleCustomManualSubmit}
                      className="flex items-end gap-1.5"
                    >
                      <label className="flex-1 text-[10px] font-semibold" style={{ color: 'var(--texto-secundario)' }}>
                        Horas
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={manualHours}
                          onChange={(e) => setManualHours(e.target.value)}
                          className="font-mono-tabular mt-0.5 w-full rounded-md border px-2 py-1 text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--bg-superficie)',
                            borderColor: 'var(--borda)',
                            color: 'var(--texto-principal)',
                          }}
                        />
                      </label>
                      <label className="flex-1 text-[10px] font-semibold" style={{ color: 'var(--texto-secundario)' }}>
                        Min
                        <input
                          type="number"
                          min={0}
                          max={59}
                          value={manualMinutes}
                          onChange={(e) => setManualMinutes(e.target.value)}
                          className="font-mono-tabular mt-0.5 w-full rounded-md border px-2 py-1 text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--bg-superficie)',
                            borderColor: 'var(--borda)',
                            color: 'var(--texto-principal)',
                          }}
                        />
                      </label>
                      <button
                        type="submit"
                        className="rounded-md px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer hover:opacity-95"
                        style={{ backgroundColor: '#2563A8' }}
                      >
                        Salvar
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Caixa Superior Direita: Gráfico de Progresso & Acertos (70 questões) */}
        <section
          aria-label="Gráfico de Progresso e Acertos por Disciplina"
          className="lg:col-span-5 flex flex-col justify-between rounded-2xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div>
            {/* Cabeçalho do Gráfico */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2
                  className="font-display text-lg font-extrabold tracking-tight"
                  style={{ color: 'var(--texto-principal)' }}
                >
                  Gráfico de Progresso & Acertos
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                  Desempenho por importância e peso na prova ({activeCareerConfig.totalQuestions} questões · {activeCareerConfig.banca})
                </p>
              </div>

              <span
                className="font-mono-tabular text-xs font-extrabold whitespace-nowrap shrink-0"
                style={{ color: 'var(--primaria)' }}
              >
                Forte: {strongestDiscipline.name} ({strongestDiscipline.rate}%)
              </span>
            </div>

            {/* Lista Completa das 12 Disciplinas Sem Misturar com Outros Cartões */}
            <div className="mt-4 space-y-2.5">
              {disciplineRows.map((row) => {
                const barColor =
                  row.answered === 0
                    ? 'transparent'
                    : row.rate >= 70
                      ? 'var(--sucesso)'
                      : row.rate >= 50
                        ? 'var(--primaria)'
                        : 'var(--erro)';

                return (
                  <button
                    key={row.discipline}
                    type="button"
                    onClick={() => onTrainDisciplineInBank(row.discipline)}
                    title={`Praticar questões de ${row.discipline}`}
                    className="block w-full text-left group cursor-pointer"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className="truncate font-bold group-hover:underline"
                          style={{ color: 'var(--texto-principal)' }}
                        >
                          {row.discipline}
                        </span>
                        <span
                          className="font-mono-tabular shrink-0 text-[11px]"
                          style={{ color: 'var(--texto-secundario)' }}
                        >
                          ({row.questoesProva}q{row.peso > 1 ? ` · Peso ${row.peso}` : ''})
                        </span>
                        {row.isStrong && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[11px] font-bold shrink-0"
                            style={{ color: 'var(--sucesso)' }}
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            <span>Forte</span>
                          </span>
                        )}
                      </div>

                      <span
                        className="font-mono-tabular shrink-0 text-[11px] font-bold"
                        style={{
                          color: row.answered > 0 ? 'var(--primaria)' : 'var(--texto-secundario)',
                        }}
                      >
                        {row.answered > 0
                          ? `${row.correct}/${row.answered} (${row.rate}%)`
                          : '0%'}
                      </span>
                    </div>

                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--bg-superficie)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${row.answered > 0 ? Math.max(4, row.rate) : 0}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rodapé do Gráfico */}
          <div
            className="mt-4 flex items-center justify-between border-t pt-3.5 text-xs"
            style={{ borderColor: 'var(--borda)' }}
          >
            <span style={{ color: 'var(--texto-secundario)' }}>
              Meta de aprovação ({activeCareerConfig.banca}):{' '}
              <strong className="font-mono-tabular" style={{ color: 'var(--texto-principal)' }}>
                80%+
              </strong>
            </span>

            <button
              type="button"
              onClick={() => onNavigate('bank')}
              className="inline-flex items-center gap-1 font-bold cursor-pointer hover:underline"
              style={{ color: 'var(--primaria)' }}
            >
              <span>Praticar matérias</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* D. GRADE INFERIOR (4 Caixas de Métricas) */}
      <section
        aria-label="Indicadores de Desempenho"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div
            className="flex items-center justify-between text-xs font-semibold"
            style={{ color: 'var(--texto-secundario)' }}
          >
            <span>Questões Resolvidas</span>
            <Target className="h-4 w-4" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
          </div>
          <p
            className="font-mono-tabular mt-2 text-3xl font-extrabold"
            style={{ color: 'var(--marca)' }}
          >
            {stats.totalAnswered}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            <span className="font-mono-tabular">{stats.totalCorrect}</span> acertos acumulados
          </p>
        </div>

        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div
            className="flex items-center justify-between text-xs font-semibold"
            style={{ color: 'var(--texto-secundario)' }}
          >
            <span>Taxa de Acerto</span>
            <TrendingUp className="h-4 w-4" style={{ color: 'var(--sucesso)' }} aria-hidden="true" />
          </div>
          <p
            className="font-mono-tabular mt-2 text-3xl font-extrabold"
            style={{
              color:
                stats.totalAnswered === 0
                  ? 'var(--marca)'
                  : accuracyRate >= 70
                    ? 'var(--sucesso)'
                    : accuracyRate >= 50
                      ? 'var(--alerta)'
                      : 'var(--erro)',
            }}
          >
            {accuracyRate}%
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            Meta competitiva {activeCareerConfig.shortLabel}: ≥ 80%
          </p>
        </div>

        {/* Sequência de Dias + Dias Estudados + Tempo Total de Estudo */}
        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div
            className="flex items-center justify-between text-xs font-semibold"
            style={{ color: 'var(--texto-secundario)' }}
          >
            <span>Sequência de Dias (Streak)</span>
            <Flame className="h-4 w-4" style={{ color: 'var(--alerta)' }} aria-hidden="true" />
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-2">
            <p
              className="font-mono-tabular text-3xl font-extrabold"
              style={{ color: 'var(--marca)' }}
            >
              {stats.streakDays} {stats.streakDays === 1 ? 'dia' : 'dias'}
            </p>
            <span
              className="font-mono-tabular text-sm font-bold"
              style={{ color: 'var(--primaria)' }}
            >
              · {formatTotalStudyDuration(displayTotalStudySeconds)}
            </span>
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            <span className="font-mono-tabular font-semibold">{totalStudyDaysCount}</span>{' '}
            {totalStudyDaysCount === 1 ? 'dia estudado' : 'dias estudados'} · Total acumulado:{' '}
            <span className="font-mono-tabular font-semibold">
              {formatTotalStudyDuration(displayTotalStudySeconds)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('caderno')}
          className="rounded-xl border p-5 text-left transition-colors cursor-pointer hover:brightness-98"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div
            className="flex items-center justify-between text-xs font-semibold"
            style={{ color: 'var(--texto-secundario)' }}
          >
            <span>Caderno de Erros & Revisões</span>
            <BookOpen className="h-4 w-4" style={{ color: 'var(--erro)' }} aria-hidden="true" />
          </div>
          <p
            className="font-mono-tabular mt-2 text-3xl font-extrabold"
            style={{ color: pendingErrorsCount > 0 ? 'var(--erro)' : 'var(--marca)' }}
          >
            {pendingErrorsCount}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            Alvos pendentes · <span className="font-mono-tabular">{dueReviewsCount}</span> revisões hoje ·{' '}
            <span className="font-semibold" style={{ color: 'var(--primaria)' }}>
              Abrir caderno
            </span>
          </p>
        </button>
      </section>

      {/* E. DISTINTIVO DA SEMANA (Árvore de Habilidades em Seção Dedicada) */}
      <section
        aria-label="Distintivo Semanal e Árvore de Habilidades"
        className="rounded-2xl border p-5 sm:p-6 transition-colors"
        style={{
          backgroundColor: earnedBadge ? earnedBadge.branch.softBg : 'var(--bg-card)',
          borderColor: earnedBadge ? earnedBadge.branch.accentColor : 'var(--borda)',
          boxShadow: 'var(--sombra-card)',
        }}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            {earnedBadge ? (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenProfile('profile')}
                  title="Abrir Perfil Tático e Jornada"
                  className="shrink-0 cursor-pointer transition-transform hover:scale-105"
                >
                  <img
                    src={earnedBadge.branch.badgeImage}
                    alt={earnedBadge.branch.badgeTitle}
                    className="h-20 w-16 object-contain drop-shadow-md"
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Award
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: earnedBadge.branch.accentColor }}
                      aria-hidden="true"
                    />
                    <span
                      className="text-xs font-extrabold"
                      style={{ color: earnedBadge.branch.accentColor }}
                    >
                      Distintivo da Semana · {earnedBadge.branch.attributeName}
                    </span>
                  </div>

                  <p
                    className="font-display mt-0.5 text-lg font-extrabold leading-tight"
                    style={{ color: 'var(--texto-principal)' }}
                  >
                    {earnedBadge.branch.badgeTitle}
                  </p>

                  <p className="mt-1 text-xs leading-snug" style={{ color: 'var(--texto-secundario)' }}>
                    Liderando com{' '}
                    <strong className="font-mono-tabular" style={{ color: 'var(--texto-principal)' }}>
                      {earnedBadge.weeklyCorrect}{' '}
                      {earnedBadge.weeklyCorrect === 1 ? 'acerto' : 'acertos'}
                    </strong>{' '}
                    em {earnedBadge.branch.disciplinesLabel}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3.5">
                <div className="flex -space-x-2 shrink-0">
                  {weeklyBadge.branches.map((item) => (
                    <img
                      key={item.branch.id}
                      src={item.branch.badgeImage}
                      alt={item.branch.badgeTitle}
                      className="h-12 w-10 object-contain drop-shadow-xs"
                    />
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold" style={{ color: 'var(--primaria)' }}>
                    Distintivo Semanal · Árvore de Habilidades
                  </p>
                  <p className="mt-0.5 text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
                    Conquiste seu Distintivo da Semana!
                  </p>
                  <p className="mt-0.5 text-xs leading-snug" style={{ color: 'var(--texto-secundario)' }}>
                    Sua matéria com mais acertos na semana define o distintivo (ex: Língua
                    Portuguesa libera <strong>Perito em Percepção</strong>).
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Placar Semanal das 4 Árvores de Habilidades */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {weeklyBadge.branches.map((item) => {
              const isLeader = earnedBadge?.branch.id === item.branch.id;
              return (
                <div
                  key={item.branch.id}
                  className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: isLeader ? item.branch.accentColor : 'var(--borda)',
                  }}
                >
                  <img
                    src={item.branch.badgeImage}
                    alt={item.branch.attributeName}
                    className="h-7 w-6 shrink-0 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-xs font-bold"
                      style={{
                        color: isLeader ? item.branch.accentColor : 'var(--texto-principal)',
                      }}
                    >
                      {item.branch.attributeName === 'Arcanismo / Lógica'
                        ? 'Lógica'
                        : item.branch.attributeName}
                    </p>
                    <p
                      className="font-mono-tabular text-[11px]"
                      style={{ color: 'var(--texto-secundario)' }}
                    >
                      {item.weeklyCorrect} {item.weeklyCorrect === 1 ? 'acerto' : 'acertos'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cronograma Semanal Editável com Reset Automático Toda Segunda */}
      <WeeklyCronogramaTable
        cronograma={weeklyCronograma}
        careerConfig={activeCareerConfig}
        horasPorDia={profile.horasPorDia}
        bottlenecks={bottlenecks}
        onToggleCheck={onToggleWeeklyCheck}
        onUpdateRowField={onUpdateWeeklyRowField}
        onUpdateRuleField={onUpdateExecutionRuleField}
        onResetChecks={onResetWeeklyChecks}
        onRestoreDefault={onRestoreDefaultCronograma}
        onApplySuggestedCronograma={onApplySuggestedCronograma}
        soundEnabled={soundEnabled}
        nomeGuerra={profile.nomeGuerra}
        hideExecutionRules
      />

      {/* Ranking Tático dos Aventureiros (Substitui Regra de Execução Diária na Visão Geral) */}
      <TacticalRankingCard entries={ranking} currentUserUid={currentUserUid} />
    </div>
  );
};
