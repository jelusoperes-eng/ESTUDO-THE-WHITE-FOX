import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckSquare,
  Square,
} from 'lucide-react';
import { getDailyShiftAlert } from '../data/quotes';
import {
  CareerId,
  CareerProfileConfig,
  Discipline,
  EditalTopic,
  ErrorNotebookEntry,
  ExecutionRuleRow,
  ReviewScheduleItem,
  UserProfile,
  WeeklyCronogramaRow,
  WeeklyCronogramaState,
} from '../types/pcmg';
import { WeeklyCronogramaTable } from './WeeklyCronogramaTable';

interface ScheduleAndErrorsModuleProps {
  profile: UserProfile;
  careerConfig: CareerProfileConfig;
  weeklyCronograma: WeeklyCronogramaState;
  onToggleWeeklyCheck: (rowId: string, block: 1 | 2) => void;
  onUpdateWeeklyRowField: (
    rowId: string,
    field: keyof Pick<WeeklyCronogramaRow, 'dia' | 'bloco1' | 'meta1' | 'bloco2' | 'meta2'>,
    value: string
  ) => void;
  onUpdateExecutionRuleField: (
    ruleId: string,
    field: keyof Pick<ExecutionRuleRow, 'etapa' | 'tempoProporcional' | 'pratica'>,
    value: string
  ) => void;
  onResetWeeklyChecks: () => void;
  onRestoreDefaultCronograma: () => void;
  onApplySuggestedCronograma: (
    rows: WeeklyCronogramaRow[],
    rationale: string,
    careerId: CareerId
  ) => void;
  reviews: ReviewScheduleItem[];
  onToggleReview: (reviewId: string) => void;
  editalTopics: EditalTopic[];
  onToggleEditalField: (topicId: string, field: 'entender' | 'praticar' | 'revisar') => void;
  bottlenecks: Array<{
    discipline: Discipline;
    answered: number;
    correct: number;
    rate: number | null;
  }>;
  errorNotebook: ErrorNotebookEntry[];
  onTrainDisciplineInBank: (discipline: Discipline) => void;
  onOpenErrorNotebook?: () => void;
  soundEnabled: boolean;
}

export const ScheduleAndErrorsModule: React.FC<ScheduleAndErrorsModuleProps> = ({
  profile,
  careerConfig,
  weeklyCronograma,
  onToggleWeeklyCheck,
  onUpdateWeeklyRowField,
  onUpdateExecutionRuleField,
  onResetWeeklyChecks,
  onRestoreDefaultCronograma,
  onApplySuggestedCronograma,
  reviews,
  onToggleReview,
  editalTopics,
  onToggleEditalField,
  bottlenecks,
  errorNotebook,
  onTrainDisciplineInBank,
  onOpenErrorNotebook,
  soundEnabled,
}) => {
  const [subTab, setSubTab] = useState<'agenda' | 'revisao' | 'edital'>('agenda');
  const [editalFilter, setEditalFilter] = useState<Discipline | 'Todas'>('Todas');

  const dailyShiftAlert = getDailyShiftAlert();

  const filteredEdital = editalTopics.filter((t) =>
    editalFilter === 'Todas' ? true : t.discipline === editalFilter
  );

  const pendingReviews = reviews.filter((r) => !r.completed);
  const completedReviews = reviews.filter((r) => r.completed);

  return (
    <div className="space-y-6">
      {/* Operational Alerts Banner */}
      <section
        aria-label="Alertas Operacionais"
        className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        <div
          className="rounded-2xl border p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--primaria)' }}>
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>🚨 Alerta de Início de Turno ({profile.turnoHorario})</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--texto-principal)' }}>
            {dailyShiftAlert}
          </p>
        </div>

        <div
          className="rounded-2xl border p-4 sm:p-5"
          style={{
            backgroundColor: bottlenecks.length > 0 ? 'var(--erro-bg)' : 'var(--bg-card)',
            borderColor: bottlenecks.length > 0 ? 'var(--erro)' : 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div
            className="flex items-center gap-2 text-xs font-bold"
            style={{ color: bottlenecks.length > 0 ? 'var(--erro)' : 'var(--sucesso)' }}
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>
              {bottlenecks.length > 0
                ? '💀 Alerta de Gargalo Detectado'
                : '🛡️ Radar de Gargalos Limpo'}
            </span>
          </div>
          {bottlenecks.length > 0 ? (
            <div className="mt-2 space-y-2">
              {bottlenecks.map((b) => (
                <div key={b.discipline} className="flex items-center justify-between gap-2 text-xs">
                  <span>
                    Atenção, <strong>{profile.nomeGuerra}</strong>: seu aproveitamento em{' '}
                    <strong>{b.discipline}</strong> caiu para{' '}
                    <span className="font-mono-tabular font-bold">{b.rate}%</span>. Hoje o treino é focado nisso!
                  </span>
                  <button
                    type="button"
                    onClick={() => onTrainDisciplineInBank(b.discipline)}
                    className="shrink-0 rounded-md px-2.5 py-1 font-bold text-white cursor-pointer"
                    style={{ backgroundColor: '#B91C1C' }}
                  >
                    Treinar
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm" style={{ color: 'var(--texto-secundario)' }}>
              Nenhuma disciplina abaixo de 65% no momento. Mantenha a constância nas revisões espaçadas.
            </p>
          )}
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border p-1"
        style={{
          backgroundColor: 'var(--bg-superficie)',
          borderColor: 'var(--borda)',
        }}
      >
        <button
          type="button"
          onClick={() => setSubTab('agenda')}
          className="rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: subTab === 'agenda' ? 'var(--bg-card)' : 'transparent',
            color: subTab === 'agenda' ? 'var(--marca)' : 'var(--texto-secundario)',
          }}
        >
          📅 Agenda de Ciclo ({profile.horasPorDia}h/dia)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('revisao')}
          className="rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: subTab === 'revisao' ? 'var(--bg-card)' : 'transparent',
            color: subTab === 'revisao' ? 'var(--marca)' : 'var(--texto-secundario)',
          }}
        >
          🔄 Revisão Espaçada (24h / 7d / 30d) ({pendingReviews.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('edital')}
          className="rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: subTab === 'edital' ? 'var(--bg-card)' : 'transparent',
            color: subTab === 'edital' ? 'var(--marca)' : 'var(--texto-secundario)',
          }}
        >
          📚 Edital Verticalizado · {careerConfig.shortLabel}
        </button>
      </div>

      {/* 1. AGENDA SEMANAL */}
      {subTab === 'agenda' && (
        <WeeklyCronogramaTable
          cronograma={weeklyCronograma}
          careerConfig={careerConfig}
          horasPorDia={profile.horasPorDia}
          bottlenecks={bottlenecks}
          onToggleCheck={onToggleWeeklyCheck}
          onUpdateRowField={onUpdateWeeklyRowField}
          onUpdateRuleField={onUpdateExecutionRuleField}
          onResetChecks={onResetWeeklyChecks}
          onRestoreDefault={onRestoreDefaultCronograma}
          onApplySuggestedCronograma={onApplySuggestedCronograma}
          soundEnabled={soundEnabled}
          nomeGuerra={profile.nomeGuerra}
        />
      )}

      {/* 2. REVISÃO ESPAÇADA */}
      {subTab === 'revisao' && (
        <section
          aria-label="Calendário de Revisão Espaçada"
          className="rounded-2xl border p-5 sm:p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--marca)' }}>
                🔄 Revisão Espaçada Automática (Etapa 04 · Revisar)
              </h2>
              <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Sempre que você erra uma questão ou marca um tópico no Edital, o sistema agenda revisões de 24h, 7 dias e 30 dias usando seu Caderno de Erros ({errorNotebook.filter((e) => e.status === 'pendente').length} pendentes).
              </p>
            </div>
            {onOpenErrorNotebook && (
              <button
                type="button"
                onClick={onOpenErrorNotebook}
                className="rounded-lg px-3.5 py-2 text-xs font-bold text-white cursor-pointer shrink-0"
                style={{ backgroundColor: '#0B2545' }}
              >
                Abrir Caderno de Erros
              </button>
            )}
          </div>

          {reviews.length === 0 ? (
            <div
              className="rounded-xl border p-6 text-center text-sm"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-secundario)',
              }}
            >
              <Calendar className="mx-auto mb-2 h-6 w-6" style={{ color: 'var(--primaria)' }} />
              Nenhuma revisão agendada ainda. Estude um tópico no Edital Verticalizado ou resolva questões para gerar seu ciclo automático de 24h, 7d e 30d!
            </div>
          ) : (
            <div className="space-y-2">
              {pendingReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-superficie)',
                    borderColor: 'var(--borda)',
                  }}
                >
                  <div>
                    <span className="font-mono-tabular font-bold" style={{ color: 'var(--primaria)' }}>
                      [{rev.intervalLabel}] · {rev.dueDate}
                    </span>
                    <p className="mt-0.5 text-sm font-semibold" style={{ color: 'var(--texto-principal)' }}>
                      {rev.discipline} — {rev.topic}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTrainDisciplineInBank(rev.discipline)}
                      className="rounded-lg border px-3 py-1.5 font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--borda)',
                        color: 'var(--marca)',
                      }}
                    >
                      Praticar
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleReview(rev.id)}
                      className="rounded-lg px-3 py-1.5 font-bold text-white cursor-pointer"
                      style={{ backgroundColor: '#0B2545' }}
                    >
                      Concluir Revisão ✓
                    </button>
                  </div>
                </div>
              ))}

              {completedReviews.length > 0 && (
                <div className="pt-3">
                  <p className="mb-2 text-xs font-bold" style={{ color: 'var(--sucesso)' }}>
                    Revisões Concluídas ({completedReviews.length})
                  </p>
                  <div className="space-y-1.5">
                    {completedReviews.slice(0, 6).map((rev) => (
                      <div
                        key={rev.id}
                        className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs opacity-75"
                        style={{
                          backgroundColor: 'var(--sucesso-bg)',
                          borderColor: 'var(--sucesso)',
                        }}
                      >
                        <span className="line-through">
                          [{rev.intervalLabel}] {rev.discipline} — {rev.topic}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleReview(rev.id)}
                          className="font-semibold cursor-pointer"
                        >
                          Reabrir
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 3. EDITAL VERTICALIZADO */}
      {subTab === 'edital' && (
        <section
          aria-label={`Edital Verticalizado ${careerConfig.shortLabel}`}
          className="rounded-2xl border p-5 sm:p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--borda)',
            boxShadow: 'var(--sombra-card)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: 'var(--marca)' }}>
                📚 Edital Verticalizado · {careerConfig.label} ({careerConfig.banca})
              </h2>
              <p className="text-xs" style={{ color: 'var(--texto-secundario)' }}>
                Marcar "02. Entender" agenda automaticamente revisões espaçadas de 24h, 7d e 30d para o tópico.
              </p>
            </div>
            <select
              value={editalFilter}
              onChange={(e) => setEditalFilter(e.target.value as Discipline | 'Todas')}
              className="rounded-lg border px-3 py-2 text-xs font-semibold outline-none"
              style={{
                backgroundColor: 'var(--bg-superficie)',
                borderColor: 'var(--borda)',
                color: 'var(--texto-principal)',
              }}
            >
              <option value="Todas">Todas as Disciplinas ({careerConfig.disciplines.length})</option>
              {careerConfig.disciplines.map((d) => (
                <option key={d.discipline} value={d.discipline}>
                  {d.discipline} ({d.questoesProva}q)
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--borda)', color: 'var(--texto-secundario)' }}>
                  <th className="py-2.5 pr-4 font-bold">Disciplina / Tópico do Edital</th>
                  <th className="py-2.5 px-3 text-center font-bold whitespace-nowrap">02. Entender</th>
                  <th className="py-2.5 px-3 text-center font-bold whitespace-nowrap">03. Praticar</th>
                  <th className="py-2.5 pl-3 text-center font-bold whitespace-nowrap">04. Revisar</th>
                </tr>
              </thead>
              <tbody>
                {filteredEdital.map((topic) => (
                  <tr
                    key={topic.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--borda)' }}
                  >
                    <td className="py-3 pr-4">
                      <span className="font-semibold" style={{ color: 'var(--primaria)' }}>
                        {topic.discipline}
                      </span>{' '}
                      <span style={{ color: 'var(--texto-secundario)' }}>· {topic.priority}</span>
                      <p className="mt-0.5 text-sm font-medium" style={{ color: 'var(--texto-principal)' }}>
                        {topic.title}
                      </p>
                    </td>
                    {(['entender', 'praticar', 'revisar'] as const).map((field) => (
                      <td key={field} className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleEditalField(topic.id, field)}
                          aria-label={`${field} - ${topic.title}`}
                          className="inline-flex items-center justify-center rounded-md p-1.5 cursor-pointer"
                          style={{
                            color: topic[field] ? 'var(--sucesso)' : 'var(--texto-secundario)',
                          }}
                        >
                          {topic[field] ? (
                            <CheckSquare className="h-4 w-4" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
