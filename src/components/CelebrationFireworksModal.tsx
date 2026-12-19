import React, { useEffect, useRef } from 'react';
import { Award, Clock, Sparkles, X } from 'lucide-react';

interface CelebrationFireworksModalProps {
  isOpen: boolean;
  onClose: () => void;
  nomeGuerra?: string;
  dia: string;
  disciplina: string;
  meta: string;
  quote: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
}

const FIREWORK_COLORS = [
  '#FBBF24', // Gold
  '#38BDF8', // Sky blue
  '#34D399', // Emerald
  '#F87171', // Crimson
  '#60A5FA', // Royal blue
  '#FDE047', // Bright yellow
];

export const CelebrationFireworksModal: React.FC<CelebrationFireworksModalProps> = ({
  isOpen,
  onClose,
  nomeGuerra = 'Guerreiro',
  dia,
  disciplina,
  meta,
  quote,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animId = 0;
    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnBurst = (cx: number, cy: number) => {
      const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      const secondary = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      const count = 46;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.8 + Math.random() * 4.8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.012,
          color: i % 3 === 0 ? secondary : color,
          size: 2 + Math.random() * 2.2,
        });
      }
    };

    // Initial celebratory volley
    spawnBurst(canvas.width * 0.25, canvas.height * 0.28);
    spawnBurst(canvas.width * 0.75, canvas.height * 0.25);
    spawnBurst(canvas.width * 0.5, canvas.height * 0.18);

    const burstTimer = window.setInterval(() => {
      spawnBurst(
        canvas.width * (0.15 + Math.random() * 0.7),
        canvas.height * (0.14 + Math.random() * 0.4)
      );
    }, 650);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.055; // gravity
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.clearInterval(burstTimer);
      window.removeEventListener('resize', resize);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(11, 12, 16, 0.72)' }}
      onClick={onClose}
    >
      {/* Fireworks Canvas Layer */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div
        className="relative z-10 w-full max-w-lg rounded-2xl border p-6 sm:p-7 text-center"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--primaria)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar parabéns"
          className="absolute right-4 top-4 rounded-lg border p-1.5 cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
            color: 'var(--texto-secundario)',
          }}
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border"
          style={{
            backgroundColor: 'var(--sucesso-bg)',
            borderColor: 'var(--sucesso)',
            color: 'var(--sucesso)',
          }}
        >
          <Award className="h-7 w-7" aria-hidden="true" />
        </div>

        <p
          className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
          style={{ color: 'var(--primaria)' }}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ciclo Concluído · {dia}</span>
        </p>

        <h2
          id="celebration-title"
          className="font-display mt-2 text-2xl font-extrabold"
          style={{ color: 'var(--marca)' }}
        >
          Parabéns, {nomeGuerra}!
        </h2>

        <p className="mt-1 text-sm font-bold" style={{ color: 'var(--sucesso)' }}>
          {disciplina}
        </p>
        <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
          Meta batida: {meta}
        </p>

        <div
          className="mt-4 rounded-xl border p-4 text-left space-y-2"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <p className="text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
            Isso é só o começo da sua trajetória rumo à Polícia Civil de Minas Gerais!
          </p>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
            “{quote}”
          </p>
        </div>

        {/* Lembrete para encerrar o ciclo nos horários e contabilizar na Sequência de Dias */}
        <div
          className="mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-left"
          style={{
            backgroundColor: 'var(--alerta-bg)',
            borderColor: 'var(--alerta)',
          }}
        >
          <Clock
            className="mt-0.5 h-4 w-4 shrink-0"
            style={{ color: 'var(--alerta)' }}
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
            <strong style={{ color: 'var(--alerta)' }}>Lembrete importante:</strong> Se você iniciou
            o cronômetro de estudo no painel principal, não se esqueça de clicar em{' '}
            <strong>Encerrar Estudo</strong> no bloco de data e horário para que suas horas sejam
            somadas e contabilizadas na sua <strong>Sequência de Dias (Streak)</strong>!
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl px-5 py-3 text-sm font-bold text-white cursor-pointer transition-opacity hover:opacity-95"
          style={{ backgroundColor: '#2563A8' }}
        >
          Continuar Rumo ao Distintivo
        </button>
      </div>
    </div>
  );
};
