import { CareerId, Discipline, EditalTopic, StudyStage } from '../types/pcmg';
import {
  CAREERS_LIST,
  buildEditalTopicsFromCareerSubjects,
  getCareerConfig,
} from './careersConfig';
import { getInitialMateriasForCareer } from './careerCatalogs';

export const ALL_DISCIPLINES: Discipline[] = Array.from(
  new Set(CAREERS_LIST.flatMap((c) => c.disciplines.map((d) => d.discipline)))
);

export const MINOR_DISCIPLINES: Discipline[] = [
  'Medicina Legal',
  'Criminologia',
  'Informática Básica',
  'Noções de Informática / LGPD',
  'Raciocínio Lógico Matemático',
  'RLM / Estatística',
  'Direitos Humanos',
  'LINDB',
  'DUDH',
  'CADH',
  'Direitos Humanos e Acessibilidade',
  'Regimento Interno TRT-4 e Ética',
  'Literatura Obrigatória',
  'Inglês',
  'Geografia',
  'História',
];

export interface StageDefinition {
  stage: StudyStage;
  code: string;
  label: string;
  subtitle: string;
  description: string;
}

export const STUDY_STAGES: StageDefinition[] = [
  {
    stage: 1,
    code: '01',
    label: 'Começar',
    subtitle: 'Defina sua rotina',
    description: 'Organização de horários, metas diárias, cronograma semanal inteligente e fontes ativas.',
  },
  {
    stage: 2,
    code: '02',
    label: 'Entender',
    subtitle: 'Guia Didático em 5 Blocos',
    description: 'Resumo didático direto ao ponto em 5 blocos, tabelas comparativas, exemplo prático e Radar de Pegadinhas.',
  },
  {
    stage: 3,
    code: '03',
    label: 'Praticar',
    subtitle: 'Enfrente as questões',
    description: 'Baterias fiéis ao estilo da banca do cargo selecionado, alimentando o Caderno de Erros.',
  },
  {
    stage: 4,
    code: '04',
    label: 'Revisar',
    subtitle: 'Fortaleça o aprendizado',
    description: 'Retomada espaçada (24h, 7d, 30d), resumo de bolso e ataque aos alvos do Caderno de Erros.',
  },
  {
    stage: 5,
    code: '05',
    label: 'Avançar',
    subtitle: 'Mantenha a constância',
    description: 'Mini simulados de 5 questões, simulados ponderados por peso e ajuste fino por disciplina.',
  },
];

export interface OfficialResourceLink {
  title: string;
  category: 'Edital & Provas' | 'Materiais Drive & Apostilas' | 'Qconcursos & Bancas' | 'Vídeos & Estratégia';
  url: string;
  note: string;
}

export const OFFICIAL_RESOURCES: OfficialResourceLink[] = [
  {
    title: 'Drive Principal Tutor Fox (Apostilas, Editais e Resumos)',
    category: 'Materiais Drive & Apostilas',
    url: 'https://drive.google.com/drive/folders/1EPq25Kfcq8-tJC36J9rB7gf5TX659DIR?usp=drive_link',
    note: 'Fonte principal pré-carregada para resumos didáticos e extração automática de questões.',
  },
  {
    title: 'Concurso PC-MG (Página Oficial FGV)',
    category: 'Edital & Provas',
    url: 'https://conhecimento.fgv.br/concursos/pcmg24',
    note: 'Editais, comunicados e gabaritos oficiais da banca FGV (PCMG Investigador).',
  },
  {
    title: 'Portal CRS — Polícia Militar de Minas Gerais (PMMG)',
    category: 'Edital & Provas',
    url: 'https://www.policiamilitar.mg.gov.br/portal-pm/crs/principal.action',
    note: 'Editais oficiais do CFSd Soldado e CFO Oficial da PMMG.',
  },
  {
    title: 'Corpo de Bombeiros Militar de Minas Gerais (CBMMG — Concursos)',
    category: 'Edital & Provas',
    url: 'https://www.bombeiros.mg.gov.br/concursos',
    note: 'Editais e comunicados do CFSd Soldado e CFO Oficial do CBMMG (IDECAN / AOCP).',
  },
  {
    title: 'TRT-4 — Tribunal Regional do Trabalho da 4ª Região (Concursos FCC)',
    category: 'Edital & Provas',
    url: 'https://www.trt4.jus.br/portais/trt4/concursos',
    note: 'Editais, Regimento Interno TRT-4 e informações dos cargos de Técnico (TJAA) e Analista (AJAJ) — Banca FCC.',
  },
  {
    title: 'Qconcursos — Carreira Policial & Tribunais (FCC/FGV)',
    category: 'Qconcursos & Bancas',
    url: 'https://www.qconcursos.com',
    note: 'Cadernos filtrados por banca FGV, CRS/FUNDEP, IDECAN, AOCP e FCC.',
  },
];

export function getEditalTopicsForCareer(careerId: CareerId): EditalTopic[] {
  const subjects = getInitialMateriasForCareer(careerId);
  return buildEditalTopicsFromCareerSubjects(careerId, subjects);
}

export function getDisciplinesForCareer(careerId: CareerId): Discipline[] {
  return getCareerConfig(careerId).disciplines.map((d) => d.discipline);
}

export const INITIAL_EDITAL_TOPICS: EditalTopic[] = getEditalTopicsForCareer('pcmg_investigador');
