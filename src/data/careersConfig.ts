import {
  CareerId,
  CareerProfileConfig,
  EditalTopic,
  WeeklyCronogramaRow,
} from '../types/pcmg';

export const DEFAULT_DRIVE_REFERENCE_URL =
  'https://drive.google.com/drive/folders/1EPq25Kfcq8-tJC36J9rB7gf5TX659DIR?usp=drive_link';

export const DEFAULT_CAREER_ID: CareerId = 'pcmg_investigador';

export const CAREERS_LIST: CareerProfileConfig[] = [
  {
    id: 'pcmg_investigador',
    label: 'PCMG — Investigador de Polícia I',
    shortLabel: 'PCMG — Investigador',
    orgao: 'Polícia Civil de Minas Gerais',
    cargo: 'Investigador de Polícia I',
    banca: 'FGV',
    bancaStyle: 'FGV (Casos Concretos)',
    totalQuestions: 70,
    description:
      'Banca FGV com foco em casos concretos, interpretação analítica de texto, Direito Penal, Processual Penal, Lei Orgânica PCMG e disciplinas forenses.',
    disciplines: [
      { discipline: 'Língua Portuguesa', questoesProva: 10, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Informática Básica', questoesProva: 8, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Raciocínio Lógico Matemático', questoesProva: 6, priority: 'Média', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Lei Orgânica da PCMG', questoesProva: 6, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Administrativo', questoesProva: 6, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Constitucional', questoesProva: 6, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Penal', questoesProva: 5, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Processual Penal', questoesProva: 5, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Medicina Legal', questoesProva: 5, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Criminologia', questoesProva: 5, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Legislação Penal e Processual Extravagante', questoesProva: 4, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direitos Humanos', questoesProva: 4, priority: 'Base', categoria: 'Conhecimentos Específicos' },
    ],
  },
  {
    id: 'pmmg_soldado',
    label: 'PMMG — Soldado (CFSd)',
    shortLabel: 'PMMG — Soldado',
    orgao: 'Polícia Militar de Minas Gerais',
    cargo: 'Soldado (CFSd)',
    banca: 'CRS / FUNDEP',
    bancaStyle: 'CRS / FUNDEP (PMMG)',
    totalQuestions: 50,
    description:
      'Banca CRS / FUNDEP: Língua Portuguesa, RLM/Estatística, Inglês, Literatura Obrigatória, Direito Constitucional, LINDB, DUDH e CADH.',
    disciplines: [
      { discipline: 'Língua Portuguesa', questoesProva: 12, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Direito Constitucional', questoesProva: 8, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'RLM / Estatística', questoesProva: 7, priority: 'Média', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Literatura Obrigatória', questoesProva: 5, priority: 'Média', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Inglês', questoesProva: 5, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'LINDB', questoesProva: 5, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'DUDH', questoesProva: 4, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'CADH', questoesProva: 4, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
    ],
  },
  {
    id: 'pmmg_oficial',
    label: 'PMMG — Oficial (CFO)',
    shortLabel: 'PMMG — Oficial',
    orgao: 'Polícia Militar de Minas Gerais',
    cargo: 'Oficial (CFO)',
    banca: 'CRS',
    bancaStyle: 'CRS (PMMG Oficial)',
    totalQuestions: 50,
    description:
      'Banca CRS (nível superior em Direito): foco pesado em Direito Constitucional, Administrativo, Penal, Processual Penal, Penal Militar, Legislação Extravagante e Direitos Humanos.',
    disciplines: [
      { discipline: 'Direito Constitucional', questoesProva: 7, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Penal', questoesProva: 7, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Penal Militar', questoesProva: 6, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Processual Penal', questoesProva: 6, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Língua Portuguesa', questoesProva: 6, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Direito Administrativo', questoesProva: 5, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Legislação Extravagante', questoesProva: 4, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direitos Humanos', questoesProva: 4, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'RLM / Estatística', questoesProva: 3, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Inglês', questoesProva: 2, priority: 'Base', categoria: 'Conhecimentos Básicos' },
    ],
  },
  {
    id: 'cbmmg_soldado',
    label: 'CBMMG — Soldado (CFSd)',
    shortLabel: 'CBMMG — Soldado',
    orgao: 'Corpo de Bombeiros Militar de MG',
    cargo: 'Soldado (CFSd)',
    banca: 'IDECAN / AOCP',
    bancaStyle: 'IDECAN / AOCP (CBMMG)',
    totalQuestions: 50,
    description:
      'Banca IDECAN / AOCP: foco em Português, Matemática, Ciências da Natureza (Física, Química, Biologia), Humanas (Geografia, História) e Direitos Humanos.',
    disciplines: [
      { discipline: 'Língua Portuguesa', questoesProva: 10, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Matemática', questoesProva: 8, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Física', questoesProva: 7, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Química', questoesProva: 6, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Biologia', questoesProva: 6, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direitos Humanos', questoesProva: 5, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Geografia', questoesProva: 4, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'História', questoesProva: 4, priority: 'Base', categoria: 'Conhecimentos Básicos' },
    ],
  },
  {
    id: 'cbmmg_oficial',
    label: 'CBMMG — Oficial (CFO)',
    shortLabel: 'CBMMG — Oficial',
    orgao: 'Corpo de Bombeiros Militar de MG',
    cargo: 'Oficial (CFO)',
    banca: 'IDECAN / AOCP',
    bancaStyle: 'IDECAN / AOCP (CBMMG)',
    totalQuestions: 60,
    description:
      'Banca IDECAN / AOCP: prova exigente com Exatas (Matemática, Física, Química, Biologia), Português + Redação dissertativa, Inglês, Humanas e Direitos Humanos.',
    disciplines: [
      { discipline: 'Língua Portuguesa', questoesProva: 10, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Redação', questoesProva: 10, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Matemática', questoesProva: 8, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Física', questoesProva: 7, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Química', questoesProva: 6, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Biologia', questoesProva: 6, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direitos Humanos', questoesProva: 4, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Geografia', questoesProva: 3, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'História', questoesProva: 3, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Inglês', questoesProva: 3, priority: 'Base', categoria: 'Conhecimentos Básicos' },
    ],
  },
  {
    id: 'trt4_tecnico',
    label: 'TRT-4 — Técnico Judiciário (Área Administrativa)',
    shortLabel: 'TRT-4 — Técnico',
    orgao: 'Tribunal Regional do Trabalho da 4ª Região',
    cargo: 'Técnico Judiciário (TJAA)',
    banca: 'FCC',
    bancaStyle: 'FCC (Literalidade e Casos)',
    totalQuestions: 60,
    description:
      'Banca FCC: 60 questões (30 Conhecimentos Gerais peso 1 + 30 Conhecimentos Específicos peso 2) + Discursiva (20–30 linhas, mín. 6,00). Prioridade máxima para Direito do Trabalho e Processo do Trabalho.',
    disciplines: [
      { discipline: 'Direito do Trabalho', questoesProva: 8, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Processual do Trabalho', questoesProva: 7, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Língua Portuguesa', questoesProva: 14, peso: 1, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Direito Constitucional', questoesProva: 6, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Administrativo', questoesProva: 5, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Noções de Administração Pública', questoesProva: 4, peso: 2, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Raciocínio Lógico Matemático', questoesProva: 6, peso: 1, priority: 'Média', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Noções de Informática / LGPD', questoesProva: 4, peso: 1, priority: 'Média', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Regimento Interno TRT-4 e Ética', questoesProva: 3, peso: 1, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Direitos Humanos e Acessibilidade', questoesProva: 3, peso: 1, priority: 'Base', categoria: 'Conhecimentos Básicos' },
    ],
  },
  {
    id: 'trt4_analista',
    label: 'TRT-4 — Analista Judiciário (Área Judiciária)',
    shortLabel: 'TRT-4 — Analista',
    orgao: 'Tribunal Regional do Trabalho da 4ª Região',
    cargo: 'Analista Judiciário (AJAJ)',
    banca: 'FCC',
    bancaStyle: 'FCC (Literalidade e Casos)',
    totalQuestions: 60,
    description:
      'Banca FCC: 60 questões (30 Gerais peso 1 + 30 Específicas peso 2) + Estudo de Caso/Discursiva (20–30 linhas). Aprofundamento em Trabalho, Processo do Trabalho, Constitucional, Administrativo, Civil e CPC.',
    disciplines: [
      { discipline: 'Direito do Trabalho', questoesProva: 7, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Processual do Trabalho', questoesProva: 6, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Língua Portuguesa', questoesProva: 14, peso: 1, priority: 'Alta', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Direito Constitucional', questoesProva: 5, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Administrativo', questoesProva: 4, peso: 2, priority: 'Alta', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Processual Civil', questoesProva: 4, peso: 2, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Direito Civil', questoesProva: 4, peso: 2, priority: 'Média', categoria: 'Conhecimentos Específicos' },
      { discipline: 'Raciocínio Lógico Matemático', questoesProva: 5, peso: 1, priority: 'Média', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Noções de Informática / LGPD', questoesProva: 4, peso: 1, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Regimento Interno TRT-4 e Ética', questoesProva: 4, peso: 1, priority: 'Base', categoria: 'Conhecimentos Básicos' },
      { discipline: 'Direitos Humanos e Acessibilidade', questoesProva: 3, peso: 1, priority: 'Base', categoria: 'Conhecimentos Básicos' },
    ],
  },
];

export function getDisciplineEffectiveWeight(d: { questoesProva: number; peso?: number }): number {
  return (Number(d.questoesProva) || 0) * (Number(d.peso) || 1);
}

export const CAREERS_BY_ID: Record<CareerId, CareerProfileConfig> = CAREERS_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CareerId, CareerProfileConfig>
);

export function resolveCareerIdFromCargo(cargoAlvo?: string | null): CareerId {
  const normalized = String(cargoAlvo || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized.includes('trt') && (normalized.includes('analista') || normalized.includes('ajaj'))) {
    return 'trt4_analista';
  }
  if (normalized.includes('trt') || normalized.includes('tjaa') || normalized.includes('judiciario')) {
    return 'trt4_tecnico';
  }
  if (normalized.includes('cbmmg') && normalized.includes('oficial')) return 'cbmmg_oficial';
  if (normalized.includes('cbmmg') || normalized.includes('bombeiro')) return 'cbmmg_soldado';
  if (normalized.includes('pmmg') && (normalized.includes('oficial') || normalized.includes('cfo'))) {
    return 'pmmg_oficial';
  }
  if (normalized.includes('pmmg') || normalized.includes('soldado')) return 'pmmg_soldado';
  return 'pcmg_investigador';
}

export function getCareerConfig(careerOrCargo?: string | null): CareerProfileConfig {
  if (careerOrCargo && careerOrCargo in CAREERS_BY_ID) {
    return CAREERS_BY_ID[careerOrCargo as CareerId];
  }
  return CAREERS_BY_ID[resolveCareerIdFromCargo(careerOrCargo)];
}

export function buildWeightedCronogramaForCareer(careerId: CareerId): WeeklyCronogramaRow[] {
  const career = getCareerConfig(careerId);
  const sorted = [...career.disciplines].sort(
    (a, b) => getDisciplineEffectiveWeight(b) - getDisciplineEffectiveWeight(a)
  );
  const pick = (idx: number) => sorted[idx % sorted.length];
  const label = (d: typeof sorted[number]) =>
    `${d.discipline} (${d.questoesProva}q${d.peso && d.peso > 1 ? ` · Peso ${d.peso}` : ''} — ${d.priority})`;

  return [
    {
      id: 'seg',
      dayIndex: 0,
      dia: 'Segunda-feira',
      bloco1: label(pick(0)),
      meta1: `Guia Didático + 20 questões ${career.banca}`,
      check1: false,
      bloco2: label(pick(1)),
      meta2: `Lei Seca / Resumo + 15 questões ${career.banca}`,
      check2: false,
    },
    {
      id: 'ter',
      dayIndex: 1,
      dia: 'Terça-feira',
      bloco1: label(pick(2)),
      meta1: `Teoria objetiva + 15 questões ${career.banca}`,
      check1: false,
      bloco2: label(pick(3)),
      meta2: `Fixação + 15 questões ${career.banca}`,
      check2: false,
    },
    {
      id: 'qua',
      dayIndex: 2,
      dia: 'Quarta-feira',
      bloco1: label(pick(4)),
      meta1: `Mapeamento de tópicos + 15 questões ${career.banca}`,
      check1: false,
      bloco2: label(pick(0)),
      meta2: `Reforço de peso máximo + 15 questões ${career.banca}`,
      check2: false,
    },
    {
      id: 'qui',
      dayIndex: 3,
      dia: 'Quinta-feira',
      bloco1: label(pick(5)),
      meta1: `Resumo em 5 blocos + 15 questões ${career.banca}`,
      check1: false,
      bloco2: label(pick(6)),
      meta2: `Prática dirigida + 15 questões ${career.banca}`,
      check2: false,
    },
    {
      id: 'sex',
      dayIndex: 4,
      dia: 'Sexta-feira',
      bloco1: label(pick(7)),
      meta1: `Pontos-chave de prova + 15 questões ${career.banca}`,
      check1: false,
      bloco2: label(pick(8)),
      meta2: `Bateria direcionada + 15 questões ${career.banca}`,
      check2: false,
    },
    {
      id: 'sab',
      dayIndex: 5,
      dia: 'Sábado',
      bloco1: `${pick(9).discipline} + Revisão das Matérias de Peso`,
      meta1: `Revisão espaçada + 20 questões ${career.banca}`,
      check1: false,
      bloco2: 'Revisão & Caderno de Erros',
      meta2: 'Refazer erros da semana + 25 questões mistas',
      check2: false,
    },
    {
      id: 'dom',
      dayIndex: 6,
      dia: 'Domingo',
      bloco1: `Simulado ${career.shortLabel}`,
      meta1: `${career.totalQuestions} questões (quinzenal) ou revisão leve`,
      check1: false,
      bloco2: 'Descanso Estratégico',
      meta2: 'Recuperação mental total (offline)',
      check2: false,
    },
  ];
}

export function buildEditalTopicsFromCareerSubjects(
  careerId: CareerId,
  subjects: Array<{ name: string; questoesProva: number; items: Array<{ id: string; code: string; title: string }> }>
): EditalTopic[] {
  const career = getCareerConfig(careerId);
  const weightMap = new Map(career.disciplines.map((d) => [d.discipline, d]));
  const topics: EditalTopic[] = [];

  for (const subj of subjects) {
    const meta = weightMap.get(subj.name);
    const priority: EditalTopic['priority'] =
      meta?.priority === 'Alta' ? 'Essencial' : meta?.priority === 'Média' ? 'Alta' : 'Média';
    const topItems = subj.items.slice(0, 4);
    for (const item of topItems) {
      topics.push({
        id: `${careerId}-${item.id}`,
        discipline: subj.name,
        title: `${item.code} ${item.title}`.trim(),
        priority,
        entender: false,
        praticar: false,
        revisar: false,
      });
    }
  }
  return topics;
}
