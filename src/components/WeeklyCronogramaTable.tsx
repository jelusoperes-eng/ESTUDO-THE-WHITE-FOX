import React, { useState } from 'react';
import {
  CheckSquare,
  Columns2,
  Layers,
  Loader2,
  Pencil,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
  Square,
  Sun,
  Undo2,
} from 'lucide-react';
import { getTodayMondayIndex } from '../data/weeklyCronograma';
import {
  CareerId,
  CareerProfileConfig,
  Discipline,
  ExecutionRuleRow,
  WeeklyCronogramaRow,
  WeeklyCronogramaState,
} from '../types/pcmg';
import { playFireworksCelebrationSound } from '../utils/sound';
import { CelebrationFireworksModal } from './CelebrationFireworksModal';

const CELEBRATION_QUOTES = [
  'A disciplina de hoje é o distintivo no peito amanhã. Cada bloco vencido separa você da média e aproxima da sua nomeação!',
  'Constância vence talento desorganizado. Mais um tijolo colocado na sua aprovação!',
  'Quem domina a rotina de estudos domina o dia da prova. Siga firme — o seu lugar está sendo construído agora!',
  'Pequenas vitórias diárias geram aprovações gigantes. Você cumpriu o combinado com o seu futuro!',
  'Enquanto muitos adiam, você executa. Mantenha o ritmo e transforme cada meta batida em pontuação na prova!',
];

interface WeeklyCronogramaTableProps {
  cronograma: WeeklyCronogramaState;
  careerConfig: CareerProfileConfig;
  horasPorDia: number;
  bottlenecks?: Array<{
    discipline: Discipline;
    answered: number;
    correct: number;
    rate: number | null;
  }>;
  onToggleCheck: (rowId: string, block: 1 | 2) => void;
  onUpdateRowField: (
    rowId: string,
    field: keyof Pick<WeeklyCronogramaRow, 'dia' | 'bloco1' | 'meta1' | 'bloco2' | 'meta2'>,
    value: string
  ) => void;
  onUpdateRuleField: (
    ruleId: string,
    field: keyof Pick<ExecutionRuleRow, 'etapa' | 'tempoProporcional' | 'pratica'>,
    value: string
  ) => void;
  onResetChecks: () => void;
  onRestoreDefault: () => void;
  onApplySuggestedCronograma?: (
    rows: WeeklyCronogramaRow[],
    rationale: string,
    careerId: CareerId
  ) => void;
  soundEnabled?: boolean;
  nomeGuerra?: string;
  hideExecutionRules?: boolean;
}

function formatWeekStart(weekKey: string): string {
  const parts = weekKey.split('-');
  if (parts.length !== 3) return weekKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export const WeeklyCronogramaTable: React.FC<WeeklyCronogramaTableProps> = ({
  cronograma,
  careerConfig,
  horasPorDia,
  bottlenecks = [],
  onToggleCheck,
  onUpdateRowField,
  onUpdateRuleField,
  onResetChecks,
  onRestoreDefault,
  onApplySuggestedCronograma,
  soundEnabled = true,
  nomeGuerra = 'Guerreiro',
  hideExecutionRules = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'stacked' | 'side-by-side'>('side-by-side');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{
    dia: string;
    disciplina: string;
    meta: string;
    quote: string;
  } | null>(null);

  const todayIndex = getTodayMondayIndex();

  const handleCheckClick = (row: WeeklyCronogramaRow, block: 1 | 2) => {
    const wasChecked = block === 1 ? row.check1 : row.check2;
    onToggleCheck(row.id, block);

    if (!wasChecked) {
      playFireworksCelebrationSound(soundEnabled);
      const quote =
        CELEBRATION_QUOTES[Math.floor(Math.random() * CELEBRATION_QUOTES.length)];
      setCelebration({
        dia: row.dia,
        disciplina: block === 1 ? row.bloco1 : row.bloco2,
        meta: block === 1 ? row.meta1 : row.meta2,
        quote,
      });
    }
  };

  const totalPerBlock = cronograma.rows.length;
  const block1Checked = cronograma.rows.filter((r) => r.check1).length;
  const block2Checked = cronograma.rows.filter((r) => r.check2).length;
  const totalBlocks = totalPerBlock * 2;
  const checkedCount = block1Checked + block2Checked;

  const isSideBySide = layoutMode === 'side-by-side';

  const handleSuggestWithTutor = async () => {
    if (!onApplySuggestedCronograma || isSuggesting) return;
    setSuggestError(null);
    setIsSuggesting(true);
    try {
      const sortedDisciplines = [...careerConfig.disciplines].sort(
        (a, b) => b.questoesProva * (b.peso ?? 1) - a.questoesProva * (a.peso ?? 1)
      );
      const resp = await fetch('/api/fox/suggest-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          careerLabel: careerConfig.label,
          banca: careerConfig.banca,
          horasPorDia,
          disciplines: sortedDisciplines,
          bottlenecks,
          nomeGuerra,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !Array.isArray(data.rows)) {
        throw new Error(data?.error || 'Não foi possível gerar a sugestão inteligente.');
      }
      onApplySuggestedCronograma(
        data.rows as WeeklyCronogramaRow[],
        String(data.rationale || ''),
        careerConfig.id
      );
    } catch (err) {
      setSuggestError(err instanceof Error ? err.message : 'Falha ao gerar cronograma inteligente.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const renderBlockPanel = (blockNumber: 1 | 2) => {
    const isMorning = blockNumber === 1;
    const completedInBlock = isMorning ? block1Checked : block2Checked;
    const blockTitle = isMorning
      ? 'Bloco 1 — Turno da Manhã'
      : 'Bloco 2 — Turno da Tarde';
    const blockSubtitle = isMorning
      ? 'Base & Maior Peso na Prova'
      : 'Específicas & Consolidação';
    const blockLabelCol = isMorning ? 'Bloco 1 da Manhã' : 'Bloco 2 da Tarde';
    const metaLabelCol = isMorning ? 'Meta do Bloco 1' : 'Meta do Bloco 2';
    const checkLabelCol = isMorning ? 'Check 1' : 'Check 2';

    const gridColsClass = isSideBySide
      ? 'grid-cols-1 sm:grid-cols-[120px_1.15fr_1fr_70px]'
      : 'grid-cols-1 md:grid-cols-[175px_1.25fr_1.15fr_126px]';

    const cellBorderClass = isSideBySide
      ? 'border-b sm:border-b-0 sm:border-r'
      : 'border-b md:border-b-0 md:border-r';

    return (
      <div
        className="flex h-full flex-col overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--borda)',
          boxShadow: 'var(--sombra-card)',
        }}
      >
        {/* Cabeçalho do Grande Bloco */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5"
          style={{
            backgroundColor: isMorning ? 'var(--cron-b1-bg)' : 'var(--cron-b2-bg)',
            borderColor: 'var(--borda)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: isMorning ? 'var(--cron-m1-bg)' : 'var(--cron-m2-bg)',
                borderColor: 'var(--borda)',
                color: isMorning ? 'var(--cron-m1-text)' : 'var(--cron-m2-text)',
              }}
            >
              {isMorning ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Shield className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h3
                className="font-display text-sm sm:text-base font-extrabold tracking-tight truncate"
                style={{ color: isMorning ? 'var(--cron-b1-text)' : 'var(--cron-b2-text)' }}
              >
                {blockTitle}
              </h3>
              <p
                className="text-xs font-medium"
                style={{ color: isMorning ? 'var(--cron-m1-text)' : 'var(--cron-m2-text)' }}
              >
                {blockSubtitle}
              </p>
            </div>
          </div>

          <span
            className="font-mono-tabular text-xs font-extrabold whitespace-nowrap shrink-0"
            style={{
              color:
                completedInBlock === totalPerBlock
                  ? 'var(--sucesso)'
                  : isMorning
                    ? 'var(--cron-day-text)'
                    : 'var(--cron-m2-text)',
            }}
          >
            {completedInBlock}/{totalPerBlock} concluídos
          </span>
        </div>

        {/* Cabeçalho das Colunas (Desktop/Tablet) com fundo próprio */}
        <div
          className={`hidden ${isSideBySide ? 'sm:grid' : 'md:grid'} ${gridColsClass} border-b text-[11px] font-extrabold uppercase tracking-wider`}
          style={{ borderColor: 'var(--borda)' }}
        >
          <div
            className="px-4 py-2.5 border-r"
            style={{
              backgroundColor: 'var(--cron-day-bg)',
              borderColor: 'var(--borda)',
              color: 'var(--cron-day-text)',
            }}
          >
            Dia da Semana
          </div>
          <div
            className="px-4 py-2.5 border-r"
            style={{
              backgroundColor: isMorning ? 'var(--cron-b1-bg)' : 'var(--cron-b2-bg)',
              borderColor: 'var(--borda)',
              color: isMorning ? 'var(--cron-b1-text)' : 'var(--cron-b2-text)',
            }}
          >
            {blockLabelCol}
          </div>
          <div
            className="px-4 py-2.5 border-r"
            style={{
              backgroundColor: isMorning ? 'var(--cron-m1-bg)' : 'var(--cron-m2-bg)',
              borderColor: 'var(--borda)',
              color: isMorning ? 'var(--cron-m1-text)' : 'var(--cron-m2-text)',
            }}
          >
            {metaLabelCol}
          </div>
          <div
            className="px-3 py-2.5 text-center"
            style={{
              backgroundColor: isMorning ? 'var(--cron-c1-bg)' : 'var(--cron-c2-bg)',
              color: isMorning ? 'var(--cron-c1-text)' : 'var(--cron-c2-text)',
            }}
          >
            {checkLabelCol}
          </div>
        </div>

        {/* Linhas dos 7 Dias da Semana — cada célula com fundo inteiro colorido */}
        <div className="flex flex-1 flex-col divide-y" style={{ borderColor: 'var(--borda)' }}>
          {cronograma.rows.map((row) => {
            const isToday = row.dayIndex === todayIndex;
            const isChecked = isMorning ? row.check1 : row.check2;
            const subjectValue = isMorning ? row.bloco1 : row.bloco2;
            const metaValue = isMorning ? row.meta1 : row.meta2;
            const subjectField = isMorning ? 'bloco1' : 'bloco2';
            const metaField = isMorning ? 'meta1' : 'meta2';

            const dayBg = isToday ? 'var(--cron-today-bg)' : 'var(--cron-day-bg)';
            const dayText = isToday ? 'var(--cron-today-text)' : 'var(--cron-day-text)';
            const blockBg = isMorning ? 'var(--cron-b1-bg)' : 'var(--cron-b2-bg)';
            const blockText = isMorning ? 'var(--cron-b1-text)' : 'var(--cron-b2-text)';
            const metaBg = isMorning ? 'var(--cron-m1-bg)' : 'var(--cron-m2-bg)';
            const metaText = isMorning ? 'var(--cron-m1-text)' : 'var(--cron-m2-text)';
            const checkBg = isChecked
              ? 'var(--cron-done-bg)'
              : isMorning
                ? 'var(--cron-c1-bg)'
                : 'var(--cron-c2-bg)';
            const checkText = isChecked
              ? 'var(--cron-done-text)'
              : isMorning
                ? 'var(--cron-c1-text)'
                : 'var(--cron-c2-text)';

            return (
              <div
                key={`${blockNumber}-${row.id}`}
                className={`grid flex-1 ${gridColsClass} items-stretch`}
                style={{ borderColor: 'var(--borda)' }}
              >
                {/* 1. Dia da Semana (fundo inteiro colorido da aba) */}
                <div
                  className={`flex flex-col justify-center ${
                    isSideBySide ? 'px-3 py-2.5' : 'px-4 py-3'
                  } ${cellBorderClass}`}
                  style={{
                    backgroundColor: dayBg,
                    borderColor: 'var(--borda)',
                    color: dayText,
                  }}
                >
                  {isEditing ? (
                    <input
                      type="text"
                      value={row.dia}
                      onChange={(e) => onUpdateRowField(row.id, 'dia', e.target.value)}
                      aria-label={`Dia da semana (${row.dia})`}
                      className="font-display w-full rounded-md border px-2 py-1 text-sm font-extrabold tracking-tight outline-none"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: isToday ? 'var(--cron-today-border)' : 'var(--cron-day-border)',
                        color: dayText,
                      }}
                    />
                  ) : (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-1 ${
                        isSideBySide
                          ? 'sm:flex-col sm:items-start sm:gap-0.5'
                          : 'md:flex-col md:items-start md:gap-0.5'
                      }`}
                    >
                      <span
                        className={`font-display ${
                          isSideBySide ? 'text-[13px] sm:text-sm' : 'text-sm sm:text-base'
                        } font-extrabold tracking-tight leading-snug`}
                      >
                        {row.dia}
                      </span>
                      {isToday && (
                        <span
                          className="text-[11px] font-extrabold tracking-wide"
                          style={{ color: dayText }}
                        >
                          Hoje
                        </span>
                      )}
                      {row.check1 && row.check2 && (
                        <span
                          className="text-[10px] font-bold tracking-wide"
                          style={{ color: 'var(--sucesso)' }}
                        >
                          Dia estudado
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. Bloco 1 da Manhã / Bloco 2 da Tarde (fundo inteiro colorido) */}
                <div
                  className={`flex flex-col justify-center ${
                    isSideBySide ? 'px-3 py-2.5' : 'px-4 py-3'
                  } ${cellBorderClass}`}
                  style={{
                    backgroundColor: blockBg,
                    borderColor: 'var(--borda)',
                    color: blockText,
                  }}
                  onDoubleClick={() => setIsEditing(true)}
                >
                  <span
                    className={`mb-1 text-[10px] font-bold uppercase tracking-wider ${
                      isSideBySide ? 'sm:hidden' : 'md:hidden'
                    }`}
                    style={{ opacity: 0.75 }}
                  >
                    {blockLabelCol}
                  </span>
                  {isEditing ? (
                    <input
                      type="text"
                      value={subjectValue}
                      onChange={(e) => onUpdateRowField(row.id, subjectField, e.target.value)}
                      aria-label={`${blockLabelCol} de ${row.dia}`}
                      className="w-full rounded-md border px-2 py-1.5 text-xs font-semibold outline-none"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--borda)',
                        color: 'var(--texto-principal)',
                      }}
                    />
                  ) : (
                    <span
                      className={`text-xs ${
                        isSideBySide ? '' : 'sm:text-[13px]'
                      } font-bold leading-snug ${isChecked ? 'line-through opacity-65' : ''}`}
                    >
                      {subjectValue}
                    </span>
                  )}
                </div>

                {/* 3. Meta do Bloco (fundo inteiro colorido) */}
                <div
                  className={`flex flex-col justify-center ${
                    isSideBySide ? 'px-3 py-2.5' : 'px-4 py-3'
                  } ${cellBorderClass}`}
                  style={{
                    backgroundColor: metaBg,
                    borderColor: 'var(--borda)',
                    color: metaText,
                  }}
                  onDoubleClick={() => setIsEditing(true)}
                >
                  <span
                    className={`mb-1 text-[10px] font-bold uppercase tracking-wider ${
                      isSideBySide ? 'sm:hidden' : 'md:hidden'
                    }`}
                    style={{ opacity: 0.75 }}
                  >
                    {metaLabelCol}
                  </span>
                  {isEditing ? (
                    <input
                      type="text"
                      value={metaValue}
                      onChange={(e) => onUpdateRowField(row.id, metaField, e.target.value)}
                      aria-label={`${metaLabelCol} de ${row.dia}`}
                      className="w-full rounded-md border px-2 py-1.5 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--borda)',
                        color: 'var(--texto-principal)',
                      }}
                    />
                  ) : (
                    <span
                      className={`text-xs ${
                        isSideBySide ? '' : 'sm:text-[13px]'
                      } font-medium leading-snug ${isChecked ? 'line-through opacity-65' : ''}`}
                    >
                      {metaValue}
                    </span>
                  )}
                </div>

                {/* 4. Check do Bloco (fundo inteiro colorido) */}
                <div
                  className={`flex items-center justify-between ${
                    isSideBySide ? 'sm:justify-center sm:px-1.5' : 'md:justify-center md:px-2'
                  } px-4 py-2.5 transition-colors`}
                  style={{
                    backgroundColor: checkBg,
                    color: checkText,
                  }}
                >
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isSideBySide ? 'sm:hidden' : 'md:hidden'
                    }`}
                  >
                    {checkLabelCol}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCheckClick(row, blockNumber)}
                    aria-label={`Concluir ${blockLabelCol} de ${row.dia}`}
                    aria-pressed={isChecked}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: isChecked ? 'var(--bg-card)' : 'var(--bg-card)',
                      borderColor: isChecked ? 'var(--cron-done-border)' : 'var(--borda)',
                      color: checkText,
                    }}
                  >
                    {isChecked ? (
                      <>
                        <CheckSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {!isSideBySide && <span>Feito</span>}
                      </>
                    ) : (
                      <>
                        <Square className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {!isSideBySide && <span>Marcar</span>}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Seção Principal: Cronograma Semanal em Dois Grandes Blocos */}
      <section aria-label={`Cronograma Semanal ${careerConfig.shortLabel}`} className="space-y-5">
        {/* Barra de Cabeçalho e Controles */}
        <div
          className="rounded-2xl border p-5 sm:p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold" style={{ color: 'var(--primaria)' }}>
                  Cronograma Semanal · {careerConfig.shortLabel} ({careerConfig.banca})
                </span>
                <span aria-hidden="true" style={{ color: 'var(--texto-secundario)' }}>
                  ·
                </span>
                <span style={{ color: 'var(--texto-secundario)' }}>
                  Semana de{' '}
                  <strong className="font-mono-tabular">
                    {formatWeekStart(cronograma.weekKey)}
                  </strong>{' '}
                  (reinicia toda segunda-feira)
                </span>
              </div>
              <h2
                className="font-display mt-1 text-lg sm:text-xl font-extrabold"
                style={{ color: 'var(--marca)' }}
              >
                Checklist Tático por Dia da Semana
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onApplySuggestedCronograma && (
                <button
                  type="button"
                  disabled={isSuggesting}
                  onClick={handleSuggestWithTutor}
                  title="O Tutor Fox analisa os pesos das matérias do seu cargo e seus gargalos para montar o cronograma ideal"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold text-white cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: '#15457F' }}
                >
                  {isSuggesting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isSuggesting
                      ? 'Analisando pesos...'
                      : 'Sugerido com Inteligência pelo Tutor'}
                  </span>
                </button>
              )}
              <span
                className="font-mono-tabular text-xs font-extrabold mr-1"
                style={{
                  color: checkedCount === totalBlocks ? 'var(--sucesso)' : 'var(--marca)',
                }}
              >
                {checkedCount}/{totalBlocks} blocos
              </span>

              {/* Alternar disposição dos 2 Grandes Blocos */}
              <div
                className="inline-flex items-center gap-1 rounded-lg border p-0.5"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                }}
                role="group"
                aria-label="Organização dos blocos"
              >
                <button
                  type="button"
                  onClick={() => setLayoutMode('side-by-side')}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: isSideBySide ? 'var(--bg-card)' : 'transparent',
                    color: isSideBySide ? 'var(--marca)' : 'var(--texto-secundario)',
                  }}
                >
                  <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Duas Colunas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('stacked')}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: !isSideBySide ? 'var(--bg-card)' : 'transparent',
                    color: !isSideBySide ? 'var(--marca)' : 'var(--texto-secundario)',
                  }}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Empilhado</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsEditing((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: isEditing ? '#0B2545' : 'var(--bg-superficie)',
                  borderColor: isEditing ? '#0B2545' : 'var(--borda)',
                  color: isEditing ? '#FFFFFF' : 'var(--marca)',
                }}
              >
                {isEditing ? (
                  <>
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Concluir Edição</span>
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Editar Campos</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onResetChecks}
                title="Zerar todos os checks desta semana"
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Zerar Checks</span>
              </button>

              <button
                type="button"
                onClick={onRestoreDefault}
                title="Restaurar texto e metas padrão do cronograma"
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-secundario)',
                }}
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restaurar Padrão</span>
              </button>
            </div>
          </div>

          {suggestError && (
            <div
              className="mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--erro-bg)',
                borderColor: 'var(--erro)',
                color: 'var(--erro)',
              }}
            >
              {suggestError}
            </div>
          )}

          {cronograma.aiRationale && (
            <div
              className="mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--destaque-suave)',
                borderColor: 'color-mix(in srgb, var(--primaria) 35%, var(--borda))',
                color: 'var(--texto-principal)',
              }}
            >
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
              <div>
                <span className="font-extrabold" style={{ color: 'var(--marca)' }}>
                  Estratégia do Tutor Fox ({careerConfig.shortLabel}):{' '}
                </span>
                <span>{cronograma.aiRationale}</span>
              </div>
            </div>
          )}

          {isEditing && (
            <p className="mt-3 text-xs font-medium" style={{ color: 'var(--primaria)' }}>
              Modo de edição ativo: altere qualquer dia, disciplina ou meta diretamente nos blocos abaixo. As alterações são salvas automaticamente.
            </p>
          )}
        </div>

        {/* Dois Grandes Blocos Separados em Duas Colunas (Bloco 1 e Bloco 2) */}
        <div
          className={
            isSideBySide
              ? 'grid grid-cols-1 gap-5 lg:grid-cols-2 items-stretch'
              : 'space-y-6'
          }
        >
          {renderBlockPanel(1)}
          {renderBlockPanel(2)}
        </div>
      </section>

      {/* Tabela 2: Regra de Execução Diária (oculta na Visão Geral onde entra o Ranking Tático) */}
      {!hideExecutionRules && (
        <section
          aria-label="Regra de Execução Diária"
          className="overflow-hidden rounded-2xl border"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 sm:px-6"
            style={{ borderColor: 'var(--borda)' }}
          >
            <h3 className="font-display text-base font-extrabold" style={{ color: 'var(--marca)' }}>
              Regra de Execução Diária
            </h3>
            {!isEditing && (
              <span className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Clique em "Editar Campos" acima ou dê duplo clique para personalizar
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-[13px]">
              <thead>
                <tr
                  className="border-b text-[11px] font-extrabold uppercase tracking-wider"
                  style={{ borderColor: 'var(--borda)' }}
                >
                  <th
                    className="py-3 px-5 w-[28%] border-r"
                    style={{
                      backgroundColor: 'var(--cron-day-bg)',
                      borderColor: 'var(--borda)',
                      color: 'var(--cron-day-text)',
                    }}
                  >
                    Etapa do Bloco
                  </th>
                  <th
                    className="py-3 px-4 w-[22%] border-r"
                    style={{
                      backgroundColor: 'var(--cron-m1-bg)',
                      borderColor: 'var(--borda)',
                      color: 'var(--cron-m1-text)',
                    }}
                  >
                    Tempo Proporcional
                  </th>
                  <th
                    className="py-3 px-5 w-[50%]"
                    style={{
                      backgroundColor: 'var(--cron-b1-bg)',
                      color: 'var(--cron-b1-text)',
                    }}
                  >
                    O que Fazer na Prática
                  </th>
                </tr>
              </thead>
              <tbody>
                {cronograma.executionRules.map((rule) => (
                  <tr
                    key={rule.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--borda)' }}
                  >
                    <td
                      className="py-3.5 px-5 align-middle font-bold border-r"
                      style={{
                        backgroundColor: 'var(--cron-day-bg)',
                        borderColor: 'var(--borda)',
                        color: 'var(--cron-day-text)',
                      }}
                      onDoubleClick={() => setIsEditing(true)}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={rule.etapa}
                          onChange={(e) => onUpdateRuleField(rule.id, 'etapa', e.target.value)}
                          aria-label={`Etapa ${rule.etapa}`}
                          className="w-full rounded-md border px-2 py-1 text-xs font-bold outline-none"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--borda)',
                            color: 'var(--texto-principal)',
                          }}
                        />
                      ) : (
                        rule.etapa
                      )}
                    </td>
                    <td
                      className="font-mono-tabular py-3.5 px-4 align-middle font-bold border-r"
                      style={{
                        backgroundColor: 'var(--cron-m1-bg)',
                        borderColor: 'var(--borda)',
                        color: 'var(--cron-m1-text)',
                      }}
                      onDoubleClick={() => setIsEditing(true)}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={rule.tempoProporcional}
                          onChange={(e) =>
                            onUpdateRuleField(rule.id, 'tempoProporcional', e.target.value)
                          }
                          aria-label={`Tempo de ${rule.etapa}`}
                          className="w-full rounded-md border px-2 py-1 text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--borda)',
                            color: 'var(--texto-principal)',
                          }}
                        />
                      ) : (
                        rule.tempoProporcional
                      )}
                    </td>
                    <td
                      className="py-3.5 px-5 align-middle font-medium"
                      style={{
                        backgroundColor: 'var(--cron-b1-bg)',
                        color: 'var(--cron-b1-text)',
                      }}
                      onDoubleClick={() => setIsEditing(true)}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={rule.pratica}
                          onChange={(e) => onUpdateRuleField(rule.id, 'pratica', e.target.value)}
                          aria-label={`Prática de ${rule.etapa}`}
                          className="w-full rounded-md border px-2 py-1 text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--borda)',
                            color: 'var(--texto-principal)',
                          }}
                        />
                      ) : (
                        rule.pratica
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <CelebrationFireworksModal
        isOpen={Boolean(celebration)}
        onClose={() => setCelebration(null)}
        nomeGuerra={nomeGuerra}
        dia={celebration?.dia || ''}
        disciplina={celebration?.disciplina || ''}
        meta={celebration?.meta || ''}
        quote={celebration?.quote || ''}
      />
    </div>
  );
};
