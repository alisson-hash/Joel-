import React, { useState, useRef } from 'react';
import { ExternalLink, RefreshCw, Maximize2, ShieldCheck, Plane } from 'lucide-react';

interface PlayAviatorEmbedProps {
  gameUrl?: string;
  gameTitle?: string;
  badge?: string;
}

export const PlayAviatorEmbed: React.FC<PlayAviatorEmbedProps> = ({
  gameUrl = 'https://www.betbrabo.com/casino/spribe/aviator?r=409',
  gameTitle = 'Aviator 1',
  badge = 'BetBrabo Oficial',
}) => {
  const [iframeKey, setIframeKey] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDirectFullscreen, setIsDirectFullscreen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleRefresh = () => {
    setIsLoading(true);
    setIframeKey((prev) => prev + 1);
  };

  const handleToggleFullscreen = () => {
    setIsDirectFullscreen((prev) => !prev);
  };

  return (
    <div
      ref={containerRef}
      className={`w-full flex flex-col transition-all duration-200 ${
        isDirectFullscreen
          ? 'fixed inset-0 z-[100] bg-black h-screen w-screen overflow-hidden'
          : 'rounded-xl overflow-hidden border border-slate-800 bg-[#0d111a] shadow-xl relative'
      }`}
    >
      {/* Top Gaming Bar */}
      <div className="w-full bg-[#111622] border-b border-slate-800 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Left Game Branding */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-rose-600/20 border border-rose-500/40 flex items-center justify-center">
            <Plane className="w-4 h-4 text-rose-400" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white font-bold text-sm sm:text-base tracking-tight">
              {gameTitle}
            </span>
            <span className="text-xs font-mono text-slate-400 hidden sm:inline">
              · {badge}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-xs text-emerald-400 pl-3 border-l border-slate-800">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-300 font-medium">App do Joél · Spribe Oficial</span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Reload Game */}
          <button
            onClick={handleRefresh}
            title="Recarregar jogo"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Recarregar</span>
          </button>

          {/* Direct Fullscreen Button */}
          <button
            onClick={handleToggleFullscreen}
            title={isDirectFullscreen ? 'Sair da tela cheia' : 'Jogar em Tela Cheia'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{isDirectFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}</span>
          </button>

          {/* Open directly in new tab */}
          <a
            href={gameUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir jogo oficial em nova aba"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">Abrir BetBrabo</span>
            <span className="sm:hidden">Abrir</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Frame Container */}
      <div
        className={`w-full relative bg-black flex flex-col ${
          isDirectFullscreen
            ? 'flex-1 h-[calc(100vh-48px)]'
            : 'h-[560px] sm:h-[660px] lg:h-[740px]'
        }`}
      >
        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090c12]/95 backdrop-blur-sm text-slate-300 space-y-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-full border-2 border-rose-500/20 border-t-rose-500 animate-spin" />
              <Plane className="w-5 h-5 text-rose-400 absolute inset-0 m-auto" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-white">
                Carregando {gameTitle}...
              </p>
              <p className="text-xs text-slate-400">
                Conectando ao servidor oficial Spribe · BetBrabo
              </p>
            </div>
          </div>
        )}

        {/* Embedded Iframe */}
        <iframe
          key={`${gameUrl}-${iframeKey}`}
          src={gameUrl}
          title={gameTitle}
          className="w-full h-full flex-1 border-0 bg-black"
          onLoad={() => setIsLoading(false)}
          allow="autoplay; fullscreen; clipboard-write; encrypted-media; screen-wake-lock; orientation"
          sandbox="allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts allow-top-navigation-by-user-activation"
        />

        {/* Bottom Helper Bar */}
        {!isDirectFullscreen && (
          <div className="w-full bg-[#0b0e14] border-t border-slate-800/80 px-3 sm:px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span>Mesa Oficial: <strong className="text-slate-200">{gameTitle}</strong> (BetBrabo)</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-slate-300">
                Histórico de velas ao vivo logo abaixo
              </span>
              <a
                href={gameUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-rose-400 hover:text-rose-300 underline flex items-center gap-1 cursor-pointer"
              >
                <span>Abrir em nova aba</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
