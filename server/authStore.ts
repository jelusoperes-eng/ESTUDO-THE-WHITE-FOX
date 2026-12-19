import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'auth_store.json');

export type AccountStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = 'student' | 'admin';

export interface StoredUser {
  uid: string;
  fullName: string;
  email: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  cargoAlvo: string;
  horasPorDia: number;
  turnoHorario: string;
  role: UserRole;
  status: AccountStatus;
  onboardingDone: boolean;
  authProvider: 'google' | 'password';
  passwordSalt?: string;
  passwordHash?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredRankingEntry {
  uid: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  cargoAlvo: string;
  questionsAnswered: number;
  questionsCorrect: number;
  streakDays: number;
  studyDaysCount: number;
  totalStudySeconds: number;
  tacticalLevel: number;
  tacticalClass: string;
  weeklyBadgeTitle: string;
  flagranteConfirmado?: boolean;
  updatedAt: string;
}

export interface StoredEmailLog {
  id: string;
  toEmail: string;
  toName: string;
  subject: string;
  body: string;
  deliveryMode: 'resend' | 'outbox';
  sentAt: string;
}

interface PersistedStore {
  adminPasscodeSalt?: string;
  adminPasscodeHash?: string;
  users: StoredUser[];
  ranking: StoredRankingEntry[];
  emailLogs: StoredEmailLog[];
}

const DEFAULT_AVATAR = '/assets/avatars/avatar_01.png';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'jelusoperes@gmail.com').trim().toLowerCase();
}

function ensureStore(): PersistedStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: PersistedStore = {
      users: [],
      ranking: [],
      emailLogs: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      adminPasscodeSalt: parsed.adminPasscodeSalt,
      adminPasscodeHash: parsed.adminPasscodeHash,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      ranking: Array.isArray(parsed.ranking) ? parsed.ranking : [],
      emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [],
    };
  } catch {
    return { users: [], ranking: [], emailLogs: [] };
  }
}

function saveStore(store: PersistedStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt?: string, expectedHash?: string): boolean {
  if (!salt || !expectedHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyTimingSafeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function sanitizeUser(user: StoredUser) {
  const { passwordHash: _ph, passwordSalt: _ps, ...publicFields } = user;
  return publicFields;
}

export function isAdminBootstrapped(): {
  adminEmail: string;
  adminNeedsBootstrap: boolean;
  envPasscodeConfigured: boolean;
} {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const store = ensureStore();
  const hashConfigured = Boolean(store.adminPasscodeSalt && store.adminPasscodeHash);
  return {
    adminEmail: getAdminEmail(),
    adminNeedsBootstrap: !envConfigured && !hashConfigured,
    envPasscodeConfigured: envConfigured,
  };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE;
  if (envPass && envPass.trim().length > 0) {
    return verifyTimingSafeEqualStrings(passcode, envPass);
  }
  const store = ensureStore();
  return verifyPassword(passcode, store.adminPasscodeSalt, store.adminPasscodeHash);
}

export function claimAdminBootstrap(email: string, passcode: string): StoredUser {
  const adminEmail = getAdminEmail();
  if (email.trim().toLowerCase() !== adminEmail) {
    throw new Error('Apenas o e-mail oficial do Administrador pode configurar o acesso inicial.');
  }
  if (passcode.length < 6) {
    throw new Error('A senha do administrador deve ter pelo menos 6 caracteres.');
  }
  const store = ensureStore();
  const envPass = process.env.ADMIN_PASSCODE;
  if ((envPass && envPass.trim().length > 0) || (store.adminPasscodeSalt && store.adminPasscodeHash)) {
    throw new Error('O acesso de administrador já está configurado.');
  }

  const { salt, hash } = hashPassword(passcode);
  store.adminPasscodeSalt = salt;
  store.adminPasscodeHash = hash;

  const adminUser = ensureAdminUserRecord(store, 'Administrador PCMG');
  upsertRankingBaseline(store, adminUser);
  saveStore(store);
  return adminUser;
}

export function ensureAdminUserRecord(store: PersistedStore, fullName = 'Administrador PCMG'): StoredUser {
  const adminEmail = getAdminEmail();
  const now = new Date().toISOString();
  let existing = store.users.find((u) => u.email.toLowerCase() === adminEmail);
  if (!existing) {
    existing = {
      uid: `admin-${crypto.createHash('sha256').update(adminEmail).digest('hex').slice(0, 16)}`,
      fullName,
      email: adminEmail,
      displayName: fullName,
      bio: 'Administrador Geral da Tropa Tutor Fox',
      avatarUrl: '/src/assets/images/avatar_aluno_pcmg_1796138832557.jpg',
      cargoAlvo: 'Investigador de Polícia I',
      horasPorDia: 4,
      turnoHorario: '07:00',
      role: 'admin',
      status: 'approved',
      onboardingDone: true,
      authProvider: 'password',
      createdAt: now,
      updatedAt: now,
    };
    store.users.unshift(existing);
  } else {
    existing.role = 'admin';
    existing.status = 'approved';
    existing.updatedAt = now;
  }
  return existing;
}

export function createSessionToken(payload: {
  uid: string;
  email: string;
  role: UserRole;
  exp: number;
}): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(
  token: string
): { uid: string; email: string; role: UserRole; exp: number } | null {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  if (!verifyTimingSafeEqualStrings(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as {
      uid: string;
      email: string;
      role: UserRole;
      exp: number;
    };
    if (!decoded.uid || !decoded.email || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function registerStudentRequest(params: {
  fullName: string;
  email: string;
  password: string;
}): StoredUser {
  const cleanName = params.fullName.trim().slice(0, 120);
  const cleanEmail = params.email.trim().toLowerCase().slice(0, 160);
  if (!cleanName || cleanName.length < 2) {
    throw new Error('Informe seu Nome Completo.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Informe um e-mail válido.');
  }
  if (!params.password || params.password.length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres.');
  }
  if (cleanEmail === getAdminEmail()) {
    throw new Error('Este e-mail pertence ao Administrador do sistema.');
  }

  const store = ensureStore();
  const existing = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    if (existing.status === 'pending') {
      throw new Error('Já existe uma solicitação pendente para este e-mail. Aguarde a aprovação do Administrador.');
    }
    if (existing.status === 'rejected') {
      throw new Error('Solicitação anterior recusada. Entre em contato com o Administrador.');
    }
    throw new Error('Este e-mail já está cadastrado. Faça login com sua senha.');
  }

  const { salt, hash } = hashPassword(params.password);
  const now = new Date().toISOString();
  const uid = `usr-${crypto.randomBytes(8).toString('hex')}`;
  const firstWord = cleanName.split(/\s+/)[0] || cleanName;

  const user: StoredUser = {
    uid,
    fullName: cleanName,
    email: cleanEmail,
    displayName: firstWord.slice(0, 80),
    bio: '',
    avatarUrl: DEFAULT_AVATAR,
    cargoAlvo: 'Investigador de Polícia I',
    horasPorDia: 3,
    turnoHorario: '07:00',
    role: 'student',
    status: 'pending',
    onboardingDone: false,
    authProvider: 'password',
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: now,
    updatedAt: now,
  };

  store.users.unshift(user);
  saveStore(store);
  return user;
}

export function authenticateEmailPassword(email: string, password: string): StoredUser | null {
  const cleanEmail = email.trim().toLowerCase();
  const store = ensureStore();

  if (cleanEmail === getAdminEmail()) {
    if (!verifyAdminPasscode(password)) {
      return null;
    }
    const adminUser = ensureAdminUserRecord(store);
    upsertRankingBaseline(store, adminUser);
    saveStore(store);
    return adminUser;
  }

  const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    return null;
  }
  if (user.status === 'approved') {
    upsertRankingBaseline(store, user);
    saveStore(store);
  }
  return user;
}

export function findUserByUid(uid: string): StoredUser | null {
  const store = ensureStore();
  return store.users.find((u) => u.uid === uid) || null;
}

export function syncGoogleAccount(params: {
  uid: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
}): StoredUser {
  const cleanEmail = params.email.trim().toLowerCase();
  const store = ensureStore();
  const now = new Date().toISOString();
  const isAdmin = cleanEmail === getAdminEmail();

  let user =
    store.users.find((u) => u.uid === params.uid) ||
    store.users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!user) {
    user = {
      uid: params.uid,
      fullName: params.fullName.trim().slice(0, 120) || cleanEmail.split('@')[0],
      email: cleanEmail,
      displayName:
        (params.fullName.trim().split(/\s+/)[0] || cleanEmail.split('@')[0]).slice(0, 80),
      bio: isAdmin ? 'Administrador Geral da Tropa Tutor Fox' : '',
      avatarUrl: params.avatarUrl || DEFAULT_AVATAR,
      cargoAlvo: 'Investigador de Polícia I',
      horasPorDia: 3,
      turnoHorario: '07:00',
      role: isAdmin ? 'admin' : 'student',
      status: isAdmin ? 'approved' : 'pending',
      onboardingDone: isAdmin,
      authProvider: 'google',
      createdAt: now,
      updatedAt: now,
    };
    store.users.unshift(user);
  } else {
    if (isAdmin) {
      user.role = 'admin';
      user.status = 'approved';
    }
    user.updatedAt = now;
  }

  if (user.status === 'approved') {
    upsertRankingBaseline(store, user);
  }
  saveStore(store);
  return user;
}

function upsertRankingBaseline(store: PersistedStore, user: StoredUser): void {
  const idx = store.ranking.findIndex((r) => r.uid === user.uid);
  const now = new Date().toISOString();
  if (idx === -1) {
    store.ranking.push({
      uid: user.uid,
      displayName: user.displayName || user.fullName,
      avatarUrl: user.avatarUrl || DEFAULT_AVATAR,
      bio: user.bio || '',
      cargoAlvo: user.cargoAlvo || 'Investigador de Polícia I',
      questionsAnswered: 0,
      questionsCorrect: 0,
      streakDays: 0,
      studyDaysCount: 0,
      totalStudySeconds: 0,
      tacticalLevel: 1,
      tacticalClass: 'Novato da Guilda',
      weeklyBadgeTitle: '',
      updatedAt: now,
    });
  } else {
    store.ranking[idx] = {
      ...store.ranking[idx],
      displayName: user.displayName || store.ranking[idx].displayName,
      avatarUrl: user.avatarUrl || store.ranking[idx].avatarUrl,
      bio: user.bio ?? store.ranking[idx].bio,
      cargoAlvo: user.cargoAlvo || store.ranking[idx].cargoAlvo,
      updatedAt: now,
    };
  }
}

export function updateUserOwnProfile(
  uid: string,
  updates: {
    displayName?: string;
    fullName?: string;
    bio?: string;
    avatarUrl?: string;
    cargoAlvo?: string;
    horasPorDia?: number;
    turnoHorario?: string;
    onboardingDone?: boolean;
  }
): StoredUser {
  const store = ensureStore();
  const user = store.users.find((u) => u.uid === uid);
  if (!user) throw new Error('Usuário não encontrado.');
  if (user.status !== 'approved' && user.role !== 'admin') {
    throw new Error('Conta ainda não aprovada pelo Administrador.');
  }

  if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
    user.displayName = updates.displayName.trim().slice(0, 80);
  }
  if (typeof updates.fullName === 'string' && updates.fullName.trim()) {
    user.fullName = updates.fullName.trim().slice(0, 120);
  }
  if (typeof updates.bio === 'string') {
    user.bio = updates.bio.trim().slice(0, 280);
  }
  if (typeof updates.avatarUrl === 'string' && updates.avatarUrl.length <= 250000) {
    user.avatarUrl = updates.avatarUrl;
  }
  if (typeof updates.cargoAlvo === 'string' && updates.cargoAlvo.trim()) {
    user.cargoAlvo = updates.cargoAlvo.trim().slice(0, 80);
  }
  if (typeof updates.horasPorDia === 'number' && !Number.isNaN(updates.horasPorDia)) {
    user.horasPorDia = Math.max(1, Math.min(12, Math.round(updates.horasPorDia)));
  }
  if (typeof updates.turnoHorario === 'string') {
    user.turnoHorario = updates.turnoHorario.slice(0, 10);
  }
  if (typeof updates.onboardingDone === 'boolean') {
    user.onboardingDone = updates.onboardingDone;
  }
  user.updatedAt = new Date().toISOString();

  upsertRankingBaseline(store, user);
  saveStore(store);
  return user;
}

export function syncRankingMetrics(
  uid: string,
  metrics: {
    displayName?: string;
    avatarUrl?: string;
    bio?: string;
    cargoAlvo?: string;
    questionsAnswered: number;
    questionsCorrect: number;
    streakDays: number;
    studyDaysCount: number;
    totalStudySeconds: number;
    tacticalLevel: number;
    tacticalClass: string;
    weeklyBadgeTitle?: string;
    flagranteConfirmado?: boolean;
  }
): StoredRankingEntry[] {
  const store = ensureStore();
  const user = store.users.find((u) => u.uid === uid);
  if (!user || (user.status !== 'approved' && user.role !== 'admin')) {
    return sortRankingEntries(store.ranking);
  }

  const now = new Date().toISOString();
  const entry: StoredRankingEntry = {
    uid,
    displayName: (metrics.displayName || user.displayName || user.fullName).slice(0, 80),
    avatarUrl:
      typeof metrics.avatarUrl === 'string' && metrics.avatarUrl.length <= 250000
        ? metrics.avatarUrl
        : user.avatarUrl || DEFAULT_AVATAR,
    bio: (typeof metrics.bio === 'string' ? metrics.bio : user.bio || '').slice(0, 280),
    cargoAlvo: (metrics.cargoAlvo || user.cargoAlvo || 'Investigador de Polícia I').slice(0, 80),
    questionsAnswered: Math.max(0, Number(metrics.questionsAnswered) || 0),
    questionsCorrect: Math.max(0, Number(metrics.questionsCorrect) || 0),
    streakDays: Math.max(0, Number(metrics.streakDays) || 0),
    studyDaysCount: Math.max(0, Number(metrics.studyDaysCount) || 0),
    totalStudySeconds: Math.max(0, Number(metrics.totalStudySeconds) || 0),
    tacticalLevel: Math.max(1, Math.min(10, Number(metrics.tacticalLevel) || 1)),
    tacticalClass: (metrics.tacticalClass || 'Novato da Guilda').slice(0, 80),
    weeklyBadgeTitle: (metrics.weeklyBadgeTitle || '').slice(0, 80),
    flagranteConfirmado: Boolean(metrics.flagranteConfirmado),
    updatedAt: now,
  };

  const idx = store.ranking.findIndex((r) => r.uid === uid);
  if (idx >= 0) {
    store.ranking[idx] = entry;
  } else {
    store.ranking.push(entry);
  }
  saveStore(store);
  return sortRankingEntries(store.ranking);
}

export function sortRankingEntries(entries: StoredRankingEntry[]): StoredRankingEntry[] {
  return [...entries].sort((a, b) => {
    // 1st criterion: Quantidade de Questões Resolvidas (volume)
    if (b.questionsAnswered !== a.questionsAnswered) {
      return b.questionsAnswered - a.questionsAnswered;
    }
    // 2nd criterion: Classe Tática / Dias (constância)
    if (b.tacticalLevel !== a.tacticalLevel) {
      return b.tacticalLevel - a.tacticalLevel;
    }
    if (b.studyDaysCount !== a.studyDaysCount) {
      return b.studyDaysCount - a.studyDaysCount;
    }
    // Tie-breaker: Maior sequência de dias (streak)
    if (b.streakDays !== a.streakDays) {
      return b.streakDays - a.streakDays;
    }
    return b.questionsCorrect - a.questionsCorrect;
  });
}

export function getSortedRanking(): StoredRankingEntry[] {
  const store = ensureStore();
  return sortRankingEntries(store.ranking);
}

export function listAllUsersForAdmin(): {
  users: ReturnType<typeof sanitizeUser>[];
  emailLogs: StoredEmailLog[];
} {
  const store = ensureStore();
  return {
    users: store.users.map(sanitizeUser),
    emailLogs: store.emailLogs.slice(0, 50),
  };
}

export async function dispatchApprovalEmail(
  toEmail: string,
  toName: string,
  appUrl: string
): Promise<StoredEmailLog> {
  const subject = 'Acesso Liberado — Plataforma Tática Tutor Fox';
  const body = `Olá, ${toName}!\n\nSua solicitação de cadastro na plataforma Tutor Fox foi APROVADA pelo Administrador.\n\nAcesse agora para definir seu Perfil Tático, escolher seu avatar e entrar no Ranking dos Aventureiros:\n${appUrl}\n\nBons estudos — rumo à aprovação na PCMG!`;

  let deliveryMode: 'resend' | 'outbox' = 'outbox';
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey && resendKey.trim().length > 0) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'Tutor Fox <onboarding@resend.dev>',
          to: [toEmail],
          subject,
          text: body,
        }),
      });
      if (resp.ok) {
        deliveryMode = 'resend';
      }
    } catch {
      deliveryMode = 'outbox';
    }
  }

  const log: StoredEmailLog = {
    id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    toEmail,
    toName,
    subject,
    body,
    deliveryMode,
    sentAt: new Date().toISOString(),
  };

  const store = ensureStore();
  store.emailLogs.unshift(log);
  store.emailLogs = store.emailLogs.slice(0, 100);
  saveStore(store);

  return log;
}

export async function adminApproveOrRejectUser(params: {
  uid: string;
  action: 'approve' | 'reject';
  appUrl: string;
  fallbackInfo?: { email: string; fullName: string; displayName?: string; avatarUrl?: string };
}): Promise<{ user: StoredUser; emailLog?: StoredEmailLog }> {
  const store = ensureStore();
  let user = store.users.find((u) => u.uid === params.uid);
  const now = new Date().toISOString();

  if (!user && params.fallbackInfo) {
    user = {
      uid: params.uid,
      fullName: params.fallbackInfo.fullName,
      email: params.fallbackInfo.email.toLowerCase(),
      displayName: params.fallbackInfo.displayName || params.fallbackInfo.fullName.split(/\s+/)[0],
      bio: '',
      avatarUrl: params.fallbackInfo.avatarUrl || DEFAULT_AVATAR,
      cargoAlvo: 'Investigador de Polícia I',
      horasPorDia: 3,
      turnoHorario: '07:00',
      role: 'student',
      status: params.action === 'approve' ? 'approved' : 'rejected',
      onboardingDone: false,
      authProvider: 'google',
      createdAt: now,
      updatedAt: now,
    };
    store.users.unshift(user);
  } else if (!user) {
    throw new Error('Usuário não encontrado.');
  }

  user.status = params.action === 'approve' ? 'approved' : 'rejected';
  user.updatedAt = now;

  if (params.action === 'approve') {
    upsertRankingBaseline(store, user);
  } else {
    store.ranking = store.ranking.filter((r) => r.uid !== user!.uid);
  }

  saveStore(store);

  if (params.action === 'approve') {
    const emailLog = await dispatchApprovalEmail(user.email, user.fullName, params.appUrl);
    return { user, emailLog };
  }
  return { user };
}

export function adminEditUserManually(params: {
  uid: string;
  fullName?: string;
  displayName?: string;
  email?: string;
  cargoAlvo?: string;
  bio?: string;
  status?: AccountStatus;
  newPassword?: string;
}): StoredUser {
  const store = ensureStore();
  const user = store.users.find((u) => u.uid === params.uid);
  if (!user) throw new Error('Usuário não encontrado.');

  if (typeof params.fullName === 'string' && params.fullName.trim()) {
    user.fullName = params.fullName.trim().slice(0, 120);
  }
  if (typeof params.displayName === 'string' && params.displayName.trim()) {
    user.displayName = params.displayName.trim().slice(0, 80);
  }
  if (typeof params.email === 'string' && params.email.trim()) {
    const cleanEmail = params.email.trim().toLowerCase().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('E-mail inválido.');
    }
    user.email = cleanEmail;
  }
  if (typeof params.cargoAlvo === 'string' && params.cargoAlvo.trim()) {
    user.cargoAlvo = params.cargoAlvo.trim().slice(0, 80);
  }
  if (typeof params.bio === 'string') {
    user.bio = params.bio.trim().slice(0, 280);
  }
  if (params.status && ['pending', 'approved', 'rejected'].includes(params.status)) {
    user.status = params.status;
  }
  if (typeof params.newPassword === 'string' && params.newPassword.length > 0) {
    if (params.newPassword.length < 6) {
      throw new Error('A nova senha deve ter pelo menos 6 caracteres.');
    }
    if (user.email.toLowerCase() === getAdminEmail()) {
      const { salt, hash } = hashPassword(params.newPassword);
      store.adminPasscodeSalt = salt;
      store.adminPasscodeHash = hash;
    } else {
      const { salt, hash } = hashPassword(params.newPassword);
      user.passwordSalt = salt;
      user.passwordHash = hash;
    }
  }

  user.updatedAt = new Date().toISOString();
  if (user.status === 'approved') {
    upsertRankingBaseline(store, user);
  } else {
    store.ranking = store.ranking.filter((r) => r.uid !== user.uid);
  }

  saveStore(store);
  return user;
}
