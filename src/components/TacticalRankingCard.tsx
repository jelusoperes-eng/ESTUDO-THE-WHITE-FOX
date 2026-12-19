import React from 'react';
import { Award, CheckCircle2, Crown, Flame, Medal, Shield, Target, Trophy } from 'lucide-react';
import { DEFAULT_TACTICAL_AVATAR } from '../data/rpgJourney';
import { RankingEntry } from '../types/pcmg';

interface TacticalRankingCardProps {
  entries: RankingEntry[];
  currentUserUid?: string;
}

export const TacticalRankingCard: React.FC<TacticalRankingCardProps> = ({
  entries,
  currentUserUid,
}) => {
  const renderRankIcon = (position: number) => {
    if (position === 1) {
      return (
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border font-extrabold"
          style={{
            backgroundColor: 'rgba(251, 191, 36, 0.16)',
            borderColor: '#D97706',
            color: '#D97706',
          }}
          title="1º Lugar"
        >
          <Crown className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    }
    if (position === 2) {
      return (
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border font-extrabold"
          style={{
            backgroundColor: 'rgba(148, 163, 184, 0.18)',
            borderColor: '#64748B',
            color: '#475569',
          }}
          title="2º Lugar"
        >
          <Medal className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    }
    if (position === 3) {
      return (
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border font-extrabold"
          style={{
            backgroundColor: 'rgba(180, 83, 9, 0.16)',
            borderColor: '#B45309',
            color: '#B45309',
          }}
          title="3º Lugar"
        >
          <Medal className="h-4 w-4" aria-hidden="true" />
        </span>
      );
    }
    return (
      <span
        className="font-mono-tabular inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-extrabold"
        style={{
          backgroundColor: 'var(--bg-superficie)',
          borderColor: 'var(--borda)',
          color: 'var(--texto-secundario)',
        }}
      >
        #{position}
      </span>
    );
  };

  return (
    <section
      aria-label="Ranking Tático dos Aventureiros"
      className="rounded-2xl border p-5 sm:p-6"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--borda)',
        boxShadow: 'var(--sombra-card)',
      }}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs">
            <Trophy className="h-4 w-4" style={{ color: 'var(--alerta)' }} aria-hidden="true" />
            <span className="font-extrabold uppercase tracking-wider" style={{ color: 'var(--primaria)' }}>
              Central de Gamificação Competitiva · Tempo Real
            </span>
          </div>
          <h3
            className="font-display mt-0.5 text-lg sm:text-xl font-extrabold"
            style={{ color: 'var(--marca)' }}
          >
            🏆 Ranking Tático dos Aventureiros
          </h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            Classificação: <strong style={{ color: 'var(--texto-principal)' }}>1º Questões Resolvidas</strong>{' '}
            → <strong style={{ color: 'var(--texto-principal)' }}>2º Classe Tática / Dias</strong>{' '}
            → <strong style={{ color: 'var(--texto-principal)' }}>Desempate: Maior Sequência (Streak)</strong>
          </p>
        </div>

        <span
          className="font-mono-tabular rounded-full border px-3 py-1 text-xs font-bold"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
            color: 'var(--marca)',
          }}
        >
          {entries.length} {entries.length === 1 ? 'aventureiro ativo' : 'aventureiros ativos'}
        </span>
      </div>

      {entries.length === 0 ? (
        <div
          className="rounded-xl border p-6 text-center"
          style={{
            backgroundColor: 'var(--bg-superficie)',
            borderColor: 'var(--borda)',
          }}
        >
          <Shield className="mx-auto mb-2 h-7 w-7" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
          <p className="text-sm font-bold" style={{ color: 'var(--texto-principal)' }}>
            O Ranking Tático está sendo sincronizado...
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--texto-secundario)' }}>
            Resolva questões e registre ciclos de estudo para subir de posição na tabela!
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr
                className="border-b"
                style={{
                  borderColor: 'var(--borda)',
                  color: 'var(--texto-secundario)',
                }}
              >
                <th className="py-3 pr-3 font-bold w-[8%]">Posição</th>
                <th className="py-3 px-3 font-bold w-[46%]">Aventureiro & Propósito ("Porquê")</th>
                <th className="py-3 px-3 font-bold text-center w-[16%]">Questões Resolvidas</th>
                <th className="py-3 px-3 font-bold w-[18%]">Classe Tática / Dias</th>
                <th className="py-3 pl-3 font-bold text-center w-[12%]">Sequência (Streak)</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, idx) => {
                const pos = idx + 1;
                const isMe = currentUserUid === entry.uid;
                const accuracy =
                  entry.questionsAnswered > 0
                    ? Math.round((entry.questionsCorrect / entry.questionsAnswered) * 100)
                    : 0;

                return (
                  <tr
                    key={entry.uid}
                    className="border-b last:border-b-0 transition-colors"
                    style={{
                      borderColor: 'var(--borda)',
                      backgroundColor: isMe
                        ? 'var(--destaque-suave)'
                        : pos === 1
                          ? 'color-mix(in srgb, #FBBF24 7%, transparent)'
                          : 'transparent',
                    }}
                  >
                    {/* Posição */}
                    <td className="py-3.5 pr-3 align-middle">
                      <div className="flex items-center gap-1.5">
                        {renderRankIcon(pos)}
                      </div>
                    </td>

                    {/* Aventureiro + Avatar + Bio ("Porquê") */}
                    <td className="py-3.5 px-3 align-middle">
                      <div className="flex items-start gap-3">
                        <img
                          src={entry.avatarUrl || DEFAULT_TACTICAL_AVATAR}
                          alt={entry.displayName}
                          className="h-11 w-11 shrink-0 rounded-full border-2 object-cover"
                          style={{
                            borderColor: pos === 1 ? '#D97706' : isMe ? 'var(--primaria)' : 'var(--borda)',
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="font-display text-sm font-extrabold"
                              style={{ color: 'var(--texto-principal)' }}
                            >
                              {entry.displayName}
                            </span>
                            {isMe && (
                              <span
                                className="rounded px-1.5 py-0.5 text-[10px] font-extrabold text-white"
                                style={{ backgroundColor: 'var(--primaria)' }}
                              >
                                Você
                              </span>
                            )}
                            {entry.weeklyBadgeTitle && (
                              <span
                                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: 'var(--bg-superficie)',
                                  borderColor: 'var(--borda)',
                                  color: 'var(--marca)',
                                }}
                              >
                                <Award className="h-2.5 w-2.5" style={{ color: 'var(--alerta)' }} aria-hidden="true" />
                                <span>{entry.weeklyBadgeTitle}</span>
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-[11px] font-medium" style={{ color: 'var(--texto-secundario)' }}>
                            {entry.cargoAlvo}
                          </p>

                          {entry.bio ? (
                            <p
                              className="mt-1 text-xs italic leading-snug"
                              style={{ color: 'var(--texto-principal)' }}
                            >
                              “{entry.bio}”
                            </p>
                          ) : (
                            <p className="mt-1 text-[11px] italic" style={{ color: 'var(--texto-secundario)' }}>
                              Focado na aprovação
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Questões Resolvidas (1º Critério) */}
                    <td className="py-3.5 px-3 text-center align-middle">
                      <div className="inline-flex flex-col items-center">
                        <span
                          className="font-mono-tabular inline-flex items-center gap-1 text-base font-extrabold"
                          style={{ color: 'var(--marca)' }}
                        >
                          <Target className="h-3.5 w-3.5" style={{ color: 'var(--primaria)' }} aria-hidden="true" />
                          <span>{entry.questionsAnswered}</span>
                        </span>
                        <span
                          className="font-mono-tabular text-[11px]"
                          style={{ color: 'var(--texto-secundario)' }}
                        >
                          {entry.questionsCorrect} acertos ({accuracy}%)
                        </span>
                      </div>
                    </td>

                    {/* Classe Tática / Dias (2º Critério) */}
                    <td className="py-3.5 px-3 align-middle">
                      <div className="flex flex-col">
                        <span
                          className="inline-flex items-center gap-1 text-xs font-extrabold"
                          style={{ color: 'var(--primaria)' }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            Nível {entry.tacticalLevel} · {entry.tacticalClass}
                          </span>
                        </span>
                        <span
                          className="font-mono-tabular mt-0.5 text-[11px]"
                          style={{ color: 'var(--texto-secundario)' }}
                        >
                          {entry.studyDaysCount}{' '}
                          {entry.studyDaysCount === 1 ? 'dia estudado' : 'dias estudados'}
                        </span>
                      </div>
                    </td>

                    {/* Sequência / Streak (Desempate) */}
                    <td className="py-3.5 pl-3 text-center align-middle">
                      <span
                        className="font-mono-tabular inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-extrabold"
                        style={{
                          backgroundColor: 'var(--alerta-bg)',
                          borderColor: 'color-mix(in srgb, var(--alerta) 40%, transparent)',
                          color: 'var(--alerta)',
                        }}
                      >
                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {entry.streakDays} {entry.streakDays === 1 ? 'dia' : 'dias'}
                        </span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
