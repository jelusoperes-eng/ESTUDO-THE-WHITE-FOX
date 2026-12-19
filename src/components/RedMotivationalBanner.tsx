import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { getDailyQuoteIndex, OFFICIAL_QUOTES } from '../data/quotes';

export const RedMotivationalBanner: React.FC = () => {
  const [quoteIndex, setQuoteIndex] = useState<number>(() => getDailyQuoteIndex());
  const [isFading, setIsFading] = useState(false);

  const currentQuote = OFFICIAL_QUOTES[quoteIndex % OFFICIAL_QUOTES.length];

  const handleNextQuote = () => {
    setIsFading(true);
    window.setTimeout(() => {
      setQuoteIndex((prev) => {
        let next = Math.floor(Math.random() * OFFICIAL_QUOTES.length);
        if (next === prev) {
          next = (prev + 1) % OFFICIAL_QUOTES.length;
        }
        return next;
      });
      setIsFading(false);
    }, 180);
  };

  return (
    <div
      role="region"
      aria-label="Frase Motivacional Diária"
      className="motivational-strip relative flex items-center rounded-xl py-3 pl-4 pr-12"
    >
      <div
        className="quote-fade-inner w-full text-center sm:text-left"
        style={{ opacity: isFading ? 0 : 1 }}
      >
        <p className="font-caviar text-xs sm:text-sm leading-relaxed tracking-wide whitespace-normal break-words">
          <span className="font-normal">“{currentQuote.text}”</span>{' '}
          <span className="font-bold whitespace-nowrap">— {currentQuote.author}</span>
        </p>
      </div>

      <button
        type="button"
        onClick={handleNextQuote}
        aria-label="Trocar frase motivacional"
        title="Trocar frase motivacional"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/25 text-white transition-all hover:bg-black/45 active:scale-95 cursor-pointer"
      >
        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
