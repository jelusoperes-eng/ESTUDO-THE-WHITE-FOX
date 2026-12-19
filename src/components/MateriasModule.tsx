import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  FolderPlus,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CareerProfileConfig,
  DidacticGuideData,
  MateriaSubject,
  MateriaSubtopic,
  QuestionItem,
  QuestionLetter,
  ReferenceSourceItem,
} from '../types/pcmg';
import { DidacticGuidePanel } from './DidacticGuidePanel';
import { ReferenceSourcesPanel } from './ReferenceSourcesPanel';

interface MateriasModuleProps {
  materiasCatalog: MateriaSubject[];
  careerConfig: CareerProfileConfig;
  didacticGuides: Record<string, DidacticGuideData>;
  referenceSources: ReferenceSourceItem[];
  customQuestions: QuestionItem[];
  nomeGuerra: string;
  onToggleCheck: (subjectId: string, itemId: string, field: 'visto' | 'revisionado') => void;
  onAddSubject: (input: {
    name: string;
    questoesProva: number;
    categoria: MateriaSubject['categoria'];
    resumo: string;
  }) => string;
  onUpdateSubject: (
    subjectId: string,
    updates: Partial<Pick<MateriaSubject, 'name' | 'questoesProva' | 'categoria' | 'resumo'>>
  ) => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddItem: (
    subjectId: string,
    input: { code: string; title: string; bodyText?: string; naProva?: string }
  ) => void;
  onUpdateItem: (
    subjectId: string,
    itemId: string,
    updates: Partial<Pick<MateriaSubtopic, 'code' | 'title' | 'bodyText' | 'naProva'>>
  ) => void;
  onDeleteItem: (subjectId: string, itemId: string) => void;
  onRestoreDefault: () => void;
  onSaveGuide: (guide: DidacticGuideData) => void;
  onSaveToNotebook: (subjectId: string, subtopicId: string, guide: DidacticGuideData) => void;
  onAddCustomQuestions: (questions: QuestionItem[]) => void;
  onRecordAnswer: (question: QuestionItem, letter: QuestionLetter) => boolean;
  onAddOrUpdateSource: (source: ReferenceSourceItem, extractedQuestions?: QuestionItem[]) => void;
  onToggleSourceActive: (id: string) => void;
  onDeleteSource: (id: string) => void;
}

function getHierarchyDepth(code: string): number {
  const parts = code
    .trim()
    .split('.')
    .filter(Boolean);
  if (parts.length <= 2) return 0;
  return Math.min(3, parts.length - 2);
}

export const MateriasModule: React.FC<MateriasModuleProps> = ({
  materiasCatalog,
  careerConfig,
  didacticGuides,
  referenceSources,
  customQuestions,
  nomeGuerra,
  onToggleCheck,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onRestoreDefault,
  onSaveGuide,
  onSaveToNotebook,
  onAddCustomQuestions,
  onRecordAnswer,
  onAddOrUpdateSource,
  onToggleSourceActive,
  onDeleteSource,
}) => {
  const orderedSubjects = useMemo(
    () => [...materiasCatalog].sort((a, b) => b.questoesProva - a.questoesProva),
    [materiasCatalog]
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    () => orderedSubjects[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'selected' | 'all'>('selected');
  const [expandedGuideIds, setExpandedGuideIds] = useState<Record<string, boolean>>({});
  const [showSourcesManager, setShowSourcesManager] = useState(false);

  // Add new subject form
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjQuestoes, setNewSubjQuestoes] = useState('5');
  const [newSubjCategoria, setNewSubjCategoria] =
    useState<MateriaSubject['categoria']>('Personalizada');
  const [newSubjResumo, setNewSubjResumo] = useState('');

  // Edit active subject form
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubjName, setEditSubjName] = useState('');
  const [editSubjQuestoes, setEditSubjQuestoes] = useState('0');
  const [editSubjCategoria, setEditSubjCategoria] =
    useState<MateriaSubject['categoria']>('Conhecimentos Específicos');
  const [editSubjResumo, setEditSubjResumo] = useState('');

  // Confirm delete subject / restore defaults
  const [confirmDeleteSubjectId, setConfirmDeleteSubjectId] = useState<string | null>(null);
  const [confirmRestoreDefault, setConfirmRestoreDefault] = useState(false);

  // Add new topic form
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemCode, setNewItemCode] = useState('');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemNaProva, setNewItemNaProva] = useState('');
  const [newItemBodyText, setNewItemBodyText] = useState('');

  // Edit topic & bodyText state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemCode, setEditItemCode] = useState('');
  const [editItemTitle, setEditItemTitle] = useState('');
  const [editItemNaProva, setEditItemNaProva] = useState('');
  const [editItemBodyText, setEditItemBodyText] = useState('');
  const [expandedBodyIds, setExpandedBodyIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  const activeSubject = useMemo(() => {
    return (
      orderedSubjects.find((s) => s.id === selectedSubjectId) ||
      orderedSubjects[0] ||
      null
    );
  }, [orderedSubjects, selectedSubjectId]);

  const globalTotals = useMemo(() => {
    let totalItems = 0;
    let totalVistos = 0;
    let totalRevisionados = 0;
    for (const subj of materiasCatalog) {
      totalItems += subj.items.length;
      for (const item of subj.items) {
        if (item.visto) totalVistos++;
        if (item.revisionado) totalRevisionados++;
      }
    }
    const pctVistos = totalItems > 0 ? Math.round((totalVistos / totalItems) * 100) : 0;
    const pctRevisionados =
      totalItems > 0 ? Math.round((totalRevisionados / totalItems) * 100) : 0;
    return {
      totalItems,
      totalVistos,
      totalRevisionados,
      pctVistos,
      pctRevisionados,
    };
  }, [materiasCatalog]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const displayedEntries = useMemo(() => {
    const result: Array<{ subject: MateriaSubject; item: MateriaSubtopic }> = [];
    const subjectsToScan =
      normalizedQuery && searchScope === 'all'
        ? materiasCatalog
        : activeSubject
          ? [activeSubject]
          : [];

    for (const subj of subjectsToScan) {
      for (const item of subj.items) {
        if (!normalizedQuery) {
          result.push({ subject: subj, item });
        } else {
          const haystack = `${item.code} ${item.title} ${item.bodyText} ${item.naProva || ''} ${subj.name}`.toLowerCase();
          if (haystack.includes(normalizedQuery)) {
            result.push({ subject: subj, item });
          }
        }
      }
    }
    return result;
  }, [materiasCatalog, activeSubject, normalizedQuery, searchScope]);

  const activeSubjectStats = useMemo(() => {
    if (!activeSubject) return { total: 0, vistos: 0, revisionados: 0, pctVistos: 0 };
    const total = activeSubject.items.length;
    const vistos = activeSubject.items.filter((i) => i.visto).length;
    const revisionados = activeSubject.items.filter((i) => i.revisionado).length;
    const pctVistos = total > 0 ? Math.round((vistos / total) * 100) : 0;
    return { total, vistos, revisionados, pctVistos };
  }, [activeSubject]);

  const handleCreateSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjName.trim()) return;
    const createdId = onAddSubject({
      name: newSubjName.trim(),
      questoesProva: Math.max(0, Number(newSubjQuestoes) || 0),
      categoria: newSubjCategoria,
      resumo: newSubjResumo.trim(),
    });
    setSelectedSubjectId(createdId);
    setNewSubjName('');
    setNewSubjQuestoes('5');
    setNewSubjResumo('');
    setIsAddingSubject(false);
  };

  const handleOpenEditSubject = (subj: MateriaSubject) => {
    setEditingSubjectId(subj.id);
    setEditSubjName(subj.name);
    setEditSubjQuestoes(String(subj.questoesProva));
    setEditSubjCategoria(subj.categoria);
    setEditSubjResumo(subj.resumo);
  };

  const handleSaveEditSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubjectId || !editSubjName.trim()) return;
    onUpdateSubject(editingSubjectId, {
      name: editSubjName.trim(),
      questoesProva: Math.max(0, Number(editSubjQuestoes) || 0),
      categoria: editSubjCategoria,
      resumo: editSubjResumo.trim(),
    });
    setEditingSubjectId(null);
  };

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !newItemTitle.trim()) return;
    onAddItem(activeSubject.id, {
      code: newItemCode.trim(),
      title: newItemTitle.trim(),
      naProva: newItemNaProva.trim(),
      bodyText: newItemBodyText.trim(),
    });
    setNewItemCode('');
    setNewItemTitle('');
    setNewItemNaProva('');
    setNewItemBodyText('');
    setIsAddingItem(false);
  };

  const handleStartEditItem = (item: MateriaSubtopic) => {
    setEditingItemId(item.id);
    setEditItemCode(item.code);
    setEditItemTitle(item.title);
    setEditItemNaProva(item.naProva || '');
    setEditItemBodyText(item.bodyText || '');
    setConfirmDeleteItemId(null);
  };

  const handleSaveEditItem = (subjectId: string, itemId: string) => {
    if (!editItemTitle.trim()) return;
    onUpdateItem(subjectId, itemId, {
      code: editItemCode.trim(),
      title: editItemTitle.trim(),
      naProva: editItemNaProva.trim(),
      bodyText: editItemBodyText,
    });
    setEditingItemId(null);
  };

  const toggleExpandedBody = (itemId: string) => {
    setExpandedBodyIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const toggleExpandedGuide = (itemId: string) => {
    setExpandedGuideIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const activeSources = useMemo(
    () => referenceSources.filter((s) => s.active !== false),
    [referenceSources]
  );

  const totalExtractedQuestions = useMemo(
    () => customQuestions.filter((q) => Boolean(q.sourceId)).length,
    [customQuestions]
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Seção: Progresso Geral do Edital + Busca Rápida + Gestão de Matérias */}
      <section
        className="rounded-2xl border p-5 sm:p-6 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--borda)',
        }}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white shrink-0"
                style={{ backgroundColor: '#2563EB' }}
              >
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h1
                  className="font-display text-xl sm:text-2xl font-extrabold tracking-tight"
                  style={{ color: 'var(--marca)' }}
                >
                  Matérias — Edital Verticalizado · {careerConfig.shortLabel}
                </h1>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--texto-secundario)' }}>
                  Controle dos{' '}
                  <strong className="font-mono-tabular" style={{ color: 'var(--texto-principal)' }}>
                    {globalTotals.totalItems}
                  </strong>{' '}
                  subtemas das{' '}
                  <strong className="font-mono-tabular" style={{ color: 'var(--texto-principal)' }}>
                    {orderedSubjects.length}
                  </strong>{' '}
                  disciplinas ({careerConfig.banca}) · ordenadas por peso na prova + Guia Didático em 5 blocos
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddingSubject((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#2563EB' }}
            >
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              Nova Matéria
            </button>

            {!confirmRestoreDefault ? (
              <button
                type="button"
                onClick={() => setConfirmRestoreDefault(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors hover:opacity-85"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-secundario)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restaurar Padrão
              </button>
            ) : (
              <div
                className="flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--erro)',
                }}
              >
                <span className="font-semibold" style={{ color: 'var(--erro)' }}>
                  Restaurar {careerConfig.shortLabel}?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onRestoreDefault();
                    setConfirmRestoreDefault(false);
                    setSelectedSubjectId('');
                  }}
                  className="rounded-lg px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--erro)' }}
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRestoreDefault(false)}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Barra de Progresso Geral do Edital (Vistos + Revisionados) */}
        <div
          className="mt-5 grid grid-cols-1 gap-4 rounded-xl border p-4 md:grid-cols-2"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          {/* Vistos (#2563EB) */}
          <div>
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-bold flex items-center gap-2" style={{ color: '#2563EB' }}>
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: '#2563EB' }}
                />
                Progresso Geral — Vistos
              </span>
              <span className="font-mono-tabular font-extrabold" style={{ color: 'var(--texto-principal)' }}>
                {globalTotals.totalVistos}/{globalTotals.totalItems} ({globalTotals.pctVistos}%)
              </span>
            </div>
            <div
              className="mt-2 h-2.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--borda)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${globalTotals.pctVistos}%`,
                  backgroundColor: '#2563EB',
                }}
              />
            </div>
          </div>

          {/* Revisionados (#16A34A) */}
          <div>
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-bold flex items-center gap-2" style={{ color: '#16A34A' }}>
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: '#16A34A' }}
                />
                Progresso Geral — Revisionados
              </span>
              <span className="font-mono-tabular font-extrabold" style={{ color: 'var(--texto-principal)' }}>
                {globalTotals.totalRevisionados}/{globalTotals.totalItems} ({globalTotals.pctRevisionados}%)
              </span>
            </div>
            <div
              className="mt-2 h-2.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--borda)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${globalTotals.pctRevisionados}%`,
                  backgroundColor: '#16A34A',
                }}
              />
            </div>
          </div>
        </div>

        {/* Busca Rápida por Assunto, Código ou Anotação */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--texto-secundario)' }}
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Busca rápida por assunto, código do edital (ex: 4.2.3) ou anotação..."
              className="w-full rounded-xl border py-2.5 pl-9 pr-9 text-xs sm:text-sm focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 cursor-pointer hover:opacity-75"
                style={{ color: 'var(--texto-secundario)' }}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            className="inline-flex rounded-xl border p-1 shrink-0"
            style={{
              backgroundColor: 'var(--bg-superficie)',
              borderColor: 'var(--borda)',
            }}
          >
            <button
              type="button"
              onClick={() => setSearchScope('selected')}
              className="rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: searchScope === 'selected' ? '#2563EB' : 'transparent',
                color: searchScope === 'selected' ? '#FFFFFF' : 'var(--texto-secundario)',
              }}
            >
              Na matéria atual
            </button>
            <button
              type="button"
              onClick={() => setSearchScope('all')}
              className="rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: searchScope === 'all' ? '#2563EB' : 'transparent',
                color: searchScope === 'all' ? '#FFFFFF' : 'var(--texto-secundario)',
              }}
            >
              Em todo o edital
            </button>
          </div>
        </div>

        {/* Formulário: Adicionar Nova Matéria */}
        {isAddingSubject && (
          <form
            onSubmit={handleCreateSubject}
            className="mt-4 rounded-xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--bg-superficie)',
              borderColor: '#2563EB',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold" style={{ color: 'var(--marca)' }}>
                Adicionar Nova Matéria ao Plano
              </h2>
              <button
                type="button"
                onClick={() => setIsAddingSubject(false)}
                className="rounded p-1 cursor-pointer"
                style={{ color: 'var(--texto-secundario)' }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                  Nome da Matéria *
                </label>
                <input
                  type="text"
                  required
                  value={newSubjName}
                  onChange={(e) => setNewSubjName(e.target.value)}
                  placeholder="Ex: Redação Discursiva / Legislação Estadual"
                  className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                  Questões na Prova
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newSubjQuestoes}
                  onChange={(e) => setNewSubjQuestoes(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                  Categoria
                </label>
                <select
                  value={newSubjCategoria}
                  onChange={(e) =>
                    setNewSubjCategoria(e.target.value as MateriaSubject['categoria'])
                  }
                  className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                >
                  <option value="Conhecimentos Básicos">Conhecimentos Básicos</option>
                  <option value="Conhecimentos Específicos">Conhecimentos Específicos</option>
                  <option value="Personalizada">Personalizada</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                  Resumo / Corpo de Orientação da Matéria
                </label>
                <input
                  type="text"
                  value={newSubjResumo}
                  onChange={(e) => setNewSubjResumo(e.target.value)}
                  placeholder="Observações estratégicas, peso ou foco de estudo..."
                  className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddingSubject(false)}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-secundario)',
                }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: '#2563EB' }}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Salvar Matéria
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Seletor de Disciplinas (Pílulas / Abas com scroll horizontal & grid responsivo) */}
      <section
        aria-label="Seletor de Disciplinas"
        className="rounded-2xl border p-4 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--borda)',
        }}
      >
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--texto-secundario)' }}>
            Selecione a Disciplina ({orderedSubjects.length}) · Ordenado por Peso
          </span>
          <span className="text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
            Contagem exibida: Vistos / Total
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:overflow-visible sm:pb-0">
          {orderedSubjects.map((subj) => {
            const total = subj.items.length;
            const vistos = subj.items.filter((i) => i.visto).length;
            const isSelected = activeSubject?.id === subj.id;
            const pct = total > 0 ? Math.round((vistos / total) * 100) : 0;

            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => {
                  setSelectedSubjectId(subj.id);
                  setSearchScope('selected');
                }}
                className="min-w-[230px] sm:min-w-0 flex flex-col justify-between rounded-xl border p-3 text-left transition-all cursor-pointer shrink-0"
                style={{
                  backgroundColor: isSelected
                    ? 'color-mix(in srgb, #2563EB 11%, var(--bg-card))'
                    : 'var(--bg-superficie)',
                  borderColor: isSelected ? '#2563EB' : 'var(--borda)',
                  boxShadow: isSelected ? '0 0 0 1px #2563EB' : 'none',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="text-xs font-extrabold leading-snug line-clamp-2"
                    style={{ color: isSelected ? '#2563EB' : 'var(--texto-principal)' }}
                  >
                    {subj.name}{' '}
                    <span
                      className="font-mono-tabular font-bold opacity-80"
                      style={{ color: 'var(--texto-secundario)' }}
                    >
                      ({subj.questoesProva}q)
                    </span>
                  </span>
                  <span
                    className="font-mono-tabular shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-extrabold"
                    style={{
                      backgroundColor:
                        vistos === total && total > 0
                          ? 'rgba(22, 163, 74, 0.14)'
                          : 'rgba(37, 99, 235, 0.12)',
                      color: vistos === total && total > 0 ? '#16A34A' : '#2563EB',
                    }}
                  >
                    {vistos}/{total}
                  </span>
                </div>
                <div
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--borda)' }}
                >
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: vistos === total && total > 0 ? '#16A34A' : '#2563EB',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Lista de Subtemas (Edital Verticalizado + Edição de Matéria, Tópicos e Corpo de Texto) */}
      {activeSubject && (
        <section
          className="rounded-2xl border p-5 sm:p-6 shadow-sm space-y-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
          }}
        >
          {/* Cabeçalho da Disciplina Ativa + Editar / Excluir / Novo Tópico */}
          <div className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-start lg:justify-between" style={{ borderColor: 'var(--borda)' }}>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide"
                  style={{
                    backgroundColor: 'var(--destaque-suave)',
                    color: 'var(--marca)',
                  }}
                >
                  {activeSubject.categoria}
                </span>
                <span
                  className="font-mono-tabular rounded-md px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'rgba(37, 99, 235, 0.12)',
                    color: '#2563EB',
                  }}
                >
                  {activeSubject.questoesProva} questões na prova
                </span>
                <span
                  className="font-mono-tabular rounded-md px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    color: 'var(--texto-secundario)',
                  }}
                >
                  {activeSubjectStats.vistos}/{activeSubjectStats.total} vistos ·{' '}
                  {activeSubjectStats.revisionados}/{activeSubjectStats.total} revisionados
                </span>
              </div>

              <h2
                className="font-display text-lg sm:text-xl font-extrabold"
                style={{ color: 'var(--marca)' }}
              >
                {activeSubject.name}
              </h2>
              {activeSubject.resumo && (
                <p className="text-xs sm:text-sm" style={{ color: 'var(--texto-secundario)' }}>
                  {activeSubject.resumo}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsAddingItem((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: '#2563EB' }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Novo Tópico
              </button>

              <button
                type="button"
                onClick={() => handleOpenEditSubject(activeSubject)}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer hover:opacity-85"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Editar Matéria
              </button>

              {materiasCatalog.length > 1 &&
                (confirmDeleteSubjectId === activeSubject.id ? (
                  <div
                    className="flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--erro)',
                    }}
                  >
                    <span className="font-bold" style={{ color: 'var(--erro)' }}>
                      Excluir matéria?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const remaining = materiasCatalog.filter(
                          (s) => s.id !== activeSubject.id
                        );
                        onDeleteSubject(activeSubject.id);
                        setConfirmDeleteSubjectId(null);
                        if (remaining[0]) {
                          setSelectedSubjectId(remaining[0].id);
                        }
                      }}
                      className="rounded-lg px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--erro)' }}
                    >
                      Sim
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSubjectId(null)}
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer"
                      style={{ color: 'var(--texto-secundario)' }}
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSubjectId(activeSubject.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer hover:opacity-85"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                      color: 'var(--erro)',
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Excluir Matéria
                  </button>
                ))}
            </div>
          </div>

          {/* Formulário de Edição da Matéria Ativa */}
          {editingSubjectId === activeSubject.id && (
            <form
              onSubmit={handleSaveEditSubject}
              className="rounded-xl border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: '#2563EB',
              }}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold" style={{ color: 'var(--marca)' }}>
                  Editar Dados da Matéria
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingSubjectId(null)}
                  className="rounded p-1 cursor-pointer"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                    Nome da Matéria
                  </label>
                  <input
                    type="text"
                    required
                    value={editSubjName}
                    onChange={(e) => setEditSubjName(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                    Questões na Prova
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editSubjQuestoes}
                    onChange={(e) => setEditSubjQuestoes(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                    Categoria
                  </label>
                  <select
                    value={editSubjCategoria}
                    onChange={(e) =>
                      setEditSubjCategoria(e.target.value as MateriaSubject['categoria'])
                    }
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  >
                    <option value="Conhecimentos Básicos">Conhecimentos Básicos</option>
                    <option value="Conhecimentos Específicos">Conhecimentos Específicos</option>
                    <option value="Personalizada">Personalizada</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                    Resumo / Corpo de Orientação
                  </label>
                  <input
                    type="text"
                    value={editSubjResumo}
                    onChange={(e) => setEditSubjResumo(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSubjectId(null)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--borda)', color: 'var(--texto-secundario)' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: '#16A34A' }}
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  Salvar Alterações
                </button>
              </div>
            </form>
          )}

          {/* Formulário: Adicionar Novo Tópico / Subtema */}
          {isAddingItem && (
            <form
              onSubmit={handleCreateItem}
              className="rounded-xl border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: '#2563EB',
              }}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold" style={{ color: 'var(--marca)' }}>
                  Novo Tópico / Subtema em {activeSubject.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddingItem(false)}
                  className="rounded p-1 cursor-pointer"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                    Código
                  </label>
                  <input
                    type="text"
                    value={newItemCode}
                    onChange={(e) => setNewItemCode(e.target.value)}
                    placeholder="Ex: 1.2.6"
                    className="w-full rounded-lg border px-3 py-2 text-xs font-mono-tabular focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                    Título do Tópico *
                  </label>
                  <input
                    type="text"
                    required
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder="Ex: Novo tópico ou lei complementar..."
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                    Na Prova
                  </label>
                  <input
                    type="text"
                    value={newItemNaProva}
                    onChange={(e) => setNewItemNaProva(e.target.value)}
                    placeholder="Ex: Q71"
                    className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--borda)',
                      color: 'var(--texto-principal)',
                    }}
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                  Corpo do Texto / Anotações de Estudo
                </label>
                <textarea
                  rows={3}
                  value={newItemBodyText}
                  onChange={(e) => setNewItemBodyText(e.target.value)}
                  placeholder="Escreva aqui resumos, artigos de lei, macetes ou pontos de atenção..."
                  className="w-full rounded-lg border px-3 py-2 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingItem(false)}
                  className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--borda)', color: 'var(--texto-secundario)' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: '#2563EB' }}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Adicionar Tópico
                </button>
              </div>
            </form>
          )}

          {/* Lista Verticalizada */}
          {displayedEntries.length === 0 ? (
            <div
              className="rounded-xl border p-8 text-center"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
              }}
            >
              <p className="text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
                Nenhum subtema encontrado.
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                {normalizedQuery
                  ? 'Tente outro termo de busca ou alterne para "Em todo o edital".'
                  : 'Clique em "Novo Tópico" para cadastrar subtemas nesta disciplina.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {displayedEntries.map(({ subject, item }) => {
                const depth = getHierarchyDepth(item.code);
                const isEditing = editingItemId === item.id;
                const isBodyExpanded = Boolean(expandedBodyIds[item.id]);
                const hasBody = Boolean(item.bodyText && item.bodyText.trim());

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border transition-colors"
                    style={{
                      marginLeft: `${depth * 14}px`,
                      backgroundColor:
                        item.visto && item.revisionado
                          ? 'color-mix(in srgb, #16A34A 7%, var(--bg-superficie))'
                          : item.visto
                            ? 'color-mix(in srgb, #2563EB 6%, var(--bg-superficie))'
                            : 'var(--bg-superficie)',
                      borderColor:
                        item.revisionado
                          ? 'rgba(22, 163, 74, 0.35)'
                          : item.visto
                            ? 'rgba(37, 99, 235, 0.35)'
                            : 'var(--borda)',
                    }}
                  >
                    <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-start sm:justify-between">
                      {/* Código + Título + Na Prova + Indicador de Corpo de Texto */}
                      <div className="min-w-0 flex-1 space-y-1">
                        {normalizedQuery && searchScope === 'all' && (
                          <span
                            className="inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                            style={{
                              backgroundColor: 'var(--destaque-suave)',
                              color: 'var(--marca)',
                            }}
                          >
                            {subject.name}
                          </span>
                        )}

                        <div className="flex flex-wrap items-baseline gap-2">
                          {item.code && (
                            <span
                              className="font-mono-tabular shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-extrabold"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                border: '1px solid var(--borda)',
                                color: 'var(--marca)',
                              }}
                            >
                              {item.code}
                            </span>
                          )}
                          <span
                            className="text-xs sm:text-sm font-semibold leading-snug"
                            style={{ color: 'var(--texto-principal)' }}
                          >
                            {item.title}
                          </span>
                          {item.naProva && (
                            <span
                              className="font-mono-tabular shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
                              style={{
                                backgroundColor: 'rgba(217, 119, 6, 0.14)',
                                color: '#D97706',
                              }}
                            >
                              Na prova: {item.naProva}
                            </span>
                          )}
                        </div>

                        {hasBody && !isEditing && (
                          <div className="pt-1">
                            <p
                              className={`text-xs whitespace-pre-wrap leading-relaxed ${
                                isBodyExpanded ? '' : 'line-clamp-2'
                              }`}
                              style={{ color: 'var(--texto-secundario)' }}
                            >
                              {item.bodyText}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Checks (Visto #2563EB & Revisionado #16A34A) + Ações de Texto/Editar/Excluir */}
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {/* Check 1 — Visto (#2563EB) */}
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={item.visto}
                          onClick={() => onToggleCheck(subject.id, item.id, 'visto')}
                          className="inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-all"
                          style={{
                            backgroundColor: item.visto ? '#2563EB' : 'var(--bg-card)',
                            borderColor: item.visto ? '#2563EB' : 'var(--borda)',
                            color: item.visto ? '#FFFFFF' : '#2563EB',
                          }}
                        >
                          <span
                            className="flex h-4 w-4 items-center justify-center rounded border"
                            style={{
                              borderColor: item.visto ? '#FFFFFF' : '#2563EB',
                              backgroundColor: item.visto ? 'rgba(255,255,255,0.18)' : 'transparent',
                            }}
                          >
                            {item.visto && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
                          </span>
                          Visto
                        </button>

                        {/* Check 2 — Revisionado (#16A34A) */}
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={item.revisionado}
                          onClick={() => onToggleCheck(subject.id, item.id, 'revisionado')}
                          className="inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-all"
                          style={{
                            backgroundColor: item.revisionado ? '#16A34A' : 'var(--bg-card)',
                            borderColor: item.revisionado ? '#16A34A' : 'var(--borda)',
                            color: item.revisionado ? '#FFFFFF' : '#16A34A',
                          }}
                        >
                          <span
                            className="flex h-4 w-4 items-center justify-center rounded border"
                            style={{
                              borderColor: item.revisionado ? '#FFFFFF' : '#16A34A',
                              backgroundColor: item.revisionado
                                ? 'rgba(255,255,255,0.18)'
                                : 'transparent',
                            }}
                          >
                            {item.revisionado && (
                              <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                            )}
                          </span>
                          Revisionado
                        </button>

                        {/* Botão Guia Didático / Resumo (5 Blocos + Praticar) */}
                        <button
                          type="button"
                          onClick={() => toggleExpandedGuide(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-colors hover:opacity-90"
                          style={{
                            backgroundColor: expandedGuideIds[item.id]
                              ? '#15457F'
                              : didacticGuides[`${careerConfig.id}::${item.id}`]
                                ? 'var(--destaque-suave)'
                                : 'var(--bg-card)',
                            borderColor: expandedGuideIds[item.id]
                              ? '#15457F'
                              : 'var(--primaria)',
                            color: expandedGuideIds[item.id] ? '#FFFFFF' : 'var(--marca)',
                          }}
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Guia Didático / Resumo</span>
                        </button>

                        {/* Botão Ver/Editar Corpo do Texto */}
                        <button
                          type="button"
                          title="Editar tópico e corpo do texto"
                          onClick={() =>
                            isEditing ? setEditingItemId(null) : handleStartEditItem(item)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer hover:opacity-85"
                          style={{
                            backgroundColor: isEditing
                              ? '#2563EB'
                              : hasBody
                                ? 'rgba(37, 99, 235, 0.1)'
                                : 'var(--bg-card)',
                            borderColor: isEditing ? '#2563EB' : 'var(--borda)',
                            color: isEditing
                              ? '#FFFFFF'
                              : hasBody
                                ? '#2563EB'
                                : 'var(--texto-secundario)',
                          }}
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{hasBody ? 'Texto / Editar' : 'Anotar / Editar'}</span>
                        </button>

                        {hasBody && !isEditing && (
                          <button
                            type="button"
                            onClick={() => toggleExpandedBody(item.id)}
                            className="rounded-lg border px-2 py-1.5 text-[11px] font-semibold cursor-pointer"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--borda)',
                              color: 'var(--texto-secundario)',
                            }}
                          >
                            {isBodyExpanded ? 'Recolher' : 'Ler tudo'}
                          </button>
                        )}

                        {confirmDeleteItemId === item.id ? (
                          <div className="inline-flex items-center gap-1 rounded-lg border px-2 py-1" style={{ borderColor: 'var(--erro)' }}>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteItem(subject.id, item.id);
                                setConfirmDeleteItemId(null);
                              }}
                              className="rounded px-1.5 py-0.5 text-[11px] font-bold text-white cursor-pointer"
                              style={{ backgroundColor: 'var(--erro)' }}
                            >
                              Excluir
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteItemId(null)}
                              className="rounded px-1.5 py-0.5 text-[11px] font-semibold cursor-pointer"
                              style={{ color: 'var(--texto-secundario)' }}
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            title="Excluir subtema"
                            aria-label={`Excluir ${item.title}`}
                            onClick={() => setConfirmDeleteItemId(item.id)}
                            className="rounded-lg border p-1.5 cursor-pointer hover:opacity-80"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              borderColor: 'var(--borda)',
                              color: 'var(--erro)',
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Painel Inline de Edição do Tópico + Corpo do Texto da Escrita */}
                    {isEditing && (
                      <div
                        className="border-t p-3.5 space-y-3"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                        }}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                          <div className="sm:col-span-1">
                            <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                              Código
                            </label>
                            <input
                              type="text"
                              value={editItemCode}
                              onChange={(e) => setEditItemCode(e.target.value)}
                              className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-mono-tabular focus:outline-none"
                              style={{
                                backgroundColor: 'var(--bg-superficie)',
                                borderColor: 'var(--borda)',
                                color: 'var(--texto-principal)',
                              }}
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                              Título do Tópico
                            </label>
                            <input
                              type="text"
                              value={editItemTitle}
                              onChange={(e) => setEditItemTitle(e.target.value)}
                              className="w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                              style={{
                                backgroundColor: 'var(--bg-superficie)',
                                borderColor: 'var(--borda)',
                                color: 'var(--texto-principal)',
                              }}
                            />
                          </div>
                          <div className="sm:col-span-1">
                            <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                              Na Prova
                            </label>
                            <input
                              type="text"
                              value={editItemNaProva}
                              onChange={(e) => setEditItemNaProva(e.target.value)}
                              placeholder="Q01"
                              className="w-full rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none"
                              style={{
                                backgroundColor: 'var(--bg-superficie)',
                                borderColor: 'var(--borda)',
                                color: 'var(--texto-principal)',
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--texto-secundario)' }}>
                            Corpo do Texto / Anotações Escritas
                          </label>
                          <textarea
                            rows={4}
                            value={editItemBodyText}
                            onChange={(e) => setEditItemBodyText(e.target.value)}
                            placeholder="Edite o corpo do texto, resumo da matéria, artigos da lei, jurisprudência ou macetes..."
                            className="w-full rounded-lg border px-3 py-2 text-xs leading-relaxed focus:outline-none"
                            style={{
                              backgroundColor: 'var(--bg-superficie)',
                              borderColor: 'var(--borda)',
                              color: 'var(--texto-principal)',
                            }}
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingItemId(null)}
                            className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                            style={{ borderColor: 'var(--borda)', color: 'var(--texto-secundario)' }}
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditItem(subject.id, item.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                            style={{ backgroundColor: '#2563EB' }}
                          >
                            <Save className="h-3.5 w-3.5" aria-hidden="true" />
                            Salvar Tópico e Texto
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Módulo Guia Didático / Resumo em 5 Blocos + Praticar */}
                    {expandedGuideIds[item.id] && (
                      <div className="border-t p-3.5" style={{ borderColor: 'var(--borda)' }}>
                        <DidacticGuidePanel
                          subtopicId={item.id}
                          subjectId={subject.id}
                          discipline={subject.name}
                          topicTitle={`${item.code} ${item.title}`.trim()}
                          careerConfig={careerConfig}
                          referenceSources={referenceSources}
                          savedGuide={didacticGuides[`${careerConfig.id}::${item.id}`]}
                          customQuestions={customQuestions}
                          nomeGuerra={nomeGuerra}
                          onSaveGuide={onSaveGuide}
                          onSaveToNotebook={onSaveToNotebook}
                          onAddCustomQuestions={onAddCustomQuestions}
                          onRecordAnswer={onRecordAnswer}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Rodapé Integrado: Materiais Usados (Fontes & Referências + Extração Automática) */}
      <section
        aria-label="Materiais Usados nos Resumos e Questões"
        className="rounded-2xl border p-5 sm:p-6 shadow-sm space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--borda)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--destaque-suave)',
                color: 'var(--primaria)',
              }}
            >
              <FolderOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold" style={{ color: 'var(--marca)' }}>
                Materiais Usados ({activeSources.length} fontes ativas · {totalExtractedQuestions} questões extraídas)
              </h2>
              <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Todos os PDFs, links e a pasta oficial do Google Drive ativos aqui alimentam os Guias Didáticos e extraem questões para o Edital.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSourcesManager((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: '#15457F' }}
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showSourcesManager ? 'Ocultar Gerenciador' : 'Gerenciar PDFs / Links'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {referenceSources.map((src) => (
            <div
              key={src.id}
              className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs"
              style={{
                backgroundColor: src.active ? 'var(--bg-superficie)' : 'var(--bg-card)',
                borderColor: src.active ? 'var(--primaria)' : 'var(--borda)',
                opacity: src.active ? 1 : 0.65,
              }}
            >
              <div className="min-w-0">
                <p className="font-bold truncate" style={{ color: 'var(--texto-principal)' }}>
                  {src.title}
                </p>
                <p className="text-[10px]" style={{ color: 'var(--texto-secundario)' }}>
                  {src.active ? 'Ativa no Guia Didático' : 'Pausada'}
                  {src.extractedQuestionCount > 0 && ` · ${src.extractedQuestionCount}Q extraídas`}
                </p>
              </div>
              {src.url && (
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Abrir ${src.title}`}
                  className="shrink-0 rounded-lg border p-1.5 hover:opacity-80"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--primaria)',
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          ))}
        </div>

        {showSourcesManager && (
          <div className="pt-2 border-t" style={{ borderColor: 'var(--borda)' }}>
            <ReferenceSourcesPanel
              careerConfig={careerConfig}
              materiasCatalog={materiasCatalog}
              referenceSources={referenceSources}
              nomeGuerra={nomeGuerra}
              onAddOrUpdateSource={onAddOrUpdateSource}
              onToggleSourceActive={onToggleSourceActive}
              onDeleteSource={onDeleteSource}
            />
          </div>
        )}
      </section>
    </div>
  );
};
