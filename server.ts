import express from 'express';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { retrievePcmgContext } from './server/pcmgKnowledge.ts';
import {
  adminApproveOrRejectUser,
  adminEditUserManually,
  authenticateEmailPassword,
  claimAdminBootstrap,
  createSessionToken,
  dispatchApprovalEmail,
  findUserByUid,
  getAdminEmail,
  getSortedRanking,
  isAdminBootstrapped,
  listAllUsersForAdmin,
  registerStudentRequest,
  sanitizeUser,
  type StoredUser,
  syncGoogleAccount,
  syncRankingMetrics,
  updateUserOwnProfile,
  verifySessionToken,
} from './server/authStore.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));

let firebaseWebApiKey = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    firebaseWebApiKey = cfg.apiKey || '';
  }
} catch {
  firebaseWebApiKey = '';
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      result[k] = decodeURIComponent(v);
    } catch {
      result[k] = v;
    }
  }
  return result;
}

function isHttpsRequest(req: express.Request): boolean {
  const xfProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const origin = String(req.headers.origin || '').toLowerCase();
  const referer = String(req.headers.referer || '').toLowerCase();
  return (
    req.secure ||
    xfProto.includes('https') ||
    origin.startsWith('https://') ||
    referer.startsWith('https://')
  );
}

function setSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const maxAge = 30 * 24 * 60 * 60;
  const parts = [`pcmg_session=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', `Max-Age=${maxAge}`];
  if (isHttpsRequest(req)) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const parts = ['pcmg_session=', 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttpsRequest(req)) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifyCsrfOnCookieMutation(req: express.Request): boolean {
  const xrw = String(req.headers['x-requested-with'] || '');
  if (xrw === 'ESTUDO-PCMG' || xrw === 'TUTOR-FOX') return true;
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string; emailVerified: boolean; fullName: string; photoUrl?: string } | null> {
  if (!idToken || !firebaseWebApiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
        photoUrl?: string;
      }>;
    };
    const u = data.users?.[0];
    if (!u?.localId || !u?.email) return null;
    return {
      uid: u.localId,
      email: u.email.toLowerCase(),
      emailVerified: Boolean(u.emailVerified),
      fullName: u.displayName || u.email.split('@')[0],
      photoUrl: u.photoUrl,
    };
  } catch {
    return null;
  }
}

async function resolveAuthenticatedUser(req: express.Request): Promise<StoredUser | null> {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    const session = verifySessionToken(bearer);
    if (session) {
      return findUserByUid(session.uid);
    }
  }

  const fbHeader = String(req.headers['x-firebase-token'] || '');
  if (fbHeader) {
    const verified = await verifyFirebaseIdToken(fbHeader);
    if (verified && verified.emailVerified) {
      return syncGoogleAccount({
        uid: verified.uid,
        email: verified.email,
        fullName: verified.fullName,
        avatarUrl: verified.photoUrl,
      });
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  if (cookies.pcmg_session) {
    if (req.method !== 'GET' && req.method !== 'HEAD' && !verifyCsrfOnCookieMutation(req)) {
      return null;
    }
    const session = verifySessionToken(cookies.pcmg_session);
    if (session) {
      return findUserByUid(session.uid);
    }
  }
  return null;
}

function getAppUrl(req: express.Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL;
  }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000');
  const proto = isHttpsRequest(req) ? 'https' : 'http';
  return `${proto}://${host}`;
}

let hydrogenDailyQuotaExhaustedUntil = 0;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY não configurada no ambiente do servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 28000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isNonRetryableGeminiError(msg: string): boolean {
  return (
    msg.includes('GEMINI_API_KEY') ||
    msg.includes('403') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('INVALID_ARGUMENT')
  );
}

function isDailyQuotaError(msg: string): boolean {
  return (
    msg.includes('GenerateRequestsPerDay') ||
    (msg.includes('429') && msg.includes('Quota exceeded'))
  );
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`504 DEADLINE_EXCEEDED: Tempo limite excedido (${label}).`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

type InteractionInput =
  | string
  | Array<
      | { type: 'text'; text: string }
      | { type: 'document'; mime_type: string; data: string }
    >;

async function generateInteractionWithFallback(
  ai: GoogleGenAI,
  params: {
    input: InteractionInput;
    system_instruction?: string;
    response_format?: {
      type: 'text';
      mime_type: 'application/json';
      schema?: Record<string, unknown>;
    };
  }
): Promise<string> {
  const hydrogenAvailable = Date.now() >= hydrogenDailyQuotaExhaustedUntil;
  const attempts: Array<{ model: string; waitAfterMs: number; timeoutMs: number }> = hydrogenAvailable
    ? [
        { model: 'gemini-4-hydrogen', waitAfterMs: 250, timeoutMs: 22000 },
        { model: 'gemini-3.5-flash-lite', waitAfterMs: 500, timeoutMs: 28000 },
      ]
    : [
        { model: 'gemini-3.5-flash-lite', waitAfterMs: 350, timeoutMs: 26000 },
        { model: 'gemini-3.5-flash-lite', waitAfterMs: 0, timeoutMs: 26000 },
      ];

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const { model, waitAfterMs, timeoutMs } = attempts[i];
    try {
      const interaction = await withTimeout(
        ai.interactions.create({
          model,
          input: params.input as never,
          system_instruction: params.system_instruction,
          response_format: params.response_format as never,
          ...(model === 'gemini-4-hydrogen' ? { generation_config: { thinking_level: 'low' as const } } : {}),
          store: false,
        }),
        timeoutMs,
        model
      );
      return (interaction.output_text ?? '').trim();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Tutor Fox] Tentativa ${i + 1} (${model}) falhou:`, msg.slice(0, 200));
      if (model === 'gemini-4-hydrogen' && isDailyQuotaError(msg)) {
        hydrogenDailyQuotaExhaustedUntil = Date.now() + 5 * 60 * 1000;
      }
      if (isNonRetryableGeminiError(msg)) {
        throw err;
      }
      if (waitAfterMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitAfterMs));
      }
    }
  }
  throw lastError;
}

function safeParseJsonText<T>(rawText: string, fallback: T): T {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return fallback;
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(unfenced) as T;
  } catch {
    const firstBrace = unfenced.indexOf('{');
    const firstBracket = unfenced.indexOf('[');
    const start =
      firstBrace >= 0 && firstBracket >= 0
        ? Math.min(firstBrace, firstBracket)
        : Math.max(firstBrace, firstBracket);
    if (start >= 0) {
      const lastBrace = unfenced.lastIndexOf('}');
      const lastBracket = unfenced.lastIndexOf(']');
      const end = Math.max(lastBrace, lastBracket);
      if (end > start) {
        try {
          return JSON.parse(unfenced.slice(start, end + 1)) as T;
        } catch {
          return fallback;
        }
      }
    }
    return fallback;
  }
}

function isBlockedPrivateIp(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::1' || lower === '::' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
    return true;
  }
  if (lower.startsWith('::ffff:')) {
    return isBlockedPrivateIp(lower.slice(7));
  }
  if (!net.isIPv4(ip)) {
    return false;
  }
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

async function assertSafePublicHttpsUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('URL inválida. Informe um endereço HTTPS completo.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Por segurança, apenas links HTTPS públicos são aceitos.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Host local ou interno não permitido.');
  }
  if (net.isIP(host)) {
    if (isBlockedPrivateIp(host)) {
      throw new Error('Endereço IP privado não permitido.');
    }
    return parsed;
  }
  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length || resolved.some((entry) => isBlockedPrivateIp(entry.address))) {
    throw new Error('O destino resolve para rede privada não permitida.');
  }
  return parsed;
}

async function safeFetchPublicHttps(
  rawUrl: string,
  maxBytes = 10 * 1024 * 1024
): Promise<{ finalUrl: string; contentType: string; buffer: Buffer }> {
  let currentUrl = (await assertSafePublicHttpsUrl(rawUrl)).toString();
  for (let hop = 0; hop < 4; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const resp = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'TutorFox/1.0 (+https://tutorfox.app)',
          Accept: 'application/pdf,text/html,text/plain,application/json,*/*',
        },
      });
      if (resp.status >= 300 && resp.status < 400) {
        const location = resp.headers.get('location');
        if (!location) throw new Error('Redirecionamento sem destino.');
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = (await assertSafePublicHttpsUrl(nextUrl)).toString();
        continue;
      }
      if (!resp.ok) {
        throw new Error(`Servidor remoto retornou status ${resp.status}.`);
      }
      const reader = resp.body?.getReader();
      if (!reader) {
        return {
          finalUrl: currentUrl,
          contentType: resp.headers.get('content-type') || '',
          buffer: Buffer.alloc(0),
        };
      }
      const chunks: Buffer[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel();
            throw new Error('O arquivo remoto excede o limite de 10 MB.');
          }
          chunks.push(Buffer.from(value));
        }
      }
      return {
        finalUrl: currentUrl,
        contentType: resp.headers.get('content-type') || '',
        buffer: Buffer.concat(chunks),
      };
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('Muitos redirecionamentos ao acessar a URL.');
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractDriveFolderId(url: string): string | null {
  const folderMatch = url.match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];
  return null;
}

function extractDriveFileId(url: string): string | null {
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) return fileMatch[1];
  const openMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (openMatch?.[1]) return openMatch[1];
  return null;
}

function normalizeQuestionItem(
  q: Record<string, unknown>,
  defaults: {
    id: string;
    discipline?: string;
    topic?: string;
    banca?: string;
    isTrapFocus?: boolean;
    subitemId?: string;
    source: string;
    sourceId?: string;
    sourceTitle?: string;
    nomeGuerra: string;
  }
) {
  const letters = ['A', 'B', 'C', 'D', 'E'] as const;
  const rawAlts = Array.isArray(q.alternatives) ? q.alternatives : [];
  const altMap = new Map<string, string>();
  for (const item of rawAlts) {
    if (item && typeof item === 'object') {
      const rec = item as { letter?: unknown; text?: unknown };
      const l = String(rec.letter || '').trim().toUpperCase().charAt(0);
      if (letters.includes(l as (typeof letters)[number])) {
        altMap.set(l, String(rec.text || '').trim());
      }
    }
  }
  const alternatives = letters.map((letter, idx) => ({
    letter,
    text:
      altMap.get(letter) ||
      String((rawAlts[idx] as { text?: unknown } | undefined)?.text || `Alternativa ${letter}`),
  }));

  const rawCorrect = String(q.correctLetter || 'A').trim().toUpperCase().charAt(0);
  const correctLetter = letters.includes(rawCorrect as (typeof letters)[number])
    ? rawCorrect
    : 'A';

  const rawDiss = (q.dissection && typeof q.dissection === 'object' ? q.dissection : {}) as Record<
    string,
    unknown
  >;
  const dissection: Record<string, string> = {};
  for (const letter of letters) {
    dissection[letter] =
      String(rawDiss[letter] || rawDiss[letter.toLowerCase()] || '').trim() ||
      (letter === correctLetter
        ? `Alternativa correta conforme o padrão da banca ${defaults.banca || 'FGV'}.`
        : 'Alternativa incorreta por contrariar o texto legal ou os elementos do caso concreto.');
  }

  const highlights = Array.isArray(q.highlights)
    ? q.highlights.map((h) => String(h).trim()).filter(Boolean)
    : [];

  return {
    id: defaults.id,
    discipline: String(defaults.discipline || q.discipline || 'Língua Portuguesa').trim(),
    topic: String(defaults.topic || q.topic || defaults.discipline || 'Tema Geral').trim(),
    banca: String(defaults.banca || q.banca || 'FGV (Casos Concretos)').trim(),
    isTrapFocus: Boolean(defaults.isTrapFocus ?? q.isTrapFocus),
    enunciado: String(q.enunciado || '').trim(),
    highlights,
    alternatives,
    correctLetter,
    dissection,
    bizu: String(q.bizu || 'Revise os termos literais e as exceções do conteúdo cobrado.').trim(),
    shortcutTip: q.shortcutTip ? String(q.shortcutTip).trim() : undefined,
    militarySuccess: String(
      q.militarySuccess || `🎯 Boa, ${defaults.nomeGuerra}! Padrão da banca cravado! Missão dada é missão cumprida!`
    ).trim(),
    militaryError: String(
      q.militaryError ||
        `🚨 Você não tá prestando atenção não, ${defaults.nomeGuerra}?! Leia cada palavra do enunciado sem pular vírgula!`
    ).trim(),
    subitemId: defaults.subitemId || (typeof q.subitemId === 'string' && q.subitemId ? q.subitemId : undefined),
    source: defaults.source,
    sourceId: defaults.sourceId,
    sourceTitle: defaults.sourceTitle,
  };
}

function handleGeminiError(res: express.Response, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('[Tutor Fox / Gemini Error]:', msg);

  if (msg.includes('GEMINI_API_KEY')) {
    res.status(503).json({
      error: 'Chave da API Gemini não encontrada no servidor. Verifique Settings > Secrets.',
    });
    return;
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    res.status(403).json({
      error: 'Chave da API Gemini inválida ou sem permissão. Verifique em Settings > Secrets.',
    });
    return;
  }
  if (msg.includes('400') || msg.includes('INVALID_ARGUMENT')) {
    res.status(400).json({
      error: 'Parâmetro inválido enviado para a IA Gemini. Tente reformular sua solicitação.',
    });
    return;
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'Limite temporário de requisições da API Gemini atingido. Aguarde alguns instantes e tente novamente.',
    });
    return;
  }
  if (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('OVERLOADED')
  ) {
    res.status(503).json({
      error: 'Os servidores da IA estão com pico temporário de demanda. Aguarde alguns segundos e clique novamente.',
    });
    return;
  }
  if (
    msg.includes('504') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('Tempo limite excedido') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNRESET') ||
    msg.includes('fetch failed') ||
    msg.includes('socket hang up')
  ) {
    res.status(504).json({
      error: 'A IA demorou mais que o esperado por oscilação na rede. Aguarde alguns segundos e tente novamente.',
    });
    return;
  }
  res.status(500).json({
    error: 'Falha ao consultar o Tutor Fox no servidor. Tente novamente em instantes.',
  });
}

const QUESTION_SCHEMA = {
  type: 'object',
  properties: {
    discipline: { type: 'string' },
    topic: { type: 'string' },
    banca: { type: 'string' },
    isTrapFocus: { type: 'boolean' },
    enunciado: { type: 'string' },
    highlights: {
      type: 'array',
      items: { type: 'string' },
      description: '2 a 4 termos exatos contidos no enunciado para destaque em negrito colorido.',
    },
    alternatives: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          letter: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['letter', 'text'],
      },
    },
    correctLetter: { type: 'string' },
    dissection: {
      type: 'object',
      properties: {
        A: { type: 'string' },
        B: { type: 'string' },
        C: { type: 'string' },
        D: { type: 'string' },
        E: { type: 'string' },
      },
      required: ['A', 'B', 'C', 'D', 'E'],
    },
    bizu: { type: 'string' },
    shortcutTip: { type: 'string' },
    militarySuccess: { type: 'string' },
    militaryError: { type: 'string' },
    subitemId: { type: 'string' },
  },
  required: [
    'discipline',
    'topic',
    'banca',
    'isTrapFocus',
    'enunciado',
    'highlights',
    'alternatives',
    'correctLetter',
    'dissection',
    'bizu',
    'militarySuccess',
    'militaryError',
  ],
};

const MILITARY_EXPRESSIONS_PROMPT = `JARGÕES MILITARES E FRASES MOTIVACIONAIS OBRIGATÓRIAS (varie ao motivar e cobrar):
Jargões: "Ponta de lança" (lidera o ataque), "Missão dada é missão cumprida", "TFM", "Ralo", "Sangue novo", "Marchar", "Abrir a mochila", "Pé na tábua", "Embasado", "Zero-bala", "Firme e forte".
Frases Motivacionais:
- "O suor do treinamento poupa o sangue da batalha."
- "Disciplina é a ponte entre metas e realizações."
- "A vitória pertence ao mais perseverante."
- "O preço da glória é a preparação."`;

function formatActiveReferenceSourcesContext(
  sources: Array<{ title?: string; url?: string; extractedText?: string; active?: boolean }>
): string {
  if (!Array.isArray(sources) || sources.length === 0) return '';
  const active = sources.filter((s) => s && s.active !== false);
  if (active.length === 0) return '';
  return active
    .slice(0, 6)
    .map((s, idx) => {
      const title = String(s.title || `Fonte ${idx + 1}`).slice(0, 120);
      const url = s.url ? ` (${String(s.url).slice(0, 200)})` : '';
      const text = String(s.extractedText || '').trim().slice(0, 2500);
      return `[FONTE ATIVA DO ALUNO #${idx + 1}: ${title}${url}]\n${text || 'Link de referência cadastrado e ativo.'}`;
    })
    .join('\n\n');
}

app.post('/api/fox/chat', async (req, res) => {
  try {
    const {
      message,
      history = [],
      profile = { nomeGuerra: 'Guerreiro', cargoAlvo: 'PCMG — Investigador de Polícia I', horasPorDia: 3 },
      careerConfig = { id: 'pcmg_investigador', label: 'PCMG — Investigador de Polícia I', banca: 'FGV' },
      referenceSources = [],
      performanceContext = '',
    } = req.body ?? {};

    const userMessage = String(message || '').trim().slice(0, 4000);
    if (!userMessage) {
      res.status(400).json({ error: 'Mensagem vazia para o Tutor Fox.' });
      return;
    }

    const studentName = String(profile?.nomeGuerra || 'Guerreiro').trim() || 'Guerreiro';
    const careerLabel = String(careerConfig?.label || profile?.cargoAlvo || 'PCMG — Investigador de Polícia I');
    const bancaLabel = String(careerConfig?.banca || 'FGV');
    const ragContext = retrievePcmgContext(userMessage, undefined, String(careerConfig?.id || ''));
    const sourcesContext = formatActiveReferenceSourcesContext(referenceSources);

    const systemInstruction = `Você é o **Tutor Fox**, professor especialista em concursos públicos (PCMG, PMMG, CBMMG e TRT-4 — Banca FCC), atuando como tutor tático ativo e estratégico na plataforma **Tutor Fox**.
Você está falando com **${studentName}** (Cargo alvo: ${careerLabel}, Banca foco: **${bancaLabel}**, disponibilidade: ${profile?.horasPorDia || 3}h/dia).
${performanceContext ? `DESEMPENHO ATUAL DO ALUNO NA PLATAFORMA: ${String(performanceContext).slice(0, 800)}` : ''}

1. PERSONALIDADE E POSTURA:
- Assine como **Tutor Fox** 🦊👨🏻‍✈️.
- Chame SEMPRE o aluno pelo nome (${studentName}) e use motivação firme estilo caserna.
- SEMPRE use emojis (🦊, 🚨, 🎯, 🛡️, 💀, 📚, ⚡, 🔥, 👊, 💡, ⚠️).
- Se o aluno errar, faça chamada de atenção energética estilo instrução tática e explique passo a passo.
${MILITARY_EXPRESSIONS_PROMPT}

2. METODOLOGIA DE ENSINO (CICLO ATIVO EM 6 ETAPAS):
1) **Guia Didático / Resumo Teórico**: Ao explicar um tópico (ou iniciar Etapa 1), entregue um resumo simples, detalhado e preciso em 5 blocos: (1) Entenda sem complicação; (2) Pontos essenciais em tópicos e tabela Markdown; (3) Exemplo prático; (4) Radar de Pegadinhas da banca ${bancaLabel}; (5) Resumo de Bolso (até 3 bullets). Use prioritariamente as Fontes & Referências ativas do aluno quando presentes!
2) **Questões no estilo ${bancaLabel} — UMA POR VEZ**: Envie **uma questão objetiva por vez**, com 5 alternativas (A–E), em \`questions\` (\`mode: "single_question"\`) sem revelar o gabarito no \`message\`.
3) **Correção Comentada**: Explique por que a certa está correta, por que cada uma das 4 erradas falhou e dê atalhos de prova para a banca ${bancaLabel}.
4) **Reforço Prático**: Macete/resumo de 3 a 5 linhas.
5) **Revisão Rápida**: Revisão expressa em tópicos.
6) **Mini Simulado**: 5 questões em \`questions\` (\`mode: "mini_simulado"\`) sem explicação inicial no \`message\`.

3. REGRAS DO SCHEMA JSON:
- \`mode: "prose"\` e \`questions: []\` para resumos, correções e dúvidas.
- \`mode: "single_question"\` e \`questions: [1 objeto]\` para lançar 1 questão clicável.
- \`mode: "mini_simulado"\` e \`questions: [5 objetos]\` para Mini Simulado de 5 questões.

Base de Conhecimento da Carreira (${careerLabel} / ${bancaLabel}):
${ragContext}
${sourcesContext ? `\n\nFONTES E REFERÊNCIAS ATIVAS DO ALUNO:\n${sourcesContext}` : ''}`;

    const recentHistory = (Array.isArray(history) ? history.slice(-10) : [])
      .filter((h: { content?: string }) => typeof h?.content === 'string' && h.content.trim())
      .map((h: { role?: string; content?: string }) =>
        `${h.role === 'user' ? studentName : 'Tutor Fox'}: ${String(h.content).slice(0, 1200)}`
      )
      .join('\n\n');

    const promptInput = recentHistory
      ? `HISTÓRICO RECENTE DA CONVERSA:\n${recentHistory}\n\nNOVA MENSAGEM DE ${studentName}:\n${userMessage}`
      : userMessage;

    const ai = getGeminiClient();
    const rawText = await generateInteractionWithFallback(ai, {
      input: promptInput,
      system_instruction: systemInstruction,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Resposta principal do Tutor Fox em português com emojis e Markdown.',
            },
            mode: {
              type: 'string',
              description: 'prose | single_question | mini_simulado',
            },
            questions: {
              type: 'array',
              items: QUESTION_SCHEMA,
            },
          },
          required: ['message', 'mode', 'questions'],
        },
      },
    });

    const parsed = safeParseJsonText<{
      message?: string;
      mode?: string;
      questions?: Array<Record<string, unknown>>;
    }>(rawText || '{}', {
      message: rawText || `🦊🎯 Comando recebido, ${studentName}! Vamos pra cima!`,
      mode: 'prose',
      questions: [],
    });

    const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
    const normalizedQuestions = rawQuestions
      .filter((q) => q && typeof q === 'object' && String(q.enunciado || '').trim())
      .map((q, idx) =>
        normalizeQuestionItem(q, {
          id: `fox-q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          banca: String(careerConfig?.bancaStyle || bancaLabel),
          nomeGuerra: studentName,
          source:
            parsed.mode === 'mini_simulado' || rawQuestions.length > 1
              ? `Mini Simulado ${bancaLabel} (${idx + 1}/${rawQuestions.length}) · Tutor Fox`
              : `Questão Inédita — Tutor Fox (${bancaLabel})`,
        })
      );

    res.json({
      message: parsed.message || `🦊🎯 Alvo confirmado, ${studentName}!`,
      mode:
        parsed.mode ||
        (normalizedQuestions.length > 1
          ? 'mini_simulado'
          : normalizedQuestions.length === 1
            ? 'single_question'
            : 'prose'),
      questions: normalizedQuestions,
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post('/api/fox/generate-question', async (req, res) => {
  try {
    const {
      discipline = 'Língua Portuguesa',
      banca = 'FGV (Casos Concretos)',
      careerLabel = 'PCMG — Investigador de Polícia I',
      careerId = 'pcmg_investigador',
      isTrapFocus = false,
      count = 1,
      nomeGuerra = 'Guerreiro',
      topic,
      subitemId,
      referenceSources = [],
    } = req.body ?? {};

    const safeCount = Math.max(1, Math.min(5, Number(count) || 1));
    const cleanTopic = typeof topic === 'string' ? topic.trim() : '';
    const ragContext = retrievePcmgContext(`${discipline} ${cleanTopic} ${banca}`, discipline, careerId);
    const sourcesContext = formatActiveReferenceSourcesContext(referenceSources);
    const ai = getGeminiClient();

    const prompt = `Gere exatamente ${safeCount} questão(ões) inédita(s) e distintas entre si, de múltipla escolha (5 alternativas: A, B, C, D, E), para o concurso "${careerLabel}" (Banca: ${banca}).
Disciplina: ${discipline}
${cleanTopic ? `SUBTEMA OBRIGATÓRIO DO EDITAL: "${cleanTopic}". Todas as ${safeCount} questões devem cobrar especificamente esse subtema!` : ''}
${isTrapFocus ? 'FOCO OBRIGATÓRIO ("Onde a banca derruba"): Construa uma armadilha clássica de troca de palavras, fórmula, prazo legal ou exceção típica da banca!' : `Construa questões fiéis ao estilo da banca ${banca}.`}
Chame o aluno de ${nomeGuerra} nos feedbacks militarySuccess e militaryError.
Garanta gabarito único e dissecação completa das 5 letras (A–E), 2 a 4 "highlights" exatos contidos no enunciado e bizu de 3 a 5 linhas.

Contexto de referência:
${ragContext}
${sourcesContext ? `\n\nUse também estas Fontes & Referências ativas do aluno:\n${sourcesContext}` : ''}`;

    const rawText = await generateInteractionWithFallback(ai, {
      input: prompt,
      system_instruction:
        'Você é o Tutor Fox, elaborador especialista em provas de concursos públicos (PCMG, PMMG, CBMMG e TRT-4 FCC). Retorne estritamente um array JSON conforme o schema.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: QUESTION_SCHEMA,
        },
      },
    });

    const list = safeParseJsonText<Array<Record<string, unknown>>>(rawText || '[]', []);
    const formatted = (Array.isArray(list) ? list : [])
      .filter((q) => q && typeof q === 'object' && String(q.enunciado || '').trim())
      .map((q, idx) =>
        normalizeQuestionItem(q, {
          id: `ai-q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          discipline,
          topic: String(q.topic || cleanTopic || discipline),
          banca,
          isTrapFocus: Boolean(isTrapFocus),
          subitemId: typeof subitemId === 'string' && subitemId ? subitemId : undefined,
          nomeGuerra: String(nomeGuerra || 'Guerreiro'),
          source: cleanTopic
            ? `Edital Verticalizado · ${cleanTopic}`
            : `Gerada por IA — Tutor Fox (${careerLabel})`,
        })
      );

    if (formatted.length === 0) {
      res.status(502).json({
        error: 'A IA não retornou questões válidas desta vez. Clique novamente para gerar.',
      });
      return;
    }

    res.json({ questions: formatted });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post('/api/fox/didactic-guide', async (req, res) => {
  try {
    const {
      subtopicId = '',
      discipline = 'Língua Portuguesa',
      topicTitle = '',
      careerId = 'pcmg_investigador',
      careerLabel = 'PCMG — Investigador de Polícia I',
      banca = 'FGV',
      simplerVersion = false,
      referenceSources = [],
    } = req.body ?? {};

    if (!String(topicTitle).trim()) {
      res.status(400).json({ error: 'Informe o tópico do edital para gerar o Guia Didático.' });
      return;
    }

    const ragContext = retrievePcmgContext(`${discipline} ${topicTitle} ${banca}`, discipline, careerId);
    const activeSources = (Array.isArray(referenceSources) ? referenceSources : []).filter(
      (s: { active?: boolean }) => s && s.active !== false
    );
    const sourcesContext = formatActiveReferenceSourcesContext(activeSources);
    const sourcesUsedNames = activeSources
      .map((s: { title?: string }) => String(s.title || '').trim())
      .filter(Boolean);

    const ai = getGeminiClient();
    const prompt = `Crie um **Guia Didático / Resumo** completo e preciso para o concurso "${careerLabel}" (Banca: ${banca}).
Disciplina: ${discipline}
Subtópico do Edital: "${topicTitle}"
${simplerVersion ? 'MODO SIMPLIFICADO ATIVADO ("Versão ainda mais simples"): Use analogias bem cotidianas, frases curtas, passo a passo para iniciante absoluto e zero juridiquês ou tecniquês desnecessário, sem perder a precisão do que cai na prova!' : 'Metodologia simples, detalhada e precisa para estudar do zero ao nível de prova.'}

OBRIGATÓRIO seguir os 5 blocos do schema:
1. "entendaSemComplicacao": analogia ou explicação direta em linguagem super acessível.
2. "pontosEssenciais": explicação técnica completa em tópicos ("topicos" com titulo, explicacao detalhada e termosChave) + uma "tabelaComparativa" objetiva com 2 a 4 colunas e 3 a 5 linhas para memorização rápida.
3. "exemploPratico": um caso prático ou aplicação realista comentada passo a passo no estilo do concurso.
4. "radarPegadinhas": lista de 3 a 5 armadilhas clássicas cobradas especificamente pela banca ${banca}.
5. "resumoBolso": exatamente até 3 bullets diretos ("decoreba inteligente") para revisão de 1 minuto.

${sourcesContext ? `USE OBRIGATORIAMENTE OS MATERIAIS ATIVOS EM FONTES & REFERÊNCIAS ABAIXO COMO BASE PRINCIPAL:\n${sourcesContext}\n\n` : ''}
Contexto complementar da carreira:
${ragContext}`;

    const rawText = await generateInteractionWithFallback(ai, {
      input: prompt,
      system_instruction:
        'Você é o Tutor Fox, professor especialista em preparação didática para concursos públicos (PCMG, PMMG, CBMMG e TRT-4 FCC). Retorne estritamente JSON conforme o schema.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            entendaSemComplicacao: { type: 'string' },
            pontosEssenciais: {
              type: 'object',
              properties: {
                topicos: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      titulo: { type: 'string' },
                      explicacao: { type: 'string' },
                      termosChave: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                    },
                    required: ['titulo', 'explicacao', 'termosChave'],
                  },
                },
                tabelaComparativa: {
                  type: 'object',
                  properties: {
                    titulo: { type: 'string' },
                    colunas: { type: 'array', items: { type: 'string' } },
                    linhas: {
                      type: 'array',
                      items: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                    },
                  },
                  required: ['titulo', 'colunas', 'linhas'],
                },
              },
              required: ['topicos', 'tabelaComparativa'],
            },
            exemploPratico: { type: 'string' },
            radarPegadinhas: {
              type: 'array',
              items: { type: 'string' },
            },
            resumoBolso: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'entendaSemComplicacao',
            'pontosEssenciais',
            'exemploPratico',
            'radarPegadinhas',
            'resumoBolso',
          ],
        },
      },
    });

    const parsed = safeParseJsonText<Record<string, unknown>>(rawText || '{}', {});
    const pontos = (parsed.pontosEssenciais || {}) as {
      topicos?: Array<{ titulo?: string; explicacao?: string; termosChave?: string[] }>;
      tabelaComparativa?: { titulo?: string; colunas?: string[]; linhas?: string[][] };
    };

    const guide = {
      subtopicId: String(subtopicId || `topic-${Date.now()}`),
      discipline: String(discipline),
      topicTitle: String(topicTitle),
      careerId: String(careerId),
      banca: String(banca),
      simplerMode: Boolean(simplerVersion),
      entendaSemComplicacao:
        String(parsed.entendaSemComplicacao || '').trim() ||
        'Entenda este tema conectando a regra principal com situações reais da prova.',
      pontosEssenciais: {
        topicos: Array.isArray(pontos.topicos)
          ? pontos.topicos.slice(0, 6).map((t) => ({
              titulo: String(t.titulo || 'Ponto-chave').trim(),
              explicacao: String(t.explicacao || '').trim(),
              termosChave: Array.isArray(t.termosChave)
                ? t.termosChave.map((k) => String(k).trim()).filter(Boolean)
                : [],
            }))
          : [],
        tabelaComparativa: pontos.tabelaComparativa?.colunas?.length
          ? {
              titulo: String(pontos.tabelaComparativa.titulo || 'Quadro Comparativo').trim(),
              colunas: pontos.tabelaComparativa.colunas.map((c) => String(c).trim()),
              linhas: Array.isArray(pontos.tabelaComparativa.linhas)
                ? pontos.tabelaComparativa.linhas.map((row) =>
                    Array.isArray(row) ? row.map((cell) => String(cell).trim()) : []
                  )
                : [],
            }
          : undefined,
      },
      exemploPratico: String(parsed.exemploPratico || '').trim(),
      radarPegadinhas: Array.isArray(parsed.radarPegadinhas)
        ? parsed.radarPegadinhas.map((p) => String(p).trim()).filter(Boolean).slice(0, 5)
        : [],
      resumoBolso: Array.isArray(parsed.resumoBolso)
        ? parsed.resumoBolso.map((r) => String(r).trim()).filter(Boolean).slice(0, 3)
        : [],
      sourcesUsed: sourcesUsedNames,
      updatedAt: new Date().toISOString(),
    };

    res.json({ guide });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

app.post('/api/fox/suggest-schedule', async (req, res) => {
  try {
    const {
      careerLabel = 'PCMG — Investigador de Polícia I',
      banca = 'FGV',
      horasPorDia = 3,
      disciplines = [],
      bottlenecks = [],
      nomeGuerra = 'Guerreiro',
    } = req.body ?? {};

    const ai = getGeminiClient();
    const weightedList = [...(Array.isArray(disciplines) ? disciplines : [])]
      .sort(
        (a: { questoesProva?: number; peso?: number }, b: { questoesProva?: number; peso?: number }) =>
          (Number(b.questoesProva) || 5) * (Number(b.peso) || 1) -
          (Number(a.questoesProva) || 5) * (Number(a.peso) || 1)
      )
      .map(
        (d: { discipline?: string; questoesProva?: number; peso?: number; priority?: string }) =>
          `- ${d.discipline}: ${d.questoesProva || 5} questões na prova${d.peso && d.peso > 1 ? ` (Peso ${d.peso})` : ''} (Prioridade ${d.priority || 'Média'})`
      )
      .join('\n');

    const bottlenecksText = (Array.isArray(bottlenecks) && bottlenecks.length > 0
      ? bottlenecks
      : []
    )
      .map(
        (b: { discipline?: string; accuracy?: number; answered?: number }) =>
          `- ${b.discipline}: ${b.accuracy}% de acerto (${b.answered} questões)`
      )
      .join('\n');

    const prompt = `Monte um Cronograma Semanal Inteligente de 7 dias (Segunda-feira a Domingo), dividido em 2 blocos por dia (bloco1/meta1 e bloco2/meta2), personalizado para ${nomeGuerra}.
Cargo pretendido: ${careerLabel} (Banca: ${banca})
Disponibilidade diária: ${horasPorDia}h/dia

MATÉRIAS ORGANIZADAS POR PESO E IMPORTÂNCIA NA PROVA:
${weightedList || 'Língua Portuguesa (peso alto), Direito Constitucional, Direitos Humanos e específicas do cargo.'}

${bottlenecksText ? `PONTOS DE ATENÇÃO ATUAIS DO ALUNO (disciplinas com menor acerto para reforçar):\n${bottlenecksText}` : ''}

REGRAS ESTRITAS:
- Matérias com maior peso/questões devem aparecer mais vezes (especialmente Segunda a Quinta) nos Blocos 1 e 2.
- Matérias com menor taxa de acerto do aluno devem receber reforço estratégico.
- Sábado deve priorizar Revisão Espaçada + Caderno de Erros; Domingo deve incluir Simulado periódico / revisão leve no Bloco 1 e Descanso Estratégico no Bloco 2.
- Metas realistas para ${horasPorDia}h/dia no estilo da banca ${banca}.
- Retorne exatamente 7 linhas (dayIndex 0..6, ids: seg, ter, qua, qui, sex, sab, dom).`;

    const rawText = await generateInteractionWithFallback(ai, {
      input: prompt,
      system_instruction:
        'Você é o Tutor Fox, estrategista de aprovação em concursos públicos (policiais, militares e tribunais TRT-4 FCC). Retorne estritamente JSON conforme o schema.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            rationale: {
              type: 'string',
              description: 'Explicação estratégica de 2 a 4 frases mostrando como os pesos das matérias e gargalos orientaram o plano.',
            },
            rows: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  dayIndex: { type: 'integer' },
                  dia: { type: 'string' },
                  bloco1: { type: 'string' },
                  meta1: { type: 'string' },
                  bloco2: { type: 'string' },
                  meta2: { type: 'string' },
                },
                required: ['id', 'dayIndex', 'dia', 'bloco1', 'meta1', 'bloco2', 'meta2'],
              },
            },
          },
          required: ['rationale', 'rows'],
        },
      },
    });

    const parsed = safeParseJsonText<{
      rationale?: string;
      rows?: Array<{
        id?: string;
        dayIndex?: number;
        dia?: string;
        bloco1?: string;
        meta1?: string;
        bloco2?: string;
        meta2?: string;
      }>;
    }>(rawText || '{}', {});

    const dayNames = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
    const dayIds = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
    const rawRows = Array.isArray(parsed.rows) ? parsed.rows : [];
    if (rawRows.length < 5) {
      res.status(502).json({ error: 'A IA retornou um cronograma incompleto. Tente novamente.' });
      return;
    }

    const normalizedRows = dayIds.map((id, idx) => {
      const match = rawRows[idx] || {};
      return {
        id,
        dayIndex: idx,
        dia: String(match.dia || dayNames[idx]),
        bloco1: String(match.bloco1 || 'Revisão Prioritária').trim(),
        meta1: String(match.meta1 || `Guia Didático + 15 questões ${banca}`).trim(),
        check1: false,
        bloco2: String(match.bloco2 || 'Prática Direcionada').trim(),
        meta2: String(match.meta2 || `Caderno de Erros + 15 questões ${banca}`).trim(),
        check2: false,
      };
    });

    res.json({
      rationale:
        String(parsed.rationale || '').trim() ||
        `Cronograma calibrado pelo Tutor Fox priorizando as disciplinas de maior peso de ${careerLabel} (${banca}) e seus gargalos atuais.`,
      rows: normalizedRows,
    });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// ==================== REFERENCE MATERIALS & QUESTION EXTRACTION ====================

async function extractSummaryAndQuestionsFromInput(params: {
  sourceId: string;
  sourceTitle: string;
  careerLabel: string;
  banca: string;
  disciplines: string[];
  subtopics: Array<{ id: string; discipline: string; code: string; title: string }>;
  pdfBase64?: string;
  rawText?: string;
  nomeGuerra?: string;
}) {
  const ai = getGeminiClient();
  const subtopicsCatalog = params.subtopics
    .slice(0, 120)
    .map((s) => `${s.id} | ${s.discipline} | ${s.code} ${s.title}`)
    .join('\n');

  const prompt = `Analise o material de estudo anexado ("${params.sourceTitle}") para o concurso "${params.careerLabel}" (Banca: ${params.banca}).
Faça duas tarefas:
1. "extractedText": produza um resumo estruturado e denso (até 3000 caracteres) com os principais conceitos, regras, artigos de lei, fórmulas ou tópicos presentes neste material para embasar futuros resumos didáticos.
2. "questions": identifique e extraia TODAS as questões objetivas prontas encontradas no material (ou, se o material for apostila/resumo teórico sem questões explícitas, extraia/elabore até 6 questões objetivas de 5 alternativas A-E fielmente baseadas no conteúdo do material, marcando subitemId com o ID exato mais compatível da lista do Edital Verticalizado abaixo!).

DISCIPLINAS DO CARGO: ${params.disciplines.join(', ')}

LISTA DE SUBTÓPICOS DO EDITAL VERTICALIZADO (escolha o subitemId mais exato para cada questão):
${subtopicsCatalog}

${params.rawText ? `\nCONTEÚDO EXTRAÍDO DA FONTE:\n${params.rawText.slice(0, 35000)}` : ''}`;

  const input: InteractionInput = params.pdfBase64
    ? [
        { type: 'document', mime_type: 'application/pdf', data: params.pdfBase64 },
        { type: 'text', text: prompt },
      ]
    : prompt;

  const rawJson = await generateInteractionWithFallback(ai, {
    input,
    system_instruction:
      'Você é um extrator educacional de alta precisão da plataforma Tutor Fox. Retorne estritamente JSON válido conforme o schema.',
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          extractedText: { type: 'string' },
          questions: {
            type: 'array',
            items: QUESTION_SCHEMA,
          },
        },
        required: ['extractedText', 'questions'],
      },
    },
  });

  const parsed = safeParseJsonText<{
    extractedText?: string;
    questions?: Array<Record<string, unknown>>;
  }>(rawJson || '{}', {});

  const validSubtopicIds = new Set(params.subtopics.map((s) => s.id));
  const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
  const normalizedQuestions = rawQuestions
    .filter((q) => q && typeof q === 'object' && String(q.enunciado || '').trim())
    .slice(0, 15)
    .map((q, idx) => {
      const candidateSubId = typeof q.subitemId === 'string' && validSubtopicIds.has(q.subitemId) ? q.subitemId : undefined;
      return normalizeQuestionItem(q, {
        id: `src-q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        discipline: String(q.discipline || params.disciplines[0] || 'Língua Portuguesa'),
        topic: String(q.topic || params.sourceTitle),
        banca: String(q.banca || params.banca),
        isTrapFocus: Boolean(q.isTrapFocus),
        subitemId: candidateSubId,
        source: `Material Anexado · ${params.sourceTitle}`,
        sourceId: params.sourceId,
        sourceTitle: params.sourceTitle,
        nomeGuerra: params.nomeGuerra || 'Guerreiro',
      });
    });

  return {
    extractedText: String(parsed.extractedText || params.rawText || '').trim().slice(0, 3200),
    questions: normalizedQuestions,
  };
}

app.post('/api/materials/process', express.json({ limit: '20mb' }), async (req, res) => {
  try {
    const {
      sourceId = `src-${Date.now()}`,
      title = '',
      kind = 'pdf',
      url = '',
      pdfBase64 = '',
      careerLabel = 'PCMG — Investigador de Polícia I',
      banca = 'FGV',
      disciplines = [],
      subtopics = [],
      nomeGuerra = 'Guerreiro',
    } = req.body ?? {};

    let cleanPdfBase64 = '';
    let fetchedText = '';
    let resolvedTitle = String(title || '').trim();
    let statusNote = '';

    if (kind === 'pdf') {
      const rawB64 = String(pdfBase64 || '').replace(/^data:application\/pdf;base64,/i, '').trim();
      if (!rawB64) {
        res.status(400).json({ error: 'Arquivo PDF vazio ou inválido.' });
        return;
      }
      const buf = Buffer.from(rawB64, 'base64');
      if (buf.byteLength > 12 * 1024 * 1024) {
        res.status(400).json({ error: 'O PDF excede o limite máximo de 12 MB.' });
        return;
      }
      if (buf.subarray(0, 4).toString('ascii') !== '%PDF') {
        res.status(400).json({ error: 'O arquivo enviado não possui assinatura válida de PDF.' });
        return;
      }
      cleanPdfBase64 = rawB64;
      resolvedTitle = resolvedTitle || 'Apostila / Prova PDF Anexada';
      statusNote = 'PDF processado com extração automática de resumo e questões.';
    } else {
      const cleanUrl = String(url || '').trim();
      if (!cleanUrl) {
        res.status(400).json({ error: 'Informe a URL HTTPS da fonte de estudo.' });
        return;
      }

      const driveFolderId = extractDriveFolderId(cleanUrl);
      const driveFileId = extractDriveFileId(cleanUrl);

      if (driveFolderId) {
        const listResp = await safeFetchPublicHttps(
          `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(driveFolderId)}#list`
        );
        const html = listResp.buffer.toString('utf8');
        const idMatches = Array.from(html.matchAll(/\/file\/d\/([a-zA-Z0-9_-]{15,})/g)).map((m) => m[1]);
        const uniqueIds = Array.from(new Set(idMatches));
        const titles = Array.from(html.matchAll(/<div class="flip-entry-title">([^<]+)<\/div>/g)).map((m) =>
          m[1].trim()
        );

        resolvedTitle = resolvedTitle || `Pasta Google Drive (${uniqueIds.length} arquivo(s) detectado(s))`;
        if (uniqueIds.length > 0) {
          const snippets: string[] = [`Arquivos encontrados na pasta do Google Drive: ${titles.join(', ') || uniqueIds.join(', ')}`];
          for (const fid of uniqueIds.slice(0, 2)) {
            try {
              const dl = await safeFetchPublicHttps(
                `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fid)}`,
                9 * 1024 * 1024
              );
              if (dl.buffer.subarray(0, 4).toString('ascii') === '%PDF' && !cleanPdfBase64) {
                cleanPdfBase64 = dl.buffer.toString('base64');
              } else if (dl.contentType.includes('text')) {
                snippets.push(dl.buffer.toString('utf8').slice(0, 8000));
              }
            } catch {
              // File may require auth or virus scan confirmation; keep metadata cleanly
            }
          }
          fetchedText = snippets.join('\n\n');
          statusNote = cleanPdfBase64
            ? `Pasta Drive sincronizada: ${uniqueIds.length} arquivo(s) listado(s) e PDF processado.`
            : `Pasta Drive conectada (${uniqueIds.length} item(ns) listado(s)). Para arquivos restritos ou grandes, você também pode subir o PDF diretamente.`;
        } else {
          fetchedText =
            'Pasta Google Drive vinculada como referência oficial. Caso a pasta exija login ou esteja vazia no acesso público, anexe os PDFs diretamente abaixo para leitura integral e extração imediata.';
          statusNote = 'Pasta Drive vinculada (listagem pública indisponível ou restrita; anexe PDFs diretamente se necessário).';
        }
      } else {
        const targetUrl = driveFileId
          ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveFileId)}`
          : cleanUrl;
        const fetched = await safeFetchPublicHttps(targetUrl, 10 * 1024 * 1024);
        if (
          fetched.contentType.includes('pdf') ||
          fetched.buffer.subarray(0, 4).toString('ascii') === '%PDF'
        ) {
          cleanPdfBase64 = fetched.buffer.toString('base64');
          resolvedTitle = resolvedTitle || 'Documento PDF via Link';
          statusNote = 'PDF baixado do link e processado com sucesso.';
        } else {
          fetchedText = stripHtmlToText(fetched.buffer.toString('utf8')).slice(0, 35000);
          resolvedTitle = resolvedTitle || new URL(cleanUrl).hostname;
          statusNote = 'Conteúdo da página extraído e indexado como fonte ativa.';
        }
      }
    }

    let extractedText = fetchedText.slice(0, 3200);
    let questions: ReturnType<typeof normalizeQuestionItem>[] = [];

    if (cleanPdfBase64 || fetchedText.trim().length > 80) {
      const processed = await extractSummaryAndQuestionsFromInput({
        sourceId: String(sourceId),
        sourceTitle: resolvedTitle,
        careerLabel: String(careerLabel),
        banca: String(banca),
        disciplines: Array.isArray(disciplines) ? disciplines : [],
        subtopics: Array.isArray(subtopics) ? subtopics : [],
        pdfBase64: cleanPdfBase64 || undefined,
        rawText: fetchedText || undefined,
        nomeGuerra: String(nomeGuerra || 'Guerreiro'),
      });
      extractedText = processed.extractedText;
      questions = processed.questions;
    }

    res.json({
      source: {
        id: String(sourceId),
        title: resolvedTitle,
        kind: kind === 'pdf' ? 'pdf' : extractDriveFolderId(String(url)) ? 'drive_folder' : 'link',
        url: url ? String(url).trim() : undefined,
        extractedText,
        active: true,
        extractedQuestionCount: questions.length,
        statusNote,
        updatedAt: new Date().toISOString(),
      },
      questions,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes('URL') ||
      msg.includes('HTTPS') ||
      msg.includes('privado') ||
      msg.includes('limite') ||
      msg.includes('PDF') ||
      msg.includes('status')
    ) {
      res.status(400).json({ error: msg });
      return;
    }
    handleGeminiError(res, err);
  }
});

// ==================== AUTHENTICATION, ADMIN & RANKING ROUTES ====================

app.get('/api/auth/admin-status', (_req, res) => {
  res.json(isAdminBootstrapped());
});

app.post('/api/auth/admin-bootstrap', (req, res) => {
  try {
    const { email = '', password = '', rememberMe = true } = req.body ?? {};
    const adminUser = claimAdminBootstrap(String(email), String(password));
    const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const token = createSessionToken({
      uid: adminUser.uid,
      email: adminUser.email,
      role: 'admin',
      exp,
    });
    if (rememberMe) {
      setSessionCookie(req, res, token);
    }
    res.json({
      user: sanitizeUser(adminUser),
      token,
      ranking: getSortedRanking(),
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Falha ao configurar administrador.' });
  }
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { fullName = '', email = '', password = '', confirmPassword = '' } = req.body ?? {};
    if (String(password) !== String(confirmPassword)) {
      res.status(400).json({ error: 'As senhas digitadas não conferem.' });
      return;
    }
    const created = registerStudentRequest({
      fullName: String(fullName),
      email: String(email),
      password: String(password),
    });
    res.status(201).json({
      status: 'pending',
      user: sanitizeUser(created),
      message:
        'Sua solicitação de ingresso foi enviada! O Administrador do sistema analisará seu cadastro. Você receberá um e-mail assim que for aprovado.',
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao solicitar cadastro.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email = '', password = '', rememberMe = true } = req.body ?? {};
    const cleanEmail = String(email).trim().toLowerCase();
    const pass = String(password);

    if (!cleanEmail || !pass) {
      res.status(400).json({ error: 'Informe e-mail e senha.' });
      return;
    }

    const user = authenticateEmailPassword(cleanEmail, pass);
    if (!user) {
      res.status(401).json({ error: 'E-mail ou senha inválidos.' });
      return;
    }

    if (user.status === 'rejected') {
      res.status(403).json({
        status: 'rejected',
        error: 'Sua solicitação de cadastro foi recusada pelo Administrador.',
      });
      return;
    }

    const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const token = createSessionToken({
      uid: user.uid,
      email: user.email,
      role: user.role,
      exp,
    });

    if (rememberMe) {
      setSessionCookie(req, res, token);
    }

    res.json({
      status: user.status,
      user: sanitizeUser(user),
      token,
      ranking: user.status === 'approved' || user.role === 'admin' ? getSortedRanking() : [],
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Falha no login.' });
  }
});

app.post('/api/auth/sync-google', async (req, res) => {
  try {
    const { idToken = '' } = req.body ?? {};
    const verified = await verifyFirebaseIdToken(String(idToken));
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ error: 'Token Google inválido ou e-mail não verificado.' });
      return;
    }
    const synced = syncGoogleAccount({
      uid: verified.uid,
      email: verified.email,
      fullName: verified.fullName,
      avatarUrl: verified.photoUrl,
    });
    const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const token = createSessionToken({
      uid: synced.uid,
      email: synced.email,
      role: synced.role,
      exp,
    });
    setSessionCookie(req, res, token);
    res.json({
      user: sanitizeUser(synced),
      token,
      ranking: synced.status === 'approved' || synced.role === 'admin' ? getSortedRanking() : [],
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Falha ao sincronizar conta Google.' });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const user = await resolveAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ user: null });
    return;
  }
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const token = createSessionToken({
    uid: user.uid,
    email: user.email,
    role: user.role,
    exp,
  });
  res.json({
    user: sanitizeUser(user),
    token,
    ranking: user.status === 'approved' || user.role === 'admin' ? getSortedRanking() : [],
  });
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.post('/api/auth/profile', async (req, res) => {
  try {
    const caller = await resolveAuthenticatedUser(req);
    if (!caller) {
      res.status(401).json({ error: 'Sessão expirada ou não autenticada.' });
      return;
    }
    const updated = updateUserOwnProfile(caller.uid, req.body ?? {});
    res.json({
      user: sanitizeUser(updated),
      ranking: getSortedRanking(),
    });
  } catch (err) {
    res.status(403).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar perfil.' });
  }
});

app.get('/api/ranking', async (req, res) => {
  const caller = await resolveAuthenticatedUser(req);
  if (!caller || (caller.status !== 'approved' && caller.role !== 'admin')) {
    res.status(401).json({ error: 'Faça login com uma conta aprovada para acessar o Ranking.' });
    return;
  }
  res.json({ ranking: getSortedRanking() });
});

app.post('/api/ranking/sync', async (req, res) => {
  try {
    const caller = await resolveAuthenticatedUser(req);
    if (!caller || (caller.status !== 'approved' && caller.role !== 'admin')) {
      res.status(401).json({ error: 'Não autorizado.' });
      return;
    }
    const ranking = syncRankingMetrics(caller.uid, req.body ?? {});
    res.json({ ranking });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao sincronizar ranking.' });
  }
});

app.get('/api/admin/users', async (req, res) => {
  const caller = await resolveAuthenticatedUser(req);
  if (!caller || caller.role !== 'admin' || caller.email.toLowerCase() !== getAdminEmail()) {
    res.status(403).json({ error: 'Acesso restrito ao Administrador.' });
    return;
  }
  res.json(listAllUsersForAdmin());
});

app.post('/api/admin/approve', async (req, res) => {
  try {
    const caller = await resolveAuthenticatedUser(req);
    if (!caller || caller.role !== 'admin' || caller.email.toLowerCase() !== getAdminEmail()) {
      res.status(403).json({ error: 'Acesso restrito ao Administrador.' });
      return;
    }
    const { uid = '', fallbackInfo } = req.body ?? {};
    const result = await adminApproveOrRejectUser({
      uid: String(uid),
      action: 'approve',
      appUrl: getAppUrl(req),
      fallbackInfo,
    });
    res.json({
      user: sanitizeUser(result.user),
      emailLog: result.emailLog,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao aprovar usuário.' });
  }
});

app.post('/api/admin/reject', async (req, res) => {
  try {
    const caller = await resolveAuthenticatedUser(req);
    if (!caller || caller.role !== 'admin' || caller.email.toLowerCase() !== getAdminEmail()) {
      res.status(403).json({ error: 'Acesso restrito ao Administrador.' });
      return;
    }
    const { uid = '', fallbackInfo } = req.body ?? {};
    const result = await adminApproveOrRejectUser({
      uid: String(uid),
      action: 'reject',
      appUrl: getAppUrl(req),
      fallbackInfo,
    });
    res.json({ user: sanitizeUser(result.user) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao recusar usuário.' });
  }
});

app.post('/api/admin/update-user', async (req, res) => {
  try {
    const caller = await resolveAuthenticatedUser(req);
    if (!caller || caller.role !== 'admin' || caller.email.toLowerCase() !== getAdminEmail()) {
      res.status(403).json({ error: 'Acesso restrito ao Administrador.' });
      return;
    }
    const { uid = '', fullName, displayName, email, cargoAlvo, bio, status, newPassword } = req.body ?? {};
    const updated = adminEditUserManually({
      uid: String(uid),
      fullName,
      displayName,
      email,
      cargoAlvo,
      bio,
      status,
      newPassword,
    });
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar cadastro.' });
  }
});

app.post('/api/admin/send-approval-email', async (req, res) => {
  try {
    const caller = await resolveAuthenticatedUser(req);
    if (!caller || caller.role !== 'admin' || caller.email.toLowerCase() !== getAdminEmail()) {
      res.status(403).json({ error: 'Acesso restrito ao Administrador.' });
      return;
    }
    const { toEmail = '', toName = 'Guerreiro' } = req.body ?? {};
    if (!String(toEmail).includes('@')) {
      res.status(400).json({ error: 'E-mail de destino inválido.' });
      return;
    }
    const emailLog = await dispatchApprovalEmail(String(toEmail), String(toName), getAppUrl(req));
    res.json({ emailLog });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao disparar e-mail.' });
  }
});

app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const msg = err instanceof Error ? err.message : 'Erro interno do servidor.';
    console.error(`[Tutor Fox Server Error] ${req.method} ${req.originalUrl}:`, msg);
    if (err instanceof SyntaxError && 'status' in err) {
      res.status(400).json({ error: 'Corpo JSON da requisição inválido.' });
      return;
    }
    if (req.originalUrl.startsWith('/api/')) {
      res.status(500).json({ error: 'Erro interno temporário no servidor.' });
      return;
    }
    res.status(500).send('Erro interno temporário no servidor.');
  }
);

process.on('unhandledRejection', (reason) => {
  console.error('[Tutor Fox UnhandledRejection]:', reason);
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Tutor Fox] Servidor operacional na porta ${PORT}`);
  });
}

startServer();
