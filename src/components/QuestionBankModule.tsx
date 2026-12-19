import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { getDisciplineEffectiveWeight } from '../data/careersConfig';
import {
  careerUsesExtractedPmmgBank,
  getSourceGroupLabel,
  loadAllExtractedQuestions,
} from '../data/pmmgExtractedLoader';
import { CURATED_QUESTION_BANK } from '../data/questionBank';
import {
  CareerProfileConfig,
  Discipline,
  ErrorNotebookEntry,
  MateriaSubject,
  MateriaSubtopic,
  QuestionItem,
  QuestionLetter,
  ReferenceSourceItem,
  UserProfile,
} from '../types/pcmg';
import { playTacticalAlertSound } from '../utils/sound';
import { InteractiveQuestionCard } from './InteractiveQuestionCard';

interface QuestionBankModuleProps {
  profile: UserProfile;
  careerConfig: CareerProfileConfig;
  materiasCatalog: MateriaSubject[];
  referenceSources: ReferenceSourceItem[];
  initialDiscipline?: Discipline | 'Todas';
  customQuestions: QuestionItem[];
  onAddCustomQuestion: (q: QuestionItem) => void;
  onAddCustomQuestions: (questions: QuestionItem[]) => void;
  errorNotebook: ErrorNotebookEntry[];
  onToggleErrorStatus: (questionId: string) => void;
  onRecordAnswer: (question: QuestionItem, letter: QuestionLetter) => boolean;
  soundEnabled: boolean;
}

export const QuestionBankModule: React.FC<QuestionBankModuleProps> = ({
  profile,
  careerConfig,
  materiasCatalog,
  referenceSources,
  initialDiscipline = 'Todas',
  customQuestions,
  onAddCustomQuestion,
  onAddCustomQuestions,
  errorNotebook,
  onToggleErrorStatus,
  onRecordAnswer,
  soundEnabled,
}) => {
  const weightedCareerDisciplines = useMemo(() => {
    return [...careerConfig.disciplines].sort(
      (a, b) => getDisciplineEffectiveWeight(b) - getDisciplineEffectiveWeight(a)
    );
  }, [careerConfig.disciplines]);

  const orderedEditalSections = useMemo(() => {
    const weightMap = new Map<string, number>();
    careerConfig.disciplines.forEach((d) =>
      weightMap.set(d.discipline, getDisciplineEffectiveWeight(d))
    );
    return [...materiasCatalog].sort((a, b) => {
      const wa = weightMap.get(a.name) ?? a.questoesProva ?? 0;
      const wb = weightMap.get(b.name) ?? b.questoesProva ?? 0;
      return wb - wa;
    });
  }, [materiasCatalog, careerConfig.disciplines]);

  const [selectedDiscipline, setSelectedDiscipline] = useState<Discipline | 'Todas'>(
    initialDiscipline
  );
  const [selectedSource, setSelectedSource] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const PAGE_SIZE = 20;
  const [extractedBank, setExtractedBank] = useState<QuestionItem[]>([]);
  const [isLoadingExtracted, setIsLoadingExtracted] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'bank' | 'errors_pendente' | 'errors_abatido'>('bank');
  const [answersMap, setAnswersMap] = useState<Record<string, QuestionLetter>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Lateral Edital Verticalizado state
  const [showEditalSidebar, setShowEditalSidebar] = useState(true);
  const [expandedDiscipline, setExpandedDiscipline] = useState<Discipline | null>(
    initialDiscipline !== 'Todas'
      ? initialDiscipline
      : weightedCareerDisciplines[0]?.discipline || 'Língua Portuguesa'
  );
  const [selectedSubitem, setSelectedSubitem] = useState<{
    discipline: Discipline;
    item: MateriaSubtopic;
  } | null>(null);
  const [loadingSubitemId, setLoadingSubitemId] = useState<string | null>(null);

  // Reset selections cleanly when switching active career
  useEffect(() => {
    setSelectedSubitem(null);
    setSelectedSource('Todas');
    setSearchQuery('');
    setCurrentPage(1);
    const validSet = new Set(careerConfig.disciplines.map((d) => d.discipline));
    if (selectedDiscipline !== 'Todas' && !validSet.has(selectedDiscipline)) {
      setSelectedDiscipline('Todas');
    }
    setExpandedDiscipline(
      weightedCareerDisciplines[0]?.discipline || orderedEditalSections[0]?.name || null
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [careerConfig.id]);

  // Lazily load extracted PMMG question bank from /public/data/
  useEffect(() => {
    if (!careerUsesExtractedPmmgBank(careerConfig.id)) {
      setExtractedBank([]);
      setIsLoadingExtracted(false);
      return;
    }
    let cancelled = false;
    setIsLoadingExtracted(true);
    loadAllExtractedQuestions()
      .then((items) => {
        if (!cancelled) {
          setExtractedBank(items);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingExtracted(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [careerConfig.id]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDiscipline, selectedSource, searchQuery, viewMode, selectedSubitem]);

  // Sync expanded discipline in lateral Edital when dropdown changes
  useEffect(() => {
    if (selectedDiscipline !== 'Todas') {
      setExpandedDiscipline(selectedDiscipline);
    }
  }, [selectedDiscipline]);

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

  const allBankQuestions = useMemo(() => {
    const careerDiscSet = new Set(careerConfig.disciplines.map((d) => d.discipline));
    const weightMap = new Map<string, number>();
    careerConfig.disciplines.forEach((d) =>
      weightMap.set(d.discipline, getDisciplineEffectiveWeight(d))
    );

    const combined = [...customQuestions, ...extractedBank, ...CURATED_QUESTION_BANK];
    const careerFiltered = combined.filter(
      (q) =>
        q.careerIds?.includes(careerConfig.id) ||
        careerDiscSet.has(q.discipline) ||
        materiasCatalog.some((m) => m.name === q.discipline)
    );

    const sourceList = careerFiltered.length > 0 ? careerFiltered : combined;
    return [...sourceList].sort((a, b) => {
      // Custom/extracted questions first, then by career discipline weight
      const aCustom = a.id.startsWith('ai-') || a.id.startsWith('src-') ? 1 : 0;
      const bCustom = b.id.startsWith('ai-') || b.id.startsWith('src-') ? 1 : 0;
      if (aCustom !== bCustom) return bCustom - aCustom;
      return (weightMap.get(b.discipline) ?? 0) - (weightMap.get(a.discipline) ?? 0);
    });
  }, [customQuestions, extractedBank, careerConfig, materiasCatalog]);

  const availableSourceGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of allBankQuestions) {
      const label = getSourceGroupLabel(q);
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [allBankQuestions]);

  // Count how many generated/extracted questions exist per subitem
  const subitemQuestionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of customQuestions) {
      if (q.subitemId) {
        counts[q.subitemId] = (counts[q.subitemId] || 0) + 1;
      }
    }
    return counts;
  }, [customQuestions]);

  const filteredQuestions = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const matchesSearch = (q: QuestionItem) => {
      if (!needle) return true;
      return (
        q.enunciado.toLowerCase().includes(needle) ||
        q.topic.toLowerCase().includes(needle) ||
        q.discipline.toLowerCase().includes(needle) ||
        (q.sourceTitle || '').toLowerCase().includes(needle)
      );
    };

    if (viewMode === 'errors_pendente') {
      return errorNotebook
        .filter((e) => e.status === 'pendente')
        .map((e) => e.question)
        .filter((q) =>
          selectedDiscipline === 'Todas' ? true : q.discipline === selectedDiscipline
        )
        .filter(matchesSearch);
    }

    if (viewMode === 'errors_abatido') {
      return errorNotebook
        .filter((e) => e.status === 'abatido')
        .map((e) => e.question)
        .filter((q) =>
          selectedDiscipline === 'Todas' ? true : q.discipline === selectedDiscipline
        )
        .filter(matchesSearch);
    }

    if (selectedSubitem) {
      return customQuestions
        .filter((q) => q.subitemId === selectedSubitem.item.id)
        .filter(matchesSearch);
    }

    return allBankQuestions
      .filter((q) =>
        selectedDiscipline === 'Todas' ? true : q.discipline === selectedDiscipline
      )
      .filter((q) =>
        selectedSource === 'Todas' ? true : getSourceGroupLabel(q) === selectedSource
      )
      .filter(matchesSearch);
  }, [
    allBankQuestions,
    customQuestions,
    errorNotebook,
    viewMode,
    selectedDiscipline,
    selectedSource,
    searchQuery,
    selectedSubitem,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedQuestions = useMemo(
    () => filteredQuestions.slice(pageStartIndex, pageStartIndex + PAGE_SIZE),
    [filteredQuestions, pageStartIndex]
  );

  const handleSelectAnswer = (q: QuestionItem, letter: QuestionLetter) => {
    const isCorrect = onRecordAnswer(q, letter);
    playTacticalAlertSound(isCorrect ? 'success' : 'error', soundEnabled);
    setAnswersMap((prev) => ({ ...prev, [q.id]: letter }));
  };

  const generateQuestionsForSubitem = async (
    discipline: Discipline,
    item: MateriaSubtopic,
    count: number
  ) => {
    setIsGenerating(true);
    setLoadingSubitemId(item.id);
    setGenError(null);

    try {
      const res = await fetch('/api/fox/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          discipline,
          banca: careerConfig.bancaStyle,
          careerLabel: careerConfig.label,
          careerId: careerConfig.id,
          isTrapFocus: false,
          count,
          nomeGuerra: profile.nomeGuerra,
          topic: `${item.code} ${item.title}`,
          subitemId: item.id,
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
      if (!res.ok) {
        throw new Error(data.error || 'Erro temporário ao gerar questões deste subtema.');
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        const tagged: QuestionItem[] = data.questions.map((q: QuestionItem) => ({
          ...q,
          subitemId: item.id,
        }));
        onAddCustomQuestions(tagged);
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Falha ao gerar questões.');
    } finally {
      setIsGenerating(false);
      setLoadingSubitemId(null);
    }
  };

  const handleSelectSubitem = async (discipline: Discipline, item: MateriaSubtopic) => {
    setViewMode('bank');
    setSelectedDiscipline(discipline);
    setSelectedSubitem({ discipline, item });
    setGenError(null);

    const existingForSubitem = customQuestions.filter((q) => q.subitemId === item.id);
    if (existingForSubitem.length < 5) {
      const missingCount = 5 - existingForSubitem.length;
      await generateQuestionsForSubitem(discipline, item, missingCount);
    }
  };

  const handleGenerateAiQuestion = async () => {
    if (selectedSubitem) {
      await generateQuestionsForSubitem(
        selectedSubitem.discipline,
        selectedSubitem.item,
        5
      );
      return;
    }

    setIsGenerating(true);
    setGenError(null);
    const targetDisc: Discipline =
      selectedDiscipline === 'Todas'
        ? weightedCareerDisciplines[0]?.discipline || 'Língua Portuguesa'
        : selectedDiscipline;

    try {
      const res = await fetch('/api/fox/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          discipline: targetDisc,
          banca: careerConfig.bancaStyle,
          careerLabel: careerConfig.label,
          careerId: careerConfig.id,
          isTrapFocus: false,
          count: 1,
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
      if (!res.ok) {
        throw new Error(data.error || 'Erro temporário ao gerar questão inédita.');
      }
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        onAddCustomQuestion(data.questions[0]);
        setViewMode('bank');
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Falha ao gerar questão.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDisciplineDropdownChange = (next: Discipline | 'Todas') => {
    setSelectedDiscipline(next);
    if (selectedSubitem && next !== 'Todas' && selectedSubitem.discipline !== next) {
      setSelectedSubitem(null);
    } else if (next === 'Todas') {
      setSelectedSubitem(null);
    }
  };

  const pendentesCount = errorNotebook.filter((e) => e.status === 'pendente').length;
  const abatidosCount = errorNotebook.filter((e) => e.status === 'abatido').length;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section
        aria-label="Filtros do Módulo de Questões"
        className="rounded-2xl border p-5 sm:p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--borda)',
          boxShadow: 'var(--sombra-card)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--primaria)' }}>
              🎯 {careerConfig.label} · Banca {careerConfig.banca} · Disciplinas ordenadas por peso na prova
            </p>
            <h1 className="font-display text-xl font-extrabold" style={{ color: 'var(--marca)' }}>
              Questões
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEditalSidebar((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
              style={{
                backgroundColor: showEditalSidebar ? 'var(--destaque-suave)' : 'var(--bg-superficie)',
                borderColor: showEditalSidebar ? 'var(--primaria)' : 'var(--borda)',
                color: 'var(--marca)',
              }}
            >
              {showEditalSidebar ? (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {showEditalSidebar ? 'Ocultar Edital Verticalizado' : 'Mostrar Edital Verticalizado'}
              </span>
            </button>

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateAiQuestion}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap"
              style={{ backgroundColor: '#0B2545' }}
            >
              {isGenerating ? (
                <Sparkles className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isGenerating
                  ? loadingSubitemId
                    ? 'Gerando 5 Questões do Subtema...'
                    : `Gerando Questão ${careerConfig.shortLabel}...`
                  : selectedSubitem
                    ? 'Gerar +5 Questões deste Subtema'
                    : `Gerar Questão Inédita (Tutor Fox)`}
              </span>
            </button>
          </div>
        </div>

        {/* Filter Row: View Mode + Disciplina + Fonte + Busca */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border p-1 self-start"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('bank')}
                className="rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: viewMode === 'bank' ? 'var(--bg-card)' : 'transparent',
                  color: viewMode === 'bank' ? 'var(--marca)' : 'var(--texto-secundario)',
                }}
              >
                Questões ({allBankQuestions.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('errors_pendente')}
                className="rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: viewMode === 'errors_pendente' ? 'var(--erro-bg)' : 'transparent',
                  color: viewMode === 'errors_pendente' ? 'var(--erro)' : 'var(--texto-secundario)',
                }}
              >
                💀 Alvos Pendentes ({pendentesCount})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('errors_abatido')}
                className="rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: viewMode === 'errors_abatido' ? 'var(--sucesso-bg)' : 'transparent',
                  color: viewMode === 'errors_abatido' ? 'var(--sucesso)' : 'var(--texto-secundario)',
                }}
              >
                🛡️ Alvos Abatidos ({abatidosCount})
              </button>
            </div>

            {isLoadingExtracted && (
              <span
                className="inline-flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: 'var(--primaria)' }}
              >
                <Sparkles className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Carregando banco completo das fontes anexadas...
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label
                htmlFor="bank-discipline"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: 'var(--texto-secundario)' }}
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Disciplina do Edital</span>
              </label>
              <select
                id="bank-discipline"
                value={selectedDiscipline}
                onChange={(e) =>
                  handleDisciplineDropdownChange(e.target.value as Discipline | 'Todas')
                }
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              >
                <option value="Todas">
                  Todas as {weightedCareerDisciplines.length} Disciplinas ({careerConfig.shortLabel})
                </option>
                {weightedCareerDisciplines.map((d) => (
                  <option key={d.discipline} value={d.discipline}>
                    {d.discipline} ({d.questoesProva}q · {d.priority})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bank-source"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: 'var(--texto-secundario)' }}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fonte / Simulado</span>
              </label>
              <select
                id="bank-source"
                value={selectedSource}
                onChange={(e) => {
                  setSelectedSubitem(null);
                  setSelectedSource(e.target.value);
                }}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              >
                <option value="Todas">
                  Todas as Fontes ({allBankQuestions.length}Q)
                </option>
                {availableSourceGroups.map(([label, count]) => (
                  <option key={label} value={label}>
                    {label} ({count}Q)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="bank-search"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: 'var(--texto-secundario)' }}
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buscar por palavra-chave</span>
              </label>
              <input
                id="bank-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ex.: crase, Art. 5º, Baleia, LINDB..."
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              />
            </div>
          </div>
        </div>

        {genError && (
          <div
            className="rounded-lg border px-3 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--erro-bg)',
              borderColor: 'var(--erro)',
              color: 'var(--erro)',
            }}
          >
            🚨 {genError}
          </div>
        )}
      </section>

      {/* Main Split View: Collapsible Lateral Edital Verticalizado + Questions Stream */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Lateral Edital Verticalizado Sidebar */}
        {showEditalSidebar && (
          <aside
            aria-label={`Edital Verticalizado ${careerConfig.shortLabel}`}
            className="lg:col-span-4 rounded-2xl border overflow-hidden lg:sticky lg:top-20"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--borda)',
              boxShadow: 'var(--sombra-card)',
            }}
          >
            <div
              className="flex items-center justify-between gap-2 border-b px-4 py-3.5"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
              }}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <BookOpen
                    className="h-4 w-4 shrink-0"
                    style={{ color: 'var(--primaria)' }}
                    aria-hidden="true"
                  />
                  <h2
                    className="font-display truncate text-sm font-extrabold"
                    style={{ color: 'var(--marca)' }}
                  >
                    Edital Verticalizado {careerConfig.shortLabel}
                  </h2>
                </div>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--texto-secundario)' }}>
                  Clique em qualquer subtema para gerar 5 questões {careerConfig.banca}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditalSidebar(false)}
                aria-label="Ocultar Edital Verticalizado"
                title="Ocultar Edital Verticalizado"
                className="rounded-lg border p-1.5 cursor-pointer shrink-0"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-secundario)',
                }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-[680px] overflow-y-auto divide-y" style={{ borderColor: 'var(--borda)' }}>
              {orderedEditalSections.map((section) => {
                const isExpanded = expandedDiscipline === section.name;
                const isDisciplineSelected = selectedDiscipline === section.name;
                const pct =
                  careerConfig.totalQuestions > 0
                    ? `${Math.round((section.questoesProva / careerConfig.totalQuestions) * 100)}%`
                    : 'Peso';
                return (
                  <div key={section.id} style={{ borderColor: 'var(--borda)' }}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDiscipline(isExpanded ? null : section.name)
                      }
                      className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isDisciplineSelected
                          ? 'var(--destaque-suave)'
                          : 'transparent',
                      }}
                    >
                      <div className="min-w-0">
                        <span
                          className="block truncate text-xs font-extrabold"
                          style={{ color: 'var(--marca)' }}
                        >
                          {section.name}
                        </span>
                        <span
                          className="font-mono-tabular block text-[11px]"
                          style={{ color: 'var(--texto-secundario)' }}
                        >
                          {section.questoesProva} questões ({pct}) · {section.items.length} subtemas
                        </span>
                      </div>
                      {isExpanded ? (
                        <ChevronDown
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--primaria)' }}
                        />
                      ) : (
                        <ChevronRight
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--texto-secundario)' }}
                        />
                      )}
                    </button>

                    {isExpanded && (
                      <div
                        className="border-t px-2.5 py-2 space-y-1"
                        style={{
                          backgroundColor: 'var(--bg-superficie)',
                          borderColor: 'var(--borda)',
                        }}
                      >
                        <p
                          className="px-2 pb-1 text-[11px] leading-snug"
                          style={{ color: 'var(--texto-secundario)' }}
                        >
                          {section.resumo}
                        </p>
                        {section.items.map((item) => {
                          const isActiveSubitem =
                            selectedSubitem?.item.id === item.id && viewMode === 'bank';
                          const savedCount = subitemQuestionCounts[item.id] || 0;
                          const isSubitemLoading = loadingSubitemId === item.id;

                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={isGenerating}
                              onClick={() => handleSelectSubitem(section.name, item)}
                              className="w-full rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer disabled:opacity-60"
                              style={{
                                backgroundColor: isActiveSubitem
                                  ? 'var(--bg-card)'
                                  : 'transparent',
                                borderColor: isActiveSubitem
                                  ? 'var(--primaria)'
                                  : 'transparent',
                              }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span
                                  className="text-xs leading-snug font-medium"
                                  style={{
                                    color: isActiveSubitem
                                      ? 'var(--marca)'
                                      : 'var(--texto-principal)',
                                    fontWeight: isActiveSubitem ? 700 : 500,
                                  }}
                                >
                                  <span
                                    className="font-mono-tabular mr-1.5 font-bold"
                                    style={{ color: 'var(--primaria)' }}
                                  >
                                    {item.code}
                                  </span>
                                  {item.title}
                                </span>
                                {isSubitemLoading && (
                                  <Sparkles
                                    className="h-3.5 w-3.5 shrink-0 animate-spin mt-0.5"
                                    style={{ color: 'var(--primaria)' }}
                                  />
                                )}
                              </div>
                              {(item.naProva || savedCount > 0) && (
                                <div
                                  className="font-mono-tabular mt-1 flex flex-wrap items-center gap-2 text-[10px]"
                                  style={{ color: 'var(--texto-secundario)' }}
                                >
                                  {item.naProva && (
                                    <span style={{ color: 'var(--primaria)' }}>
                                      Banca {careerConfig.banca}: {item.naProva}
                                    </span>
                                  )}
                                  {savedCount > 0 && (
                                    <span style={{ color: 'var(--sucesso)' }}>
                                      · {savedCount}Q prontas
                                    </span>
                                  )}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Questions Stream */}
        <div className={showEditalSidebar ? 'lg:col-span-8 space-y-4' : 'lg:col-span-12 space-y-4'}>
          {/* Active Subtema Banner */}
          {selectedSubitem && viewMode === 'bank' && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--primaria)',
                boxShadow: 'var(--sombra-card)',
              }}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold" style={{ color: 'var(--primaria)' }}>
                  📚 Subtema Ativo · {selectedSubitem.discipline} · Item{' '}
                  <span className="font-mono-tabular">{selectedSubitem.item.code}</span>
                </p>
                <h3
                  className="font-display text-sm sm:text-base font-extrabold mt-0.5"
                  style={{ color: 'var(--marca)' }}
                >
                  {selectedSubitem.item.title}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() =>
                    generateQuestionsForSubitem(
                      selectedSubitem.discipline,
                      selectedSubitem.item,
                      5
                    )
                  }
                  className="rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                    color: 'var(--marca)',
                  }}
                >
                  +5 Novas Questões
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSubitem(null)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'transparent',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-secundario)',
                  }}
                >
                  Ver Todas da Disciplina
                </button>
              </div>
            </div>
          )}

          {/* Loading Feedback for 5 Subtema Questions */}
          {loadingSubitemId && (
            <div
              className="rounded-2xl border p-6 text-center space-y-2"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--primaria)',
                boxShadow: 'var(--sombra-card)',
              }}
            >
              <Sparkles
                className="mx-auto h-6 w-6 animate-spin"
                style={{ color: 'var(--primaria)' }}
              />
              <p className="font-display text-sm font-bold" style={{ color: 'var(--marca)' }}>
                Tutor Fox está elaborando 5 questões inéditas no estilo {careerConfig.banca}...
              </p>
              <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Subtema: {selectedSubitem?.item.code} — {selectedSubitem?.item.title}
              </p>
            </div>
          )}

          {/* Empty or List State */}
          {!loadingSubitemId && filteredQuestions.length === 0 ? (
            <div
              className="rounded-2xl border p-8 text-center"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--borda)',
              }}
            >
              <p className="font-display text-base font-bold" style={{ color: 'var(--marca)' }}>
                {viewMode === 'errors_pendente'
                  ? '🛡️ Nenhum alvo pendente nesta disciplina!'
                  : viewMode === 'errors_abatido'
                    ? 'Nenhum alvo abatido registrado nesta disciplina.'
                    : selectedSubitem
                      ? 'Nenhuma questão carregada ainda para este subtema.'
                      : 'Nenhuma questão encontrada para esta disciplina.'}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                {selectedSubitem
                  ? `Clique em "+5 Novas Questões" acima para gerar 5 questões ${careerConfig.banca} sobre este subtema.`
                  : `Selecione um subtema no Edital Verticalizado ao lado para gerar 5 questões ${careerConfig.banca} ou clique em "Gerar Questão Inédita".`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredQuestions.length > PAGE_SIZE && (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-secundario)',
                  }}
                >
                  <span className="font-mono-tabular">
                    Mostrando {pageStartIndex + 1}–
                    {Math.min(pageStartIndex + PAGE_SIZE, filteredQuestions.length)} de{' '}
                    <strong style={{ color: 'var(--marca)' }}>{filteredQuestions.length}</strong>{' '}
                    questões
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold cursor-pointer disabled:opacity-40"
                      style={{ borderColor: 'var(--borda)', color: 'var(--marca)' }}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Anterior</span>
                    </button>
                    <span className="font-mono-tabular font-bold" style={{ color: 'var(--marca)' }}>
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold cursor-pointer disabled:opacity-40"
                      style={{ borderColor: 'var(--borda)', color: 'var(--marca)' }}
                    >
                      <span>Próxima</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {paginatedQuestions.map((q, index) => {
                const errorEntry = errorNotebook.find((e) => e.questionId === q.id);
                const globalNumber = pageStartIndex + index + 1;
                return (
                  <div key={q.id} className="space-y-2">
                    {errorEntry && viewMode !== 'bank' && (
                      <div className="flex items-center justify-between px-1 text-xs">
                        <span style={{ color: 'var(--texto-secundario)' }}>
                          Erros acumulados:{' '}
                          <strong className="font-mono-tabular">{errorEntry.wrongCount}</strong> ·
                          Última marcação:{' '}
                          <strong className="font-mono-tabular">
                            {errorEntry.lastSelectedLetter}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleErrorStatus(q.id)}
                          className="font-bold cursor-pointer"
                          style={{ color: 'var(--primaria)' }}
                        >
                          {errorEntry.status === 'pendente'
                            ? 'Marcar como Alvo Abatido ✓'
                            : 'Mover de volta para Pendentes'}
                        </button>
                      </div>
                    )}

                    <InteractiveQuestionCard
                      question={q}
                      nomeGuerra={profile.nomeGuerra}
                      indexLabel={`Q${String(globalNumber).padStart(2, '0')}`}
                      selectedLetter={answersMap[q.id]}
                      onSelectAnswer={(letter) => handleSelectAnswer(q, letter)}
                    />
                  </div>
                );
              })}

              {filteredQuestions.length > PAGE_SIZE && (
                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-secundario)',
                  }}
                >
                  <span className="font-mono-tabular">
                    Página {safePage} de {totalPages} · {filteredQuestions.length} questões filtradas
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => {
                        setCurrentPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-bold cursor-pointer disabled:opacity-40"
                      style={{ borderColor: 'var(--borda)', color: 'var(--marca)' }}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Anterior</span>
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => {
                        setCurrentPage((p) => Math.min(totalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-bold cursor-pointer disabled:opacity-40"
                      style={{ borderColor: 'var(--borda)', color: 'var(--marca)' }}
                    >
                      <span>Próxima</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
