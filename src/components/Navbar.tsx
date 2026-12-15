import React from 'react';
import { Volume2, VolumeX, RefreshCw, Download, Radio, Activity, Zap } from 'lucide-react';

interface NavbarProps {
  activeTab: 'aviador1' | 'aviator2';
  onTabChange: (tab: 'aviador1' | 'aviator2') => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onManualRefresh: () => void;
  isRefreshing: boolean;
  onExportCSV: () => void;
  onlinePlayers?: number;
  connectionStatus: 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED' | 'RECONNECTING';
  totalRounds: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  isMuted,
  onToggleMute,
  onManualRefresh,
  isRefreshing,
  onExportCSV,
  onlinePlayers,
  connectionStatus,
  totalRounds,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-[#0f141e]/95 backdrop-blur border-b border-slate-800/80 px-4 lg:px-6 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Zone 1: Single text element Brand Zone */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-rose-900/30">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
            TipMiner <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">PRO</span>
          </span>
        </div>

        {/* Zone 2: Navigation Links / Primary Tabs */}
        <nav className="flex items-center gap-1 sm:gap-2 bg-slate-900/90 p-1 rounded-xl border border-slate-800/90 shadow-inner">
          <button
            onClick={() => onTabChange('aviador1')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'aviador1'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Radio className={`w-3.5 h-3.5 ${activeTab === 'aviador1' ? 'animate-pulse text-white' : 'text-slate-400'}`} />
            Aviador 1
            <span className="hidden sm:inline text-[10px] font-mono opacity-80">(API Ao Vivo)</span>
          </button>

          <button
            onClick={() => onTabChange('aviator2')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
              activeTab === 'aviator2'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${activeTab === 'aviator2' ? 'text-amber-300' : 'text-slate-400'}`} />
            Aviator 2
            <span className="hidden sm:inline text-[10px] font-mono opacity-80">(WebSocket 24h)</span>
          </button>
        </nav>

        {/* Zone 3: Actions & Live State */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Connection state pill */}
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionStatus === 'CONNECTED'
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : connectionStatus === 'CONNECTING' || connectionStatus === 'RECONNECTING'
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-rose-500'
              }`}
            />
            <span className="text-[11px] font-mono text-slate-300">
              {connectionStatus === 'CONNECTED' ? 'Ao Vivo' : connectionStatus === 'RECONNECTING' ? 'Reconectando' : 'Conectando'}
            </span>
            {onlinePlayers !== undefined && onlinePlayers > 0 && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-[11px] font-mono text-slate-400">{onlinePlayers} online</span>
              </>
            )}
            <span className="text-slate-600">·</span>
            <span className="text-[11px] font-mono text-slate-400">{totalRounds} rodadas</span>
          </div>

          {/* Sound button */}
          <button
            onClick={onToggleMute}
            title={isMuted ? 'Ativar sons de alerta' : 'Silenciar sons'}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-rose-400" />}
          </button>

          {/* Refresh button */}
          <button
            onClick={onManualRefresh}
            disabled={isRefreshing}
            title="Atualizar dados agora"
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-rose-400' : ''}`} />
          </button>

          {/* Export CSV button */}
          <button
            onClick={onExportCSV}
            title="Exportar histórico em CSV"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
};
