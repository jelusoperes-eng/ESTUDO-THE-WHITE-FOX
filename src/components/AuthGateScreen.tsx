import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  User,
  UserPlus,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../lib/firebase';
import { AuthUserRecord } from '../types/pcmg';

interface AuthGateScreenProps {
  currentUser: AuthUserRecord | null;
  adminStatus: {
    adminEmail: string;
    adminNeedsBootstrap: boolean;
    envPasscodeConfigured: boolean;
  };
  onLoginGoogle: (rememberMe: boolean) => Promise<AuthUserRecord>;
  onLoginEmailPassword: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<AuthUserRecord>;
  onBootstrapAdmin: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<AuthUserRecord>;
  onRegisterRequest: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => Promise<{ status: 'pending'; user: AuthUserRecord; message: string }>;
  onCheckStatus: () => Promise<AuthUserRecord | null>;
  onLogout: () => Promise<void>;
}

type AuthViewMode = 'login' | 'register' | 'pending_wait' | 'admin_bootstrap';

export const AuthGateScreen: React.FC<AuthGateScreenProps> = ({
  currentUser,
  adminStatus,
  onLoginGoogle,
  onLoginEmailPassword,
  onBootstrapAdmin,
  onRegisterRequest,
  onCheckStatus,
  onLogout,
}) => {
  const [mode, setMode] = useState<AuthViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [emblemImgError, setEmblemImgError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string>(
    'Sua solicitação de ingresso foi enviada! O Administrador do sistema analisará seu cadastro. Você receberá um e-mail assim que for aprovado.'
  );
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const isWaitingPending =
    mode === 'pending_wait' || currentUser?.status === 'pending';
  const isRejected = currentUser?.status === 'rejected';

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setShowForgotHelp(false);
    setLoading(true);
    try {
      await onLoginGoogle(rememberMe);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir o login com o Google.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setShowForgotHelp(false);

    const cleanEmail = email.trim().toLowerCase();
    if (
      cleanEmail === adminStatus.adminEmail.toLowerCase() &&
      adminStatus.adminNeedsBootstrap
    ) {
      setMode('admin_bootstrap');
      setErrorMsg(
        'Primeiro acesso do Administrador: defina abaixo sua senha inicial para liberar o painel.'
      );
      return;
    }

    setLoading(true);
    try {
      const user = await onLoginEmailPassword(cleanEmail, password, rememberMe);
      if (user.status === 'pending') {
        setPendingMessage(
          'Sua solicitação de ingresso foi enviada! O Administrador do sistema analisará seu cadastro. Você receberá um e-mail assim que for aprovado.'
        );
        setMode('pending_wait');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'E-mail ou senha inválidos.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg('As senhas digitadas não conferem.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('A senha deve ter no mínimo 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const res = await onRegisterRequest(
        fullName,
        email,
        password,
        confirmPassword
      );
      setPendingMessage(res.message);
      setMode('pending_wait');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao enviar solicitação.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdminBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password !== confirmPassword) {
      setErrorMsg('As senhas digitadas não conferem.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Defina uma senha com pelo menos 6 caracteres.');
      return;
    }
    setLoading(true);
    try {
      await onBootstrapAdmin(ADMIN_EMAIL, password, rememberMe);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao configurar senha do Administrador.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyApproval = async () => {
    setStatusFeedback(null);
    setLoading(true);
    try {
      const updated = await onCheckStatus();
      if (updated?.status === 'pending') {
        setStatusFeedback(
          'Cadastro ainda em análise pelo Administrador. Aguarde a aprovação.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-10"
      style={{
        backgroundColor: '#C9D5E2',
        backgroundImage:
          'radial-gradient(circle at 22% 18%, #E7EFF6 0%, transparent 50%), radial-gradient(circle at 80% 82%, #D7E4F0 0%, transparent 55%)',
      }}
    >
      {/* Main Frosted Card matching reference layout */}
      <div
        className="w-full max-w-[980px] rounded-[28px] border px-6 py-8 sm:px-12 sm:py-10"
        style={{
          backgroundColor: '#F3FAFC',
          borderColor: 'rgba(255, 255, 255, 0.9)',
          boxShadow: '0 24px 64px rgba(15, 23, 42, 0.10)',
        }}
      >
        {/* Top Centered Header */}
        <div className="flex flex-col items-center text-center">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-4 py-1 text-[11px] font-bold tracking-[0.06em] uppercase"
            style={{
              backgroundColor: '#F9FCFE',
              borderColor: '#CBD8E6',
              color: '#1E293B',
            }}
          >
            <Shield className="h-3.5 w-3.5 text-[#2B5D93]" aria-hidden="true" />
            <span>RUMO À APROVAÇÃO • PCMG • PMMG • CBMMG</span>
          </div>

          <h1
            className="font-display mt-4 text-3xl sm:text-[42px] font-extrabold tracking-tight leading-[1.12]"
            style={{ color: '#0B1324' }}
          >
            Olá, <span style={{ color: '#3B6FA6' }}>futuro concursado!</span>
          </h1>

          <p
            className="mt-2 text-sm sm:text-[15px] font-medium"
            style={{ color: '#334155' }}
          >
            Preparação estratégica com o Tutor Fox
          </p>
        </div>

        {/* Two-Column Body: Left Tutor Fox Emblem + Right Student Access Box */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
          {/* Left Column: TUTOR FOX Shield + Brand Wordmark */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center">
            {!emblemImgError ? (
              <img
                src="/assets/branding/tutor_fox_emblem.png"
                alt="Tutor Fox — Inteligência em Concursos"
                referrerPolicy="no-referrer"
                onError={() => setEmblemImgError(true)}
                className="w-full max-w-[270px] sm:max-w-[325px] h-auto object-contain select-none"
              />
            ) : (
              <div className="flex flex-col items-center text-center py-8">
                <div className="flex h-36 w-36 items-center justify-center rounded-3xl bg-[#15457F] text-white shadow-lg">
                  <Shield className="h-20 w-20" aria-hidden="true" />
                </div>
                <p className="font-display mt-4 text-3xl font-extrabold text-[#0B1324]">
                  TUTOR FOX
                </p>
                <p className="text-xs font-bold tracking-widest uppercase text-[#334155]">
                  INTELIGÊNCIA EM CONCURSOS
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Soft Box Container */}
          <div className="lg:col-span-6 w-full">
            <div
              className="rounded-2xl border p-6 sm:p-7"
              style={{
                backgroundColor: '#EDF3F8',
                borderColor: '#D6E1EC',
              }}
            >
              {isRejected ? (
                <div className="text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 border border-red-200 text-red-600">
                    <AlertCircle className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-xl font-extrabold text-[#0B1324]">
                    Solicitação Recusada
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#334155]">
                    Sua solicitação de ingresso ({currentUser?.email}) não foi aprovada pelo
                    Administrador do sistema.
                  </p>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-bold text-[#0F172A] cursor-pointer hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Voltar à Tela de Login</span>
                  </button>
                </div>
              ) : isWaitingPending ? (
                <div className="text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-300 bg-amber-50 text-amber-600">
                    <Clock className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#173E6E]">
                      Aguardando Aprovação
                    </p>
                    <h2 className="font-display mt-0.5 text-xl font-extrabold text-[#0B1324]">
                      Solicitação em Análise
                    </h2>
                  </div>

                  <div className="rounded-xl border border-[#CBD8E6] bg-white p-4 text-left text-xs sm:text-sm leading-relaxed text-[#1E293B]">
                    {pendingMessage}
                  </div>

                  {currentUser?.email && (
                    <p className="text-xs text-[#475569]">
                      Conta solicitante:{' '}
                      <strong className="text-[#0B1324]">{currentUser.email}</strong>
                    </p>
                  )}

                  {statusFeedback && (
                    <p className="text-xs font-semibold text-amber-700">{statusFeedback}</p>
                  )}

                  <div className="flex flex-col gap-2 pt-1">
                    {currentUser && (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleVerifyApproval}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white cursor-pointer transition-colors disabled:opacity-60"
                        style={{ backgroundColor: '#15457F' }}
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>Verificar se Já Fui Aprovado</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        setMode('login');
                        setErrorMsg(null);
                        setStatusFeedback(null);
                        if (currentUser) await onLogout();
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-bold text-[#334155] cursor-pointer hover:bg-slate-50"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Voltar para o Login</span>
                    </button>
                  </div>
                </div>
              ) : mode === 'register' ? (
                <div>
                  <div className="mb-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#173E6E]">
                      SOLICITAÇÃO DE CADASTRO
                    </p>
                    <h2 className="font-display mt-0.5 text-2xl font-extrabold text-[#0B1324]">
                      Cadastrar novo usuário
                    </h2>
                    <p className="mt-1 text-xs text-[#475569]">
                      Preencha seus dados básicos para análise do Administrador.
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <form onSubmit={handleRegisterSubmit} className="space-y-3">
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Nome Completo"
                        aria-label="Nome Completo"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none focus:border-[#15457F]"
                      />
                    </div>

                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="E-mail"
                        aria-label="E-mail"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none focus:border-[#15457F]"
                      />
                    </div>

                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Senha (mínimo 6 caracteres)"
                        aria-label="Senha"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-11 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none focus:border-[#15457F]"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100 hover:text-[#0B2545] transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="reg-confirm"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirmar Senha"
                        aria-label="Confirmar Senha"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-11 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] outline-none focus:border-[#15457F]"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100 hover:text-[#0B2545] transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white cursor-pointer transition-colors hover:brightness-95 disabled:opacity-60"
                      style={{ backgroundColor: '#15457F' }}
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      <span>{loading ? 'Enviando...' : 'Solicitar Cadastro'}</span>
                    </button>
                  </form>

                  <p className="mt-4 text-center text-xs text-[#334155]">
                    Já possui conta aprovada?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErrorMsg(null);
                      }}
                      className="font-bold text-[#1E5693] hover:underline cursor-pointer"
                    >
                      Voltar ao Login
                    </button>
                  </p>
                </div>
              ) : mode === 'admin_bootstrap' ? (
                <div>
                  <div className="mb-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#173E6E]">
                      CONFIGURAÇÃO INICIAL
                    </p>
                    <h2 className="font-display mt-0.5 text-xl font-extrabold text-[#0B1324]">
                      Senha do Administrador
                    </h2>
                    <p className="mt-1 text-xs text-[#475569]">
                      Defina a senha local de acesso para{' '}
                      <strong className="text-[#0B1324]">{ADMIN_EMAIL}</strong> ou entre usando sua conta Google.
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                      <KeyRound className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <form onSubmit={handleAdminBootstrap} className="space-y-3">
                    <input
                      type="email"
                      readOnly
                      value={ADMIN_EMAIL}
                      aria-label="E-mail do Administrador"
                      className="w-full rounded-xl border border-[#CBD8E6] bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-[#1E293B] outline-none"
                    />

                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="adm-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nova senha do administrador"
                        aria-label="Nova senha do administrador"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-11 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#15457F]"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100 hover:text-[#0B2545] transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="adm-confirm"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirmar senha"
                        aria-label="Confirmar senha"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-11 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#15457F]"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100 hover:text-[#0B2545] transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white cursor-pointer"
                      style={{ backgroundColor: '#15457F' }}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{loading ? 'Salvando...' : 'Salvar Senha e Acessar'}</span>
                    </button>
                  </form>

                  <p className="mt-4 text-center text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErrorMsg(null);
                      }}
                      className="font-bold text-[#1E5693] hover:underline cursor-pointer"
                    >
                      Voltar ao Login
                    </button>
                  </p>
                </div>
              ) : (
                /* Default Login View matching reference image */
                <div>
                  <p className="text-xs font-extrabold tracking-wider uppercase text-[#173E6E]">
                    ÁREA DO ALUNO
                  </p>
                  <h2
                    className="font-display mt-0.5 text-2xl sm:text-[26px] font-extrabold tracking-tight"
                    style={{ color: '#0B1324' }}
                  >
                    Acesse sua conta
                  </h2>

                  {errorMsg && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {showForgotHelp && (
                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#BFD4EA] bg-white p-3 text-xs text-[#1E293B]">
                      <Info className="h-4 w-4 shrink-0 text-[#15457F] mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-bold text-[#0B1324]">Recuperação de acesso</p>
                        <p className="mt-0.5 leading-relaxed text-[#475569]">
                          Para redefinir sua senha, entre em contato com o Administrador (
                          <strong className="text-[#0B1324]">{ADMIN_EMAIL}</strong>) para atualização
                          manual no painel, ou acesse diretamente com sua{' '}
                          <strong className="text-[#0B1324]">conta Google</strong>.
                        </p>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleEmailLogin} className="mt-5 space-y-3">
                    {/* Input 1: Login ou E-mail */}
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Login ou E-mail"
                        aria-label="Login ou E-mail"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-3.5 py-3 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition-colors focus:border-[#15457F]"
                      />
                    </div>

                    {/* Input 2: Senha */}
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                        aria-hidden="true"
                      />
                      <input
                        id="login-pass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Senha"
                        aria-label="Senha"
                        autoComplete="current-password"
                        className="w-full rounded-xl border border-[#CBD8E6] bg-white pl-10 pr-12 py-3 text-sm text-[#0F172A] placeholder-[#64748B] outline-none transition-colors focus:border-[#15457F]"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#334155] hover:bg-slate-100 hover:text-[#0B2545] transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {/* Manter conectado + Esqueci a senha? */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-[#94A3B8] accent-[#15457F]"
                        />
                        <span>Manter conectado</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => setShowForgotHelp((v) => !v)}
                        className="text-xs font-semibold text-[#1E5693] hover:underline cursor-pointer"
                      >
                        Esqueci a senha?
                      </button>
                    </div>

                    {/* Primary CTA: Acessar Sistema */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-1 w-full rounded-xl px-4 py-3 text-sm font-bold text-white cursor-pointer transition-all hover:brightness-95 disabled:opacity-60"
                      style={{ backgroundColor: '#15457F' }}
                    >
                      {loading ? 'Autenticando...' : 'Acessar Sistema'}
                    </button>
                  </form>

                  {/* Secondary CTA: Entrar com a conta Google */}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleLogin}
                    className="mt-3 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#CBD8E6] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] cursor-pointer transition-colors hover:bg-slate-50 disabled:opacity-60"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>Entrar com a conta Google</span>
                  </button>

                  {/* Bottom Link: Cadastrar novo usuário */}
                  <p className="mt-5 text-center text-xs text-[#334155]">
                    Não tem uma conta?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setErrorMsg(null);
                        setShowForgotHelp(false);
                        setPassword('');
                        setConfirmPassword('');
                      }}
                      className="font-bold text-[#1E5693] hover:underline cursor-pointer"
                    >
                      Cadastrar novo usuário
                    </button>
                  </p>

                  {adminStatus.adminNeedsBootstrap && (
                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(ADMIN_EMAIL);
                          setPassword('');
                          setConfirmPassword('');
                          setErrorMsg(null);
                          setMode('admin_bootstrap');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#475569] hover:text-[#15457F] cursor-pointer"
                      >
                        <KeyRound className="h-3 w-3" aria-hidden="true" />
                        <span>Primeiro acesso do Administrador ({ADMIN_EMAIL})? Configurar senha</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
