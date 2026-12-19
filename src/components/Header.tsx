import React, { useEffect, useState } from 'react';
import { LogOut, Moon, Settings, ShieldCheck, Sun, Wand2 } from 'lucide-react';
import { DEFAULT_TACTICAL_AVATAR } from '../data/rpgJourney';
import { AppTab, CareerProfileConfig, ThemeMode, UserProfile } from '../types/pcmg';
import { getLaserColorConfig, LaserColorId } from './LaserPenOverlay';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile: UserProfile;
  activeCareerConfig: CareerProfileConfig;
  onOpenProfile: (tab?: 'profile' | 'career' | 'sources') => void;
  simuladoLocked: boolean;
  isAdmin?: boolean;
  pendingApprovalsCount?: number;
  onOpenAdminPanel?: () => void;
  onLogout?: () => void;
  laserEnabled?: boolean;
  laserColor?: LaserColorId;
  onToggleLaser?: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'overview', label: 'Visão Geral' },
  { id: 'fox', label: 'Tutor Fox' },
  { id: 'bank', label: 'Questões' },
  { id: 'simulados', label: 'Simulados' },
  { id: 'agenda', label: 'Agenda & Erros' },
  { id: 'materias', label: 'Matérias' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  profile,
  activeCareerConfig,
  onOpenProfile,
  simuladoLocked,
  isAdmin = false,
  pendingApprovalsCount = 0,
  onOpenAdminPanel,
  onLogout,
  laserEnabled = false,
  laserColor = 'vermelho',
  onToggleLaser,
}) => {
  const activeLaserColor = getLaserColorConfig(laserColor);
  const [imgFailed, setImgFailed] = useState(false);
  const avatarSrc = profile.avatarUrl || DEFAULT_TACTICAL_AVATAR;

  useEffect(() => {
    setImgFailed(false);
  }, [avatarSrc]);

  const initials = (profile.nomeGuerra || 'G')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-card) 92%, transparent)',
        borderColor: 'var(--borda)',
      }}
    >
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ outlineColor: 'var(--primaria)' }}
        >
          <span
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border bg-white p-0.5 shrink-0"
            style={{
              borderColor: 'var(--borda)',
            }}
          >
            <img
              src="/assets/aistudio/Captura_de_tela_2026-12-02_092217_c016fbe3.png"
              alt="Logo Tutor Fox"
              className="h-full w-full object-contain"
            />
          </span>
          <span
            className="font-display text-lg font-extrabold tracking-tight whitespace-nowrap"
            style={{ color: 'var(--marca)' }}
          >
            Tutor Fox
          </span>
        </button>

        {/* Zone 2: Single-line Navigation Links */}
        <nav
          aria-label="Navegação Principal"
          className="hidden lg:flex items-center gap-5 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const isLockedFox = simuladoLocked && item.id === 'fox';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className="relative py-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  color: isActive ? 'var(--marca)' : 'var(--texto-secundario)',
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                {item.label}
                {isLockedFox ? ' (Bloqueado)' : ''}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[13px] h-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--primaria)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Laser Toggle + Settings + Theme Toggle + Avatar + Admin + Logout */}
        <div className="flex items-center gap-2 shrink-0">
          {onToggleLaser && (
            <button
              type="button"
              onClick={onToggleLaser}
              aria-pressed={laserEnabled}
              aria-label={
                laserEnabled
                  ? `Desativar Caneta Laser (${activeLaserColor.label})`
                  : `Ativar Caneta Laser (${activeLaserColor.label})`
              }
              title={
                laserEnabled
                  ? `Caneta Laser ATIVA (${activeLaserColor.label}) — Clique ou pressione Esc para desligar`
                  : `Ativar Caneta Laser (${activeLaserColor.label}) — Traço brilhante temporário (5s)`
              }
              className="relative flex h-9 items-center justify-center gap-1.5 rounded-full border px-2.5 transition-transform hover:scale-105 cursor-pointer shrink-0"
              style={{
                backgroundColor: laserEnabled
                  ? activeLaserColor.stroke
                  : 'var(--bg-superficie)',
                borderColor: laserEnabled
                  ? activeLaserColor.stroke
                  : 'var(--borda)',
                color: laserEnabled ? '#FFFFFF' : 'var(--marca)',
                boxShadow: laserEnabled
                  ? `0 0 12px ${activeLaserColor.glow}`
                  : 'none',
              }}
            >
              <Wand2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline text-[11px] font-bold">Laser</span>
              {!laserEnabled && (
                <span
                  className="absolute right-1 top-1 h-2 w-2 rounded-full border border-white/70"
                  style={{ backgroundColor: activeLaserColor.stroke }}
                  aria-hidden="true"
                />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenProfile('career')}
            aria-label="Configurações: Cargo, Edital e Fontes"
            title="Configurações: Cargo & Edital e Fontes & Referências"
            className="flex h-9 w-9 items-center justify-center rounded-full border transition-transform hover:scale-105 cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--bg-superficie)',
              borderColor: 'var(--borda)',
              color: 'var(--marca)',
            }}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Ativar Tema Escuro' : 'Ativar Tema Claro'}
            title={theme === 'light' ? 'Ativar Tema Escuro' : 'Ativar Tema Claro'}
            className="flex h-9 w-9 items-center justify-center rounded-full border transition-transform hover:scale-105 cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--bg-superficie)',
              borderColor: 'var(--borda)',
              color: 'var(--marca)',
            }}
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenProfile('profile')}
            aria-label={`Perfil de ${profile.nomeGuerra}`}
            title={`Perfil tático: ${profile.nomeGuerra} (${activeCareerConfig.label}) — Clique para editar`}
            className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 transition-transform hover:scale-105 cursor-pointer shrink-0"
            style={{
              borderColor: 'var(--primaria)',
              backgroundColor: 'var(--destaque-suave)',
              color: 'var(--marca)',
            }}
          >
            {!imgFailed ? (
              <img
                src={avatarSrc}
                alt={`Avatar de ${profile.nomeGuerra}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <span className="font-display text-xs font-extrabold">{initials}</span>
            )}
          </button>

          {isAdmin && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              title="Área do Administrador: Aprovar cadastros e editar usuários/senhas"
              className="relative inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-extrabold cursor-pointer transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
              style={{
                backgroundColor: '#0B2545',
                borderColor: '#D4AF37',
                color: '#FBBF24',
              }}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Área do Admin</span>
              {pendingApprovalsCount > 0 && (
                <span
                  className="font-mono-tabular inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: '#DC2626' }}
                >
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Sair da conta"
              aria-label="Sair da conta"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold cursor-pointer transition-colors hover:opacity-85 shrink-0"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-secundario)',
              }}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Sair</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div
        className="flex lg:hidden flex-col gap-2 px-4 pb-2.5 pt-2 border-t"
        style={{ borderColor: 'var(--borda)' }}
      >
        <nav
          aria-label="Navegação Mobile"
          className="flex items-center gap-3 overflow-x-auto text-xs font-semibold"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                style={{
                  backgroundColor: isActive ? 'var(--destaque-suave)' : 'transparent',
                  color: isActive ? 'var(--marca)' : 'var(--texto-secundario)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
