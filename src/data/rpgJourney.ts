import { Discipline, UserStats, WeeklySkillProgress } from '../types/pcmg';

export const DEFAULT_TACTICAL_AVATAR =
  '/src/assets/images/avatar_aluno_pcmg_1796138832557.jpg';

export const READY_MADE_AVATARS: Array<{ id: string; url: string; label: string }> = Array.from(
  { length: 54 },
  (_, index) => {
    const num = String(index + 1).padStart(2, '0');
    return {
      id: `avatar-${num}`,
      url: `/assets/avatars/avatar_${num}.png`,
      label: `Avatar ${num}`,
    };
  }
);

export interface RpgLevelDefinition {
  level: number;
  classe: string;
  diasLiquidos: string;
  minDays: number;
  minXp: number;
  foco: string;
  descricao: string;
}

export const RPG_JOURNEY_LEVELS: RpgLevelDefinition[] = [
  {
    level: 1,
    classe: 'Novato da Guilda',
    diasLiquidos: 'Dia 1 ao 3',
    minDays: 0,
    minXp: 0,
    foco: 'Despertar',
    descricao:
      'Os 3 primeiros dias para montar o equipamento (cronograma, PDFs, leis) e entrar no campo de batalha sem hesitar.',
  },
  {
    level: 2,
    classe: 'Rastreador de Pistas',
    diasLiquidos: 'Dia 4 ao 8',
    minDays: 4,
    minXp: 60,
    foco: 'Olhar Aguçado',
    descricao:
      'Você começa a entender a linguagem jurídica e a identificar os padrões básicos das matérias.',
  },
  {
    level: 3,
    classe: 'Batedor Urbano',
    diasLiquidos: 'Dia 9 ao 15',
    minDays: 9,
    minXp: 150,
    foco: 'Mobilidade',
    descricao:
      'Completou duas semanas firmes. Já transita entre Português, Informática e Direito sem travar na troca de blocos.',
  },
  {
    level: 4,
    classe: 'Investigador Sênior',
    diasLiquidos: 'Dia 16 ao 24',
    minDays: 16,
    minXp: 280,
    foco: 'Autonomia Tática',
    descricao:
      'Compromisso blindado e foco total. Você já explora o edital com independência, caça seus próprios erros e ajusta a rota sozinho.',
  },
  {
    level: 5,
    classe: 'Analista Forense',
    diasLiquidos: 'Dia 25 ao 34',
    minDays: 25,
    minXp: 450,
    foco: 'Leitura Fria',
    descricao:
      'Sabe dissecar o enunciado da FGV, separar o que é distração do que é o núcleo da questão e aplicar a lei seca com precisão.',
  },
  {
    level: 6,
    classe: 'Caçador de Pegadinhas',
    diasLiquidos: 'Dia 35 ao 45',
    minDays: 35,
    minXp: 660,
    foco: 'Instinto de Defesa',
    descricao:
      'Reconhece de longe as alterações sutis de palavras nas alternativas e não cai mais em armadilhas clássicas da banca.',
  },
  {
    level: 7,
    classe: 'Agente de Inteligência',
    diasLiquidos: 'Dia 46 ao 56',
    minDays: 46,
    minXp: 920,
    foco: 'Visão Sistêmica',
    descricao:
      'Cruza conteúdos de Direito Penal, Processo Penal e Legislação Extravagante em casos complexos com naturalidade.',
  },
  {
    level: 8,
    classe: 'Especialista de Elite',
    diasLiquidos: 'Dia 57 ao 67',
    minDays: 57,
    minXp: 1220,
    foco: 'Domínio de Arsenal',
    descricao:
      'Alta taxa de acerto nos simulados. Matérias específicas (Medicina Legal, Criminologia, Lei Orgânica) viram pontos garantidos.',
  },
  {
    level: 9,
    classe: 'Mestre Inquisidor',
    diasLiquidos: 'Dia 68 ao 74',
    minDays: 68,
    minXp: 1560,
    foco: 'Controle Absoluto',
    descricao:
      'Reta final de 3 meses. Você resolve provas cronometradas com sangue frio, gerenciando o tempo e a energia mental.',
  },
  {
    level: 10,
    classe: 'Lenda do Distintivo',
    diasLiquidos: 'Dia 75 ao 78+',
    minDays: 75,
    minXp: 1950,
    foco: 'Nível Máximo (Boss Fight)',
    descricao:
      'Preparação concluída no ciclo de 3 meses. Você entra na prova com a mentalidade de quem zerou o mapa do edital.',
  },
];

export interface JourneyProgressSummary {
  totalXp: number;
  currentLevel: RpgLevelDefinition;
  nextLevel: RpgLevelDefinition | null;
  previousTitles: string[];
  xpInLevel: number;
  xpNeededForLevel: number;
  xpToNext: number;
  percentInLevel: number;
  effectiveStudyDays: number;
}

export function computeJourneyProgress(stats: UserStats): JourneyProgressSummary {
  const effectiveStudyDays = Math.max(
    stats.streakDays || 0,
    Array.isArray(stats.studyDaysHistory) ? stats.studyDaysHistory.length : 0
  );

  // XP earned from study days, study time, questions answered and correct hits
  const studyHoursXp = Math.floor((stats.totalStudySeconds || 0) / 1800) * 15;
  const totalXp =
    effectiveStudyDays * 25 +
    (stats.totalAnswered || 0) * 5 +
    (stats.totalCorrect || 0) * 10 +
    studyHoursXp;

  let currentIdx = 0;
  for (let i = 0; i < RPG_JOURNEY_LEVELS.length; i++) {
    const lvl = RPG_JOURNEY_LEVELS[i];
    if (totalXp >= lvl.minXp || effectiveStudyDays >= lvl.minDays) {
      if (i > 0 || totalXp >= lvl.minXp) {
        currentIdx = i;
      }
    }
  }

  const currentLevel = RPG_JOURNEY_LEVELS[currentIdx];
  const nextLevel =
    currentIdx < RPG_JOURNEY_LEVELS.length - 1
      ? RPG_JOURNEY_LEVELS[currentIdx + 1]
      : null;

  const previousTitles = RPG_JOURNEY_LEVELS.slice(0, currentIdx).map((l) => l.classe);

  if (!nextLevel) {
    return {
      totalXp,
      currentLevel,
      nextLevel: null,
      previousTitles,
      xpInLevel: totalXp - currentLevel.minXp,
      xpNeededForLevel: Math.max(1, totalXp - currentLevel.minXp),
      xpToNext: 0,
      percentInLevel: 100,
      effectiveStudyDays,
    };
  }

  const span = Math.max(1, nextLevel.minXp - currentLevel.minXp);
  const progressRaw = Math.max(0, totalXp - currentLevel.minXp);
  const xpInLevel = Math.min(span, progressRaw);
  const xpToNext = Math.max(0, nextLevel.minXp - totalXp);
  const percentInLevel = Math.min(100, Math.round((xpInLevel / span) * 100));

  return {
    totalXp,
    currentLevel,
    nextLevel,
    previousTitles,
    xpInLevel,
    xpNeededForLevel: span,
    xpToNext,
    percentInLevel,
    effectiveStudyDays,
  };
}

export type SkillBranchId = 'percepcao' | 'logica' | 'codigo_honra' | 'ciencia_oculta';

export interface SkillTreeBranch {
  id: SkillBranchId;
  attributeName: string;
  badgeTitle: string;
  badgeImage: string;
  disciplinesLabel: string;
  disciplines: Discipline[];
  accentColor: string;
  softBg: string;
  description: string;
}

export const SKILL_TREE_BRANCHES: SkillTreeBranch[] = [
  {
    id: 'percepcao',
    attributeName: 'Percepção',
    badgeTitle: 'Perito em Percepção',
    badgeImage: '/assets/badges/percepcao.png',
    disciplinesLabel: 'Português, Literatura, Inglês & Redação',
    disciplines: ['Língua Portuguesa', 'Literatura Obrigatória', 'Inglês', 'Redação'],
    accentColor: '#1D4ED8',
    softBg: 'rgba(37, 99, 235, 0.12)',
    description:
      'Linguagens e Interpretação de Textos lideram seus acertos na semana.',
  },
  {
    id: 'logica',
    attributeName: 'Arcanismo / Lógica',
    badgeTitle: 'Perito em Lógica',
    badgeImage: '/assets/badges/logica.png',
    disciplinesLabel: 'RLM, Matemática, Física, Química & Informática',
    disciplines: [
      'Informática Básica',
      'Raciocínio Lógico Matemático',
      'RLM / Estatística',
      'Matemática',
      'Física',
      'Química',
    ],
    accentColor: '#B45309',
    softBg: 'rgba(217, 119, 6, 0.12)',
    description:
      'Exatas, Raciocínio Lógico e Informática lideram seus acertos na semana.',
  },
  {
    id: 'codigo_honra',
    attributeName: 'Código de Honra',
    badgeTitle: 'Guardião do Código de Honra',
    badgeImage: '/assets/badges/codigo_honra.png',
    disciplinesLabel: 'Direitos, Legislação, História & Geografia',
    disciplines: [
      'Direito Penal',
      'Direito Processual Penal',
      'Direito Penal Militar',
      'Direito Constitucional',
      'Direito Administrativo',
      'Lei Orgânica da PCMG',
      'Legislação Penal e Processual Extravagante',
      'Legislação Extravagante',
      'Direitos Humanos',
      'LINDB',
      'DUDH',
      'CADH',
      'Geografia',
      'História',
    ],
    accentColor: '#991B1B',
    softBg: 'rgba(185, 28, 28, 0.12)',
    description:
      'Direitos, Legislação e Humanidades lideram seus acertos na semana.',
  },
  {
    id: 'ciencia_oculta',
    attributeName: 'Ciência Oculta',
    badgeTitle: 'Mestre em Ciência Oculta',
    badgeImage: '/assets/badges/ciencia_oculta.png',
    disciplinesLabel: 'Medicina Legal, Criminologia & Biologia',
    disciplines: ['Medicina Legal', 'Criminologia', 'Biologia'],
    accentColor: '#065F46',
    softBg: 'rgba(4, 120, 87, 0.12)',
    description:
      'Ciências Forenses e Biológicas lideram seus acertos na semana.',
  },
];

export interface BranchWeeklyScore {
  branch: SkillTreeBranch;
  weeklyCorrect: number;
  topDiscipline: Discipline;
  topDisciplineCorrect: number;
}

export interface WeeklySkillBadgeSummary {
  weekKey: string;
  totalWeeklyCorrect: number;
  earnedBranch: BranchWeeklyScore | null;
  branches: BranchWeeklyScore[];
}

export function computeWeeklySkillBadge(
  weeklyProgress: WeeklySkillProgress
): WeeklySkillBadgeSummary {
  const counts = weeklyProgress.correctByDiscipline || ({} as Record<Discipline, number>);

  const branches: BranchWeeklyScore[] = SKILL_TREE_BRANCHES.map((branch) => {
    let sum = 0;
    let topDiscipline = branch.disciplines[0];
    let topDisciplineCorrect = -1;

    for (const disc of branch.disciplines) {
      const val = counts[disc] || 0;
      sum += val;
      if (val > topDisciplineCorrect) {
        topDisciplineCorrect = val;
        topDiscipline = disc;
      }
    }

    return {
      branch,
      weeklyCorrect: sum,
      topDiscipline,
      topDisciplineCorrect: Math.max(0, topDisciplineCorrect),
    };
  });

  const totalWeeklyCorrect = branches.reduce((acc, item) => acc + item.weeklyCorrect, 0);

  if (totalWeeklyCorrect === 0) {
    return {
      weekKey: weeklyProgress.weekKey,
      totalWeeklyCorrect: 0,
      earnedBranch: null,
      branches,
    };
  }

  // Winner = branch with most weekly correct answers (tie-break: highest single discipline count, then order)
  const sorted = [...branches].sort((a, b) => {
    if (b.weeklyCorrect !== a.weeklyCorrect) return b.weeklyCorrect - a.weeklyCorrect;
    return b.topDisciplineCorrect - a.topDisciplineCorrect;
  });

  return {
    weekKey: weeklyProgress.weekKey,
    totalWeeklyCorrect,
    earnedBranch: sorted[0],
    branches,
  };
}
