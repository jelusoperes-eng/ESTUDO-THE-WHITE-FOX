import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  FileText,
  RotateCcw,
  Search,
  Square,
  XCircle,
} from 'lucide-react';
import { ALL_DISCIPLINES } from '../data/editalVerticalizado';
import {
  CareerProfileConfig,
  Discipline,
  ErrorNotebookEntry,
  QuestionLetter,
  UserProfile,
} from '../types/pcmg';
import { HighlightedText } from '../utils/highlightText';
import { playTacticalAlertSound } from '../utils/sound';
import {
  QuestionBaseTextToggle,
  resolveQuestionBaseText,
} from './QuestionBaseTextToggle';

interface ErrorNotebookPageProps {
  profile: UserProfile;
  careerConfig?: CareerProfileConfig;
  errorNotebook: ErrorNotebookEntry[];
  dueReviewsCount: number;
  soundEnabled: boolean;
  onToggleReviewed: (questionId: string, reviewed?: boolean) => void;
  onUpdateNote: (questionId: string, note: string) => void;
  onBackToOverview: () => void;
  onOpenScheduleReviews: () => void;
  onTrainDisciplineInBank: (discipline: Discipline) => void;
  onStudyErrorWithFox: (entry: ErrorNotebookEntry) => void;
}

type StatusFilter = 'pendente' | 'abatido' | 'todos';

function formatBrDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const ErrorNotebookPage: React.FC<ErrorNotebookPageProps> = ({
  profile,
  careerConfig,
  errorNotebook,
  dueReviewsCount,
  soundEnabled,
  onToggleReviewed,
  onUpdateNote,
  onBackToOverview,
  onOpenScheduleReviews,
  onTrainDisciplineInBank,
  onStudyErrorWithFox,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [disciplineFilter, setDisciplineFilter] = useState<Discipline | 'Todas'>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedQuestionIds, setExpandedQuestionIds] = useState<Record<string, boolean>>({});
  const [justCheckedTitle, setJustCheckedTitle] = useState<string | null>(null);

  const pendingCount = useMemo(
    () => errorNotebook.filter((e) => e.status === 'pendente').length,
    [errorNotebook]
  );
  const reviewedCount = useMemo(
    () => errorNotebook.filter((e) => e.status === 'abatido').length,
    [errorNotebook]
  );
  const totalCount = errorNotebook.length;
  const masteryPct = totalCount > 0 ? Math.round((reviewedCount / totalCount) * 100) : 0;

  const disciplineBreakdown = useMemo(() => {
    const map = new Map<Discipline, { pending: number; total: number }>();
    for (const entry of errorNotebook) {
      const curr = map.get(entry.question.discipline) ?? { pending: 0, total: 0 };
      curr.total += 1;
      if (entry.status === 'pendente') curr.pending += 1;
      map.set(entry.question.discipline, curr);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].pending - a[1].pending);
  }, [errorNotebook]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...errorNotebook]
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pendente' ? -1 : 1;
        return new Date(b.lastAttemptAt).getTime() - new Date(a.lastAttemptAt).getTime();
      })
      .filter((entry) => {
        if (statusFilter !== 'todos' && entry.status !== statusFilter) return false;
        if (disciplineFilter !== 'Todas' && entry.question.discipline !== disciplineFilter) {
          return false;
        }
        if (!query) return true;
        const haystack = [
          entry.question.discipline,
          entry.question.topic,
          entry.question.enunciado,
          entry.question.bizu,
          entry.personalDifficultyNote || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      });
  }, [errorNotebook, statusFilter, disciplineFilter, searchQuery]);

  const handleCheckReviewed = (entry: ErrorNotebookEntry) => {
    const nextReviewed = entry.status === 'pendente';
    onToggleReviewed(entry.questionId, nextReviewed);
    if (nextReviewed) {
      playTacticalAlertSound('success', soundEnabled);
      setJustCheckedTitle(`${entry.question.discipline} — ${entry.question.topic}`);
    } else {
      setJustCheckedTitle(null);
    }
  };

  const toggleExpandQuestion = (questionId: string) => {
    setExpandedQuestionIds((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-10">
      {/* Top Return & Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer transition-colors hover:brightness-95"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            color: 'var(--marca)',
          }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar à Visão Geral</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenScheduleReviews}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors hover:brightness-95"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--borda)',
              color: 'var(--texto-principal)',
            }}
          >
            <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
            <span>Revisões Espaçadas ({dueReviewsCount} hoje)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onTrainDisciplineInBank(
                disciplineFilter === 'Todas'
                  ? careerConfig?.disciplines[0]?.discipline || 'Língua Portuguesa'
                  : disciplineFilter
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
            style={{ backgroundColor: '#0B2545' }}
          >
            <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ir para Questões</span>
          </button>
        </div>
      </div>

      {/* Centered Physical Study Notebook */}
      <article
        aria-label="Caderno de Erros e Revisão"
        className="notebook-sheet relative overflow-hidden rounded-2xl border"
        style={{ borderColor: 'var(--borda)' }}
      >
        <div className="flex">
          {/* Left Spiral Ring Binding Spine (Visual Notebook Spine) */}
          <div
            aria-hidden="true"
            className="hidden sm:flex w-10 shrink-0 flex-col items-center justify-around py-8 border-r"
            style={{
              backgroundColor: 'var(--notebook-spine)',
              borderColor: 'var(--borda)',
            }}
          >
            {Array.from({ length: 12 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-center">
                <span
                  className="h-3.5 w-3.5 rounded-full border-2"
                  style={{
                    borderColor: 'var(--notebook-ring)',
                    backgroundColor: 'var(--bg-fundo)',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Main Ruled Notebook Content Area */}
          <div className="flex-1 min-w-0">
            {/* Notebook Header */}
            <header
              className="border-b px-5 py-6 sm:px-8"
              style={{ borderColor: 'var(--notebook-margin)' }}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div
                    className="flex items-center gap-2 text-xs font-semibold"
                    style={{ color: 'var(--primaria)' }}
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Caderno Tático de Estudos · {profile.nomeGuerra}</span>
                  </div>
                  <h1
                    className="font-display mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight"
                    style={{ color: 'var(--marca)' }}
                  >
                    Caderno de Erros & Revisão
                  </h1>
                  <p
                    className="mt-1.5 text-xs sm:text-sm leading-relaxed"
                    style={{ color: 'var(--texto-secundario)' }}
                  >
                    Cada erro registrado mostra a matéria, o assunto exato, o detalhe que gerou a
                    dificuldade e o motivo do gabarito. Revise o conteúdo e dê o check de concluído.
                  </p>
                </div>

                {/* Review Progress Counter */}
                <div className="sm:text-right shrink-0">
                  <p
                    className="font-mono-tabular text-2xl font-extrabold"
                    style={{ color: pendingCount > 0 ? 'var(--erro)' : 'var(--sucesso)' }}
                  >
                    {pendingCount} {pendingCount === 1 ? 'pendente' : 'pendentes'}
                  </p>
                  <p
                    className="font-mono-tabular text-xs mt-0.5"
                    style={{ color: 'var(--texto-secundario)' }}
                  >
                    {reviewedCount} de {totalCount} revisados ({masteryPct}%)
                  </p>
                </div>
              </div>

              {/* Clean Progress Bar */}
              {totalCount > 0 && (
                <div className="mt-4">
                  <div
                    className="h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--borda)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${masteryPct}%`,
                        backgroundColor: 'var(--sucesso)',
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Confirmation Message When Checking an Error */}
              {justCheckedTitle && (
                <div
                  role="status"
                  className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--sucesso-bg)',
                    borderColor: 'var(--sucesso)',
                    color: 'var(--sucesso)',
                  }}
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Revisão concluída e registrada em <strong>{justCheckedTitle}</strong>!
                      {pendingCount === 0
                        ? ' Caderno de Erros zerado — missão cumprida!'
                        : ` Restam ${pendingCount} ${pendingCount === 1 ? 'ponto pendente' : 'pontos pendentes'}.`}
                    </span>
                  </span>
                </div>
              )}
            </header>

            {/* Interactive Filters Toolbar */}
            <div
              className="border-b px-5 py-4 sm:px-8 space-y-3"
              style={{ borderColor: 'var(--borda)' }}
            >
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                {/* Status Segmented Filter */}
                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl border p-1 self-start"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                  }}
                >
                  {(
                    [
                      { id: 'todos', label: `Todos (${totalCount})` },
                      { id: 'pendente', label: `Pendentes (${pendingCount})` },
                      { id: 'abatido', label: `Já Revisados (${reviewedCount})` },
                    ] as const
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className="rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                        style={{
                          backgroundColor: active ? 'var(--bg-card)' : 'transparent',
                          color: active ? 'var(--marca)' : 'var(--texto-secundario)',
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Discipline Filter + Search */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <select
                    aria-label="Filtrar erros por matéria"
                    value={disciplineFilter}
                    onChange={(e) => setDisciplineFilter(e.target.value as Discipline | 'Todas')}
                    className="rounded-lg border px-3 py-2 text-xs font-semibold outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  >
                    <option value="Todas">Todas as Matérias</option>
                    {(careerConfig
                      ? careerConfig.disciplines.map((d) => d.discipline)
                      : ALL_DISCIPLINES
                    ).map((disc) => (
                      <option key={disc} value={disc}>
                        {disc}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                      style={{ color: 'var(--texto-secundario)' }}
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar assunto ou questão..."
                      aria-label="Buscar no caderno de erros"
                      className="w-full sm:w-52 rounded-lg border pl-8 pr-3 py-2 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--borda)',
                        color: 'var(--texto-principal)',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Clean Subject Summary Line (Interactive quick filter) */}
              {disciplineBreakdown.length > 0 && (
                <div
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  <span className="font-semibold" style={{ color: 'var(--marca)' }}>
                    Pontos de atenção:
                  </span>
                  {disciplineBreakdown.map(([disc, counts], idx) => (
                    <React.Fragment key={disc}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <button
                        type="button"
                        onClick={() =>
                          setDisciplineFilter((prev) => (prev === disc ? 'Todas' : disc))
                        }
                        className="cursor-pointer hover:underline text-left"
                        style={{
                          color:
                            disciplineFilter === disc
                              ? 'var(--primaria)'
                              : counts.pending > 0
                                ? 'var(--texto-principal)'
                                : 'var(--texto-secundario)',
                          fontWeight: disciplineFilter === disc ? 700 : 500,
                        }}
                      >
                        {disc} ({counts.pending}/{counts.total})
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {/* Notebook Entries Stream */}
            <div className="divide-y" style={{ borderColor: 'var(--borda)' }}>
              {filteredEntries.length === 0 ? (
                <div className="px-6 py-12 sm:px-8 text-center space-y-3">
                  <FileText
                    className="mx-auto h-9 w-9"
                    style={{ color: totalCount === 0 ? 'var(--primaria)' : 'var(--sucesso)' }}
                    aria-hidden="true"
                  />
                  {totalCount === 0 ? (
                    <>
                      <h2
                        className="font-display text-lg font-extrabold"
                        style={{ color: 'var(--marca)' }}
                      >
                        Seu Caderno de Erros ainda está em branco
                      </h2>
                      <p
                        className="mx-auto max-w-md text-sm leading-relaxed"
                        style={{ color: 'var(--texto-secundario)' }}
                      >
                        Sempre que você errar uma questão em <strong>Questões</strong>,{' '}
                        <strong>Simulados</strong> ou no chat do <strong>Tutor Fox</strong>, ela
                        será anotada aqui automaticamente com a matéria, o assunto específico, sua
                        resposta errada e o porquê do erro.
                      </p>
                      <button
                        type="button"
                        onClick={() => onTrainDisciplineInBank('Língua Portuguesa')}
                        className="mt-2 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                        style={{ backgroundColor: '#0B2545' }}
                      >
                        <Dumbbell className="h-4 w-4" aria-hidden="true" />
                        <span>Resolver Questões Agora</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <h2
                        className="font-display text-lg font-extrabold"
                        style={{ color: 'var(--marca)' }}
                      >
                        {statusFilter === 'pendente' && pendingCount === 0
                          ? 'Todos os erros pendentes foram revisados!'
                          : 'Nenhum registro encontrado com este filtro'}
                      </h2>
                      <p
                        className="mx-auto max-w-md text-sm"
                        style={{ color: 'var(--texto-secundario)' }}
                      >
                        {statusFilter === 'pendente' && pendingCount === 0
                          ? 'Excelente disciplina, guerreiro. Você já deu check em todos os pontos errados.'
                          : 'Limpe a busca ou altere o filtro de status/matéria para ver outros registros.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter('todos');
                          setDisciplineFilter('Todas');
                          setSearchQuery('');
                        }}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                          color: 'var(--marca)',
                        }}
                      >
                        <span>Mostrar todos os registros</span>
                      </button>
                    </>
                  )}
                </div>
              ) : (
                filteredEntries.map((entry, idx) => {
                  const isReviewed = entry.status === 'abatido';
                  const isExpanded = Boolean(expandedQuestionIds[entry.questionId]);
                  const chosenAlt = entry.question.alternatives.find(
                    (a) => a.letter === entry.lastSelectedLetter
                  );
                  const correctAlt = entry.question.alternatives.find(
                    (a) => a.letter === entry.question.correctLetter
                  );
                  const whyChosenWrong =
                    entry.question.dissection?.[entry.lastSelectedLetter] ||
                    'Alternativa em desacordo com a regra exigida pela banca.';
                  const whyCorrectRight =
                    entry.question.dissection?.[entry.question.correctLetter] ||
                    'Alternativa que aplica com precisão a norma e o entendimento cobrado.';

                  return (
                    <section
                      key={entry.questionId}
                      aria-label={`Registro ${idx + 1}: ${entry.question.discipline} - ${entry.question.topic}`}
                      className="px-5 py-6 sm:px-8 space-y-5 transition-opacity"
                      style={{ opacity: isReviewed ? 0.88 : 1 }}
                    >
                      {/* Entry Top Metadata + Check Control */}
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1 min-w-0">
                          <div
                            className="flex flex-wrap items-center gap-2 text-xs"
                            style={{ color: 'var(--texto-secundario)' }}
                          >
                            <span
                              className="font-mono-tabular font-bold"
                              style={{ color: 'var(--primaria)' }}
                            >
                              Registro #{String(idx + 1).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.question.banca}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">
                              Errou {entry.wrongCount}x
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Último erro: {formatBrDate(entry.lastAttemptAt)}</span>
                            {isReviewed && entry.reviewedAt && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span style={{ color: 'var(--sucesso)' }} className="font-semibold">
                                  Revisado em {formatBrDate(entry.reviewedAt)}
                                </span>
                              </>
                            )}
                          </div>

                          <h2
                            className={`font-display text-lg sm:text-xl font-extrabold tracking-tight ${
                              isReviewed ? 'line-through decoration-1' : ''
                            }`}
                            style={{ color: 'var(--marca)' }}
                          >
                            {entry.question.discipline} — {entry.question.topic}
                          </h2>

                          {entry.question.source && (
                            <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                              Origem: {entry.question.source}
                            </p>
                          )}
                        </div>

                        {/* Check "Já revisei" Toggle Button */}
                        <button
                          type="button"
                          onClick={() => handleCheckReviewed(entry)}
                          aria-pressed={isReviewed}
                          className="inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold cursor-pointer transition-all hover:brightness-95 self-start"
                          style={{
                            backgroundColor: isReviewed
                              ? 'var(--sucesso-bg)'
                              : 'var(--bg-card)',
                            borderColor: isReviewed ? 'var(--sucesso)' : 'var(--marca)',
                            color: isReviewed ? 'var(--sucesso)' : 'var(--marca)',
                          }}
                        >
                          {isReviewed ? (
                            <>
                              <Check className="h-4 w-4" aria-hidden="true" />
                              <span>Já revisei ✓</span>
                              <RotateCcw className="ml-1 h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                            </>
                          ) : (
                            <>
                              <Square className="h-4 w-4" aria-hidden="true" />
                              <span>Dar check: Já revisei</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Qual questão foi (Enunciado) */}
                      <div
                        className="rounded-xl border p-4 space-y-2"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className="text-xs font-bold"
                            style={{ color: 'var(--texto-secundario)' }}
                          >
                            Qual questão foi:
                          </p>
                          {entry.question.isTrapFocus && (
                            <span className="text-xs font-semibold" style={{ color: 'var(--alerta)' }}>
                              Pegadinha clássica da banca
                            </span>
                          )}
                        </div>
                        {(() => {
                          const resolvedText = resolveQuestionBaseText(entry.question);
                          return (
                            <>
                              <QuestionBaseTextToggle
                                key={`err-${entry.questionId}`}
                                baseText={resolvedText.baseText}
                                baseTextTitle={resolvedText.baseTextTitle}
                                compact
                              />
                              <p
                                className="text-sm sm:text-[15px] leading-relaxed"
                                style={{ color: 'var(--texto-principal)' }}
                              >
                                <HighlightedText
                                  text={resolvedText.displayEnunciado}
                                  highlights={entry.question.highlights}
                                />
                              </p>
                            </>
                          );
                        })()}
                      </div>

                      {/* A Dificuldade no Detalhe: Por que errou vs Qual era a correta */}
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div
                          className="rounded-xl border p-4 space-y-2"
                          style={{
                            backgroundColor: 'var(--erro-bg)',
                            borderColor: 'var(--erro)',
                          }}
                        >
                          <div className="flex items-center gap-2 text-xs font-extrabold" style={{ color: 'var(--erro)' }}>
                            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              Por que foi errado (você marcou {entry.lastSelectedLetter})
                            </span>
                          </div>
                          {chosenAlt && (
                            <p
                              className="text-xs font-semibold leading-snug"
                              style={{ color: 'var(--texto-principal)' }}
                            >
                              {entry.lastSelectedLetter}) {chosenAlt.text}
                            </p>
                          )}
                          <p
                            className="text-xs sm:text-[13px] leading-relaxed pt-1 border-t"
                            style={{
                              borderColor: 'rgba(185, 28, 28, 0.2)',
                              color: 'var(--texto-principal)',
                            }}
                          >
                            {whyChosenWrong}
                          </p>
                        </div>

                        <div
                          className="rounded-xl border p-4 space-y-2"
                          style={{
                            backgroundColor: 'var(--sucesso-bg)',
                            borderColor: 'var(--sucesso)',
                          }}
                        >
                          <div className="flex items-center gap-2 text-xs font-extrabold" style={{ color: 'var(--sucesso)' }}>
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              Resposta certa e explicação (gabarito {entry.question.correctLetter})
                            </span>
                          </div>
                          {correctAlt && (
                            <p
                              className="text-xs font-semibold leading-snug"
                              style={{ color: 'var(--texto-principal)' }}
                            >
                              {entry.question.correctLetter}) {correctAlt.text}
                            </p>
                          )}
                          <p
                            className="text-xs sm:text-[13px] leading-relaxed pt-1 border-t"
                            style={{
                              borderColor: 'rgba(21, 128, 61, 0.2)',
                              color: 'var(--texto-principal)',
                            }}
                          >
                            {whyCorrectRight}
                          </p>
                        </div>
                      </div>

                      {/* Ponto para Estudar (Bizu & Atalho) */}
                      <div
                        className="rounded-xl border p-4 space-y-1.5"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                        }}
                      >
                        <p className="text-xs font-bold" style={{ color: 'var(--primaria)' }}>
                          Detalhe para estudar neste tópico ({entry.question.topic})
                        </p>
                        <p
                          className="text-sm leading-relaxed"
                          style={{ color: 'var(--texto-principal)' }}
                        >
                          {entry.question.bizu}
                        </p>
                        {entry.question.shortcutTip && (
                          <p className="text-xs pt-1" style={{ color: 'var(--texto-secundario)' }}>
                            <strong>Atalho ({entry.question.banca}):</strong> {entry.question.shortcutTip}
                          </p>
                        )}
                      </div>

                      {/* Personal Notebook Note */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`note-${entry.questionId}`}
                          className="block text-xs font-bold"
                          style={{ color: 'var(--marca)' }}
                        >
                          Anotação pessoal no caderno (o que te confundiu nessa questão?)
                        </label>
                        <textarea
                          id={`note-${entry.questionId}`}
                          rows={2}
                          value={entry.personalDifficultyNote ?? ''}
                          onChange={(e) => onUpdateNote(entry.questionId, e.target.value)}
                          placeholder="Ex: Confundi o valor semântico da conjunção 'conquanto' (concessiva) com 'portanto' (conclusiva)..."
                          className="w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm outline-none transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--borda)',
                            color: 'var(--texto-principal)',
                          }}
                        />
                      </div>

                      {/* Expandable Full 5 Alternatives + Footer Actions */}
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => toggleExpandQuestion(entry.questionId)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer hover:underline"
                            style={{ color: 'var(--primaria)' }}
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {isExpanded
                                ? 'Ocultar todas as 5 alternativas (A–E)'
                                : 'Ver todas as 5 alternativas e comentários (A–E)'}
                            </span>
                          </button>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onStudyErrorWithFox(entry)}
                              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors hover:brightness-95"
                              style={{
                                backgroundColor: 'var(--destaque-suave)',
                                borderColor: 'var(--primaria)',
                                color: 'var(--marca)',
                              }}
                            >
                              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Estudar este ponto com Tutor Fox</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onTrainDisciplineInBank(entry.question.discipline)}
                              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors hover:brightness-95"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--borda)',
                                color: 'var(--texto-principal)',
                              }}
                            >
                              <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Praticar {entry.question.discipline}</span>
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div
                            className="rounded-xl border p-4 space-y-2.5 text-xs"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--borda)',
                            }}
                          >
                            {(['A', 'B', 'C', 'D', 'E'] as QuestionLetter[]).map((letter) => {
                              const alt = entry.question.alternatives.find(
                                (a) => a.letter === letter
                              );
                              const isCorrect = letter === entry.question.correctLetter;
                              const isChosen = letter === entry.lastSelectedLetter;
                              const comment = entry.question.dissection?.[letter] || '';
                              return (
                                <div
                                  key={letter}
                                  className="rounded-lg border p-2.5 space-y-1"
                                  style={{
                                    backgroundColor: isCorrect
                                      ? 'var(--sucesso-bg)'
                                      : isChosen
                                        ? 'var(--erro-bg)'
                                        : 'var(--bg-superficie)',
                                    borderColor: isCorrect
                                      ? 'var(--sucesso)'
                                      : isChosen
                                        ? 'var(--erro)'
                                        : 'var(--borda)',
                                  }}
                                >
                                  <p
                                    className="font-semibold"
                                    style={{
                                      color: isCorrect
                                        ? 'var(--sucesso)'
                                        : isChosen
                                          ? 'var(--erro)'
                                          : 'var(--texto-principal)',
                                    }}
                                  >
                                    {letter}) {alt?.text || '—'}{' '}
                                    {isCorrect
                                      ? '(Gabarito)'
                                      : isChosen
                                        ? '(Sua escolha)'
                                        : ''}
                                  </p>
                                  {comment && (
                                    <p style={{ color: 'var(--texto-secundario)' }}>{comment}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};
