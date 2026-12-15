import React, { useMemo, useState } from 'react';
import { AviatorRound } from '../types/aviator';
import {
  analyzeTriggerProjections,
  TriggerCycleSimulation,
  TriggerTypeId,
} from '../utils/triggerProjections';
import {
  Flame,
  TrendingUp,
  TrendingDown,
  Target,
  Clock,
  CheckCircle2,
  Hourglass,
  Award,
  Sparkles,
} from 'lucide-react';

interface TriggerProjectionPanelProps {
  rounds: AviatorRound[];
  tableName: string;
}

function formatMult(val: number): string {
  return `${val.toFixed(2).replace('.', ',')}x`;
}

export const TriggerProjectionPanel: React.FC<TriggerProjectionPanelProps> = ({
  rounds,
  tableName,
}) => {
  const [inspectedTriggerId, setInspectedTriggerId] = useState<TriggerTypeId | 'live'>('live');

  const report = useMemo(() => analyzeTriggerProjections(rounds), [rounds]);

  // Determine which simulation to display in the main 5-entry projection box
  const displayedSimulation: TriggerCycleSimulation | null = useMemo(() => {
    if (inspectedTriggerId === 'live') {
      return report.activeLiveProjection;
    }
    const found = report.rankedTriggers.find((t) => t.info.id === inspectedTriggerId);
    return found?.latestSimulation || report.activeLiveProjection;
  }, [inspectedTriggerId, report]);

  const getTriggerIcon = (id: TriggerTypeId) => {
    switch (id) {
      case 'crescente':
        return TrendingUp;
      case 'decrescente':
        return TrendingDown;
      case 'finais_iguais_111_199':
        return Sparkles;
      default:
        return Target;
    }
  };

  return (
    <section className="bg-[#0c0f17] border border-slate-800 rounded-xl p-3.5 sm:p-5 space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Flame className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
              Projeção de Gatilhos &amp; Simulação de 5 Entradas ({tableName})
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Regra ativa: após o gatilho, aguarda 1 vela roxa (&gt; 2,00x) e projeta exatamente 5 entradas buscando 5x a 10x+.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {inspectedTriggerId !== 'live' && (
            <button
              onClick={() => setInspectedTriggerId('live')}
              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Ver Gatilho Atual Ao Vivo
            </button>
          )}
          {report.bestFor10xNow && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-300 whitespace-nowrap">
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Melhor 10x+: <strong className="text-white">{report.bestFor10xNow.info.shortName}</strong> ({report.bestFor10xNow.recentAssertiveness10x.toFixed(0)}%)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Live 5-Entry Simulation Box */}
      {displayedSimulation ? (
        <div className="rounded-xl bg-[#101521] border border-slate-800 p-3.5 sm:p-4 space-y-4">
          {/* Status Banner */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Trigger Status */}
              {displayedSimulation.state === 'awaiting_purple' ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-semibold">
                  <Hourglass className="w-4 h-4 text-amber-400" />
                  <span>Gatilho Detectado · Aguardando Vela Roxa (&gt; 2,00x)</span>
                </div>
              ) : displayedSimulation.state === 'in_progress' ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Vela &gt; 2x Confirmada · Janela de 5 Entradas Aberta</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200 text-xs font-semibold">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>Última Simulação Concluída ({displayedSimulation.roundsAgo} rodadas atrás)</span>
                </div>
              )}

              {/* Trigger Badge Info */}
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="text-slate-400">Gatilho:</span>
                <span className="font-bold text-white">{displayedSimulation.triggerName}</span>
                <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold tabular-nums">
                  {displayedSimulation.triggerLabel}
                </span>
                <span className="text-slate-400 tabular-nums">às {displayedSimulation.triggerTime}</span>
              </div>
            </div>

            {/* Confirmation Candle (> 2x) Info */}
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-400">Vela &gt; 2x:</span>
              {displayedSimulation.confirmationRound ? (
                <span className="px-2.5 py-1 rounded bg-purple-600/20 border border-purple-500/40 text-purple-300 font-bold tabular-nums">
                  {formatMult(displayedSimulation.confirmationRound.multiplier)} · {displayedSimulation.confirmationRound.timeString}
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-amber-300">
                  Aguardando sair &gt; 2,00x
                </span>
              )}
            </div>
          </div>

          {/* 5-Entry Projection Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {displayedSimulation.entries.map((slot) => {
              const isPink = slot.status === 'hit_pink_10x';
              const is5x = slot.status === 'hit_5x_10x';
              const isPending = slot.status === 'pending';

              return (
                <div
                  key={slot.entryNumber}
                  className={`rounded-lg p-3 border flex flex-col justify-between min-h-[82px] transition-colors ${
                    isPink
                      ? 'bg-pink-600/15 border-pink-500/60'
                      : is5x
                      ? 'bg-emerald-600/15 border-emerald-500/50'
                      : isPending
                      ? 'bg-slate-900/50 border-dashed border-slate-700'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-semibold text-slate-300">
                      Entrada {slot.entryNumber}
                    </span>
                    <span
                      className={`font-bold ${
                        isPink
                          ? 'text-pink-400'
                          : is5x
                          ? 'text-emerald-400'
                          : isPending
                          ? 'text-amber-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {isPink
                        ? 'ROSA 10x+'
                        : is5x
                        ? 'ALVO 5x+'
                        : isPending
                        ? 'PENDENTE'
                        : 'ABAIXO'}
                    </span>
                  </div>

                  {slot.round ? (
                    <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
                      <span
                        className={`text-base sm:text-lg font-extrabold ${
                          isPink
                            ? 'text-pink-300'
                            : is5x
                            ? 'text-emerald-300'
                            : slot.round.multiplier >= 2.0
                            ? 'text-purple-300'
                            : 'text-sky-300'
                        }`}
                      >
                        {formatMult(slot.round.multiplier)}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {slot.round.timeString.slice(0, 5)}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2 text-xs font-mono text-slate-400">
                      {displayedSimulation.state === 'awaiting_purple'
                        ? 'Aguarda >2x'
                        : 'Aguardando vela'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Outcome Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="text-slate-400">
                Resultado da projeção (5 entradas):
              </span>
              {displayedSimulation.state === 'awaiting_purple' ? (
                <span className="text-amber-300 font-semibold">
                  Aguardando confirmação acima de 2,00x
                </span>
              ) : displayedSimulation.hit10x ? (
                <span className="text-pink-400 font-bold">
                  Rosa 10x+ capturada (Pico {formatMult(displayedSimulation.highestIn5)})
                </span>
              ) : displayedSimulation.hit5x ? (
                <span className="text-emerald-400 font-bold">
                  Alvo 5x–10x capturado (Pico {formatMult(displayedSimulation.highestIn5)})
                </span>
              ) : displayedSimulation.state === 'in_progress' ? (
                <span className="text-sky-300 font-semibold">
                  Simulação em andamento nas próximas rodadas...
                </span>
              ) : (
                <span className="text-slate-400">
                  Sem vela 5x+ neste ciclo (Pico {formatMult(displayedSimulation.highestIn5)})
                </span>
              )}
            </div>

            <span className="text-slate-400 tabular-nums">
              Base analisada: {report.totalRoundsAnalyzed.toLocaleString()} rodadas
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-slate-900/40 border border-slate-800 p-4 text-xs font-mono text-slate-400 text-center">
          Carregando histórico para detectar os gatilhos em tempo real...
        </div>
      )}

      {/* Ranked Trigger Assertiveness Cards (Best for 10x+ Right Now) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Ranking dos Gatilhos com Melhor Assertividade Agora (Velas 10x+ e 5x–10x)
          </span>
          <span className="text-slate-400 font-mono">
            Clique em um gatilho para inspecionar sua última simulação de 5 entradas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {report.rankedTriggers.map((item, idx) => {
            const Icon = getTriggerIcon(item.info.id);
            const isBest = idx === 0 && item.totalCycles > 0;
            const isInspected = inspectedTriggerId === item.info.id;

            return (
              <button
                key={item.info.id}
                onClick={() =>
                  setInspectedTriggerId(isInspected ? 'live' : item.info.id)
                }
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isInspected
                    ? 'bg-rose-600/15 border-rose-500 text-white'
                    : isBest
                    ? 'bg-[#111927] border-emerald-500/50 hover:border-emerald-400 text-slate-100'
                    : 'bg-[#0e131e] border-slate-800 hover:border-slate-700 text-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isBest
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        #{idx + 1} · {item.info.shortName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {item.info.ruleLabel}
                      </div>
                    </div>
                  </div>

                  {isBest && (
                    <span className="text-[10px] font-mono font-bold text-emerald-400 shrink-0">
                      MELHOR
                    </span>
                  )}
                </div>

                {/* Assertiveness Metrics */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 font-mono tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-400">Rosa 10x+ (Agora)</div>
                    <div className="text-sm font-extrabold text-pink-400">
                      {item.recentAssertiveness10x.toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Geral: {item.assertiveness10x.toFixed(1)}% ({item.wins10x}/{item.totalCycles})
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-400">Alvo 5x–10x</div>
                    <div className="text-sm font-extrabold text-emerald-400">
                      {item.recentAssertiveness5x.toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Geral: {item.assertiveness5x.toFixed(1)}% ({item.wins5x}/{item.totalCycles})
                    </div>
                  </div>
                </div>

                {/* Latest occurrence footer */}
                <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/60 tabular-nums">
                  <span>
                    Último:{' '}
                    <strong className="text-slate-200">
                      {item.latestSimulation ? item.latestSimulation.triggerLabel : '--'}
                    </strong>
                  </span>
                  <span>
                    {item.latestSimulation
                      ? item.latestSimulation.state === 'awaiting_purple'
                        ? 'Aguarda >2x'
                        : item.latestSimulation.state === 'in_progress'
                        ? 'Em 5 entradas'
                        : `há ${item.latestSimulation.roundsAgo} rod.`
                      : 'Sem dados'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
