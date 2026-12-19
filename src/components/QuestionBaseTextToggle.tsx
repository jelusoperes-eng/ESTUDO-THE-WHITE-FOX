import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { QuestionItem } from '../types/pcmg';

export interface ResolvedQuestionText {
  baseText: string | null;
  baseTextTitle: string;
  displayEnunciado: string;
}

const EMBEDDED_HEADER_RE =
  /^(?:TEXTO\s+(?:I{1,3}|IV|V|VI|\d+)|Leia\s+(?:o|a|os)\s+(?:texto|textos|cr[ôo]nica|poema|trecho|passagem|artigo)|Read\s+the\s+(?:text|article|passage)|Text\s+to\s+answer)/i;

const SPLIT_CUE_RE =
  /(?:\n\s*|\s+)(?=(?:De acordo com o texto|Segundo o texto|Conforme o texto|Com base no texto|Com base no trecho|A partir do texto|A partir da leitura|Em rela[çc][ãa]o ao texto|Considerando o texto|Assinale a alternativa|Marque a alternativa|According to the text|Based on the text|Based on the passage|In the text above|From the text above)\b)/i;

/**
 * Resolves the optional base reading passage for a question.
 * Uses explicit `question.baseText` when present; otherwise performs a safe
 * structural split only if a long `enunciado` clearly starts with a reading text header.
 */
export function resolveQuestionBaseText(
  question: Pick<QuestionItem, 'enunciado' | 'baseText' | 'baseTextTitle' | 'discipline'>
): ResolvedQuestionText {
  const explicitText = question.baseText?.trim();
  if (explicitText) {
    return {
      baseText: explicitText,
      baseTextTitle: question.baseTextTitle?.trim() || 'Texto base',
      displayEnunciado: question.enunciado,
    };
  }

  const rawStem = (question.enunciado || '').trim();
  if (rawStem.length >= 420 && EMBEDDED_HEADER_RE.test(rawStem)) {
    const match = rawStem.match(SPLIT_CUE_RE);
    if (match && typeof match.index === 'number' && match.index >= 220 && rawStem.length - match.index >= 24) {
      let passage = rawStem.slice(0, match.index).trim();
      const stem = rawStem.slice(match.index).trim();
      let title = question.discipline === 'Inglês' ? 'Texto base (Inglês)' : 'Texto base';
      const titleMatch = passage.match(/^(TEXTO\s+(?:I{1,3}|IV|V|VI|\d+))\b/i);
      if (titleMatch) {
        title = titleMatch[1].replace(/^TEXTO/i, 'Texto');
        passage = passage.slice(titleMatch[0].length).trim();
      }
      if (passage.length >= 160 && stem.length >= 20) {
        return {
          baseText: passage,
          baseTextTitle: title,
          displayEnunciado: stem,
        };
      }
    }
  }

  return {
    baseText: null,
    baseTextTitle: 'Texto base',
    displayEnunciado: question.enunciado,
  };
}

interface QuestionBaseTextToggleProps {
  baseText: string | null;
  baseTextTitle?: string;
  compact?: boolean;
  className?: string;
}

export const QuestionBaseTextToggle: React.FC<QuestionBaseTextToggleProps> = ({
  baseText,
  baseTextTitle = 'Texto base',
  compact = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const paragraphs = useMemo(() => {
    if (!baseText) return [];
    return baseText
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [baseText]);

  if (!baseText || paragraphs.length === 0) return null;

  return (
    <div className={className || (compact ? 'mb-2.5' : 'mb-3')}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer hover:opacity-90"
        style={{
          backgroundColor: isOpen ? 'var(--destaque-suave)' : 'var(--bg-superficie)',
          borderColor: isOpen ? 'var(--primaria)' : 'var(--borda)',
          color: isOpen ? 'var(--marca)' : 'var(--primaria)',
        }}
      >
        <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isOpen ? '(ocultar texto)' : '(ver texto)'}</span>
        {baseTextTitle && baseTextTitle.toLowerCase() !== 'texto base' && (
          <span
            className="font-normal opacity-80 truncate max-w-[190px] sm:max-w-[260px]"
            style={{ color: 'var(--texto-secundario)' }}
          >
            · {baseTextTitle}
          </span>
        )}
        {isOpen ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          className="mt-2 rounded-xl border p-3.5 sm:p-4 max-h-[380px] overflow-y-auto"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'color-mix(in srgb, var(--primaria) 35%, var(--borda))',
          }}
        >
          <div
            className="mb-2.5 flex items-center justify-between gap-2 border-b pb-2"
            style={{ borderColor: 'var(--borda)' }}
          >
            <span
              className="text-xs font-extrabold uppercase tracking-wide"
              style={{ color: 'var(--marca)' }}
            >
              {baseTextTitle}
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-[11px] font-semibold cursor-pointer hover:underline"
              style={{ color: 'var(--texto-secundario)' }}
            >
              Fechar
            </button>
          </div>
          <div
            className="space-y-3 text-[13.5px] sm:text-sm leading-relaxed"
            style={{ color: 'var(--texto-principal)' }}
          >
            {paragraphs.map((p, idx) =>
              p === '---' ? (
                <hr key={idx} style={{ borderColor: 'var(--borda)' }} />
              ) : (
                <p key={idx} className="whitespace-pre-line">
                  {p}
                </p>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
