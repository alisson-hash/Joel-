import React, { useState, useMemo } from 'react';
import { AviatorRound } from '../types/aviator';
import { Search, Filter, ArrowUpDown, Download, Layers } from 'lucide-react';

interface HistoryTableProps {
  rounds: AviatorRound[];
  selectedMinute?: number | null;
  onClearMinuteFilter?: () => void;
  onExportCSV: () => void;
}

export const HistoryTable: React.FC<HistoryTableProps> = ({
  rounds,
  selectedMinute,
  onClearMinuteFilter,
  onExportCSV,
}) => {
  const [filterCategory, setFilterCategory] = useState<'all' | 'blue' | 'purple' | 'pink' | 'super_pink'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'highest'>('newest');
  const [pageSize, setPageSize] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Filter and sort logic
  const filteredRounds = useMemo(() => {
    return rounds.filter((r) => {
      // Category filter
      if (filterCategory === 'blue' && r.category !== 'blue') return false;
      if (filterCategory === 'purple' && r.category !== 'purple') return false;
      if (filterCategory === 'pink' && r.category !== 'pink' && r.category !== 'super_pink') return false;
      if (filterCategory === 'super_pink' && r.category !== 'super_pink') return false;

      // Minute filter
      if (selectedMinute !== null && selectedMinute !== undefined && selectedMinute >= 0) {
        const d = new Date(r.timestamp);
        if (d.getMinutes() !== selectedMinute) return false;
      }

      // Search query (multiplier or time string)
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const multStr = r.multiplier.toFixed(2);
        const timeStr = r.timeString.toLowerCase();
        const dateStr = r.dateString.toLowerCase();
        if (!multStr.includes(query) && !timeStr.includes(query) && !dateStr.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [rounds, filterCategory, selectedMinute, searchQuery]);

  const sortedRounds = useMemo(() => {
    const list = [...filteredRounds];
    if (sortOrder === 'newest') {
      return list.sort((a, b) => b.timestamp - a.timestamp);
    }
    if (sortOrder === 'oldest') {
      return list.sort((a, b) => a.timestamp - b.timestamp);
    }
    if (sortOrder === 'highest') {
      return list.sort((a, b) => b.multiplier - a.multiplier);
    }
    return list;
  }, [filteredRounds, sortOrder]);

  const totalPages = Math.ceil(sortedRounds.length / pageSize) || 1;
  const paginatedRounds = sortedRounds.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getMultiplierBadge = (r: AviatorRound) => {
    if (r.multiplier >= 50.0) {
      return (
        <span className="px-2.5 py-1 rounded-md text-xs font-mono font-extrabold bg-amber-950/80 text-amber-300 border border-amber-500/80 shadow-[0_0_8px_rgba(245,158,11,0.4)]">
          {r.multiplier.toFixed(2)}x
        </span>
      );
    }
    if (r.multiplier >= 10.0) {
      return (
        <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-pink-950/80 text-pink-300 border border-pink-500/80 shadow-[0_0_8px_rgba(236,72,153,0.3)]">
          {r.multiplier.toFixed(2)}x
        </span>
      );
    }
    if (r.multiplier >= 2.0) {
      return (
        <span className="px-2.5 py-1 rounded-md text-xs font-mono font-semibold bg-purple-950/70 text-purple-300 border border-purple-700/60">
          {r.multiplier.toFixed(2)}x
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-blue-950/60 text-blue-300 border border-blue-800/50">
        {r.multiplier.toFixed(2)}x
      </span>
    );
  };

  return (
    <div className="rounded-xl bg-slate-900/70 border border-slate-800/80 p-4 sm:p-5 space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          <button
            onClick={() => { setFilterCategory('all'); setCurrentPage(1); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterCategory === 'all'
                ? 'bg-slate-200 text-slate-900 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            Todas ({rounds.length})
          </button>
          <button
            onClick={() => { setFilterCategory('blue'); setCurrentPage(1); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterCategory === 'blue'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-800 text-blue-300 hover:bg-slate-700'
            }`}
          >
            Azuis &lt;2x
          </button>
          <button
            onClick={() => { setFilterCategory('purple'); setCurrentPage(1); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterCategory === 'purple'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-slate-800 text-purple-300 hover:bg-slate-700'
            }`}
          >
            Roxos 2x-10x
          </button>
          <button
            onClick={() => { setFilterCategory('pink'); setCurrentPage(1); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterCategory === 'pink'
                ? 'bg-pink-600 text-white shadow-sm'
                : 'bg-slate-800 text-pink-300 hover:bg-slate-700'
            }`}
          >
            Rosas &ge;10x
          </button>
          <button
            onClick={() => { setFilterCategory('super_pink'); setCurrentPage(1); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              filterCategory === 'super_pink'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-800 text-amber-300 hover:bg-slate-700'
            }`}
          >
            Super &ge;50x
          </button>
        </div>

        {/* Right: Search & Sort */}
        <div className="flex flex-wrap items-center gap-2">
          {selectedMinute !== null && selectedMinute !== undefined && selectedMinute >= 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-pink-950/80 text-pink-300 border border-pink-700/60 text-xs font-mono">
              <span>Minuto :{selectedMinute.toString().padStart(2, '0')}</span>
              <button
                onClick={onClearMinuteFilter}
                className="hover:text-white font-bold ml-1"
                title="Remover filtro de minuto"
              >
                ×
              </button>
            </div>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar vela ou horário..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="pl-8 pr-3 py-1 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-slate-600 w-36 sm:w-44"
            />
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as any)}
            className="px-2.5 py-1 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none"
          >
            <option value="newest">Mais Recentes</option>
            <option value="oldest">Mais Antigos</option>
            <option value="highest">Maior Vela</option>
          </select>

          <button
            onClick={onExportCSV}
            className="flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* High-density Data Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-800/80">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/90 text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-800">
            <tr>
              <th className="py-2.5 px-4 font-semibold">ID / Rodada</th>
              <th className="py-2.5 px-4 font-semibold">Horário (HH:mm:ss)</th>
              <th className="py-2.5 px-4 font-semibold">Data</th>
              <th className="py-2.5 px-4 font-semibold text-right">Multiplicador</th>
              <th className="py-2.5 px-4 font-semibold">Categoria</th>
              <th className="py-2.5 px-4 font-semibold text-right">Intervalo (ΔT)</th>
              <th className="py-2.5 px-4 font-semibold text-right">Casa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50 font-mono">
            {paginatedRounds.map((r, idx) => (
              <tr
                key={r.id}
                className="hover:bg-slate-800/40 transition-colors"
              >
                <td className="py-2.5 px-4 text-slate-400 font-mono text-[11px] truncate max-w-[140px]">
                  {r.id.replace('r-', '#')}
                </td>
                <td className="py-2.5 px-4 text-slate-200 font-bold tabular-nums">
                  {r.timeString}
                </td>
                <td className="py-2.5 px-4 text-slate-400 tabular-nums">
                  {r.dateString}
                </td>
                <td className="py-2.5 px-4 text-right tabular-nums">
                  {getMultiplierBadge(r)}
                </td>
                <td className="py-2.5 px-4 text-slate-300 capitalize text-[11px]">
                  {r.colorName === 'super_rosa' ? 'Super Rosa (50x+)' : r.colorName}
                </td>
                <td className="py-2.5 px-4 text-right text-slate-400 tabular-nums">
                  {r.deltaTimeSec !== undefined ? `${r.deltaTimeSec}s` : '-'}
                </td>
                <td className="py-2.5 px-4 text-right text-slate-400 tabular-nums">
                  {r.house ? `#${r.house}` : '-'}
                </td>
              </tr>
            ))}

            {paginatedRounds.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-500 italic">
                  Nenhuma rodada corresponde aos filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 font-mono pt-1">
        <div>
          Exibindo{' '}
          <span className="text-slate-200 font-bold">
            {Math.min((currentPage - 1) * pageSize + 1, sortedRounds.length)}
          </span>{' '}
          -{' '}
          <span className="text-slate-200 font-bold">
            {Math.min(currentPage * pageSize, sortedRounds.length)}
          </span>{' '}
          de <span className="text-slate-200 font-bold">{sortedRounds.length}</span> registros
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 disabled:opacity-40 hover:bg-slate-800 text-slate-200 transition-colors"
          >
            Anterior
          </button>
          <span>
            Página {currentPage} de {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 disabled:opacity-40 hover:bg-slate-800 text-slate-200 transition-colors"
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  );
};
