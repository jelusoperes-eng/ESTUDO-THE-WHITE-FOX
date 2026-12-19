import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Lock, RotateCcw, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  CareerProfileConfig,
  ChatMessage,
  DidacticGuideData,
  Discipline,
  MateriaSubject,
  QuestionItem,
  QuestionLetter,
  ReferenceSourceItem,
  StudyStage,
  UserProfile,
  UserStats,
} from '../types/pcmg';
import { getDisciplineEffectiveWeight } from '../data/careersConfig';
import { playTacticalAlertSound } from '../utils/sound';
import { DidacticGuidePanel } from './DidacticGuidePanel';
import { InteractiveQuestionCard } from './InteractiveQuestionCard';

interface FoxChatModuleProps {
  profile: UserProfile;
  careerConfig: CareerProfileConfig;
  materiasCatalog: MateriaSubject[];
  referenceSources: ReferenceSourceItem[];
  didacticGuides: Record<string, DidacticGuideData>;
  customQuestions: QuestionItem[];
  activeStage: StudyStage;
  onSelectStage: (stage: StudyStage) => void;
  chatHistory: ChatMessage[];
  setChatHistory: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onRecordAnswer: (question: QuestionItem, letter: QuestionLetter) => boolean;
  onSaveGuide: (guide: DidacticGuideData) => void;
  onSaveToNotebook: (subjectId: string, subtopicId: string, guide: DidacticGuideData) => void;
  onAddCustomQuestions: (questions: QuestionItem[]) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  simuladoLocked: boolean;
  pendingQuickLaunch: {
    discipline: Discipline;
    stage: StudyStage;
    promptText: string;
  } | null;
  onConsumeQuickLaunch: () => void;
  onGoToSimulados: () => void;
  stats?: UserStats;
  accuracyRate?: number;
  bottlenecks?: Array<{ discipline: Discipline; rate: number | null; answered: number }>;
}

function renderInlineFormatted(text: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s]+)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${match.index}-${token.length}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} style={{ color: 'var(--marca)' }} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="font-mono-tabular rounded px-1.5 py-0.5 text-[12px]"
          style={{
            backgroundColor: 'var(--bg-card)',
            color: 'var(--primaria)',
          }}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const mdLink = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(token);
      if (mdLink) {
        nodes.push(
          <a
            key={key}
            href={mdLink[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold hover:opacity-80"
            style={{ color: 'var(--primaria)' }}
          >
            {mdLink[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith('http://') || token.startsWith('https://')) {
      const cleanUrl = token.replace(/[.,;!?)]+$/, '');
      const trailing = token.slice(cleanUrl.length);
      nodes.push(
        <React.Fragment key={key}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline break-all hover:opacity-80"
            style={{ color: 'var(--primaria)' }}
          >
            {cleanUrl}
          </a>
          {trailing}
        </React.Fragment>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function isTableDividerLine(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function renderFormattedProse(text: string): React.ReactNode {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      blocks.push(<div key={`sp-${i}`} className="h-1.5" />);
      i += 1;
      continue;
    }

    // Markdown table detection
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableDividerLine(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().includes('|') && lines[j].trim() !== '') {
        rows.push(splitTableRow(lines[j]));
        j += 1;
      }

      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-2 overflow-x-auto rounded-lg border"
          style={{
            borderColor: 'var(--borda)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr style={{ backgroundColor: 'var(--destaque-suave)' }}>
                {headers.map((h, hIdx) => (
                  <th
                    key={hIdx}
                    className="border-b px-3 py-2 font-bold"
                    style={{
                      borderColor: 'var(--borda)',
                      color: 'var(--marca)',
                    }}
                  >
                    {renderInlineFormatted(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  style={{
                    backgroundColor: rIdx % 2 === 1 ? 'var(--bg-superficie)' : 'transparent',
                  }}
                >
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="border-b px-3 py-2 align-top leading-snug"
                      style={{
                        borderColor: 'var(--borda)',
                        color: 'var(--texto-principal)',
                      }}
                    >
                      {renderInlineFormatted(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      i = j;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      blocks.push(
        <p
          key={`hd-${i}`}
          className={`font-display font-extrabold pt-1 ${
            level === 1 ? 'text-base' : level === 2 ? 'text-[15px]' : 'text-sm'
          }`}
          style={{ color: 'var(--marca)' }}
        >
          {renderInlineFormatted(headingMatch[2])}
        </p>
      );
      i += 1;
      continue;
    }

    // Blockquote / Bizu callout
    if (trimmed.startsWith('>')) {
      blocks.push(
        <div
          key={`bq-${i}`}
          className="rounded-lg border px-3 py-2 text-xs sm:text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            color: 'var(--texto-principal)',
          }}
        >
          {renderInlineFormatted(trimmed.replace(/^>\s*/, ''))}
        </div>
      );
      i += 1;
      continue;
    }

    // Bullet / Numbered lists
    const bulletMatch = /^([-*•])\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      blocks.push(
        <div key={`ul-${i}`} className="flex items-start gap-2 pl-1">
          <span className="mt-0.5 text-xs font-bold" style={{ color: 'var(--primaria)' }}>
            •
          </span>
          <span className="flex-1 leading-relaxed">{renderInlineFormatted(bulletMatch[2])}</span>
        </div>
      );
      i += 1;
      continue;
    }

    const orderedMatch = /^(\d+[.)])\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      blocks.push(
        <div key={`ol-${i}`} className="flex items-start gap-2 pl-1">
          <span
            className="font-mono-tabular mt-0.5 text-xs font-bold shrink-0"
            style={{ color: 'var(--marca)' }}
          >
            {orderedMatch[1]}
          </span>
          <span className="flex-1 leading-relaxed">{renderInlineFormatted(orderedMatch[2])}</span>
        </div>
      );
      i += 1;
      continue;
    }

    // Standard paragraph
    blocks.push(
      <p key={`p-${i}`} className="whitespace-pre-wrap leading-relaxed">
        {renderInlineFormatted(line)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-1.5 text-sm">{blocks}</div>;
}

function getQuestionsFromMessage(msg: ChatMessage): QuestionItem[] {
  if (Array.isArray(msg.questions) && msg.questions.length > 0) {
    return msg.questions;
  }
  if (msg.question) {
    return [msg.question];
  }
  return [];
}

function buildHistorySummaryForModel(messages: ChatMessage[], studentName: string) {
  return messages.slice(-16).map((m) => {
    const qs = getQuestionsFromMessage(m);
    let content = m.content;
    if (m.role === 'fox' && qs.length > 0) {
      const qSummary = qs
        .map((q, idx) => {
          const picked = m.answeredLetters?.[q.id] ?? (qs.length === 1 ? m.answeredLetter : undefined);
          const status = picked
            ? picked === q.correctLetter
              ? `${studentName} clicou na alternativa ${picked} e ACERTOU`
              : `${studentName} clicou na alternativa ${picked} e ERROU (gabarito era ${q.correctLetter})`
            : 'Aguardando resposta';
          return `[Questão ${idx + 1} - ${q.discipline}/${q.topic}: "${q.enunciado.slice(0, 140)}..." | Gabarito: ${q.correctLetter} | Status: ${status}]`;
        })
        .join('\n');
      content = `${content}\n${qSummary}`;
    }
    return {
      role: m.role,
      content,
    };
  });
}

export const FoxChatModule: React.FC<FoxChatModuleProps> = ({
  profile,
  careerConfig,
  materiasCatalog,
  referenceSources,
  didacticGuides,
  customQuestions,
  chatHistory,
  setChatHistory,
  onRecordAnswer,
  onSaveGuide,
  onSaveToNotebook,
  onAddCustomQuestions,
  soundEnabled,
  onToggleSound,
  simuladoLocked,
  pendingQuickLaunch,
  onConsumeQuickLaunch,
  onGoToSimulados,
  stats,
  accuracyRate,
  bottlenecks = [],
}) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showStage1Guide, setShowStage1Guide] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const studentName = profile.nomeGuerra?.trim() || 'Guerreiro';

  const weightedSubjects = useMemo(() => {
    const weightMap = new Map<string, number>();
    careerConfig.disciplines.forEach((d) => {
      weightMap.set(d.discipline, getDisciplineEffectiveWeight(d));
    });
    return [...materiasCatalog].sort((a, b) => {
      const wa = weightMap.get(a.name) ?? a.questoesProva ?? 0;
      const wb = weightMap.get(b.name) ?? b.questoesProva ?? 0;
      return wb - wa;
    });
  }, [materiasCatalog, careerConfig.disciplines]);

  const [guideSubjectId, setGuideSubjectId] = useState<string>(weightedSubjects[0]?.id || '');
  const selectedGuideSubject = useMemo(
    () => weightedSubjects.find((s) => s.id === guideSubjectId) || weightedSubjects[0] || null,
    [weightedSubjects, guideSubjectId]
  );

  const [guideSubtopicId, setGuideSubtopicId] = useState<string>(
    selectedGuideSubject?.items[0]?.id || ''
  );

  useEffect(() => {
    if (!selectedGuideSubject) return;
    if (!selectedGuideSubject.items.some((i) => i.id === guideSubtopicId)) {
      setGuideSubtopicId(selectedGuideSubject.items[0]?.id || '');
    }
  }, [selectedGuideSubject, guideSubtopicId]);

  const selectedGuideSubtopic = useMemo(
    () =>
      selectedGuideSubject?.items.find((i) => i.id === guideSubtopicId) ||
      selectedGuideSubject?.items[0] ||
      null,
    [selectedGuideSubject, guideSubtopicId]
  );

  const starterSuggestions = useMemo(() => {
    const sorted = [...careerConfig.disciplines].sort(
      (a, b) => getDisciplineEffectiveWeight(b) - getDisciplineEffectiveWeight(a)
    );
    const d1 = sorted[0]?.discipline || 'Língua Portuguesa';
    const d2 = sorted[1]?.discipline || sorted[0]?.discipline || 'Direitos Humanos';
    const d3 = sorted[2]?.discipline || d1;
    return [
      `Quero estudar ${d1}: me dê o Guia Didático em 5 blocos e depois 1 questão estilo ${careerConfig.banca}.`,
      `Vamos treinar ${d2} no padrão ${careerConfig.banca} com tabela e questão comentada.`,
      `Me explique os pontos que mais caem em ${d3} para ${careerConfig.shortLabel} com radar de pegadinhas.`,
      `Quero fazer o Mini Simulado de 5 questões variadas de ${careerConfig.shortLabel} (${careerConfig.banca}).`,
    ];
  }, [careerConfig]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isLoading]);

  // Seed initial welcome greeting from Tutor Fox if empty
  useEffect(() => {
    if (chatHistory.length === 0) {
      const activeCount = referenceSources.filter((s) => s.active !== false).length;
      setChatHistory([
        {
          id: 'fox-welcome',
          role: 'fox',
          timestamp: new Date().toISOString(),
          content: `🦊🚨 Sentido, **${studentName}**! Aqui é o **Tutor Fox**, seu mentor estratégico para **${careerConfig.label}** (**Banca ${careerConfig.banca}**).\n\n📚 Vamos estudar de forma **ativa e direcionada** no nosso ciclo de 6 etapas:\n1. **Guia Didático / Resumo (Etapa 1 Expandida)** em 5 blocos simples, com tabelas, exemplo prático e radar de pegadinhas${activeCount > 0 ? ` (${activeCount} fonte(s) ativa(s) conectada(s))` : ''}\n2. **Questão estilo ${careerConfig.banca}** (uma por vez na caixa destacada clicável, esperando sua resposta)\n3. **Correção Comentada** (A até E + atalhos de prova)\n4. **Reforço Prático** (macete de 3 a 5 linhas)\n5. **Revisão Rápida** em tópicos ao final da sessão\n6. **Mini Simulado** de 5 questões sem explicação inicial\n\n⚡ Mande a matéria ou abra a **Etapa 1: Guia Didático** acima para começar, **${studentName}**! Missão dada é missão cumprida! 🎯🔥`,
        },
      ]);
    }
  }, [chatHistory.length, setChatHistory, studentName, careerConfig.label, careerConfig.banca, referenceSources]);

  const performanceContext = useMemo(() => {
    if (!stats || stats.totalAnswered === 0) {
      return 'Aluno iniciando agora os treinos práticos na plataforma (0 questões resolvidas até o momento).';
    }
    const weakText =
      bottlenecks.length > 0
        ? `Gargalos prioritários: ${bottlenecks
            .map((b) => `${b.discipline} (${b.rate ?? 0}% em ${b.answered}q)`)
            .join(', ')}.`
        : 'Sem gargalos críticos detectados até agora.';
    return `Total respondido: ${stats.totalAnswered} questões, ${stats.totalCorrect} acertos (${accuracyRate ?? 0}% de aproveitamento geral), sequência atual: ${stats.streakDays} dia(s). ${weakText}`;
  }, [stats, accuracyRate, bottlenecks]);

  const sendMessageToFox = async (
    textToSend: string,
    options?: { retryErrorMsgId?: string; baseHistory?: ChatMessage[] }
  ) => {
    const clean = textToSend.trim();
    if (!clean || isLoading || simuladoLocked) return;

    const historyBeforeSend = options?.baseHistory ?? chatHistory;
    if (options?.retryErrorMsgId) {
      setChatHistory(historyBeforeSend);
    } else {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        timestamp: new Date().toISOString(),
        content: clean,
      };
      setChatHistory([...historyBeforeSend, userMsg]);
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
    setIsLoading(true);

    try {
      const activeRefs = referenceSources
        .filter((s) => s.active !== false)
        .map((s) => ({
          title: s.title,
          url: s.url,
          extractedText: s.extractedText,
          active: s.active,
        }));

      const response = await fetch('/api/fox/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: buildHistorySummaryForModel(
            options?.retryErrorMsgId
              ? historyBeforeSend.slice(0, -1)
              : historyBeforeSend,
            studentName
          ),
          profile,
          careerConfig,
          referenceSources: activeRefs,
          performanceContext,
        }),
      });

      const rawBody = await response.text();
      let data: {
        error?: string;
        message?: string;
        questions?: QuestionItem[];
        includeQuestion?: boolean;
        question?: QuestionItem;
      } = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        data = {};
      }
      if (!response.ok) {
        throw new Error(data.error || 'Erro temporário ao comunicar com o Tutor Fox.');
      }

      const returnedQuestions: QuestionItem[] = Array.isArray(data.questions)
        ? data.questions
        : data.includeQuestion && data.question
          ? [data.question]
          : [];

      const foxMsg: ChatMessage = {
        id: `fox-${Date.now()}`,
        role: 'fox',
        timestamp: new Date().toISOString(),
        content: data.message || `🎯 Comando recebido, ${studentName}!`,
        questions: returnedQuestions.length > 0 ? returnedQuestions : undefined,
      };
      setChatHistory((prev) => [...prev, foxMsg]);
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Falha na conexão com o servidor.';
      setChatHistory((prev) => [
        ...prev,
        {
          id: `fox-err-${Date.now()}`,
          role: 'fox',
          timestamp: new Date().toISOString(),
          content: `🚨 Atenção, ${studentName}: ${errText}`,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (pendingQuickLaunch && !simuladoLocked) {
      const { promptText } = pendingQuickLaunch;
      onConsumeQuickLaunch();
      sendMessageToFox(promptText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuickLaunch, simuladoLocked]);

  const handleAnswerSingleQuestionInChat = (
    msgId: string,
    question: QuestionItem,
    letter: QuestionLetter
  ) => {
    const isCorrect = onRecordAnswer(question, letter);
    playTacticalAlertSound(isCorrect ? 'success' : 'error', soundEnabled);

    setChatHistory((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              answeredLetter: letter,
              answeredLetters: {
                ...(m.answeredLetters ?? {}),
                [question.id]: letter,
              },
            }
          : m
      )
    );
  };

  const handleSelectMiniSimuladoOption = (
    msgId: string,
    questionId: string,
    letter: QuestionLetter
  ) => {
    setChatHistory((prev) =>
      prev.map((m) =>
        m.id === msgId && !m.miniSimuladoSubmitted
          ? {
              ...m,
              answeredLetters: {
                ...(m.answeredLetters ?? {}),
                [questionId]: letter,
              },
            }
          : m
      )
    );
  };

  const handleSubmitMiniSimulado = (msg: ChatMessage, questions: QuestionItem[]) => {
    if (msg.miniSimuladoSubmitted) return;
    const answersMap = msg.answeredLetters ?? {};
    let hits = 0;

    for (const q of questions) {
      const chosen = answersMap[q.id];
      if (chosen) {
        const ok = onRecordAnswer(q, chosen);
        if (ok) hits += 1;
      }
    }

    playTacticalAlertSound(hits >= 3 ? 'success' : 'error', soundEnabled);

    setChatHistory((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, miniSimuladoSubmitted: true } : m))
    );
  };

  if (simuladoLocked) {
    return (
      <div
        className="mx-auto max-w-2xl rounded-2xl border p-8 text-center"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--erro)',
          boxShadow: 'var(--sombra-card)',
        }}
      >
        <div
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--erro-bg)', color: 'var(--erro)' }}
        >
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--marca)' }}>
          🚨 Consulta ao Tutor Fox Bloqueada!
        </h2>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--texto-secundario)' }}>
          Você está em execução de um <strong>Simulado Completo {careerConfig.shortLabel} (Modo Prova Real)</strong>,{' '}
          {studentName}. Conclua ou encerre a prova na Arena de Simulados para liberar o chat novamente!
        </p>
        <button
          type="button"
          onClick={onGoToSimulados}
          className="mt-5 rounded-lg px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          style={{ backgroundColor: '#0B2545' }}
        >
          Voltar para a Prova
        </button>
      </div>
    );
  }

  const hasUserMessages = chatHistory.some((m) => m.role === 'user');

  return (
    <section
      aria-label="Chat com Tutor Fox"
      className="mx-auto flex h-[calc(100vh-175px)] min-h-[580px] max-w-5xl flex-col overflow-hidden rounded-2xl border"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--borda)',
        boxShadow: 'var(--sombra-card)',
      }}
    >
      {/* Minimal Gemini-style Chat Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
        style={{
          backgroundColor: 'var(--bg-superficie)',
          borderColor: 'var(--borda)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/src/assets/images/avatar_inspetor_fox_1796138831794.jpg"
            alt="Tutor Fox"
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-full border object-cover shrink-0"
            style={{ borderColor: 'var(--primaria)' }}
          />
          <div className="min-w-0">
            <h2 className="font-display truncate text-sm sm:text-base font-extrabold" style={{ color: 'var(--marca)' }}>
              Tutor Fox · IA Estratégica
            </h2>
            <p className="truncate text-xs" style={{ color: 'var(--texto-secundario)' }}>
              {studentName} · {careerConfig.shortLabel} · Banca {careerConfig.banca}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowStage1Guide((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-extrabold cursor-pointer transition-colors"
            style={{
              backgroundColor: showStage1Guide ? '#15457F' : 'var(--destaque-suave)',
              borderColor: showStage1Guide ? '#15457F' : 'var(--primaria)',
              color: showStage1Guide ? '#FFFFFF' : 'var(--marca)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Etapa 1: Guia Didático</span>
            {showStage1Guide ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Silenciar alertas' : 'Ativar alertas sonoros'}
            title={soundEnabled ? 'Silenciar alertas' : 'Ativar alertas sonoros'}
            className="rounded-lg border p-2 cursor-pointer transition-colors hover:brightness-95"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--borda)',
              color: 'var(--texto-secundario)',
            }}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setChatHistory([])}
            aria-label="Nova conversa"
            title="Nova conversa"
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors hover:brightness-95 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--borda)',
              color: 'var(--texto-secundario)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nova conversa</span>
          </button>
        </div>
      </div>

      {/* Collapsible Etapa 1 Expandida: Guia Didático / Resumo */}
      {showStage1Guide && selectedGuideSubject && selectedGuideSubtopic && (
        <div
          className="max-h-[58%] overflow-y-auto border-b p-4 space-y-3"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <div className="flex flex-wrap items-end justify-between gap-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-w-[240px]">
              <div>
                <label
                  htmlFor="fox-guide-subject"
                  className="mb-1 block text-[11px] font-bold"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  Disciplina (por peso na prova)
                </label>
                <select
                  id="fox-guide-subject"
                  value={selectedGuideSubject.id}
                  onChange={(e) => setGuideSubjectId(e.target.value)}
                  className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                >
                  {weightedSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.questoesProva}q)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="fox-guide-subtopic"
                  className="mb-1 block text-[11px] font-bold"
                  style={{ color: 'var(--texto-secundario)' }}
                >
                  Subtópico do Edital
                </label>
                <select
                  id="fox-guide-subtopic"
                  value={selectedGuideSubtopic.id}
                  onChange={(e) => setGuideSubtopicId(e.target.value)}
                  className="w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--borda)',
                    color: 'var(--texto-principal)',
                  }}
                >
                  {selectedGuideSubject.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code} {item.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowStage1Guide(false);
                sendMessageToFox(
                  `Tutor Fox, quero revisar no chat o tópico "${selectedGuideSubtopic.code} ${selectedGuideSubtopic.title}" de ${selectedGuideSubject.name}. Me traga 1 questão estilo ${careerConfig.banca} depois de resumir os pontos principais!`
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white cursor-pointer shrink-0"
              style={{ backgroundColor: '#0B2545' }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Treinar este tópico no Chat</span>
            </button>
          </div>

          <DidacticGuidePanel
            subtopicId={selectedGuideSubtopic.id}
            subjectId={selectedGuideSubject.id}
            discipline={selectedGuideSubject.name}
            topicTitle={`${selectedGuideSubtopic.code} ${selectedGuideSubtopic.title}`}
            careerConfig={careerConfig}
            referenceSources={referenceSources}
            savedGuide={didacticGuides[selectedGuideSubtopic.id]}
            customQuestions={customQuestions}
            nomeGuerra={studentName}
            onSaveGuide={onSaveGuide}
            onSaveToNotebook={onSaveToNotebook}
            onAddCustomQuestions={onAddCustomQuestions}
            onRecordAnswer={onRecordAnswer}
          />
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
        {chatHistory.map((msg) => {
          const isUser = msg.role === 'user';
          const msgQuestions = getQuestionsFromMessage(msg);
          const isMiniSimulado = msgQuestions.length > 1;
          const answeredCount = msgQuestions.filter(
            (q) => Boolean(msg.answeredLetters?.[q.id])
          ).length;
          const miniSimuladoHits = msg.miniSimuladoSubmitted
            ? msgQuestions.filter((q) => msg.answeredLetters?.[q.id] === q.correctLetter).length
            : 0;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`${
                  isUser ? 'max-w-[85%] sm:max-w-[75%]' : 'w-full max-w-[96%] sm:max-w-[90%]'
                } rounded-2xl border px-4 py-3.5`}
                style={{
                  backgroundColor: isUser
                    ? '#0B2545'
                    : msg.isError
                      ? 'var(--erro-bg)'
                      : 'var(--bg-superficie)',
                  borderColor: isUser
                    ? '#0B2545'
                    : msg.isError
                      ? 'var(--erro)'
                      : 'var(--borda)',
                  color: isUser ? '#FFFFFF' : 'var(--texto-principal)',
                }}
              >
                <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px] opacity-80">
                  <span className="font-bold">
                    {isUser ? studentName : '🦊 Tutor Fox'}
                  </span>
                  <span className="font-mono-tabular">
                    {new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {isUser ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  renderFormattedProse(msg.content)
                )}

                {msg.isError && !isUser && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => {
                        const errIndex = chatHistory.findIndex((m) => m.id === msg.id);
                        const preceding = errIndex > 0 ? chatHistory.slice(0, errIndex) : chatHistory;
                        const lastUser = [...preceding].reverse().find((m) => m.role === 'user');
                        if (lastUser) {
                          sendMessageToFox(lastUser.content, {
                            retryErrorMsgId: msg.id,
                            baseHistory: preceding,
                          });
                        }
                      }}
                      className="rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors hover:brightness-95 disabled:opacity-50"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--erro)',
                        color: 'var(--erro)',
                      }}
                    >
                      🔄 Tentar novamente
                    </button>
                  </div>
                )}
              </div>

              {/* Single Clickable Question in Highlighted Distinct Box */}
              {!isMiniSimulado && msgQuestions.length === 1 && (
                <div className="mt-3 w-full max-w-[96%] sm:max-w-[90%] space-y-2.5">
                  <InteractiveQuestionCard
                    variant="chat-highlight"
                    question={msgQuestions[0]}
                    nomeGuerra={studentName}
                    selectedLetter={
                      msg.answeredLetters?.[msgQuestions[0].id] ?? msg.answeredLetter
                    }
                    onSelectAnswer={(letter) =>
                      handleAnswerSingleQuestionInChat(msg.id, msgQuestions[0], letter)
                    }
                  />

                  {(msg.answeredLetters?.[msgQuestions[0].id] ?? msg.answeredLetter) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          sendMessageToFox(
                            `Mande a próxima questão inédita estilo ${careerConfig.banca} sobre ${msgQuestions[0].discipline} (${msgQuestions[0].topic}), sem revelar a resposta antes!`
                          )
                        }
                        className="rounded-lg px-3.5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                        style={{ backgroundColor: '#0B2545' }}
                      >
                        🎯 Próxima questão {careerConfig.banca}
                      </button>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          sendMessageToFox(
                            `Faça a Revisão Rápida em tópicos dos pontos mais importantes vistos até aqui.`
                          )
                        }
                        className="rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--bg-superficie)',
                          borderColor: 'var(--borda)',
                          color: 'var(--texto-principal)',
                        }}
                      >
                        🛡️ Revisão Rápida
                      </button>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          sendMessageToFox(
                            `Encerre com o Mini Simulado de 5 questões objetivas no estilo ${careerConfig.banca} sobre o que estudamos, sem explicação inicial.`
                          )
                        }
                        className="rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--bg-superficie)',
                          borderColor: 'var(--borda)',
                          color: 'var(--primaria)',
                        }}
                      >
                        ⚡ Mini Simulado (5 questões)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* 5-Question Mini Simulado in Highlighted Distinct Boxes */}
              {isMiniSimulado && (
                <div className="mt-3 w-full max-w-[96%] sm:max-w-[90%] space-y-4">
                  {msg.miniSimuladoSubmitted && (
                    <div
                      className="rounded-xl border p-4"
                      style={{
                        backgroundColor:
                          miniSimuladoHits >= 3 ? 'var(--sucesso-bg)' : 'var(--erro-bg)',
                        borderColor:
                          miniSimuladoHits >= 3 ? 'var(--sucesso)' : 'var(--erro)',
                      }}
                    >
                      <p
                        className="font-display text-sm font-extrabold"
                        style={{
                          color: miniSimuladoHits >= 3 ? 'var(--sucesso)' : 'var(--erro)',
                        }}
                      >
                        {miniSimuladoHits >= 3
                          ? `🎯 Missão cumprida, ${studentName}! Você cravou ${miniSimuladoHits}/${msgQuestions.length} acertos no Mini Simulado!`
                          : `🚨 Ralo tático, ${studentName}! ${miniSimuladoHits}/${msgQuestions.length} acertos! Confira a correção comentada de cada questão abaixo para não cair de novo!`}
                      </p>
                    </div>
                  )}

                  {msgQuestions.map((q, qIdx) => (
                    <InteractiveQuestionCard
                      key={q.id}
                      variant="chat-highlight"
                      indexLabel={`Questão ${qIdx + 1}/${msgQuestions.length}`}
                      question={q}
                      nomeGuerra={studentName}
                      selectedLetter={msg.answeredLetters?.[q.id]}
                      showImmediateFeedback={Boolean(msg.miniSimuladoSubmitted)}
                      onSelectAnswer={(letter) =>
                        handleSelectMiniSimuladoOption(msg.id, q.id, letter)
                      }
                    />
                  ))}

                  {!msg.miniSimuladoSubmitted && (
                    <div
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                      style={{
                        backgroundColor: 'var(--bg-superficie)',
                        borderColor: 'var(--borda)',
                      }}
                    >
                      <span
                        className="font-mono-tabular text-xs font-semibold"
                        style={{ color: 'var(--texto-secundario)' }}
                      >
                        Progresso do Mini Simulado: {answeredCount}/{msgQuestions.length} respondidas
                      </span>
                      <button
                        type="button"
                        disabled={answeredCount < msgQuestions.length}
                        onClick={() => handleSubmitMiniSimulado(msg, msgQuestions)}
                        className="rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                        style={{ backgroundColor: '#0B2545' }}
                      >
                        Corrigir e Explicar Mini Simulado ({answeredCount}/{msgQuestions.length})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Initial Gemini-like Prompt Starters when conversation has not begun */}
        {!hasUserMessages && !isLoading && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1 max-w-[96%] sm:max-w-[90%]">
            {starterSuggestions.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessageToFox(prompt)}
                className="rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer hover:brightness-97"
                style={{
                  backgroundColor: 'var(--bg-superficie)',
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-principal)',
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {isLoading && (
          <div className="flex items-start">
            <div
              className="rounded-2xl border px-4 py-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--primaria)',
              }}
            >
              🦊 Tutor Fox está analisando o edital {careerConfig.shortLabel} ({careerConfig.banca}) e preparando sua resposta...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Gemini-style Composer Footer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessageToFox(input);
        }}
        className="flex items-end gap-2.5 border-t p-3 sm:p-4"
        style={{
          backgroundColor: 'var(--bg-superficie)',
          borderColor: 'var(--borda)',
        }}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessageToFox(input);
            }
          }}
          placeholder={`Converse com o Tutor Fox, ${studentName}... (Ex: "Me dê um guia didático e uma questão ${careerConfig.banca}")`}
          className="flex-1 resize-none rounded-xl border px-4 py-2.5 text-sm outline-none leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            color: 'var(--texto-principal)',
          }}
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex h-[42px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white cursor-pointer disabled:opacity-50 shrink-0"
          style={{ backgroundColor: '#0B2545' }}
        >
          <span>Enviar</span>
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
};
