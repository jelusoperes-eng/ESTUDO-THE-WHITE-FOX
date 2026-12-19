import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  KeyRound,
  Mail,
  Pencil,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { CAREERS_LIST } from '../data/careersConfig';
import { DEFAULT_TACTICAL_AVATAR } from '../data/rpgJourney';
import { AccountStatus, AuthUserRecord, EmailDispatchLog } from '../types/pcmg';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: AuthUserRecord[];
  emailLogs: EmailDispatchLog[];
  onApprove: (user: AuthUserRecord) => Promise<EmailDispatchLog | undefined>;
  onReject: (user: AuthUserRecord) => Promise<void>;
  onUpdateUser: (payload: {
    uid: string;
    fullName: string;
    displayName: string;
    email: string;
    cargoAlvo: string;
    bio: string;
    status: AccountStatus;
    newPassword?: string;
  }) => Promise<AuthUserRecord>;
  onRefresh: () => Promise<void>;
}

const CARGOS_DISPONIVEIS = CAREERS_LIST.map((c) => c.label);

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  users,
  emailLogs,
  onApprove,
  onReject,
  onUpdateUser,
  onRefresh,
}) => {
  const [activeTab, setActiveTab] = useState<'pending' | 'users' | 'emails'>('pending');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editingUser, setEditingUser] = useState<AuthUserRecord | null>(null);

  // Edit form state
  const [editFullName, setEditFullName] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCargo, setEditCargo] = useState(CARGOS_DISPONIVEIS[0]);
  const [editBio, setEditBio] = useState('');
  const [editStatus, setEditStatus] = useState<AccountStatus>('approved');
  const [editPassword, setEditPassword] = useState('');

  if (!isOpen) return null;

  const pendingUsers = users.filter((u) => u.status === 'pending');

  const startEditing = (u: AuthUserRecord) => {
    setEditingUser(u);
    setEditFullName(u.fullName);
    setEditDisplayName(u.displayName);
    setEditEmail(u.email);
    setEditCargo(u.cargoAlvo || CARGOS_DISPONIVEIS[0]);
    setEditBio(u.bio || '');
    setEditStatus(u.status);
    setEditPassword('');
    setBannerMsg(null);
  };

  const handleApproveClick = async (u: AuthUserRecord) => {
    setBusyUid(u.uid);
    setBannerMsg(null);
    try {
      const mail = await onApprove(u);
      setBannerMsg({
        type: 'ok',
        text:
          mail?.deliveryMode === 'resend'
            ? `Acesso aprovado para ${u.fullName} e e-mail automático enviado para ${u.email}!`
            : `Acesso aprovado para ${u.fullName}! E-mail de liberação registrado na Caixa de Saída para ${u.email}.`,
      });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao aprovar solicitação.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleRejectClick = async (u: AuthUserRecord) => {
    setBusyUid(u.uid);
    setBannerMsg(null);
    try {
      await onReject(u);
      setBannerMsg({
        type: 'ok',
        text: `Solicitação de ${u.fullName} marcada como recusada.`,
      });
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao recusar solicitação.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  const handleSaveManualEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setBusyUid(editingUser.uid);
    setBannerMsg(null);
    try {
      await onUpdateUser({
        uid: editingUser.uid,
        fullName: editFullName,
        displayName: editDisplayName,
        email: editEmail,
        cargoAlvo: editCargo,
        bio: editBio,
        status: editStatus,
        newPassword: editPassword.trim() ? editPassword.trim() : undefined,
      });
      setBannerMsg({
        type: 'ok',
        text: `Cadastro de ${editFullName} atualizado com sucesso${editPassword.trim() ? ' (nova senha aplicada)' : ''}.`,
      });
      setEditingUser(null);
      setEditPassword('');
    } catch (err) {
      setBannerMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao atualizar cadastro.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-5 backdrop-blur-xs"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--primaria)',
        }}
      >
        {/* Top Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: '#0B2545' }}
            >
              <ShieldCheck className="h-5 w-5 text-amber-400" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="admin-panel-title"
                className="font-display text-base sm:text-lg font-extrabold"
                style={{ color: 'var(--marca)' }}
              >
                Painel de Controle do Administrador
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                Aprovações pendentes, disparo de e-mail de liberação e edição manual de contas/senhas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              title="Atualizar lista"
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel do administrador"
              className="rounded-lg border p-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-secundario)',
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          className="flex flex-wrap items-center gap-2 border-b px-5 py-2.5"
          style={{ borderColor: 'var(--borda)' }}
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('pending');
              setEditingUser(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor:
                activeTab === 'pending' ? 'var(--destaque-suave)' : 'transparent',
              color:
                activeTab === 'pending' ? 'var(--marca)' : 'var(--texto-secundario)',
            }}
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aprovações Pendentes</span>
            <span
              className="font-mono-tabular rounded-full px-2 py-0.5 text-[10px] font-extrabold text-white"
              style={{
                backgroundColor: pendingUsers.length > 0 ? '#DC2626' : '#64748B',
              }}
            >
              {pendingUsers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor:
                activeTab === 'users' ? 'var(--destaque-suave)' : 'transparent',
              color:
                activeTab === 'users' ? 'var(--marca)' : 'var(--texto-secundario)',
            }}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Usuários Cadastrados ({users.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('emails');
              setEditingUser(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor:
                activeTab === 'emails' ? 'var(--destaque-suave)' : 'transparent',
              color:
                activeTab === 'emails' ? 'var(--marca)' : 'var(--texto-secundario)',
            }}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>E-mails de Aprovação ({emailLogs.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {bannerMsg && (
            <div
              className="flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold"
              style={{
                backgroundColor:
                  bannerMsg.type === 'ok' ? 'var(--sucesso-bg)' : 'var(--erro-bg)',
                borderColor: bannerMsg.type === 'ok' ? 'var(--sucesso)' : 'var(--erro)',
                color: bannerMsg.type === 'ok' ? 'var(--sucesso)' : 'var(--erro)',
              }}
            >
              <span>{bannerMsg.text}</span>
              <button
                type="button"
                onClick={() => setBannerMsg(null)}
                className="cursor-pointer opacity-75 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* TAB 1: Aprovações Pendentes */}
          {activeTab === 'pending' && (
            <div className="space-y-3">
              {pendingUsers.length === 0 ? (
                <div
                  className="rounded-xl border p-8 text-center"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                  }}
                >
                  <CheckCircle2
                    className="mx-auto mb-2 h-8 w-8"
                    style={{ color: 'var(--sucesso)' }}
                    aria-hidden="true"
                  />
                  <p className="text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
                    Nenhuma solicitação pendente no momento!
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                    Novos pedidos de cadastro aparecerão automaticamente aqui para você aprovar ou recusar.
                  </p>
                </div>
              ) : (
                pendingUsers.map((u) => (
                  <div
                    key={u.uid}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={u.avatarUrl || DEFAULT_TACTICAL_AVATAR}
                        alt={u.fullName}
                        className="h-11 w-11 rounded-full border object-cover shrink-0"
                        style={{ borderColor: 'var(--primaria)' }}
                      />
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-extrabold"
                          style={{ color: 'var(--texto-principal)' }}
                        >
                          {u.fullName}
                        </p>
                        <p className="truncate text-xs" style={{ color: 'var(--texto-secundario)' }}>
                          {u.email} ·{' '}
                          <span className="font-semibold">
                            {u.authProvider === 'google' ? 'Conta Google' : 'E-mail e Senha'}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyUid === u.uid}
                        onClick={() => handleApproveClick(u)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                        style={{ backgroundColor: '#15803D' }}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Aprovar</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyUid === u.uid}
                        onClick={() => handleRejectClick(u)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                        style={{ backgroundColor: '#B91C1C' }}
                      >
                        <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Recusar</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 2: Todos Usuários (Edição Manual de Perfil + Senha) */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              {editingUser && (
                <form
                  onSubmit={handleSaveManualEdit}
                  className="rounded-xl border-2 p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--primaria)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold" style={{ color: 'var(--marca)' }}>
                      Editando Manualmente: {editingUser.fullName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="text-xs font-bold cursor-pointer"
                      style={{ color: 'var(--texto-secundario)' }}
                    >
                      Fechar edição
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--texto-secundario)' }}>
                        Nome Completo
                      </label>
                      <input
                        type="text"
                        required
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--texto-secundario)' }}>
                        Nome de Exibição no Ranking
                      </label>
                      <input
                        type="text"
                        required
                        value={editDisplayName}
                        onChange={(e) => setEditDisplayName(e.target.value)}
                        className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--texto-secundario)' }}>
                        E-mail
                      </label>
                      <input
                        type="email"
                        required
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--texto-secundario)' }}>
                        Status de Acesso
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                        className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      >
                        <option value="approved">Aprovado</option>
                        <option value="pending">Pendente</option>
                        <option value="rejected">Recusado</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--texto-secundario)' }}>
                        Cargo Alvo
                      </label>
                      <select
                        value={editCargo}
                        onChange={(e) => setEditCargo(e.target.value)}
                        className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      >
                        {CARGOS_DISPONIVEIS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1 text-[11px] font-bold" style={{ color: 'var(--alerta)' }}>
                        <KeyRound className="h-3 w-3" aria-hidden="true" />
                        <span>Redefinir Senha (opcional, mín. 6 dígitos)</span>
                      </label>
                      <input
                        type="text"
                        minLength={6}
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="Deixe vazio para manter a senha atual"
                        className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold" style={{ color: 'var(--texto-secundario)' }}>
                      Biografia / "Porquê"
                    </label>
                    <input
                      type="text"
                      maxLength={280}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="w-full rounded-lg border px-3 py-1.5 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--borda)',
                        color: 'var(--texto-principal)',
                      }}
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer"
                      style={{
                        borderColor: 'var(--borda)',
                        color: 'var(--texto-secundario)',
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={busyUid === editingUser.uid}
                      className="rounded-lg px-4 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                      style={{ backgroundColor: '#2563A8' }}
                    >
                      {busyUid === editingUser.uid ? 'Salvando...' : 'Salvar Alterações'}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2.5">
                {users.map((u) => {
                  const statusColor =
                    u.status === 'approved'
                      ? 'var(--sucesso)'
                      : u.status === 'rejected'
                        ? 'var(--erro)'
                        : 'var(--alerta)';
                  const statusLabel =
                    u.status === 'approved'
                      ? 'Aprovado'
                      : u.status === 'rejected'
                        ? 'Recusado'
                        : 'Pendente';

                  return (
                    <div
                      key={u.uid}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5"
                      style={{
                        backgroundColor: 'var(--bg-superficie)',
                        borderColor: 'var(--borda)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={u.avatarUrl || DEFAULT_TACTICAL_AVATAR}
                          alt={u.fullName}
                          className="h-10 w-10 rounded-full border object-cover shrink-0"
                          style={{ borderColor: 'var(--borda)' }}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="truncate text-xs sm:text-sm font-extrabold"
                              style={{ color: 'var(--texto-principal)' }}
                            >
                              {u.fullName}
                            </span>
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                color: statusColor,
                                border: `1px solid ${statusColor}`,
                              }}
                            >
                              {statusLabel}
                            </span>
                            {u.role === 'admin' && (
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-500">
                                ADMIN
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px]" style={{ color: 'var(--texto-secundario)' }}>
                            {u.email} · Ranking: <strong>{u.displayName}</strong>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {u.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleApproveClick(u)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                            style={{ backgroundColor: '#15803D' }}
                          >
                            <Check className="h-3 w-3" />
                            <span>Aprovar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditing(u)}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--borda)',
                            color: 'var(--marca)',
                          }}
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>Editar / Senha</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: E-mails Disparados */}
          {activeTab === 'emails' && (
            <div className="space-y-3">
              {emailLogs.length === 0 ? (
                <div
                  className="rounded-xl border p-8 text-center"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                  }}
                >
                  <Mail className="mx-auto mb-2 h-8 w-8" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
                  <p className="text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
                    Nenhum e-mail de aprovação disparado ainda.
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
                    Ao clicar em [Aprovar] em uma solicitação pendente, o sistema dispara automaticamente o aviso de liberação.
                  </p>
                </div>
              ) : (
                emailLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border p-4 space-y-1.5"
                    style={{
                      backgroundColor: 'var(--bg-superficie)',
                      borderColor: 'var(--borda)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold" style={{ color: 'var(--texto-principal)' }}>
                        Para: {log.toName} ({log.toEmail})
                      </span>
                      <span
                        className="rounded px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: 'var(--sucesso-bg)',
                          color: 'var(--sucesso)',
                        }}
                      >
                        {log.deliveryMode === 'resend'
                          ? 'Enviado via Resend API'
                          : 'Registrado (Configure RESEND_API_KEY para envio externo)'}
                      </span>
                    </div>
                    <p className="text-xs font-bold" style={{ color: 'var(--primaria)' }}>
                      {log.subject}
                    </p>
                    <p className="whitespace-pre-line text-[11px] leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
                      {log.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
