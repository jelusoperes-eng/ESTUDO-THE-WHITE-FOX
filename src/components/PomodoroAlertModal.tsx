import React, { useEffect } from 'react';
import { AlarmClock, BellRing, Coffee, Play, RotateCcw, X } from 'lucide-react';
import { PomodoroCompletionAlert } from '../types/pcmg';
import { playPomodoroAlarmSound } from '../utils/sound';

interface PomodoroAlertModalProps {
  alert: PomodoroCompletionAlert | null;
  soundEnabled: boolean;
  onStartBreak: () => void;
  onRestartFocus: () => void;
  onDismiss: () => void;
}

export const PomodoroAlertModal: React.FC<PomodoroAlertModalProps> = ({
  alert,
  soundEnabled,
  onStartBreak,
  onRestartFocus,
  onDismiss,
}) => {
  useEffect(() => {
    if (!alert) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alert, onDismiss]);

  // Repeat alarm sound every 2.8s while the blinking pop-up stays open
  useEffect(() => {
    if (!alert || !soundEnabled) return;
    const interval = window.setInterval(() => {
      playPomodoroAlarmSound(true);
    }, 2800);
    return () => window.clearInterval(interval);
  }, [alert, soundEnabled]);

  if (!alert) return null;

  const isLongBreak = alert.nextPhase === 'long_break';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="pomodoro-alert-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(11, 12, 16, 0.76)' }}
      onClick={onDismiss}
    >
      <div
        className="pomodoro-blink-card relative w-full max-w-md rounded-2xl border-2 p-6 sm:p-7 text-center"
        style={{
          backgroundColor: 'var(--bg-card)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar alerta do Pomodoro"
          className="absolute right-4 top-4 rounded-lg border p-1.5 cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
            color: 'var(--texto-secundario)',
          }}
        >
          <X className="h-4 w-4" />
        </button>

        {/* Piscando: Badge de Tempo Esgotado */}
        <div className="flex justify-center">
          <span className="pomodoro-blink-badge inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
            <BellRing className="h-3.5 w-3.5 animate-bounce" aria-hidden="true" />
            <span>Tempo Acabado · Alarme Pomodoro</span>
          </span>
        </div>

        {/* Ícone Pulsante */}
        <div
          className="mx-auto mt-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 animate-pulse"
          style={{
            backgroundColor: 'var(--alerta-bg)',
            borderColor: 'var(--alerta)',
            color: 'var(--alerta)',
          }}
        >
          <AlarmClock className="h-8 w-8" aria-hidden="true" />
        </div>

        <h2
          id="pomodoro-alert-title"
          className="font-display mt-4 text-2xl font-extrabold tracking-tight"
          style={{ color: 'var(--marca)' }}
        >
          O Tempo Acabou!
        </h2>

        <p className="mt-1.5 text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
          Bloco de 25 minutos de foco total concluído ({alert.blockNumber}/4)
        </p>

        <div
          className="mt-4 rounded-xl border p-4 text-left space-y-2"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--sucesso)' }}>
            <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isLongBreak
                ? `4 Blocos Concluídos! Pausa Longa de ${alert.nextDurationMinutes} minutos`
                : `Próxima Etapa: Pausa Curta de ${alert.nextDurationMinutes} minutos`}
            </span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
            {isLongBreak
              ? 'Excelente ritmo operacional! Você completou 4 blocos seguidos de 25 minutos. Faça sua pausa longa para consolidar a memória antes do próximo ciclo.'
              : 'Ótima bateria de estudo! Levante, hidrate-se e descanse os olhos por 5 minutos antes do próximo bloco de foco.'}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onStartBreak}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white cursor-pointer transition-opacity hover:opacity-95"
            style={{ backgroundColor: '#15803D' }}
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>
              Iniciar {isLongBreak ? 'Pausa Longa' : 'Pausa Curta'} ({alert.nextDurationMinutes} min)
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestartFocus}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Novo Foco 25m</span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className="rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-secundario)',
              }}
            >
              Fechar Alerta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
