import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, ShieldAlert, XCircle } from 'lucide-react';
import { QuestionItem, QuestionLetter } from '../types/pcmg';
import { HighlightedText } from '../utils/highlightText';
import {
  QuestionBaseTextToggle,
  resolveQuestionBaseText,
} from './QuestionBaseTextToggle';

interface InteractiveQuestionCardProps {
  question: QuestionItem;
  nomeGuerra: string;
  selectedLetter?: QuestionLetter;
  onSelectAnswer: (letter: QuestionLetter) => void;
  showImmediateFeedback?: boolean;
  indexLabel?: string;
  variant?: 'default' | 'chat-highlight';
}

export const InteractiveQuestionCard: React.FC<InteractiveQuestionCardProps> = ({
  question,
  nomeGuerra,
  selectedLetter,
  onSelectAnswer,
  showImmediateFeedback = true,
  indexLabel,
  variant = 'default',
}) => {
  const [showAllDissections, setShowAllDissections] = useState(true);
  const isAnswered = Boolean(selectedLetter);
  const isCorrect = selectedLetter === question.correctLetter;
  const isChatHighlight = variant === 'chat-highlight';
  const resolvedText = resolveQuestionBaseText(question);

  return (
    <div
      className="overflow-hidden rounded-xl border transition-colors"
      style={{
        backgroundColor: isChatHighlight ? 'var(--questao-chat-bg)' : 'var(--bg-card)',
        borderColor: isChatHighlight ? 'var(--questao-chat-borda)' : 'var(--borda)',
        boxShadow: 'var(--sombra-card)',
      }}
    >
      {isChatHighlight && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs font-bold text-white"
          style={{ backgroundColor: 'var(--questao-chat-header)' }}
        >
          <span>
            {indexLabel ? `${indexLabel} · ` : ''}{question.banca} · {question.discipline}
          </span>
          <span className="opacity-85 font-normal">
            {question.topic}
          </span>
        </div>
      )}

      <div className="p-4 sm:p-5">
      {/* Clean Unboxed Metadata Header */}
      <div
        className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ color: 'var(--texto-secundario)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {indexLabel && (
            <span
              className="font-mono-tabular font-bold"
              style={{ color: 'var(--marca)' }}
            >
              {indexLabel}
            </span>
          )}
          {indexLabel && <span aria-hidden="true">·</span>}
          <span className="font-semibold" style={{ color: 'var(--primaria)' }}>
            {question.discipline}
          </span>
          <span aria-hidden="true">·</span>
          <span>{question.topic}</span>
          <span aria-hidden="true">·</span>
          <span>{question.banca}</span>
          {question.isTrapFocus && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: 'var(--alerta)' }}>
                🚨 Onde a banca derruba
              </span>
            </>
          )}
        </div>
        {question.source && (
          <span className="text-[11px] opacity-80">{question.source}</span>
        )}
      </div>

      {/* Optional Collapsible Base Reading Passage */}
      <QuestionBaseTextToggle
        key={question.id}
        baseText={resolvedText.baseText}
        baseTextTitle={resolvedText.baseTextTitle}
      />

      {/* Question Stem with Highlighted Keywords */}
      <p
        className="mb-4 text-[15px] leading-relaxed"
        style={{ color: 'var(--texto-principal)' }}
      >
        <HighlightedText text={resolvedText.displayEnunciado} highlights={question.highlights} />
      </p>

      {/* Clickable Alternatives A-E */}
      <div className="space-y-2">
        {question.alternatives.map((alt) => {
          const isThisSelected = selectedLetter === alt.letter;
          const isThisCorrect = alt.letter === question.correctLetter;

          let bg = isChatHighlight ? 'var(--questao-chat-alt-bg)' : 'var(--bg-superficie)';
          let border = isChatHighlight ? 'var(--questao-chat-borda)' : 'var(--borda)';
          let badgeBg = isChatHighlight ? 'var(--questao-chat-bg)' : 'var(--bg-card)';
          let badgeColor = 'var(--texto-principal)';

          if (showImmediateFeedback && isAnswered) {
            if (isThisCorrect) {
              bg = 'var(--sucesso-bg)';
              border = 'var(--sucesso)';
              badgeBg = 'var(--sucesso)';
              badgeColor = '#FFFFFF';
            } else if (isThisSelected && !isThisCorrect) {
              bg = 'var(--erro-bg)';
              border = 'var(--erro)';
              badgeBg = 'var(--erro)';
              badgeColor = '#FFFFFF';
            }
          } else if (!showImmediateFeedback && isThisSelected) {
            bg = 'var(--destaque-suave)';
            border = 'var(--primaria)';
            badgeBg = 'var(--primaria)';
            badgeColor = '#FFFFFF';
          }

          return (
            <button
              key={alt.letter}
              type="button"
              disabled={showImmediateFeedback && isAnswered}
              onClick={() => onSelectAnswer(alt.letter)}
              className="flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer disabled:cursor-default hover:brightness-98"
              style={{
                backgroundColor: bg,
                borderColor: border,
                color: 'var(--texto-principal)',
              }}
            >
              <span
                className="font-mono-tabular mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold"
                style={{
                  backgroundColor: badgeBg,
                  borderColor: border,
                  color: badgeColor,
                }}
              >
                {alt.letter}
              </span>
              <span className="flex-1 leading-snug">{alt.text}</span>
              {showImmediateFeedback && isAnswered && isThisCorrect && (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: 'var(--sucesso)' }}
                  aria-label="Alternativa Correta"
                />
              )}
              {showImmediateFeedback && isAnswered && isThisSelected && !isThisCorrect && (
                <XCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: 'var(--erro)' }}
                  aria-label="Alternativa Incorreta"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Dynamic Tactical Feedback (Acerto vs Erro) */}
      {showImmediateFeedback && isAnswered && (
        <div className="mt-4 space-y-3 pt-3 border-t" style={{ borderColor: 'var(--borda)' }}>
          {isCorrect ? (
            <div
              className="flex items-start gap-2.5 rounded-lg border p-3 text-sm"
              style={{
                backgroundColor: 'var(--sucesso-bg)',
                borderColor: 'var(--sucesso)',
                color: 'var(--texto-principal)',
              }}
            >
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: 'var(--sucesso)' }}
              />
              <div>
                <p className="font-bold" style={{ color: 'var(--sucesso)' }}>
                  {question.militarySuccess ||
                    `🎯 Boa, ${nomeGuerra}! Padrão PCMG! Gabarito letra ${question.correctLetter} cravado!`}
                </p>
              </div>
            </div>
          ) : (
            <div
              className="flex items-start gap-2.5 rounded-lg border p-3 text-sm"
              style={{
                backgroundColor: 'var(--erro-bg)',
                borderColor: 'var(--erro)',
                color: 'var(--texto-principal)',
              }}
            >
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: 'var(--erro)' }}
              />
              <div>
                <p className="font-bold" style={{ color: 'var(--erro)' }}>
                  {question.militaryError ||
                    `🚨 Tá lendo na diagonal, ${nomeGuerra}?! Você sabe essa regra e tá caindo em pegadinha básica da banca! O gabarito é letra ${question.correctLetter}.`}
                </p>
                <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                  💀 Alvo registrado automaticamente no seu Caderno de Erros e agendado para revisão espaçada (24h, 7d e 30d).
                </p>
              </div>
            </div>
          )}

          {/* 3-5 Line Practical Bizu */}
          <div
            className="rounded-lg border p-3 text-sm"
            style={{
              backgroundColor: isChatHighlight ? 'var(--questao-chat-alt-bg)' : 'var(--bg-superficie)',
              borderColor: isChatHighlight ? 'var(--questao-chat-borda)' : 'var(--borda)',
            }}
          >
            <p className="text-xs font-bold mb-1" style={{ color: 'var(--primaria)' }}>
              📚 Reforço Prático (Bizu de Prova)
            </p>
            <p className="leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
              {question.bizu}
            </p>
            {question.shortcutTip && (
              <p className="mt-1.5 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                <strong>Atalho FGV:</strong> {question.shortcutTip}
              </p>
            )}
          </div>

          {/* Alternative-by-alternative Dissection */}
          <div>
            {(() => {
              const altLetters = question.alternatives.map((a) => a.letter);
              const firstLetter = altLetters[0] || 'A';
              const lastLetter = altLetters[altLetters.length - 1] || 'E';
              const hasDissection = altLetters.some(
                (l) => Boolean(question.dissection?.[l]?.trim())
              );
              if (!hasDissection) return null;
              return (
                <>
                  <button
                    type="button"
                    onClick={() => setShowAllDissections((v) => !v)}
                    className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                    style={{ color: 'var(--primaria)' }}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Correção Comentada ({firstLetter} até {lastLetter})
                    </span>
                    {showAllDissections ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {showAllDissections && (
                    <div className="mt-2 space-y-1.5 text-xs">
                      {altLetters.map((letter) => {
                        const text = question.dissection?.[letter];
                        if (!text) return null;
                        const isRight = letter === question.correctLetter;
                        return (
                          <div
                            key={letter}
                            className="flex items-start gap-2 rounded-md px-2.5 py-1.5"
                            style={{
                              backgroundColor: isRight
                                ? 'var(--sucesso-bg)'
                                : isChatHighlight
                                  ? 'var(--questao-chat-alt-bg)'
                                  : 'var(--bg-superficie)',
                            }}
                          >
                            <span
                              className="font-mono-tabular font-bold"
                              style={{ color: isRight ? 'var(--sucesso)' : 'var(--texto-secundario)' }}
                            >
                              {letter})
                            </span>
                            <span
                              className="whitespace-pre-line"
                              style={{ color: 'var(--texto-principal)' }}
                            >
                              {text}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
