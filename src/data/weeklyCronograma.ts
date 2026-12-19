import { WeeklyCronogramaRow, ExecutionRuleRow } from '../types/pcmg';

export const DEFAULT_WEEKLY_CRONOGRAMA_ROWS: WeeklyCronogramaRow[] = [
  {
    id: 'seg',
    dayIndex: 0,
    dia: 'Segunda-feira',
    bloco1: 'Língua Portuguesa (10 questões)',
    meta1: 'Teoria/Lei Seca + 15 a 20 questões FGV',
    check1: false,
    bloco2: 'Direito Penal (5 questões)',
    meta2: 'Teoria/Código Penal + 15 questões FGV',
    check2: false,
  },
  {
    id: 'ter',
    dayIndex: 1,
    dia: 'Terça-feira',
    bloco1: 'Informática Básica (8 questões)',
    meta1: 'Resumo prático + 15 a 20 questões FGV',
    check1: false,
    bloco2: 'Direito Processual Penal (5 questões)',
    meta2: 'Teoria/CPP + 15 questões FGV',
    check2: false,
  },
  {
    id: 'qua',
    dayIndex: 2,
    dia: 'Quarta-feira',
    bloco1: 'Direito Constitucional (6 questões)',
    meta1: 'Constituição Federal + 15 questões FGV',
    check1: false,
    bloco2: 'Direito Administrativo (6 questões)',
    meta2: 'Doutrina/Leis + 15 questões FGV',
    check2: false,
  },
  {
    id: 'qui',
    dayIndex: 3,
    dia: 'Quinta-feira',
    bloco1: 'Língua Portuguesa (Reforço FGV)',
    meta1: 'Semântica/Sintaxe + 20 questões FGV',
    check1: false,
    bloco2: 'Lei Orgânica da PCMG (6 questões)',
    meta2: 'Lei Seca grifada + 15 questões FGV',
    check2: false,
  },
  {
    id: 'sex',
    dayIndex: 4,
    dia: 'Sexta-feira',
    bloco1: 'Raciocínio Lógico-Matemático (4–5 questões)',
    meta1: 'Resolução ativa + 15 questões FGV',
    check1: false,
    bloco2: 'Leg. Extravagante + Dir. Humanos (4 questões cada)',
    meta2: 'Lei Seca + 10 questões de cada',
    check2: false,
  },
  {
    id: 'sab',
    dayIndex: 5,
    dia: 'Sábado',
    bloco1: 'Medicina Legal + Criminologia (5 questões cada)',
    meta1: 'Mapas mentais + 10 questões de cada',
    check1: false,
    bloco2: 'Revisão & Caderno de Erros',
    meta2: 'Refazer erros da semana + 30 questões mistas',
    check2: false,
  },
  {
    id: 'dom',
    dayIndex: 6,
    dia: 'Domingo',
    bloco1: 'Simulado Quinzenal / Lei Seca Leve',
    meta1: '70 questões (a cada 15 dias) ou leitura leve',
    check1: false,
    bloco2: 'Descanso Estratégico',
    meta2: 'Recuperação mental total (offline)',
    check2: false,
  },
];

export const DEFAULT_EXECUTION_RULES: ExecutionRuleRow[] = [
  {
    id: 'rule-1',
    etapa: '1. Estudo Ativo (Teoria / Lei Seca)',
    tempoProporcional: '60% (~55 a 70 min)',
    pratica: 'Leitura focada do tópico verticalizado e marcação de pontos-chave no NotebookLM / caderno.',
  },
  {
    id: 'rule-2',
    etapa: '2. Bateria FGV',
    tempoProporcional: '30% (~25 a 35 min)',
    pratica: 'Resolução de 15 a 20 questões inéditas ou anteriores da banca FGV sobre o tema do dia.',
  },
  {
    id: 'rule-3',
    etapa: '3. Registro no Caderno de Erros',
    tempoProporcional: '10% (~10 a 15 min)',
    pratica: 'Anotar o motivo exato de cada erro ou chute para revisão obrigatória no sábado.',
  },
];

/**
 * Returns the Monday-based local week key (YYYY-MM-DD of Monday) so checks reset every Monday.
 */
export function getMondayWeekKey(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dayNum = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dayNum}`;
}

/**
 * Maps JS getDay() (0=Sun..6=Sat) to our row dayIndex (0=Mon..6=Sun).
 */
export function getTodayMondayIndex(date = new Date()): number {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}
