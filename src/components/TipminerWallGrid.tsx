import React, { useState, useMemo, useEffect, useRef, memo } from 'react';
import { AviatorRound } from '../types/aviator';

interface TipminerWallGridProps {
  rounds: AviatorRound[];
  selectedFilter?: 'all' | 'blue' | 'purple' | 'pink';
  searchQuery?: string;
  order?: 'newest_first' | 'oldest_first';
  density?: 'compact' | 'normal' | 'comfortable';
  title?: string;
}

// Format multiplier in Brazilian Portuguese format: e.g. 17,97x
const formatMultiplier = (val: number): string => {
  return val.toFixed(2).replace('.', ',') + 'x';
};

// Pure, memoized card component to eliminate redundant re-renders of 5,000 elements
const RoundCard = memo(
  ({
    round,
    isFirst,
    isSuper,
  }: {
    round: AviatorRound;
    isFirst: boolean;
    isSuper: boolean;
  }) => {
    const [isHovered, setIsHovered] = useState(false);

    // Color theme
    let bgClasses = 'bg-[#0369a1] hover:bg-[#0284c7] border border-sky-400/30'; // Blue < 2.00x
    if (round.multiplier >= 50.0) {
      bgClasses = 'bg-gradient-to-b from-amber-600 via-rose-700 to-amber-700 hover:from-amber-500 hover:to-rose-600 border border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.8)]'; // Super Gold
    } else if (round.multiplier >= 10.0) {
      bgClasses = 'bg-gradient-to-b from-[#be185d] to-[#831843] hover:from-[#db2777] hover:to-[#9d174d] border border-pink-400/60 shadow-[0_0_10px_rgba(236,72,153,0.5)]'; // Magenta/Pink >= 10.00x
    } else if (round.multiplier >= 2.0) {
      bgClasses = 'bg-[#6b21a8] hover:bg-[#7e22ce] border border-purple-400/30'; // Purple 2.00x - 9.99x
    }

    return (
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`relative flex flex-col justify-between rounded-[5px] select-none text-white overflow-hidden transition-transform duration-75 cursor-pointer shadow-md h-[48px] sm:h-[52px] ${bgClasses} ${
          isFirst ? 'ring-2 ring-amber-300 animate-pulse' : ''
        }`}
        title={`Multiplicador: ${formatMultiplier(round.multiplier)}\nHorário: ${round.timeString}\nData: ${round.dateString}${
          round.deltaTimeSec !== undefined ? `\nIntervalo: ${round.deltaTimeSec}s` : ''
        }`}
      >
        {/* Multiplier top section */}
        <div className="flex-1 flex items-center justify-center px-0.5">
          <span className="text-[10px] min-[380px]:text-[11px] sm:text-xs font-bold font-mono tracking-tight tabular-nums leading-none text-white drop-shadow-sm">
            {formatMultiplier(round.multiplier)}
          </span>
        </div>

        {/* Dark timestamp bar underneath */}
        <div className="w-full bg-black/60 flex items-center justify-center font-mono tabular-nums text-slate-200/90 leading-none text-[8px] sm:text-[9px] py-0.5">
          <span>{round.timeString}</span>
        </div>

        {/* Lightweight Popover Tooltip */}
        {isHovered && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 pointer-events-none whitespace-nowrap bg-slate-950/95 border border-slate-700 px-2 py-1.5 rounded text-[11px] font-mono shadow-2xl space-y-0.5 backdrop-blur">
            <div className="font-bold text-white text-xs">{formatMultiplier(round.multiplier)}</div>
            <div className="text-slate-400">Horário: {round.timeString}</div>
            <div className="text-slate-400">Data: {round.dateString}</div>
            {round.deltaTimeSec !== undefined && (
              <div className="text-slate-400">Intervalo: {round.deltaTimeSec}s</div>
            )}
            {round.house && <div className="text-slate-400">Casa: #{round.house}</div>}
          </div>
        )}
      </div>
    );
  }
);
RoundCard.displayName = 'RoundCard';

export const TipminerWallGrid: React.FC<TipminerWallGridProps> = ({
  rounds,
  selectedFilter = 'all',
  searchQuery = '',
  order = 'newest_first',
  title,
}) => {
  // Incremental rendering for zero stutter: starts at 240 and expands smoothly
  const [visibleCount, setVisibleCount] = useState<number>(240);
  const observerTarget = useRef<HTMLDivElement | null>(null);

  // Filter rounds efficiently
  const filtered = useMemo(() => {
    if (selectedFilter === 'all' && !searchQuery.trim()) {
      return rounds;
    }
    const q = searchQuery.trim().toLowerCase();
    return rounds.filter((r) => {
      if (selectedFilter === 'blue' && r.category !== 'blue') return false;
      if (selectedFilter === 'purple' && r.category !== 'purple') return false;
      if (selectedFilter === 'pink' && r.category !== 'pink' && r.category !== 'super_pink') return false;

      if (q) {
        const multStr = r.multiplier.toFixed(2).replace('.', ',');
        const timeStr = r.timeString.toLowerCase();
        if (!multStr.includes(q) && !timeStr.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [rounds, selectedFilter, searchQuery]);

  const displayList = useMemo(() => {
    return order === 'newest_first' ? filtered : [...filtered].reverse();
  }, [filtered, order]);

  // Sliced items for smooth, lightweight DOM footprint
  const renderedList = useMemo(() => {
    return displayList.slice(0, visibleCount);
  }, [displayList, visibleCount]);

  // IntersectionObserver for seamless infinite scrolling without lag
  useEffect(() => {
    const target = observerTarget.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => {
            if (prev < displayList.length) {
              return Math.min(displayList.length, prev + 240);
            }
            return prev;
          });
        }
      },
      { rootMargin: '400px' }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [displayList.length]);

  return (
    <div className="w-full relative space-y-2">
      {title && (
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
          <h2 className="text-xs sm:text-sm font-semibold text-slate-200 flex items-center gap-2">
            <span>{title}</span>
            <span className="text-[11px] font-mono font-normal text-slate-400">
              ({rounds.length.toLocaleString()} rodadas)
            </span>
          </h2>
          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
            Exibindo <span className="text-white font-semibold">{renderedList.length.toLocaleString()}</span> de{' '}
            <span className="text-white font-semibold">{displayList.length.toLocaleString()}</span>
          </div>
        </div>
      )}

      {displayList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 text-slate-500 font-mono text-xs sm:text-sm bg-slate-900/40 rounded-xl border border-slate-800/80">
          Nenhuma rodada encontrada para os filtros selecionados.
        </div>
      ) : (
        <div className="grid grid-cols-4 min-[360px]:grid-cols-5 min-[480px]:grid-cols-6 sm:grid-cols-8 md:grid-cols-12 lg:grid-cols-16 xl:grid-cols-20 2xl:grid-cols-24 gap-1 sm:gap-1.5 [content-visibility:auto]">
          {renderedList.map((round, idx) => (
            <RoundCard
              key={round.id}
              round={round}
              isFirst={idx === 0 && order === 'newest_first'}
              isSuper={round.multiplier >= 50.0}
            />
          ))}
        </div>
      )}

      {/* Invisible auto-scroll sentinel */}
      {displayList.length > renderedList.length && (
        <div
          ref={observerTarget}
          className="flex items-center justify-center py-3 text-xs font-mono text-slate-500"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Carregando mais rodadas do histórico ({renderedList.length} de {displayList.length})...</span>
          </div>
        </div>
      )}
    </div>
  );
};
