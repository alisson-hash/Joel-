import React, { useState, useMemo, useEffect } from 'react';
import { AviatorRound } from '../types/aviator';
import { ranking7dService, TopMinuteRankingItem } from '../services/ranking7dService';
import {
  Trophy,
  Flame,
  Clock,
  Search,
  Filter,
  ArrowUpDown,
  Download,
  Crown,
} from 'lucide-react';

interface RankHorarios7DiasProps {
  rounds: AviatorRound[];
  brasiliaClock?: string;
}

export const RankHorarios7Dias: React.FC<RankHorarios7DiasProps> = ({
  rounds,
  brasiliaClock,
}) => {
  // Filters
  const [minMultiplier, setMinMultiplier] = useState<number>(10);
  const [periodFilter, setPeriodFilter] = useState<'all' | 'madrugada' | 'manha' | 'tarde' | 'noite'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'repetitions' | 'consecutive' | 'peak'>('repetitions');

  // Countdown timer for next hot minute
  const [secondsUntilNext, setSecondsUntilNext] = useState<number | null>(null);

  // Get data from ranking7dService
  const { items: baseItems, totalPinkCount7d, nextHotMinute } = useMemo(() => {
    return ranking7dService.getTop100Rankings(rounds, minMultiplier, periodFilter, searchQuery);
  }, [rounds, minMultiplier, periodFilter, searchQuery]);

  // Sort items according to active sort selector
  const sortedItems = useMemo(() => {
    const list = [...baseItems];
    if (sortBy === 'repetitions') {
      list.sort((a, b) => b.pinkCount - a.pinkCount || b.consecutiveDays - a.consecutiveDays);
    } else if (sortBy === 'consecutive') {
      list.sort((a, b) => b.consecutiveDays - a.consecutiveDays || b.pinkCount - a.pinkCount);
    } else if (sortBy === 'peak') {
      list.sort((a, b) => b.maxMultiplier - a.maxMultiplier || b.pinkCount - a.pinkCount);
    }
    return list;
  }, [baseItems, sortBy]);

  // Max count to render proportional heat bars
  const maxRepetitions = useMemo(() => {
    if (sortedItems.length === 0) return 1;
    return Math.max(...sortedItems.map((i) => i.pinkCount), 1);
  }, [sortedItems]);

  // Live countdown to next hot minute
  useEffect(() => {
    if (!nextHotMinute) return;

    const tick = () => {
      try {
        const now = new Date();
        const parts = new Intl.DateTimeFormat('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
          .format(now)
          .split(':');

        const curH = parseInt(parts[0], 10);
        const curM = parseInt(parts[1], 10);
        const curS = parseInt(parts[2], 10);

        const currentSeconds = curH * 3600 + curM * 60 + curS;
        let targetSeconds = nextHotMinute.hour * 3600 + nextHotMinute.minute * 60;

        let diff = targetSeconds - currentSeconds;
        if (diff < 0) {
          diff += 86400; // Next day
        }
        setSecondsUntilNext(diff);
      } catch {
        setSecondsUntilNext(null);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [nextHotMinute]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Export Top 100 to CSV
  const handleExportCSV = () => {
    const headers = 'Posição,Horário,Total Rosas 7D,Dias Consecutivos,Dias Ativos (de 7),Maior Multiplicador,Média Multiplicador,Turno\n';
    const rows = sortedItems
      .map(
        (i, idx) =>
          `${idx + 1},${i.timeStr},${i.pinkCount},${i.consecutiveDays},${i.activeDaysCount},${i.maxMultiplier}x,${i.avgMultiplier}x,${i.period}`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `rank-100-horarios-7-dias-aviator.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full bg-[#0c0f17] rounded-xl border border-slate-800 p-4 sm:p-6 space-y-6 text-slate-100 font-sans shadow-xl relative overflow-hidden">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center">
            <Crown className="w-6 h-6 text-rose-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-white">
                Ranking Top 100 Horários (7 Dias)
              </h2>
              <span className="text-xs font-mono text-rose-400">
                · Velas Rosas 10x+
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Minutos e horários que mais pagaram velas rosas nos últimos 7 dias consecutivos no Horário de Brasília.
            </p>
          </div>
        </div>

        {/* Live Brasília Clock & Export Button */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-slate-900/90 px-3.5 py-2 rounded-xl border border-slate-800">
            <Clock className="w-4 h-4 text-rose-400" />
            <div className="text-left font-mono">
              <div className="text-[10px] text-slate-400 leading-none">HORÁRIO DE BRASÍLIA</div>
              <div className="text-sm font-bold text-white tabular-nums tracking-wider">
                {brasiliaClock || 'AO VIVO'}
              </div>
            </div>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-200 border border-slate-800 hover:text-white transition-colors cursor-pointer"
            title="Exportar Top 100 para CSV"
          >
            <Download className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden sm:inline">Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Featured Banner: NEXT HOT MINUTE COMING UP */}
      {nextHotMinute && (
        <div className="p-4 rounded-xl bg-[#111726] border border-slate-800 relative overflow-hidden z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold text-rose-400">
                  Próximo Horário Quente no Rank 100
                </span>
                <span className="text-xs font-mono text-slate-400">
                  · Top #{nextHotMinute.rank}
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono text-white tabular-nums flex items-center gap-2 mt-0.5">
                <span>{nextHotMinute.timeStr}</span>
                <span className="text-xs font-normal text-slate-300">
                  ({nextHotMinute.pinkCount}x velas rosas nos 7 dias · {nextHotMinute.consecutiveDays} dias seguidos)
                </span>
              </div>
            </div>
          </div>

          {secondsUntilNext !== null && (
            <div className="flex items-center gap-3 bg-slate-950/70 px-4 py-2 rounded-xl border border-slate-800 self-start md:self-auto">
              <div className="text-right">
                <div className="text-[10px] font-mono text-slate-400">TEMPO RESTANTE</div>
                <div className="text-lg font-extrabold font-mono text-rose-400 tabular-nums tracking-wider">
                  {formatCountdown(secondsUntilNext)}
                </div>
              </div>
              <Clock className="w-5 h-5 text-slate-400" />
            </div>
          )}
        </div>
      )}

      {/* FILTER CONTROLS BAR */}
      <div className="bg-[#0f1422] rounded-xl border border-slate-800 p-4 space-y-3 relative z-10">
        {/* ROW 1: Multiplier Filters & Turno */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Multiplier buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-mono font-bold text-slate-400 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-pink-400" />
              VELA MÍNIMA:
            </span>
            {[
              { label: 'Rosas (≥ 10x)', val: 10 },
              { label: 'Fortes (≥ 20x)', val: 20 },
              { label: 'Super (≥ 50x)', val: 50 },
              { label: 'Centenas (≥ 100x)', val: 100 },
            ].map((btn) => (
              <button
                key={btn.val}
                onClick={() => setMinMultiplier(btn.val)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  minMultiplier === btn.val
                    ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white font-bold shadow-md ring-1 ring-pink-400'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Turno / Period Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-mono font-bold text-slate-400 mr-1">TURNO:</span>
            {[
              { id: 'all' as const, label: 'Todos (24h)' },
              { id: 'madrugada' as const, label: 'Madrugada (00-06h)' },
              { id: 'manha' as const, label: 'Manhã (06-12h)' },
              { id: 'tarde' as const, label: 'Tarde (12-18h)' },
              { id: 'noite' as const, label: 'Noite (18-24h)' },
            ].map((period) => (
              <button
                key={period.id}
                onClick={() => setPeriodFilter(period.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  periodFilter === period.id
                    ? 'bg-slate-700 text-white font-bold border border-slate-600'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {period.label}
              </button>
            ))}
          </div>
        </div>

        {/* ROW 2: Search input & Sort selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          {/* Quick search input */}
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar horário (ex: 14:, :45)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-pink-500"
            />
          </div>

          {/* Sorting tabs */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-mono text-slate-400">Ordenar por:</span>
            <div className="flex items-center gap-1">
              {[
                { id: 'repetitions' as const, label: 'Mais Repetidos' },
                { id: 'consecutive' as const, label: 'Dias Consecutivos' },
                { id: 'peak' as const, label: 'Maior Pico (Multiplicador)' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSortBy(s.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors cursor-pointer ${
                    sortBy === s.id
                      ? 'bg-pink-600/30 text-pink-300 font-bold border border-pink-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* TOP 3 PODIUM CARDS */}
      {sortedItems.length >= 3 && !searchQuery && periodFilter === 'all' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative z-10">
          {/* #1 GOLD */}
          <div className="p-4 rounded-xl bg-[#161922] border border-amber-500/50 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2 text-xs font-mono">
              <span className="font-bold text-amber-400">
                #1 Top Horário
              </span>
              <span className="text-slate-400">
                {sortedItems[0].consecutiveDays} dias seguidos
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold font-mono text-white tabular-nums">
                {sortedItems[0].timeStr}
              </span>
              <div className="text-right">
                <span className="text-lg font-extrabold font-mono text-pink-400 tabular-nums">
                  {sortedItems[0].pinkCount}x
                </span>
                <div className="text-[10px] text-slate-400 font-mono">velas rosas</div>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Maior vela:</span>
              <span className="font-bold text-amber-300 tabular-nums">
                {sortedItems[0].maxMultiplier.toFixed(2)}x
              </span>
            </div>
          </div>

          {/* #2 SILVER */}
          <div className="p-4 rounded-xl bg-[#131720] border border-slate-700 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2 text-xs font-mono">
              <span className="font-bold text-slate-200">
                #2 Segundo Lugar
              </span>
              <span className="text-slate-400">
                {sortedItems[1].consecutiveDays} dias seguidos
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold font-mono text-white tabular-nums">
                {sortedItems[1].timeStr}
              </span>
              <div className="text-right">
                <span className="text-lg font-extrabold font-mono text-pink-400 tabular-nums">
                  {sortedItems[1].pinkCount}x
                </span>
                <div className="text-[10px] text-slate-400 font-mono">velas rosas</div>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Maior vela:</span>
              <span className="font-bold text-slate-200 tabular-nums">
                {sortedItems[1].maxMultiplier.toFixed(2)}x
              </span>
            </div>
          </div>

          {/* #3 BRONZE */}
          <div className="p-4 rounded-xl bg-[#131720] border border-slate-800 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2 text-xs font-mono">
              <span className="font-bold text-rose-400">
                #3 Terceiro Lugar
              </span>
              <span className="text-slate-400">
                {sortedItems[2].consecutiveDays} dias seguidos
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold font-mono text-white tabular-nums">
                {sortedItems[2].timeStr}
              </span>
              <div className="text-right">
                <span className="text-lg font-extrabold font-mono text-pink-400 tabular-nums">
                  {sortedItems[2].pinkCount}x
                </span>
                <div className="text-[10px] text-slate-400 font-mono">velas rosas</div>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Maior vela:</span>
              <span className="font-bold text-rose-300 tabular-nums">
                {sortedItems[2].maxMultiplier.toFixed(2)}x
              </span>
            </div>
          </div>
        </div>
      )}

      {/* RANKING LIST: CARDS GRID (1 to 100) */}
      <div className="space-y-3 relative z-10">
        <div className="flex items-center justify-between">
          <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-rose-400" />
            <span>Top 100 Horários que Mais Pagaram Velas Rosas</span>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {sortedItems.length} horários listados
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {sortedItems.map((item, idx) => {
            const displayRank = idx + 1;
            const isTop1 = displayRank === 1;
            const isTop3 = displayRank <= 3;
            const isTop10 = displayRank <= 10;

            const heatPercent = Math.max(10, Math.round((item.pinkCount / maxRepetitions) * 100));

            return (
              <div
                key={`rank-${item.timeStr}-${idx}`}
                className={`p-3.5 rounded-xl border transition-all hover:scale-[1.02] flex flex-col justify-between ${
                  isTop1
                    ? 'bg-gradient-to-b from-[#251b08] to-[#120d04] border-amber-400/80 shadow-[0_0_15px_rgba(251,191,36,0.3)]'
                    : isTop3
                    ? 'bg-gradient-to-b from-[#1b1f2b] to-[#0c0e14] border-slate-600 shadow-md'
                    : isTop10
                    ? 'bg-[#0f1424] border-pink-900/60 hover:border-pink-500/60'
                    : 'bg-[#0a0e1a] border-slate-800/90 hover:border-slate-700'
                }`}
              >
                {/* Header row: Rank Badge & Consecutive Days */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center font-mono font-black text-xs ${
                        isTop1
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : displayRank === 2
                          ? 'bg-slate-300 text-slate-950'
                          : displayRank === 3
                          ? 'bg-amber-700 text-white'
                          : isTop10
                          ? 'bg-pink-600/30 text-pink-300 border border-pink-500/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      #{displayRank}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">
                      {item.period}
                    </span>
                  </div>

                  {item.consecutiveDays > 1 && (
                    <span className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      <Flame className="w-2.5 h-2.5 text-amber-400" />
                      {item.consecutiveDays}d seguidos
                    </span>
                  )}
                </div>

                {/* Clock & Frequency count */}
                <div className="flex items-baseline justify-between my-1">
                  <span className="text-2xl font-black font-mono text-white tracking-tight">
                    {item.timeStr}
                  </span>
                  <div className="text-right">
                    <span className="text-base font-black font-mono text-pink-400">
                      {item.pinkCount}x
                    </span>
                    <span className="text-[10px] text-slate-400 block -mt-1 font-mono">
                      rosas 7d
                    </span>
                  </div>
                </div>

                {/* Relative Heat Bar */}
                <div className="w-full h-1.5 bg-slate-900 rounded-full my-2 overflow-hidden border border-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-rose-400 transition-all duration-500"
                    style={{ width: `${heatPercent}%` }}
                  />
                </div>

                {/* Peak Candle Badge in authentic Aviator style */}
                <div className="mt-1 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-mono">Maior vela:</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-black ${
                      item.maxMultiplier >= 100
                        ? 'bg-purple-950 text-purple-300 border border-purple-500'
                        : item.maxMultiplier >= 50
                        ? 'bg-amber-950 text-amber-300 border border-amber-500'
                        : 'bg-[#2b0c24] text-pink-400 border border-pink-500/60'
                    }`}
                  >
                    {item.maxMultiplier.toFixed(2)}x
                  </span>
                </div>

                {/* Recent samples of pink candles in this minute */}
                {item.recentMultipliers.length > 0 && (
                  <div className="flex items-center gap-1 mt-2 overflow-x-auto">
                    <span className="text-[9px] text-slate-500 font-mono">Velas:</span>
                    {item.recentMultipliers.slice(0, 3).map((m, mIdx) => (
                      <span
                        key={mIdx}
                        className="text-[9px] font-mono px-1 rounded bg-slate-900 text-pink-300 border border-slate-800"
                      >
                        {m.toFixed(1)}x
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
