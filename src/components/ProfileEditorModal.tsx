import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  RotateCcw,
  Settings,
  Shield,
  User,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { CAREERS_LIST, getCareerConfig } from '../data/careersConfig';
import {
  computeJourneyProgress,
  computeWeeklySkillBadge,
  DEFAULT_TACTICAL_AVATAR,
  READY_MADE_AVATARS,
  RPG_JOURNEY_LEVELS,
} from '../data/rpgJourney';
import {
  CareerId,
  CareerProfileConfig,
  MateriaSubject,
  QuestionItem,
  ReferenceSourceItem,
  UserProfile,
  UserStats,
  WeeklySkillProgress,
} from '../types/pcmg';
import { LASER_COLOR_OPTIONS, LaserColorId } from './LaserPenOverlay';
import { ReferenceSourcesPanel } from './ReferenceSourcesPanel';

export type SettingsModalTab = 'profile' | 'career' | 'sources';

interface ProfileEditorModalProps {
  isOpen: boolean;
  initialTab?: SettingsModalTab;
  onClose: () => void;
  profile: UserProfile;
  onSaveProfile: (next: UserProfile) => void;
  activeCareerId: CareerId;
  activeCareerConfig: CareerProfileConfig;
  soundEnabled: boolean;
  onToggleSound: () => void;
  stats: UserStats;
  weeklySkillProgress: WeeklySkillProgress;
  materiasCatalog: MateriaSubject[];
  referenceSources: ReferenceSourceItem[];
  onAddOrUpdateSource: (source: ReferenceSourceItem, extractedQuestions?: QuestionItem[]) => void;
  onToggleSourceActive: (id: string) => void;
  onDeleteSource: (id: string) => void;
  laserColor: LaserColorId;
  onChangeLaserColor: (color: LaserColorId) => void;
}

function resizeImageFileToDataUrl(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido.'));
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
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ProfileEditorModal: React.FC<ProfileEditorModalProps> = ({
  isOpen,
  initialTab = 'profile',
  onClose,
  profile,
  onSaveProfile,
  activeCareerId,
  activeCareerConfig,
  soundEnabled,
  onToggleSound,
  stats,
  weeklySkillProgress,
  materiasCatalog,
  referenceSources,
  onAddOrUpdateSource,
  onToggleSourceActive,
  onDeleteSource,
  laserColor,
  onChangeLaserColor,
}) => {
  const [modalTab, setModalTab] = useState<SettingsModalTab>(initialTab);
  const [nomeGuerra, setNomeGuerra] = useState(profile.nomeGuerra);
  const [selectedCareerId, setSelectedCareerId] = useState<CareerId>(activeCareerId);
  const [horasPorDia, setHorasPorDia] = useState(profile.horasPorDia);
  const [turnoHorario, setTurnoHorario] = useState(profile.turnoHorario || '07:00');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || DEFAULT_TACTICAL_AVATAR);
  const [bio, setBio] = useState(profile.bio || '');
  const [showAllAvatars, setShowAllAvatars] = useState(false);
  const [showAllLevels, setShowAllLevels] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setModalTab(initialTab);
      setNomeGuerra(profile.nomeGuerra);
      setSelectedCareerId(activeCareerId);
      setHorasPorDia(profile.horasPorDia);
      setTurnoHorario(profile.turnoHorario || '07:00');
      setAvatarUrl(profile.avatarUrl || DEFAULT_TACTICAL_AVATAR);
      setBio(profile.bio || '');
      setUploadError(null);
    }
  }, [isOpen, initialTab, profile, activeCareerId]);

  const journey = useMemo(() => computeJourneyProgress(stats), [stats]);
  const weeklyBadge = useMemo(
    () => computeWeeklySkillBadge(weeklySkillProgress),
    [weeklySkillProgress]
  );

  if (!isOpen) return null;

  const selectedCareerPreview = getCareerConfig(selectedCareerId);
  const earnedBadge = weeklyBadge.earnedBranch;
  const visibleAvatars = showAllAvatars
    ? READY_MADE_AVATARS
    : READY_MADE_AVATARS.slice(0, 12);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 240);
      setAvatarUrl(dataUrl);
    } catch {
      setUploadError('Não foi possível carregar essa imagem. Tente JPG ou PNG.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nomeGuerra.trim() || 'Guerreiro';
    const nextCfg = getCareerConfig(selectedCareerId);
    onSaveProfile({
      nomeGuerra: cleanName,
      cargoAlvo: nextCfg.label,
      horasPorDia: Math.max(1, Math.min(12, Number(horasPorDia) || 3)),
      turnoHorario,
      onboardingDone: true,
      avatarUrl: avatarUrl || DEFAULT_TACTICAL_AVATAR,
      bio: bio.slice(0, 280),
    });
    onClose();
  };

  const activeSourcesCount = referenceSources.filter((s) => s.active !== false).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--borda)',
          boxShadow: 'var(--sombra-card)',
        }}
      >
        {/* Modal Header */}
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-4"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
            <div>
              <h2
                id="profile-modal-title"
                className="font-display text-lg font-extrabold tracking-tight"
                style={{ color: 'var(--marca)' }}
              >
                Configurações · Tutor Fox
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                Carreira ativa: <strong style={{ color: 'var(--texto-principal)' }}>{activeCareerConfig.label}</strong> ({activeCareerConfig.banca})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1.5 cursor-pointer transition-colors hover:opacity-80"
            style={{ color: 'var(--texto-secundario)', backgroundColor: 'var(--bg-card)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs inside Settings */}
        <div
          className="flex flex-wrap items-center gap-2 border-b px-5 py-2.5"
          style={{ borderColor: 'var(--borda)' }}
        >
          <button
            type="button"
            onClick={() => setModalTab('profile')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: modalTab === 'profile' ? 'var(--destaque-suave)' : 'transparent',
              color: modalTab === 'profile' ? 'var(--marca)' : 'var(--texto-secundario)',
            }}
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Perfil & Jornada</span>
          </button>

          <button
            type="button"
            onClick={() => setModalTab('career')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: modalTab === 'career' ? 'var(--destaque-suave)' : 'transparent',
              color: modalTab === 'career' ? 'var(--marca)' : 'var(--texto-secundario)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cargo & Edital</span>
          </button>

          <button
            type="button"
            onClick={() => setModalTab('sources')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: modalTab === 'sources' ? 'var(--destaque-suave)' : 'transparent',
              color: modalTab === 'sources' ? 'var(--marca)' : 'var(--texto-secundario)',
            }}
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fontes & Referências ({activeSourcesCount})</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {modalTab === 'sources' ? (
            <div className="space-y-4">
              <ReferenceSourcesPanel
                careerConfig={activeCareerConfig}
                materiasCatalog={materiasCatalog}
                referenceSources={referenceSources}
                nomeGuerra={nomeGuerra || profile.nomeGuerra}
                onAddOrUpdateSource={onAddOrUpdateSource}
                onToggleSourceActive={onToggleSourceActive}
                onDeleteSource={onDeleteSource}
              />
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg px-5 py-2 text-sm font-bold text-white cursor-pointer"
                  style={{ backgroundColor: '#0B2545' }}
                >
                  Concluir
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {modalTab === 'career' ? (
                <div className="space-y-4">
                  <div
                    className="rounded-xl border p-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <div>
                      <h3 className="font-display text-sm font-extrabold" style={{ color: 'var(--marca)' }}>
                        Selecione o Cargo & Edital Alvo
                      </h3>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                        Alterar a carreira adapta automaticamente todas as matérias, pesos de prova,
                        questões, simulados, cronograma inteligente e guias do Tutor Fox.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {CAREERS_LIST.map((career) => {
                        const isSelected = selectedCareerId === career.id;
                        return (
                          <button
                            key={career.id}
                            type="button"
                            onClick={() => setSelectedCareerId(career.id)}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors cursor-pointer"
                            style={{
                              backgroundColor: isSelected ? 'var(--destaque-suave)' : 'var(--bg-card)',
                              borderColor: isSelected ? 'var(--primaria)' : 'var(--borda)',
                            }}
                          >
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-extrabold" style={{ color: 'var(--marca)' }}>
                                  {career.label}
                                </span>
                                <span
                                  className="rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white"
                                  style={{ backgroundColor: '#15457F' }}
                                >
                                  Banca: {career.banca}
                                </span>
                              </div>
                              <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                                {career.description}
                              </p>
                            </div>
                            <span
                              className="font-mono-tabular shrink-0 rounded-lg border px-2.5 py-1 text-xs font-extrabold"
                              style={{
                                backgroundColor: 'var(--bg-superficie)',
                                borderColor: 'var(--borda)',
                                color: 'var(--primaria)',
                              }}
                            >
                              {career.totalQuestions}q · {career.disciplines.length} matérias
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Preview weights of selected career */}
                  <div
                    className="rounded-xl border p-4 space-y-2.5"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <p className="text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--marca)' }}>
                      Organização por Importância e Peso — {selectedCareerPreview.label}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedCareerPreview.disciplines.map((d) => (
                        <div
                          key={d.discipline}
                          className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--borda)',
                          }}
                        >
                          <span className="font-bold truncate pr-2" style={{ color: 'var(--texto-principal)' }}>
                            {d.discipline}
                          </span>
                          <span className="font-mono-tabular shrink-0 font-extrabold" style={{ color: 'var(--primaria)' }}>
                            {d.questoesProva}q{d.peso && d.peso > 1 ? ` · Peso ${d.peso}` : ''} · {d.priority}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Bloco 1: Foto do Perfil + Upload + Avatares */}
                  <div
                    className="rounded-xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="relative mx-auto sm:mx-0 shrink-0">
                        <img
                          src={avatarUrl || DEFAULT_TACTICAL_AVATAR}
                          alt={`Foto de perfil de ${nomeGuerra || 'Guerreiro'}`}
                          className="h-20 w-20 rounded-full border-2 object-cover"
                          style={{ borderColor: 'var(--primaria)', backgroundColor: 'var(--bg-card)' }}
                        />
                      </div>

                      <div className="flex-1 text-center sm:text-left space-y-2">
                        <div>
                          <p className="text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
                            Foto de Perfil
                          </p>
                          <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                            Anexe uma foto do seu dispositivo ou escolha um avatar pronto abaixo.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                            style={{ backgroundColor: '#2563A8' }}
                          >
                            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Anexar Foto</span>
                          </button>

                          {avatarUrl !== DEFAULT_TACTICAL_AVATAR && (
                            <button
                              type="button"
                              onClick={() => setAvatarUrl(DEFAULT_TACTICAL_AVATAR)}
                              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                borderColor: 'var(--borda)',
                                color: 'var(--texto-secundario)',
                              }}
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              <span>Avatar Padrão</span>
                            </button>
                          )}
                        </div>

                        {uploadError && (
                          <p className="text-xs font-semibold" style={{ color: 'var(--erro)' }}>
                            {uploadError}
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className="mt-4 rounded-xl border p-3.5"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--borda)',
                      }}
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color: 'var(--texto-principal)' }}>
                          Ou escolha um avatar pronto
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAllAvatars((v) => !v)}
                          className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
                          style={{ color: 'var(--primaria)' }}
                        >
                          <span>{showAllAvatars ? 'Mostrar menos' : `Mostrar todos (${READY_MADE_AVATARS.length})`}</span>
                          {showAllAvatars ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-6 gap-2.5 max-h-48 overflow-y-auto pr-1 py-1">
                        {visibleAvatars.map((item) => {
                          const selected = avatarUrl === item.url;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setAvatarUrl(item.url)}
                              aria-label={`Selecionar ${item.label}`}
                              aria-pressed={selected}
                              className="relative mx-auto flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 cursor-pointer"
                              style={{
                                borderColor: selected ? 'var(--primaria)' : 'var(--borda)',
                              }}
                            >
                              <img
                                src={item.url}
                                alt={item.label}
                                loading="lazy"
                                className="h-full w-full rounded-full object-cover"
                              />
                              {selected && (
                                <span
                                  className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-white"
                                  style={{ backgroundColor: 'var(--primaria)' }}
                                >
                                  <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Bloco 2: Campos Operacionais */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="modal-nome-guerra"
                        className="mb-1 block text-xs font-semibold"
                        style={{ color: 'var(--texto-secundario)' }}
                      >
                        Nome de Guerra (como o Tutor Fox vai te chamar)
                      </label>
                      <input
                        id="modal-nome-guerra"
                        type="text"
                        value={nomeGuerra}
                        onChange={(e) => setNomeGuerra(e.target.value)}
                        placeholder="Ex: Silva, Cavaleiro, Aguiar"
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-superficie)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="modal-cargo"
                        className="mb-1 block text-xs font-semibold"
                        style={{ color: 'var(--texto-secundario)' }}
                      >
                        Cargo & Edital Alvo
                      </label>
                      <select
                        id="modal-cargo"
                        value={selectedCareerId}
                        onChange={(e) => setSelectedCareerId(e.target.value as CareerId)}
                        className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-superficie)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      >
                        {CAREERS_LIST.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="modal-horas"
                        className="mb-1 block text-xs font-semibold"
                        style={{ color: 'var(--texto-secundario)' }}
                      >
                        Horas livres / dia
                      </label>
                      <input
                        id="modal-horas"
                        type="number"
                        min={1}
                        max={12}
                        value={horasPorDia}
                        onChange={(e) => setHorasPorDia(Number(e.target.value))}
                        className="font-mono-tabular w-full rounded-lg border px-3 py-2 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-superficie)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="modal-turno"
                        className="mb-1 block text-xs font-semibold"
                        style={{ color: 'var(--texto-secundario)' }}
                      >
                        Início do turno
                      </label>
                      <input
                        id="modal-turno"
                        type="time"
                        value={turnoHorario}
                        onChange={(e) => setTurnoHorario(e.target.value)}
                        className="font-mono-tabular w-full rounded-lg border px-3 py-2 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--bg-superficie)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Alerta Sonoro */}
                  <div
                    className="flex items-center justify-between rounded-lg border px-3 py-2.5"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <span className="text-xs font-medium" style={{ color: 'var(--texto-principal)' }}>
                      Alerta sonoro nos erros e acertos
                    </span>
                    <button
                      type="button"
                      onClick={onToggleSound}
                      className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: soundEnabled ? 'var(--destaque-suave)' : 'var(--bg-card)',
                        color: 'var(--marca)',
                      }}
                    >
                      {soundEnabled ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5" /> Ativo
                        </>
                      ) : (
                        <>
                          <VolumeX className="h-3.5 w-3.5" /> Mudo
                        </>
                      )}
                    </button>
                  </div>

                  {/* Biografia / Meta Pessoal */}
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <label
                        htmlFor="modal-bio"
                        className="font-semibold"
                        style={{ color: 'var(--primaria)' }}
                      >
                        Biografia / Meta de Aprovação
                      </label>
                      <span className="font-mono-tabular" style={{ color: 'var(--texto-secundario)' }}>
                        {bio.length}/280
                      </span>
                    </div>
                    <textarea
                      id="modal-bio"
                      rows={2}
                      maxLength={280}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Escreva sua meta ou motivação para conquistar a aprovação..."
                      className="w-full resize-none rounded-lg border px-3 py-2 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-superficie)',
                        borderColor: 'var(--borda)',
                        color: 'var(--texto-principal)',
                      }}
                    />
                  </div>

                  {/* Progresso na Jornada */}
                  <div
                    className="rounded-xl border p-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'color-mix(in srgb, var(--primaria) 30%, var(--borda))',
                    }}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3.5">
                      <div
                        className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                        }}
                      >
                        {earnedBadge ? (
                          <img
                            src={earnedBadge.branch.badgeImage}
                            alt={earnedBadge.branch.badgeTitle}
                            className="h-12 w-12 object-contain"
                          />
                        ) : (
                          <Shield className="h-7 w-7" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: 'var(--primaria)' }}>
                            Progresso na Jornada · {journey.currentLevel.diasLiquidos}
                          </span>
                          <span
                            className="font-mono-tabular text-xs font-extrabold"
                            style={{ color: 'var(--primaria)' }}
                          >
                            {journey.totalXp} XP acumulados
                          </span>
                        </div>

                        <h3
                          className="font-display mt-0.5 text-base font-extrabold tracking-tight uppercase"
                          style={{ color: 'var(--texto-principal)' }}
                        >
                          NÍVEL {journey.currentLevel.level} · {journey.currentLevel.classe}
                        </h3>

                        <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
                          <strong style={{ color: 'var(--texto-principal)' }}>
                            {journey.currentLevel.foco}:
                          </strong>{' '}
                          {journey.currentLevel.descricao}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div
                        className="h-2.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: 'var(--bg-card)' }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(4, journey.percentInLevel)}%`,
                            backgroundColor: 'var(--primaria)',
                          }}
                        />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono-tabular" style={{ color: 'var(--texto-secundario)' }}>
                          {journey.xpInLevel}/{journey.xpNeededForLevel} XP ({journey.percentInLevel}%)
                        </span>
                        <span className="font-mono-tabular font-semibold" style={{ color: 'var(--texto-secundario)' }}>
                          {journey.nextLevel
                            ? `Faltam ${journey.xpToNext} XP para Nível ${journey.nextLevel.level}`
                            : 'Nível Máximo Alcançado!'}
                        </span>
                      </div>
                    </div>

                    <div className="border-t pt-2.5" style={{ borderColor: 'var(--borda)' }}>
                      <button
                        type="button"
                        onClick={() => setShowAllLevels((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                        style={{ color: 'var(--primaria)' }}
                      >
                        <span>
                          {showAllLevels
                            ? 'Ocultar tabela dos 10 Níveis'
                            : 'Ver Metodologia Completa: 10 Níveis (78 Dias)'}
                        </span>
                        {showAllLevels ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>

                      {showAllLevels && (
                        <div className="mt-3 max-h-48 overflow-y-auto rounded-lg border" style={{ borderColor: 'var(--borda)', backgroundColor: 'var(--bg-card)' }}>
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b" style={{ borderColor: 'var(--borda)', color: 'var(--texto-secundario)' }}>
                                <th className="px-2.5 py-2 font-bold">Nível</th>
                                <th className="px-2.5 py-2 font-bold">Classe</th>
                                <th className="px-2.5 py-2 font-bold whitespace-nowrap">Dias</th>
                                <th className="px-2.5 py-2 font-bold">Fase</th>
                              </tr>
                            </thead>
                            <tbody>
                              {RPG_JOURNEY_LEVELS.map((lvl) => {
                                const isCurrent = lvl.level === journey.currentLevel.level;
                                return (
                                  <tr
                                    key={lvl.level}
                                    className="border-b last:border-b-0"
                                    style={{
                                      borderColor: 'var(--borda)',
                                      backgroundColor: isCurrent ? 'var(--destaque-suave)' : 'transparent',
                                    }}
                                  >
                                    <td className="font-mono-tabular px-2.5 py-2 font-bold">{lvl.level}</td>
                                    <td className="px-2.5 py-2 font-bold" style={{ color: 'var(--marca)' }}>{lvl.classe}</td>
                                    <td className="font-mono-tabular px-2.5 py-2 whitespace-nowrap">{lvl.diasLiquidos}</td>
                                    <td className="px-2.5 py-2">{lvl.foco}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Distintivo Semanal */}
                  {earnedBadge && (
                    <div
                      className="rounded-xl border-2 p-4"
                      style={{
                        backgroundColor: earnedBadge.branch.softBg,
                        borderColor: earnedBadge.branch.accentColor,
                      }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Award className="h-4 w-4" style={{ color: earnedBadge.branch.accentColor }} aria-hidden="true" />
                        <span className="text-xs font-extrabold uppercase tracking-wide" style={{ color: earnedBadge.branch.accentColor }}>
                          Distintivo Semanal Conquistado: {earnedBadge.branch.badgeTitle}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                        {earnedBadge.branch.description} ({earnedBadge.weeklyCorrect} acertos nesta semana)
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* Cor da Caneta Laser — disponível tanto em Perfil & Jornada quanto em Cargo & Edital */}
              <div
                className="rounded-xl border px-4 py-3 space-y-2.5"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: 'var(--texto-principal)' }}
                  >
                    <Wand2 className="h-3.5 w-3.5" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
                    <span>Cor da Caneta Laser</span>
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                    Traço temporário com fade-out em 5s
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {LASER_COLOR_OPTIONS.map((opt) => {
                    const selected = laserColor === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeLaserColor(opt.id)}
                        aria-pressed={selected}
                        className="inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
                        style={{
                          backgroundColor: selected ? 'var(--destaque-suave)' : 'var(--bg-card)',
                          borderColor: selected ? opt.stroke : 'var(--borda)',
                          color: 'var(--texto-principal)',
                          boxShadow: selected ? `0 0 0 1px ${opt.stroke}` : 'none',
                        }}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/70 shrink-0"
                          style={{
                            backgroundColor: opt.stroke,
                            boxShadow: `0 0 8px ${opt.glow}`,
                          }}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                        {selected && (
                          <Check className="h-3 w-3 shrink-0" style={{ color: opt.stroke }} aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border px-4 py-2 text-sm font-medium cursor-pointer"
                  style={{
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-secundario)',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg px-5 py-2 text-sm font-bold text-white cursor-pointer transition-opacity hover:opacity-95"
                  style={{
                    backgroundColor: '#0B2545',
                  }}
                >
                  Salvar Configurações
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
