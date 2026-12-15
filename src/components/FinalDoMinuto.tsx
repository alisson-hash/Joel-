import React, { useState, useMemo } from 'react';
import { AviatorRound } from '../types/aviator';
import { Clock, ListFilter, RotateCcw, Flame, Plane } from 'lucide-react';

interface FinalDoMinutoProps {
  rounds: AviatorRound[];
  brasiliaClock?: string;
}

export const FinalDoMinuto: React.FC<FinalDoMinutoProps> = ({
  rounds,
  brasiliaClock,
}) => {
  // Minimum multiplier filter (default 10x for pink candles)
  const [minMultiplier, setMinMultiplier] = useState<number>(10);
  const [selectedDigit, setSelectedDigit] = useState<number | null>(null);
  // Time window in hours (default 3 hours as requested)
  const [timeWindowHours, setTimeWindowHours] = useState<number>(3);
  // Sort order: 'cronologica' (oldest -> newest) or 'recente' (newest -> oldest)
  const [sortOrder, setSortOrder] = useState<'cronologica' | 'recente'>('cronologica');

  // Filter rounds that qualify as pink/above threshold within the time window
  const pinkRounds = useMemo(() => {
    const now = Date.now();
    const windowMs = timeWindowHours > 0 ? timeWindowHours * 3600 * 1000 : Infinity;

    const filtered = rounds.filter((r) => {
      const withinWindow = now - r.timestamp <= windowMs;
      const aboveMult = r.multiplier >= minMultiplier;
      return withinWindow && aboveMult;
    });

    if (sortOrder === 'cronologica') {
      return filtered.sort((a, b) => a.timestamp - b.timestamp);
    } else {
      return filtered.sort((a, b) => b.timestamp - a.timestamp);
    }
  }, [rounds, minMultiplier, timeWindowHours, sortOrder]);

  // Count how many pinks ended on each minute digit (0 to 9)
  const digitCounts = useMemo(() => {
    const counts: { [digit: number]: number } = {
      0: 0,
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
      6: 0,
      7: 0,
      8: 0,
      9: 0,
    };

    pinkRounds.forEach((r) => {
      const parts = r.timeString.split(':');
      const min = parseInt(parts[1], 10);
      if (!isNaN(min)) {
        const lastDigit = min % 10;
        counts[lastDigit] = (counts[lastDigit] || 0) + 1;
      }
    });

    return counts;
  }, [pinkRounds]);

  // Maximum count among digits to display relative heat percentage
  const maxCount = useMemo(() => {
    const values = Object.values(digitCounts);
    return Math.max(...values, 1);
  }, [digitCounts]);

  // Filtered timeline based on selected minute final digit
  const filteredTimeline = useMemo(() => {
    if (selectedDigit === null) {
      return pinkRounds;
    }
    return pinkRounds.filter((r) => {
      const parts = r.timeString.split(':');
      const min = parseInt(parts[1], 10);
      return !isNaN(min) && min % 10 === selectedDigit;
    });
  }, [pinkRounds, selectedDigit]);

  // Compute minute intervals between consecutive items in timeline
  const timelineWithIntervals = useMemo(() => {
    return filteredTimeline.map((item, idx) => {
      let diffMinutes: number | null = null;
      if (idx < filteredTimeline.length - 1) {
        const nextItem = filteredTimeline[idx + 1];
        const diffMs = Math.max(0, item.timestamp - nextItem.timestamp);
        diffMinutes = Math.round(diffMs / 60000);
      }
      return {
        round: item,
        diffMinutes,
      };
    });
  }, [filteredTimeline]);

  return (
    <div className="w-full bg-[#0c0f17] rounded-xl border border-slate-800 p-4 sm:p-6 space-y-6 text-slate-100 font-sans shadow-xl relative overflow-hidden">
      {/* Top Bar: Live Clock on Left, Multiplier Filter on Right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/80 relative z-10">
        {/* Live Brasília Clock & Title */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-rose-600/20 border border-rose-500/40 flex items-center justify-center">
            <Plane className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-white tracking-tight">
              <span>App do Joél</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-xs font-mono text-rose-400">24 Horas</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
              <Clock className="w-3.5 h-3.5 text-rose-400" />
              <span>Horário de Brasília:</span>
              <strong className="text-white tabular-nums tracking-wider">{brasiliaClock || '--:--:--'}</strong>
              <span className="text-[10px] text-slate-400">BRT</span>
            </div>
          </div>
        </div>

        {/* Multiplier Threshold Filter */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="text-slate-400">Filtrar ≥</span>
          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 focus-within:border-pink-500 transition-colors">
            <input
              type="number"
              min={1}
              max={1000}
              value={minMultiplier}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setMinMultiplier(isNaN(val) || val < 1 ? 1 : val);
              }}
              className="w-12 bg-transparent text-center font-bold font-mono text-white outline-none text-xs"
            />
            <span className="text-slate-400 font-mono text-xs ml-0.5">x</span>
          </div>

          {/* Quick preset buttons for higher values */}
          <div className="flex items-center gap-1">
            {[10, 15, 20, 50, 100].map((preset) => (
              <button
                key={preset}
                onClick={() => setMinMultiplier(preset)}
                className={`px-2 py-1 rounded text-[11px] font-bold font-mono transition-all cursor-pointer ${
                  minMultiplier === preset
                    ? 'bg-pink-600 text-white shadow-md shadow-pink-900/40 ring-1 ring-pink-400'
                    : 'bg-slate-900/90 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                ≥{preset}x
              </button>
            ))}
          </div>

          {/* Time window selector: 3h, 6h, 24h */}
          <div className="flex items-center gap-1 pl-2 border-l border-slate-800">
            {[
              { label: '3h', hours: 3 },
              { label: '6h', hours: 6 },
              { label: '24h', hours: 24 },
            ].map((tw) => (
              <button
                key={tw.hours}
                onClick={() => setTimeWindowHours(tw.hours)}
                className={`px-2 py-1 rounded text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  timeWindowHours === tw.hours
                    ? 'bg-amber-500 text-slate-950 shadow ring-1 ring-amber-300'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
                title={`Histórico das últimas ${tw.hours} horas`}
              >
                {tw.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Section Header */}
      <div className="space-y-1 relative z-10">
        <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-white tracking-tight">
          <h2>Mapa dos Minutos (:0 a :9)</h2>
          <span className="text-xs font-mono text-rose-400">
            · {pinkRounds.length} Velas Rosas
          </span>
        </div>
        <p className="text-xs text-slate-300">
          Frequência de velas rosas que terminaram em cada minuto (:0 a :9). Toque em um número para filtrar.
        </p>
      </div>

      {/* Final do Minuto Grid (Cards 0 to 9) */}
      <div className="space-y-2.5 relative z-10">
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-2.5">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
            const count = digitCounts[digit] || 0;
            const isSelected = selectedDigit === digit;
            const isLeader = count === maxCount && count > 0;

            return (
              <button
                key={digit}
                onClick={() => {
                  setSelectedDigit(isSelected ? null : digit);
                }}
                className={`flex flex-col items-center justify-center py-3 px-2 rounded-2xl transition-all cursor-pointer select-none relative group ${
                  isSelected
                    ? 'bg-gradient-to-b from-red-950 via-slate-900 to-black border-2 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.35)] ring-2 ring-amber-400 scale-[1.03]'
                    : 'bg-[#0f1422]/90 border border-slate-800/90 hover:border-amber-500/60 hover:bg-[#151c2e]'
                }`}
              >
                {/* Hot Leader Badge */}
                {isLeader && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[9px] font-black shadow-md">
                    ★
                  </span>
                )}

                {/* Large Top Digit (0 to 9) */}
                <span
                  className={`text-xl sm:text-2xl font-black font-mono leading-none ${
                    isSelected
                      ? 'text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.5)]'
                      : 'text-slate-100 group-hover:text-amber-200'
                  }`}
                >
                  {digit}
                </span>

                {/* Subtitle Count of Pinks for that final digit */}
                <div className="flex items-center gap-1 mt-1.5">
                  <Flame
                    className={`w-3 h-3 ${
                      isSelected ? 'text-pink-400 animate-pulse' : 'text-slate-500 group-hover:text-pink-400'
                    }`}
                  />
                  <span
                    className={`text-xs font-mono font-bold tabular-nums ${
                      isSelected ? 'text-pink-300' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    {count}
                  </span>
                </div>

                {/* Relative Heat Bar */}
                <div className="w-full h-1 bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isSelected
                        ? 'bg-gradient-to-r from-amber-400 to-pink-500'
                        : 'bg-slate-600 group-hover:bg-amber-400'
                    }`}
                    style={{ width: `${Math.max(5, (count / maxCount) * 100)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Clear Filter link & Selected Info */}
        <div className="flex items-center justify-between pt-1">
          <div className="text-xs font-mono text-slate-400">
            {selectedDigit !== null ? (
              <span className="text-amber-300">
                Mostrando velas com final de minuto em <strong>:{selectedDigit}</strong> ({filteredTimeline.length} velas encontradas)
              </span>
            ) : (
              <span className="text-slate-500">Toque em qualquer número (0 a 9) para isolar as velas desse minuto</span>
            )}
          </div>

          {selectedDigit !== null && (
            <button
              onClick={() => setSelectedDigit(null)}
              className="text-xs text-amber-400 hover:text-amber-300 underline font-mono flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ver todos os minutos</span>
            </button>
          )}
        </div>
      </div>

      {/* Section: VELAS ROSAS */}
      <div className="space-y-3 pt-2 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
              <ListFilter className="w-4 h-4 text-pink-400" />
              <h3>Velas Rosas Recentes (Timeline)</h3>
              <span className="text-xs font-mono text-slate-400">
                · Últimas {timeWindowHours}h · Horário de Brasília
              </span>
              {selectedDigit !== null && (
                <span className="text-xs font-mono text-rose-400">
                  · Final :{selectedDigit}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Histórico das últimas rosas em ordem cronológica com horários de Brasília. Use o filtro no topo para ver valores maiores.
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <button
              onClick={() => setSortOrder(prev => prev === 'cronologica' ? 'recente' : 'cronologica')}
              className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-300 hover:text-white cursor-pointer"
            >
              Ordem: {sortOrder === 'cronologica' ? 'Cronológica' : 'Mais Recente'}
            </button>
          </div>
        </div>

        {/* Timeline Capsule Pills */}
        {timelineWithIntervals.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-400 text-xs font-mono space-y-1">
            <span>Nenhuma rosa encontrada para os critérios selecionados.</span>
            <span className="text-slate-500 text-[11px]">
              Tente diminuir o multiplicador ou limpar o filtro do final do minuto.
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {timelineWithIntervals.map(({ round, diffMinutes }, idx) => {
              const isSuper = round.multiplier >= 100.0;
              const isMega = round.multiplier >= 1000.0;

              let multColor = 'text-pink-400';
              if (isMega) {
                multColor = 'text-purple-300 font-extrabold';
              } else if (isSuper) {
                multColor = 'text-amber-300 font-extrabold';
              }

              const houseId = round.house
                ? `#4747${String(round.house).padStart(3, '0')}`
                : `#${round.id.slice(-7)}`;

              const timeFormatted = round.timeString.slice(0, 5);

              return (
                <React.Fragment key={round.id || idx}>
                  {/* Pink Capsule Badge */}
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono select-none transition-all hover:scale-105 cursor-default ${
                      isMega
                        ? 'bg-[#1e1330] border border-purple-500/70 shadow-[0_0_15px_rgba(168,85,247,0.4)] ring-1 ring-purple-400'
                        : isSuper
                        ? 'bg-[#29140d] border border-amber-500/70 shadow-[0_0_12px_rgba(245,158,11,0.35)] ring-1 ring-amber-400'
                        : 'bg-[#111624] border border-slate-800 hover:border-pink-500/50'
                    }`}
                  >
                    <span className={`font-bold tabular-nums text-sm ${multColor}`}>
                      {round.multiplier.toFixed(2)}x
                    </span>
                    <span className="text-slate-600 text-[10px]">•</span>
                    <span className="text-slate-400 text-[11px] font-normal tabular-nums">
                      {houseId}
                    </span>
                    <span className="text-slate-600 text-[10px]">•</span>
                    <span className="text-slate-200 text-[11px] tabular-nums font-semibold">
                      {timeFormatted}
                    </span>
                  </div>

                  {/* Interval between consecutive pinks: (🕒 Xm) */}
                  {diffMinutes !== null && (
                    <div
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/80 border border-slate-800 text-[10px] sm:text-[11px] font-mono text-slate-400 select-none"
                      title={`Intervalo de ${diffMinutes} minuto(s) entre estas velas`}
                    >
                      <Clock className="w-2.5 h-2.5 text-slate-500" />
                      <span>{diffMinutes}m</span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
