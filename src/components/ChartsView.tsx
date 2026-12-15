import React, { useState } from 'react';
import { AviatorRound } from '../types/aviator';
import { calculateDistributionBins, MultiplierRangeBin } from '../utils/calculations';
import { BarChart3, LineChart as LineChartIcon } from 'lucide-react';

interface ChartsViewProps {
  rounds: AviatorRound[];
}

export const ChartsView: React.FC<ChartsViewProps> = ({ rounds }) => {
  const [activeChart, setActiveChart] = useState<'timeline' | 'distribution'>('timeline');
  const [hoveredPoint, setHoveredPoint] = useState<{
    round: AviatorRound;
    x: number;
    y: number;
  } | null>(null);

  // Take recent 50 rounds for timeline chart (chronological left to right)
  const timelineRounds = [...rounds.slice(0, 50)].reverse();
  const bins = calculateDistributionBins(rounds);

  // SVG dimensions for timeline
  const width = 800;
  const height = 260;
  const padding = { top: 25, right: 30, bottom: 35, left: 45 };

  const maxVal = Math.min(30, Math.max(12, ...timelineRounds.map((r) => r.multiplier)));
  const minVal = 1.0;

  const getX = (idx: number) => {
    if (timelineRounds.length <= 1) return padding.left;
    return (
      padding.left +
      (idx / (timelineRounds.length - 1)) * (width - padding.left - padding.right)
    );
  };

  const getY = (val: number) => {
    // Log scale or clamped linear for better crash visibility
    const clamped = Math.min(maxVal, Math.max(minVal, val));
    const normalized = (clamped - minVal) / (maxVal - minVal);
    return height - padding.bottom - normalized * (height - padding.top - padding.bottom);
  };

  // Build SVG path
  const linePoints = timelineRounds.map((r, idx) => `${getX(idx)},${getY(r.multiplier)}`);
  const pathD = linePoints.length > 0 ? `M ${linePoints.join(' L ')}` : '';
  const areaD =
    linePoints.length > 0
      ? `M ${linePoints[0]} L ${linePoints.join(' L ')} L ${getX(
          timelineRounds.length - 1
        )},${height - padding.bottom} L ${getX(0)},${height - padding.bottom} Z`
      : '';

  const y2x = getY(2.0);
  const y10x = getY(10.0);

  return (
    <div className="rounded-xl bg-slate-900/70 border border-slate-800/80 p-4 sm:p-5 space-y-4">
      {/* Header and Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            Análise Gráfica em Tempo Real
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Evolução temporal e distribuição probabilística das últimas rodadas.
          </p>
        </div>

        {/* Chart type selector */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveChart('timeline')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
              activeChart === 'timeline'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LineChartIcon className="w-3.5 h-3.5" />
            Linha de Velas
          </button>
          <button
            onClick={() => setActiveChart('distribution')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
              activeChart === 'distribution'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Histograma de Faixas
          </button>
        </div>
      </div>

      {activeChart === 'timeline' ? (
        <div className="relative w-full overflow-x-auto no-scrollbar">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 sm:h-64 select-none"
            onMouseLeave={() => setHoveredPoint(null)}
          >
            <defs>
              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Background grid lines */}
            <line
              x1={padding.left}
              y1={height - padding.bottom}
              x2={width - padding.right}
              y2={height - padding.bottom}
              stroke="#334155"
              strokeWidth="1"
            />

            {/* Reference 2.00x line */}
            <line
              x1={padding.left}
              y1={y2x}
              x2={width - padding.right}
              y2={y2x}
              stroke="#9333ea"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <text
              x={padding.left - 6}
              y={y2x + 4}
              fill="#c084fc"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              textAnchor="end"
            >
              2.00x
            </text>

            {/* Reference 10.00x line */}
            {y10x >= padding.top && (
              <>
                <line
                  x1={padding.left}
                  y1={y10x}
                  x2={width - padding.right}
                  y2={y10x}
                  stroke="#ec4899"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={padding.left - 6}
                  y={y10x + 4}
                  fill="#f472b6"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="end"
                >
                  10.0x
                </text>
              </>
            )}

            {/* Filled Area */}
            {areaD && <path d={areaD} fill="url(#areaGradient)" />}

            {/* Trend Line */}
            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke="#818cf8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data Points */}
            {timelineRounds.map((r, idx) => {
              const cx = getX(idx);
              const cy = getY(r.multiplier);
              const isPink = r.multiplier >= 10.0;
              const isPurple = r.multiplier >= 2.0 && !isPink;

              return (
                <circle
                  key={r.id}
                  cx={cx}
                  cy={cy}
                  r={isPink ? 5 : 3.5}
                  fill={isPink ? '#ec4899' : isPurple ? '#a855f7' : '#3b82f6'}
                  stroke="#0f172a"
                  strokeWidth="1.5"
                  className="cursor-pointer transition-transform hover:scale-150"
                  onMouseEnter={() => setHoveredPoint({ round: r, x: cx, y: cy })}
                />
              );
            })}
          </svg>

          {/* Hover Tooltip */}
          {hoveredPoint && (
            <div
              className="absolute z-20 pointer-events-none p-2 rounded-lg bg-slate-950 border border-slate-700 text-xs shadow-xl font-mono whitespace-nowrap"
              style={{
                left: `${(hoveredPoint.x / width) * 100}%`,
                top: `${(hoveredPoint.y / height) * 100}%`,
                transform: 'translate(-50%, -120%)',
              }}
            >
              <div className="font-bold text-white text-sm">
                {hoveredPoint.round.multiplier.toFixed(2)}x
              </div>
              <div className="text-slate-400 text-[10px]">
                {hoveredPoint.round.timeString}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono px-2 pt-2 border-t border-slate-800">
            <span>← Mais antigas (50 rodadas)</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-500" /> &lt;2.00x
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-purple-500" /> 2.00x - 9.99x
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-pink-500" /> &ge;10.00x
              </span>
            </div>
            <span>Mais recente →</span>
          </div>
        </div>
      ) : (
        /* Histogram Distribution */
        <div className="space-y-2.5 pt-2">
          {bins.map((bin) => (
            <div key={bin.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 font-semibold">{bin.label}</span>
                <span className="text-slate-400 tabular-nums">
                  {bin.count} rodadas ({bin.percent}%)
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden border border-slate-800/80">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(2, bin.percent)}%`,
                    backgroundColor: bin.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
