import React, { useState } from 'react';
import { StompMessageEvent, WsConnectionStatus } from '../types/aviator';
import { Users, Radio, MessageSquare, Terminal, ChevronDown, ChevronUp, CheckCircle, RefreshCw } from 'lucide-react';

interface LiveMonitorAviator2Props {
  status: WsConnectionStatus;
  onlineCount?: number;
  messages: StompMessageEvent[];
  rawFrames: string[];
  onReconnect: () => void;
}

export const LiveMonitorAviator2: React.FC<LiveMonitorAviator2Props> = ({
  status,
  onlineCount,
  messages,
  rawFrames,
  onReconnect,
}) => {
  const [showRawFrames, setShowRawFrames] = useState<boolean>(false);

  return (
    <div className="rounded-xl bg-slate-900/70 border border-slate-800/80 p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-indigo-400 animate-pulse" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Monitor Spribe STOMP & Engajamento 24h
            </h3>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              WebSocket Direto
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Transmissão contínua 24h da infraestrutura Spribe (et-player-stomp2).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-mono font-bold text-slate-200">
              {onlineCount !== undefined ? `${onlineCount.toLocaleString()} Jogadores` : 'Conectando...'}
            </span>
          </div>

          <button
            onClick={onReconnect}
            title="Reconectar WebSocket"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Reconectar</span>
          </button>
        </div>
      </div>

      {/* Grid: Live Chat & Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2 Cols: Real-time Player Messages */}
        <div className="lg:col-span-2 rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 flex flex-col h-64">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/80 mb-2 text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
              Feed de Mensagens & Engajamento Ao Vivo
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {messages.length} mensagens recebidas
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className="p-2 rounded bg-slate-900/60 border border-slate-800/50 text-xs font-mono space-y-0.5"
              >
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-bold text-indigo-300">{msg.senderName}</span>
                  <span className="text-slate-500">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="text-slate-200 text-[11px] break-words">
                  {msg.text || '[Evento do Jogo]'}
                </div>
              </div>
            ))}

            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-slate-500 text-xs italic">
                Aguardando transmissões do canal Spribe...
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Connection Diagnostics */}
        <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 flex flex-col justify-between h-64 text-xs font-mono">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-slate-300 pb-2 border-b border-slate-800/80 mb-2.5">
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              Diagnóstico de Conexão
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Status STOMP:</span>
                <span
                  className={`font-bold ${
                    status === 'CONNECTED'
                      ? 'text-emerald-400'
                      : status === 'RECONNECTING'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Protocolo:</span>
                <span className="text-slate-200">SockJS / STOMP 1.2</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Heartbeat:</span>
                <span className="text-slate-200">10.000 ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Game Zone:</span>
                <span className="text-slate-200">aviator2_core</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Moeda:</span>
                <span className="text-slate-200">BRL (R$)</span>
              </div>
            </div>
          </div>

          {/* Collapsible raw frames button */}
          <div className="pt-2 border-t border-slate-800/80">
            <button
              onClick={() => setShowRawFrames(!showRawFrames)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 text-[11px] transition-colors"
            >
              <span>Frames Brutos ({rawFrames.length})</span>
              {showRawFrames ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Raw frames drawer */}
      {showRawFrames && (
        <div className="p-3 rounded-lg bg-black/80 border border-slate-800 font-mono text-[10px] text-slate-400 max-h-40 overflow-y-auto space-y-1">
          <div className="font-bold text-slate-300 mb-1">Últimos frames STOMP recebidos:</div>
          {rawFrames.map((f, i) => (
            <div key={i} className="truncate border-b border-slate-900 pb-0.5">
              {f}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
