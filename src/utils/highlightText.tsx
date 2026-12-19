import React from 'react';

interface HighlightedTextProps {
  text: string;
  highlights?: string[];
}

export const HighlightedText: React.FC<HighlightedTextProps> = ({ text, highlights = [] }) => {
  const validHighlights = highlights
    .map((h) => h.trim())
    .filter((h) => h.length >= 2)
    .sort((a, b) => b.length - a.length);

  if (validHighlights.length === 0) {
    return <>{text}</>;
  }

  const escaped = validHighlights.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = validHighlights.some(
          (h) => h.toLowerCase() === part.toLowerCase()
        );
        if (isMatch) {
          return (
            <strong
              key={idx}
              className="font-bold px-1 py-0.5 rounded bg-[var(--destaque-suave)] text-[var(--marca)]"
            >
              {part}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};
