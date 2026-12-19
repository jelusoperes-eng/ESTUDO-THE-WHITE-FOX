import { CareerId, QuestionItem } from '../types/pcmg';

export type SimuladoPackCategory =
  | 'Simulado Completo'
  | 'Prova Oficial'
  | 'Mini Simulado'
  | 'Caderno Temático';

export interface SimuladoPackMeta {
  id: string;
  title: string;
  shortLabel: string;
  category: SimuladoPackCategory;
  file: string;
  banca: string;
  durationMinutes: number;
  hasComments: boolean;
  questionIds: string[];
  questionCount: number;
  sourcePdf?: string;
}

export interface PmmgSimuladosIndex {
  generatedAt: string;
  totalQuestions: number;
  files: string[];
  byDiscipline: Record<string, number>;
  packs: SimuladoPackMeta[];
}

export const PMMG_EXTRACTED_CAREERS: CareerId[] = [
  'pmmg_soldado',
  'pmmg_oficial',
  'pcmg_investigador',
];

let cachedIndex: PmmgSimuladosIndex | null = null;
let indexPromise: Promise<PmmgSimuladosIndex | null> | null = null;
const fileCache = new Map<string, QuestionItem[]>();
const filePromises = new Map<string, Promise<QuestionItem[]>>();

export function getSourceGroupLabel(q: QuestionItem): string {
  const title = (q.sourceTitle || q.source || '').trim();
  if (/caveira/i.test(title)) return 'Projeto Caveira (Simulados 1–7)';
  if (/at[eé]\s+a\s+farda/i.test(title)) return 'Projeto Até a Farda (Simulados 1–15)';
  if (/simulado\s+comentado\s+pmmg/i.test(title)) return 'Simulados Comentados PMMG (#1–#6)';
  if (/gabaritando\s+cfsd/i.test(title)) return 'Gabaritando CFSd PMMG 2024';
  if (/simulado\s+especial\s+35/i.test(title)) return 'Simulado Especial Surpresa (35Q)';
  if (/gran\)|edi[cç][aã]o\s+[14]\s+\(50q\)/i.test(title)) return 'Simulados Completos PMMG 2024 (Extras)';
  if (/amostra\s+pmmg/i.test(title)) return 'Simulados Amostra PMMG 2023/2024';
  if (/simulado.*oba|oba.*202[45]|oba.*04/i.test(title)) return 'Simulados OBA 2024/2025';
  if (/revisional\s+de\s+rlm/i.test(title)) return 'Simuladão Revisional RLM 2025';
  if (/fl[aá]vio\s+souza/i.test(title)) return 'Português OBA — Flávio Souza';
  if (/quest[oõ]es\s+de\s+portugu[eê]s/i.test(title)) return 'Caderno Português (43Q)';
  if (/quest[oõ]es\s+de\s+lindb/i.test(title)) return 'Caderno LINDB (Extra)';
  if (/apostila.*cfsd.*2023/i.test(title)) return 'Apostila de Exercícios CFSd 2023';
  if (/simulado completo pmmg 2024/i.test(title)) return 'Simulado Completo PMMG 2024';
  if (/prova oficial.*cfsd/i.test(title)) return 'Prova Oficial CFSd/2022';
  if (/acertando a prova/i.test(title)) return 'RLM Acertando a Prova 2024';
  if (/mini simulado/i.test(title)) return 'Mini Simulados Diretriz';
  if (/cfo\/2025/i.test(title)) return 'Questões CFO/2025 (Fotos)';
  if (/oba/i.test(title)) return 'Cadernos OBA (Literatura / DH)';
  if (/adjunto adnominal/i.test(title)) return 'LP — Adjunto x Complemento';
  return title || 'Fontes Anexadas';
}

export function careerUsesExtractedPmmgBank(careerId: CareerId): boolean {
  return careerId === 'pmmg_soldado' || careerId === 'pmmg_oficial';
}

export async function loadSimuladosIndex(): Promise<PmmgSimuladosIndex | null> {
  if (cachedIndex) return cachedIndex;
  if (indexPromise) return indexPromise;

  indexPromise = fetch('/data/pmmg_simulados_index.json', { cache: 'default' })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as PmmgSimuladosIndex;
      if (!data || !Array.isArray(data.packs)) return null;
      cachedIndex = data;
      return data;
    })
    .catch(() => null)
    .finally(() => {
      indexPromise = null;
    });

  return indexPromise;
}

export async function loadExtractedFile(fileName: string): Promise<QuestionItem[]> {
  if (!fileName || !/^[a-z0-9_.-]+\.json$/i.test(fileName)) return [];
  const cached = fileCache.get(fileName);
  if (cached) return cached;

  const inflight = filePromises.get(fileName);
  if (inflight) return inflight;

  const promise = fetch(`/data/${fileName}`, { cache: 'default' })
    .then(async (res) => {
      if (!res.ok) return [];
      const data = (await res.json()) as QuestionItem[];
      if (!Array.isArray(data)) return [];
      fileCache.set(fileName, data);
      return data;
    })
    .catch(() => [])
    .finally(() => {
      filePromises.delete(fileName);
    });

  filePromises.set(fileName, promise);
  return promise;
}

export async function loadExtractedBank(files?: string[]): Promise<QuestionItem[]> {
  let targetFiles = files;
  if (!targetFiles || targetFiles.length === 0) {
    const idx = await loadSimuladosIndex();
    targetFiles = idx?.files || [
      'pmmg_caveira.json',
      'pmmg_monster.json',
      'pmmg_cfsd2022.json',
      'pmmg_minis.json',
      'pmmg_cadernos.json',
      'pmmg_apostila.json',
      'pmmg_ate_a_farda.json',
      'pmmg_simulados_extras.json',
      'pmmg_oba_extras.json',
      'pmmg_tematicos_extras.json',
    ];
  }
  const chunks = await Promise.all(targetFiles.map((f) => loadExtractedFile(f)));
  return chunks.flat();
}

export async function loadAllExtractedQuestions(): Promise<QuestionItem[]> {
  return loadExtractedBank();
}

export async function loadPackQuestions(pack: SimuladoPackMeta): Promise<QuestionItem[]> {
  const list = await loadExtractedFile(pack.file);
  if (list.length === 0) return [];
  const byId = new Map(list.map((q) => [q.id, q]));
  return pack.questionIds
    .map((id) => byId.get(id))
    .filter((q): q is QuestionItem => Boolean(q));
}
