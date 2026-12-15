import React, { useEffect, useState } from 'react';
import { StatisticsData } from '../types/aviator';
import { Clock, TrendingUp, Zap, Flame, ShieldAlert, Award } from 'lucide-react';

interface StatsOverviewProps {
  stats: StatisticsData;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ stats }) => {
  // Live ticking counter for time since last pink
  const [elapsedSec, setElapsedSec] = useState<number>(stats.timeSinceLastPinkSec);

  useEffect(() => {
    setElapsedSec(stats.timeSinceLastPinkSec);
  }, [stats.timeSinceLastPinkSec, stats.lastPinkTimestamp]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (stats.lastPinkTimestamp) {
        const diff = Math.max(0, Math.floor((Date.now() - stats.lastPinkTimestamp) / 1000));
        setElapsedSec(diff);
      } else {
        setElapsedSec((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [stats.lastPinkTimestamp]);

  const formatElapsed = (sec: number) => {
    if (!sec || sec < 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isPinkDelayed = elapsedSec >= 15 * 60; // 15+ minutes without pink

  return (
    <div className="space-y-4">
      {/* 4 Main Category Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Blue Card (<2.00x) */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-blue-900/30 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-semibold text-blue-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              Azuis (&lt; 2.00x)
            </span>
            <span className="font-mono tabular-nums text-slate-400">{stats.blueCount} un</span>
          </div>

          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-blue-400">
              {stats.bluePercent}%
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>Maior seq:</span>
            <span className="font-bold text-slate-200">{stats.maxBlueStreak} consecutivas</span>
          </div>
        </div>

        {/* Purple Card (2.00x - 9.99x) */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-purple-900/30 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-semibold text-purple-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-500" />
              Roxos (2.00x - 9.99x)
            </span>
            <span className="font-mono tabular-nums text-slate-400">{stats.purpleCount} un</span>
          </div>

          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-purple-400">
              {stats.purplePercent}%
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>Maior seq:</span>
            <span className="font-bold text-slate-200">{stats.maxPurpleStreak} consecutivas</span>
          </div>
        </div>

        {/* Pink Card (≥10.00x) */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-pink-900/40 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-semibold text-pink-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
              Rosas (≥ 10.00x)
            </span>
            <span className="font-mono tabular-nums text-slate-400">{stats.pinkCount} un</span>
          </div>

          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-pink-400">
              {stats.pinkPercent}%
            </span>
            {stats.lastPinkMultiplier && (
              <span className="text-[11px] text-slate-400 font-mono">
                (Última: {stats.lastPinkMultiplier.toFixed(2)}x)
              </span>
            )}
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>Maior seq:</span>
            <span className="font-bold text-slate-200">{stats.maxPinkStreak} consecutivas</span>
          </div>
        </div>

        {/* Super Pink Card (≥50.00x) */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-amber-900/40 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-semibold text-amber-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              Super Velas (≥ 50.00x)
            </span>
            <span className="font-mono tabular-nums text-slate-400">{stats.superPinkCount} un</span>
          </div>

          <div className="my-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-amber-400">
              {stats.superPinkPercent}%
            </span>
            <span className="text-[11px] text-amber-300/80 font-mono">
              (Máx: {stats.maxMultiplier.toFixed(2)}x)
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>Mais alta:</span>
            <span className="font-bold text-amber-300">{stats.maxMultiplier.toFixed(2)}x</span>
          </div>
        </div>
      </div>

      {/* Secondary Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/70">
        {/* Streak Indicator */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-800/80 flex items-center justify-center shrink-0">
            <Flame className={`w-4 h-4 ${stats.currentStreak.category === 'blue' ? 'text-blue-400' : stats.currentStreak.category === 'purple' ? 'text-purple-400' : 'text-pink-400'}`} />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Sequência Atual</div>
            <div className="text-sm font-bold font-mono text-slate-200 capitalize">
              {stats.currentStreak.count} {stats.currentStreak.category === 'blue' ? 'Azuis' : stats.currentStreak.category === 'purple' ? 'Roxos' : 'Rosas'}
            </div>
          </div>
        </div>

        {/* Time since last Pink */}
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isPinkDelayed ? 'bg-rose-950/80 text-rose-400' : 'bg-slate-800/80 text-slate-400'}`}>
            <Clock className={`w-4 h-4 ${isPinkDelayed ? 'animate-pulse text-rose-400' : ''}`} />
          </div>
          <div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <span>Sem Rosa Há</span>
              {isPinkDelayed && <span className="text-[9px] px-1 py-0.2 rounded bg-rose-900/50 text-rose-300 font-semibold">Atrasada</span>}
            </div>
            <div className={`text-sm font-bold font-mono tabular-nums ${isPinkDelayed ? 'text-rose-400 animate-pulse' : 'text-slate-200'}`}>
              {formatElapsed(elapsedSec)}
            </div>
          </div>
        </div>

        {/* Average Multiplier */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-800/80 flex items-center justify-center shrink-0 text-slate-400">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Média Geral</div>
            <div className="text-sm font-bold font-mono text-slate-200">
              {stats.averageMultiplier.toFixed(2)}x
            </div>
          </div>
        </div>

        {/* Total Analyzed */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-800/80 flex items-center justify-center shrink-0 text-slate-400">
            <Zap className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Base Analisada</div>
            <div className="text-sm font-bold font-mono text-slate-200">
              {stats.totalRounds} rodadas
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
