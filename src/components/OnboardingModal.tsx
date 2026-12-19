import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { CAREERS_LIST } from '../data/careersConfig';
import { DEFAULT_TACTICAL_AVATAR, READY_MADE_AVATARS } from '../data/rpgJourney';
import { AuthUserRecord } from '../types/pcmg';

interface OnboardingModalProps {
  isOpen: boolean;
  user: AuthUserRecord;
  onComplete: (data: {
    displayName: string;
    avatarUrl: string;
    bio: string;
    cargoAlvo: string;
  }) => Promise<void>;
}

function resizeImageFileToDataUrl(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponível.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - side) / 2);
        const sy = Math.floor((img.height - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  user,
  onComplete,
}) => {
  const [avatarUrl, setAvatarUrl] = useState(
    user.avatarUrl || DEFAULT_TACTICAL_AVATAR
  );
  const [displayName, setDisplayName] = useState(
    user.displayName || user.fullName.split(/\s+/)[0] || ''
  );
  const [cargoAlvo, setCargoAlvo] = useState(
    user.cargoAlvo && CAREERS_LIST.some((c) => c.label === user.cargoAlvo)
      ? user.cargoAlvo
      : CAREERS_LIST[0].label
  );
  const [bio, setBio] = useState(user.bio || '');
  const [showAllAvatars, setShowAllAvatars] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 240);
      setAvatarUrl(dataUrl);
    } catch {
      setErrorMsg('Não foi possível carregar essa imagem. Tente JPG ou PNG.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    const cleanBio = bio.trim();
    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('Informe como você deseja aparecer no Ranking.');
      return;
    }
    if (!cleanBio) {
      setErrorMsg(
        'Conte brevemente o seu objetivo para inspirar você e a turma no Ranking.'
      );
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      await onComplete({
        displayName: cleanName.slice(0, 80),
        avatarUrl: avatarUrl || DEFAULT_TACTICAL_AVATAR,
        bio: cleanBio.slice(0, 280),
        cargoAlvo,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao salvar seu perfil.'
      );
    } finally {
      setSaving(false);
    }
  };

  const visibleAvatars = showAllAvatars
    ? READY_MADE_AVATARS
    : READY_MADE_AVATARS.slice(0, 12);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border-2 p-6 sm:p-7 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--primaria)',
        }}
      >
        <div className="text-center mb-5">
          <div
            className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--destaque-suave)',
              color: 'var(--primaria)',
            }}
          >
            <Shield className="h-6 w-6" aria-hidden="true" />
          </div>
          <p
            className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--primaria)' }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Acesso Aprovado · Tutor Fox</span>
          </p>
          <h2
            id="onboarding-title"
            className="font-display mt-1 text-2xl font-extrabold"
            style={{ color: 'var(--marca)' }}
          >
            Configure seu Perfil de Estudos
          </h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            Personalize sua identidade visual, escolha seu concurso-alvo e conte seu objetivo.
          </p>
        </div>

        {errorMsg && (
          <div
            className="mb-4 rounded-xl border p-3 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--erro-bg)',
              borderColor: 'var(--erro)',
              color: 'var(--erro)',
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div
            className="rounded-xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--bg-superficie)',
              borderColor: 'var(--borda)',
            }}
          >
            <p className="text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--marca)' }}>
              1. Escolha sua Foto de Perfil (Avatar)
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <img
                src={avatarUrl || DEFAULT_TACTICAL_AVATAR}
                alt="Preview do seu avatar"
                className="h-20 w-20 rounded-full border-2 object-cover shrink-0"
                style={{ borderColor: 'var(--primaria)' }}
              />

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: '#2563A8' }}
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Enviar Foto Própria</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAvatarUrl(DEFAULT_TACTICAL_AVATAR)}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-secundario)',
                  }}
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Padrão</span>
                </button>
              </div>
            </div>

            <div
              className="rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--borda)',
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold" style={{ color: 'var(--texto-secundario)' }}>
                  Avatares prontos do sistema
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllAvatars((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                  style={{ color: 'var(--primaria)' }}
                >
                  <span>{showAllAvatars ? 'Ver menos' : `Ver todos (${READY_MADE_AVATARS.length})`}</span>
                  {showAllAvatars ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </button>
              </div>

              <div className="grid grid-cols-6 gap-2 max-h-44 overflow-y-auto py-1">
                {visibleAvatars.map((item) => {
                  const selected = avatarUrl === item.url;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAvatarUrl(item.url)}
                      className="relative mx-auto h-11 w-11 rounded-full border-2 cursor-pointer transition-transform hover:scale-105"
                      style={{
                        borderColor: selected ? 'var(--primaria)' : 'var(--borda)',
                      }}
                    >
                      <img
                        src={item.url}
                        alt={item.label}
                        className="h-full w-full rounded-full object-cover"
                      />
                      {selected && (
                        <span
                          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: 'var(--primaria)' }}
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="onboard-display-name"
                className="mb-1 block text-xs font-extrabold uppercase tracking-wide"
                style={{ color: 'var(--marca)' }}
              >
                2. Nome de Exibição
              </label>
              <input
                id="onboard-display-name"
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder='Ex: "Carlos MG", "Gabi Silva"'
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="onboard-cargo"
                className="mb-1 block text-xs font-extrabold uppercase tracking-wide"
                style={{ color: 'var(--marca)' }}
              >
                3. Carreira Alvo
              </label>
              <select
                id="onboard-cargo"
                value={cargoAlvo}
                onChange={(e) => setCargoAlvo(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 text-xs font-bold outline-none"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              >
                {CAREERS_LIST.map((c) => (
                  <option key={c.id} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="onboard-bio"
                className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide"
                style={{ color: 'var(--marca)' }}
              >
                <Target className="h-3.5 w-3.5" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
                <span>4. Seu Objetivo na Aprovação</span>
              </label>
              <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                {bio.length}/280
              </span>
            </div>
            <p className="mb-1.5 text-xs" style={{ color: 'var(--texto-secundario)' }}>
              Por que você está estudando para este concurso?
            </p>
            <textarea
              id="onboard-bio"
              required
              rows={3}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder='Ex: "Pelos meus pais e pela estabilidade"'
              className="w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl px-5 py-3 text-sm font-extrabold text-white cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: '#0B2545' }}
          >
            {saving ? 'Salvando Identidade Tática...' : 'Concluir Perfil e Entrar na Plataforma'}
          </button>
        </form>
      </div>
    </div>
  );
};
