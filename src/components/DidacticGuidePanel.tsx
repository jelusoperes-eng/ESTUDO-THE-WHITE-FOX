import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Compass,
  Lightbulb,
  Loader2,
  Play,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { CURATED_QUESTION_BANK } from '../data/questionBank';
import {
  CareerProfileConfig,
  DidacticGuideData,
  QuestionItem,
  QuestionLetter,
  ReferenceSourceItem,
} from '../types/pcmg';

interface DidacticGuidePanelProps {
  subtopicId: string;
  subjectId?: string;
  discipline: string;
  topicTitle: string;
  careerConfig: CareerProfileConfig;
  referenceSources: ReferenceSourceItem[];
  savedGuide?: DidacticGuideData;
  customQuestions: QuestionItem[];
  nomeGuerra: string;
  onSaveGuide: (guide: DidacticGuideData) => void;
  onSaveToNotebook?: (subjectId: string, subtopicId: string, guide: DidacticGuideData) => void;
  onAddCustomQuestions: (questions: QuestionItem[]) => void;
  onRecordAnswer: (question: QuestionItem, letter: QuestionLetter) => boolean;
}

export const DidacticGuidePanel: React.FC<DidacticGuidePanelProps> = ({
  subtopicId,
  subjectId,
  discipline,
  topicTitle,
  careerConfig,
  referenceSources,
  savedGuide,
  customQuestions,
  nomeGuerra,
  onSaveGuide,
  onSaveToNotebook,
  onAddCustomQuestions,
  onRecordAnswer,
}) => {
  const [mode, setMode] = useState<'aprender' | 'praticar'>('aprender');
  const [loadingGuide, setLoadingGuide] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, QuestionLetter>>({});

  const activeSources = useMemo(
    () => referenceSources.filter((s) => s.active !== false),
    [referenceSources]
  );

  const subtopicQuestions = useMemo(() => {
    const cleanTitle = topicTitle.toLowerCase();
    const matchedCustom = customQuestions.filter(
      (q) =>
        q.subitemId === subtopicId ||
        (q.discipline === discipline && q.topic.toLowerCase().includes(cleanTitle.slice(0, 14)))
    );
    const matchedBank = CURATED_QUESTION_BANK.filter(
      (q) =>
        q.subitemId === subtopicId ||
        (q.discipline === discipline &&
          cleanTitle
            .split(/\s+/)
            .filter((w) => w.length >= 5)
            .some((word) => q.topic.toLowerCase().includes(word) || q.enunciado.toLowerCase().includes(word)))
    );
    const seen = new Set<string>();
    return [...matchedCustom, ...matchedBank].filter((q) => {
      if (seen.has(q.id)) return false;
      seen.add(q.id);
      return true;
    });
  }, [customQuestions, subtopicId, discipline, topicTitle]);

  const handleGenerateGuide = async (simplerVersion: boolean) => {
    setErrorMsg(null);
    setLoadingGuide(true);
    try {
      const resp = await fetch('/api/fox/didactic-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subtopicId,
          discipline,
          topicTitle,
          careerId: careerConfig.id,
          careerLabel: careerConfig.label,
          banca: careerConfig.banca,
          simplerVersion,
          referenceSources: activeSources.map((s) => ({
            title: s.title,
            url: s.url,
            extractedText: s.extractedText,
            active: s.active,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.guide) {
        throw new Error(data?.error || 'Não foi possível gerar o Guia Didático.');
      }
      onSaveGuide(data.guide as DidacticGuideData);
      setMode('aprender');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao gerar o Guia Didático.');
    } finally {
      setLoadingGuide(false);
    }
  };

  const handleGeneratePracticeQuestions = async () => {
    setErrorMsg(null);
    setLoadingQuestions(true);
    try {
      const resp = await fetch('/api/fox/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          discipline,
          banca: careerConfig.bancaStyle,
          careerLabel: careerConfig.label,
          careerId: careerConfig.id,
          topic: topicTitle,
          subitemId: subtopicId,
          count: 3,
          nomeGuerra,
          referenceSources: activeSources.map((s) => ({
            title: s.title,
            url: s.url,
            extractedText: s.extractedText,
            active: s.active,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !Array.isArray(data.questions)) {
        throw new Error(data?.error || 'Não foi possível gerar questões para este subtópico.');
      }
      onAddCustomQuestions(data.questions as QuestionItem[]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao gerar questões.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleSaveNotebook = () => {
    if (!savedGuide || !subjectId || !onSaveToNotebook) return;
    onSaveToNotebook(subjectId, subtopicId, savedGuide);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2600);
  };

  return (
    <div
      className="rounded-xl border p-3.5 sm:p-4 space-y-3.5"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'color-mix(in srgb, var(--primaria) 35%, var(--borda))',
      }}
    >
      {/* Top Switcher: Aprender (Resumo Didático) vs Praticar (Questões) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" style={{ borderColor: 'var(--borda)' }}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('aprender')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors"
            style={{
              backgroundColor: mode === 'aprender' ? '#15457F' : 'var(--bg-superficie)',
              color: mode === 'aprender' ? '#FFFFFF' : 'var(--texto-secundario)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aprender (Resumo Didático)</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('praticar')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors"
            style={{
              backgroundColor: mode === 'praticar' ? '#0F766E' : 'var(--bg-superficie)',
              color: mode === 'praticar' ? '#FFFFFF' : 'var(--texto-secundario)',
            }}
          >
            <Target className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Praticar (Questões · {subtopicQuestions.length})</span>
          </button>
        </div>

        <span
          className="text-[11px] font-bold"
          style={{ color: 'var(--texto-secundario)' }}
        >
          Banca: <strong style={{ color: 'var(--marca)' }}>{careerConfig.banca}</strong>
          {activeSources.length > 0 && ` · ${activeSources.length} fonte(s) ativa(s)`}
        </span>
      </div>

      {errorMsg && (
        <div
          className="rounded-lg border px-3 py-2 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--erro-bg)',
            borderColor: 'var(--erro)',
            color: 'var(--erro)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* TAB 1: APRENDER (GUIA DIDÁTICO 5 BLOCOS) */}
      {mode === 'aprender' && (
        <div className="space-y-3">
          {!savedGuide ? (
            <div
              className="rounded-xl border border-dashed p-5 text-center space-y-3"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
              }}
            >
              <Sparkles className="mx-auto h-7 w-7" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
              <div>
                <p className="text-sm font-extrabold" style={{ color: 'var(--marca)' }}>
                  Guia Didático em 5 Blocos para: {topicTitle}
                </p>
                <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                  Gera explicação direta, tabela comparativa, exemplo prático, radar de pegadinhas da banca{' '}
                  <strong>{careerConfig.banca}</strong> e resumo de bolso usando suas Fontes & Referências ativas.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingGuide}
                onClick={() => handleGenerateGuide(false)}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#15457F' }}
              >
                {loadingGuide ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {loadingGuide ? 'Construindo Guia Didático...' : 'Gerar Guia Didático (5 Blocos)'}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Action bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="rounded px-2 py-0.5 text-[10px] font-extrabold uppercase"
                    style={{
                      backgroundColor: 'var(--destaque-suave)',
                      color: 'var(--marca)',
                    }}
                  >
                    {savedGuide.simplerMode ? 'Modo Super Simples' : 'Guia Completo 5 Blocos'}
                  </span>
                  {savedGuide.sourcesUsed && savedGuide.sourcesUsed.length > 0 && (
                    <span className="text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                      Baseado em: {savedGuide.sourcesUsed.slice(0, 2).join(', ')}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={loadingGuide}
                    onClick={() => handleGenerateGuide(true)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-60"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--primaria)',
                      color: 'var(--primaria)',
                    }}
                  >
                    {loadingGuide ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Zap className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>Gerar versão ainda mais simples</span>
                  </button>

                  {subjectId && onSaveToNotebook && (
                    <button
                      type="button"
                      onClick={handleSaveNotebook}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                      style={{ backgroundColor: savedToast ? '#15803D' : '#0B2545' }}
                    >
                      <BookmarkCheck className="h-3 w-3" aria-hidden="true" />
                      <span>
                        {savedToast ? 'Salvo no Caderno!' : 'Salvar no Caderno da Matéria'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Bloco 1: Entenda sem complicação */}
              <div
                className="rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                }}
              >
                <p
                  className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5"
                  style={{ color: 'var(--primaria)' }}
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>1. Entenda sem complicação</span>
                </p>
                <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
                  {savedGuide.entendaSemComplicacao}
                </p>
              </div>

              {/* Bloco 2: Pontos essenciais (o que cai) + Tabela Comparativa */}
              <div
                className="rounded-xl border p-3.5 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                }}
              >
                <p
                  className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5"
                  style={{ color: 'var(--marca)' }}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>2. Pontos essenciais (o que cai)</span>
                </p>

                <div className="space-y-2.5">
                  {savedGuide.pontosEssenciais.topicos.map((top, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border p-2.5"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--borda)',
                      }}
                    >
                      <p className="text-xs font-extrabold" style={{ color: 'var(--marca)' }}>
                        • {top.titulo}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
                        {top.explicacao}
                      </p>
                      {top.termosChave.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {top.termosChave.map((term, tIdx) => (
                            <span
                              key={tIdx}
                              className="rounded border px-1.5 py-0.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: 'var(--destaque-suave)',
                                borderColor: 'color-mix(in srgb, var(--primaria) 30%, transparent)',
                                color: 'var(--marca)',
                              }}
                            >
                              {term}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {savedGuide.pontosEssenciais.tabelaComparativa &&
                  savedGuide.pontosEssenciais.tabelaComparativa.colunas.length > 0 && (
                    <div className="overflow-x-auto rounded-lg border" style={{ borderColor: 'var(--borda)', backgroundColor: 'var(--bg-card)' }}>
                      <p className="border-b px-3 py-2 text-[11px] font-extrabold" style={{ borderColor: 'var(--borda)', color: 'var(--primaria)' }}>
                        {savedGuide.pontosEssenciais.tabelaComparativa.titulo}
                      </p>
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b" style={{ borderColor: 'var(--borda)', backgroundColor: 'var(--bg-superficie)' }}>
                            {savedGuide.pontosEssenciais.tabelaComparativa.colunas.map((col, cIdx) => (
                              <th key={cIdx} className="px-3 py-2 font-extrabold" style={{ color: 'var(--marca)' }}>
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {savedGuide.pontosEssenciais.tabelaComparativa.linhas.map((row, rIdx) => (
                            <tr key={rIdx} className="border-b last:border-b-0" style={{ borderColor: 'var(--borda)' }}>
                              {row.map((cell, cellIdx) => (
                                <td key={cellIdx} className="px-3 py-2" style={{ color: 'var(--texto-principal)' }}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
              </div>

              {/* Bloco 3: Exemplo prático */}
              <div
                className="rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--sucesso-bg)',
                  borderColor: 'color-mix(in srgb, var(--sucesso) 35%, var(--borda))',
                }}
              >
                <p
                  className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5"
                  style={{ color: 'var(--sucesso)' }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>3. Exemplo prático</span>
                </p>
                <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
                  {savedGuide.exemploPratico}
                </p>
              </div>

              {/* Bloco 4: Radar de Pegadinhas */}
              <div
                className="rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--alerta-bg)',
                  borderColor: 'color-mix(in srgb, var(--alerta) 40%, var(--borda))',
                }}
              >
                <p
                  className="text-xs font-extrabold uppercase tracking-wide flex items-center gap-1.5"
                  style={{ color: 'var(--alerta)' }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>4. Radar de Pegadinhas ({savedGuide.banca})</span>
                </p>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
                  {savedGuide.radarPegadinhas.map((trap, idx) => (
                    <li key={idx}>⚠️ {trap}</li>
                  ))}
                </ul>
              </div>

              {/* Bloco 5: Resumo de Bolso */}
              <div
                className="rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--destaque-suave)',
                  borderColor: 'var(--primaria)',
                }}
              >
                <p className="text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--marca)' }}>
                  5. Resumo de Bolso (Revisão em 1 minuto)
                </p>
                <ul className="mt-1.5 space-y-1 text-xs font-semibold" style={{ color: 'var(--texto-principal)' }}>
                  {savedGuide.resumoBolso.slice(0, 3).map((b, idx) => (
                    <li key={idx}>✓ {b}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRATICAR (QUESTÕES DO SUBTÓPICO) */}
      {mode === 'praticar' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--texto-secundario)' }}>
              Questões vinculadas a <strong style={{ color: 'var(--texto-principal)' }}>{topicTitle}</strong>
            </p>
            <button
              type="button"
              disabled={loadingQuestions}
              onClick={handleGeneratePracticeQuestions}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: '#0F766E' }}
            >
              {loadingQuestions ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {loadingQuestions ? 'Gerando questões...' : `Gerar +3 Questões (${careerConfig.banca})`}
              </span>
            </button>
          </div>

          {subtopicQuestions.length === 0 ? (
            <div
              className="rounded-xl border border-dashed p-5 text-center space-y-2"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
              }}
            >
              <p className="text-xs font-semibold" style={{ color: 'var(--texto-secundario)' }}>
                Nenhuma questão específica vinculada a este subtópico ainda. Clique no botão acima para
                gerar 3 questões estilo <strong>{careerConfig.banca}</strong> ou anexe um PDF/link em
                Materiais Usados.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {subtopicQuestions.slice(0, 6).map((q, qIdx) => {
                const chosen = selectedAnswers[q.id];
                const answered = Boolean(chosen);
                const isRight = chosen === q.correctLetter;

                return (
                  <div
                    key={q.id}
                    className="rounded-xl border p-3.5 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-extrabold" style={{ color: 'var(--primaria)' }}>
                        Questão {qIdx + 1} · {q.banca}
                      </span>
                      {q.sourceTitle && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{ backgroundColor: 'var(--destaque-suave)', color: 'var(--marca)' }}
                        >
                          Fonte: {q.sourceTitle}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-[13px] font-medium leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
                      {q.enunciado}
                    </p>

                    <div className="space-y-1.5">
                      {q.alternatives.map((opt) => {
                        const isSelected = chosen === opt.letter;
                        const isCorrectOpt = opt.letter === q.correctLetter;
                        let bg = 'var(--bg-card)';
                        let border = 'var(--borda)';
                        if (answered) {
                          if (isCorrectOpt) {
                            bg = 'var(--sucesso-bg)';
                            border = 'var(--sucesso)';
                          } else if (isSelected) {
                            bg = 'var(--erro-bg)';
                            border = 'var(--erro)';
                          }
                        }

                        return (
                          <button
                            key={opt.letter}
                            type="button"
                            disabled={answered}
                            onClick={() => {
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: opt.letter }));
                              onRecordAnswer(q, opt.letter);
                            }}
                            className="flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer disabled:cursor-default"
                            style={{
                              backgroundColor: bg,
                              borderColor: border,
                              color: 'var(--texto-principal)',
                            }}
                          >
                            <span className="font-mono-tabular font-extrabold shrink-0" style={{ color: 'var(--marca)' }}>
                              {opt.letter})
                            </span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div
                        className="rounded-lg border p-2.5 text-xs space-y-1"
                        style={{
                          backgroundColor: isRight ? 'var(--sucesso-bg)' : 'var(--erro-bg)',
                          borderColor: isRight ? 'var(--sucesso)' : 'var(--erro)',
                          color: 'var(--texto-principal)',
                        }}
                      >
                        <p className="font-extrabold" style={{ color: isRight ? 'var(--sucesso)' : 'var(--erro)' }}>
                          {isRight
                            ? q.militarySuccess || 'Boa! Resposta correta.'
                            : q.militaryError || 'Atenção! Revise esse ponto.'}{' '}
                          (Gabarito: {q.correctLetter})
                        </p>
                        <p className="leading-relaxed">
                          <strong>Comentário:</strong>{' '}
                          {q.dissection?.[q.correctLetter] || q.bizu}
                        </p>
                        <p className="leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
                          <strong>Bizu:</strong> {q.bizu}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
