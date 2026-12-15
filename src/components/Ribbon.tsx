import React from 'react';
import { AviatorRound } from '../types/aviator';

interface RibbonProps {
  rounds: AviatorRound[];
  onSelectRound?: (round: AviatorRound) => void;
  maxItems?: number;
}

export const Ribbon: React.FC<RibbonProps> = ({ rounds, onSelectRound, maxItems = 45 }) => {
  const displayRounds = rounds.slice(0, maxItems);

  const getBadgeStyle = (category: string, isSuper: boolean) => {
    if (isSuper) {
      return 'bg-amber-950/90 text-amber-300 border-amber-500/80 shadow-[0_0_12px_rgba(245,158,11,0.5)] font-bold';
    }
    switch (category) {
      case 'pink':
        return 'bg-pink-950/90 text-pink-300 border-pink-500/80 shadow-[0_0_10px_rgba(236,72,153,0.35)] font-bold';
      case 'purple':
        return 'bg-purple-950/80 text-purple-300 border-purple-600/70 font-semibold';
      case 'blue':
      default:
        return 'bg-blue-950/70 text-blue-300 border-blue-800/60 font-medium';
    }
  };

  return (
    <div className="w-full bg-[#0c1017] border-b border-slate-800/80 py-2.5 px-4 overflow-hidden relative">
      <div className="max-w-7xl mx-auto flex items-center gap-3">
        <div className="shrink-0 flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
          <span>Velas Recentes:</span>
        </div>

        {/* Scrollable ribbon container */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth py-1 px-1">
          {displayRounds.map((round, idx) => {
            const isLatest = idx === 0;
            const isSuper = round.multiplier >= 50.0;
            const isPink = round.multiplier >= 10.0;

            return (
              <div
                key={round.id}
                onClick={() => onSelectRound?.(round)}
                className={`group relative shrink-0 cursor-pointer flex items-center justify-center px-2.5 py-1 rounded-lg border text-xs font-mono tabular-nums transition-all duration-150 hover:scale-110 hover:z-20 ${getBadgeStyle(
                  round.category,
                  isSuper
                )} ${isLatest ? 'ring-2 ring-rose-500/60 animate-pulse' : ''}`}
                title={`Vela: ${round.multiplier.toFixed(2)}x\nHorário: ${round.timeString}\nData: ${round.dateString}${
                  round.deltaTimeSec !== undefined ? `\nIntervalo: ${round.deltaTimeSec}s` : ''
                }`}
              >
                {isLatest && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 py-0.2 bg-rose-600 text-[8px] font-bold text-white rounded uppercase tracking-tighter">
                    NOVA
                  </span>
                )}
                <span>{round.multiplier.toFixed(2)}x</span>

                {/* Floating tooltip */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col items-center pointer-events-none z-30">
                  <div className="bg-slate-900 border border-slate-700 rounded-lg p-2 text-[10px] text-slate-200 shadow-xl whitespace-nowrap space-y-0.5">
                    <p className="font-bold text-white text-xs">{round.multiplier.toFixed(2)}x</p>
                    <p className="text-slate-400">Horário: {round.timeString}</p>
                    {round.deltaTimeSec !== undefined && <p className="text-slate-400">Delta T: {round.deltaTimeSec}s</p>}
                    {round.house && <p className="text-slate-400">Casa: #{round.house}</p>}
                  </div>
                  <div className="w-2 h-2 bg-slate-900 border-r border-b border-slate-700 rotate-45 -mt-1"></div>
                </div>
              </div>
            );
          })}

          {displayRounds.length === 0 && (
            <div className="text-xs text-slate-500 italic py-1">Carregando dados das rodadas ao vivo...</div>
          )}
        </div>
      </div>
    </div>
  );
};
