import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message = error instanceof Error ? error.message : String(error || 'Erro inesperado.');
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('[Tutor Fox ErrorBoundary]:', error, info.componentStack);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleResetLocalCache = (): void => {
    try {
      const keysToClear: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('estudo_pcmg_')) {
          keysToClear.push(key);
        }
      }
      for (const k of keysToClear) {
        localStorage.removeItem(k);
      }
    } catch {
      // ignore storage access issues
    }
    window.location.href = '/';
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ backgroundColor: '#070B14', color: '#F8FAFC' }}
      >
        <div
          className="w-full max-w-md rounded-2xl border p-6 text-center shadow-2xl"
          style={{
            backgroundColor: '#0F172A',
            borderColor: '#334155',
          }}
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-lg font-extrabold text-white">
            Ops! Algo deu errado ao carregar a tela
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Detectamos uma falha inesperada na interface. Tente atualizar a página ou limpar o
            cache local de sessão para voltar à tela inicial.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-[11px] text-slate-400 break-words">
              {this.state.message.slice(0, 180)}
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: '#2563EB' }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Recarregar página
            </button>
            <button
              type="button"
              onClick={this.handleResetLocalCache}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-xs font-bold text-slate-200 cursor-pointer hover:bg-slate-800"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Limpar cache e voltar ao início
            </button>
          </div>
        </div>
      </div>
    );
  }
}
