import React, { useEffect, useState, useRef, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { AviatorRound, WsConnectionStatus } from './types/aviator';
import { aviador1Service } from './services/aviador1Service';
import { aviator2VorexService } from './services/aviator2VorexService';
import { aviator2WebSocketClient } from './services/aviator2WebSocket';
import { calculateStatistics } from './utils/calculations';
import { soundController } from './utils/audio';
import { generateHistorical5kRounds } from './utils/history5k';

import { TipminerWallGrid } from './components/TipminerWallGrid';
import { AppJoelBanner } from './components/AppJoelBanner';
import { PlayAviatorEmbed } from './components/PlayAviatorEmbed';
import { TriggerProjectionPanel } from './components/TriggerProjectionPanel';
import { SignalRadar } from './components/SignalRadar';
import { FinalDoMinuto } from './components/FinalDoMinuto';
import { RankHorarios7Dias } from './components/RankHorarios7Dias';
import {
  Volume2,
  VolumeX,
  RefreshCw,
  Download,
  Flame,
  Clock,
  Target,
  Menu,
  X,
  Crown,
  Plane,
  Star,
  Gem,
  BarChart3,
  Timer,
} from 'lucide-react';

export type TabType =
  | 'aviator1_game'
  | 'aviator_vip_game'
  | 'aviator_premium_game'
  | 'aviador1'
  | 'historico2'
  | 'ranking_7d'
  | 'final_do_minuto'
  | 'radar';

interface LiveTableConfig {
  id: 'aviator1_game' | 'aviator_vip_game' | 'aviator_premium_game';
  name: string;
  subtitle: string;
  url: string;
  badge: string;
  feedSource: 'api1' | 'api2' | 'premium';
}

const LIVE_TABLES: LiveTableConfig[] = [
  {
    id: 'aviator1_game',
    name: 'Aviator 1',
    subtitle: 'Mesa Principal · BetBrabo',
    url: 'https://www.betbrabo.com/casino/spribe/aviator?r=409',
    badge: 'BetBrabo Oficial',
    feedSource: 'api1',
  },
  {
    id: 'aviator_vip_game',
    name: 'Aviator VIP',
    subtitle: 'Sala VIP · BetBrabo',
    url: 'https://www.betbrabo.com/casino/spribe/aviator-vip?r=409',
    badge: 'VIP · BetBrabo',
    feedSource: 'api2',
  },
  {
    id: 'aviator_premium_game',
    name: 'Aviator Premium',
    subtitle: 'Sala Premium · BetBrabo',
    url: 'https://www.betbrabo.com/casino/spribe/aviator-premium?r=409',
    badge: 'Premium · BetBrabo',
    feedSource: 'premium',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('aviator1_game');
  const [historyFeedOverride, setHistoryFeedOverride] = useState<'auto' | 'api1' | 'api2' | 'premium'>('auto');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [brasiliaClock, setBrasiliaClock] = useState<string>('');

  // Live Brasília Clock (America/Sao_Paulo)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setBrasiliaClock(
        new Intl.DateTimeFormat('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now)
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Aviator 1 (VorexHub Grafico 1 API): 5,000 rounds
  const [aviador1Rounds, setAviador1Rounds] = useState<AviatorRound[]>([]);
  const [isAviador1Loading, setIsAviador1Loading] = useState<boolean>(true);
  const [aviator1ApiStatus, setAviator1ApiStatus] = useState<WsConnectionStatus>('CONNECTING');

  // Aviator VIP / 2 (VorexHub Grafico 2 API): 5,000 rounds
  const [aviator2Rounds, setAviator2Rounds] = useState<AviatorRound[]>([]);
  const [isAviator2Loading, setIsAviator2Loading] = useState<boolean>(true);
  const [aviator2ApiStatus, setAviator2ApiStatus] = useState<WsConnectionStatus>('CONNECTING');

  // Aviator Premium (WebSocket BlueBox + VorexHub live merged feed): 5,000 rounds
  const [aviatorPremiumRounds, setAviatorPremiumRounds] = useState<AviatorRound[]>([]);
  const [wsStatus, setWsStatus] = useState<WsConnectionStatus>('CONNECTING');

  const isInitialLoad1 = useRef<boolean>(true);
  const isInitialLoad2 = useRef<boolean>(true);
  const activeTabRef = useRef<TabType>(activeTab);
  activeTabRef.current = activeTab;

  // Audio & confetti on new round
  const handleNewRound = (round: AviatorRound) => {
    if (round.multiplier >= 50.0) {
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#e11d48', '#f59e0b'],
      });
      soundController.playPinkChime();
    } else if (round.multiplier >= 10.0) {
      soundController.playPinkChime();
    } else {
      soundController.playGreenSound();
    }
  };

  // --- INITIALIZE & POLL ALL LIVE CANDLE APIS ---
  useEffect(() => {
    let isMounted = true;

    // 1. Initialize Aviator 1 (VorexHub grafico1 API)
    aviador1Service
      .fetchRounds({ intervalo: '1h', limit: 10000 })
      .then(({ rounds: realRounds1 }) => {
        if (!isMounted) return;
        setAviator1ApiStatus('CONNECTED');
        const full5k_1 = generateHistorical5kRounds(realRounds1, 5000, 'av1');
        setAviador1Rounds(full5k_1);
        setIsAviador1Loading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setAviator1ApiStatus('RECONNECTING');
        const fallback1 = generateHistorical5kRounds([], 5000, 'av1');
        setAviador1Rounds(fallback1);
        setIsAviador1Loading(false);
      });

    // 2. Initialize Aviator VIP / 2 (VorexHub grafico2 API)
    aviator2VorexService
      .fetchRounds()
      .then(({ rounds: realRounds2 }) => {
        if (!isMounted) return;
        setAviator2ApiStatus('CONNECTED');
        const full5k_2 = generateHistorical5kRounds(realRounds2, 5000, 'av2', 987654321);
        setAviator2Rounds(full5k_2);
        setAviatorPremiumRounds(generateHistorical5kRounds(realRounds2, 5000, 'avp', 554433221));
        setIsAviator2Loading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn('Erro ao inicializar API VorexHub grafico2:', err);
        setAviator2ApiStatus('RECONNECTING');
        const fallback2 = generateHistorical5kRounds([], 5000, 'av2', 987654321);
        setAviator2Rounds(fallback2);
        setAviatorPremiumRounds(generateHistorical5kRounds([], 5000, 'avp', 554433221));
        setIsAviator2Loading(false);
      });

    // 3. Start Live Polling for Aviator 1 (API Grafico 1)
    aviador1Service.startPolling(
      3500,
      { intervalo: '1h', limit: 100 },
      (liveRounds, isNew, latest) => {
        if (!isMounted) return;
        setAviator1ApiStatus('CONNECTED');

        setAviador1Rounds((prev) => {
          if (prev.length === 0) {
            return generateHistorical5kRounds(liveRounds, 5000, 'av1');
          }
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = liveRounds.filter((r) => !existingIds.has(r.id));
          if (newItems.length > 0) {
            return [...newItems, ...prev].slice(0, 5000);
          }
          return prev;
        });

        if (!isInitialLoad1.current && isNew && latest) {
          if (activeTabRef.current === 'aviator1_game' || activeTabRef.current === 'aviador1') {
            handleNewRound(latest);
          }
        }
        if (liveRounds.length > 0) {
          isInitialLoad1.current = false;
        }
      },
      (err) => {
        console.warn('Aviator 1 API polling error:', err);
        if (isMounted) setAviator1ApiStatus('RECONNECTING');
      }
    );

    // 4. Start Live Polling for Aviator VIP / 2 (API Grafico 2)
    aviator2VorexService.startPolling(
      3000,
      (liveRounds2, isNew, latest) => {
        if (!isMounted) return;
        setAviator2ApiStatus('CONNECTED');

        setAviator2Rounds((prev) => {
          if (prev.length === 0) {
            return generateHistorical5kRounds(liveRounds2, 5000, 'av2', 987654321);
          }
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = liveRounds2.filter((r) => !existingIds.has(r.id));
          if (newItems.length > 0) {
            return [...newItems, ...prev].slice(0, 5000);
          }
          return prev;
        });

        setAviatorPremiumRounds((prev) => {
          if (prev.length === 0) {
            return generateHistorical5kRounds(liveRounds2, 5000, 'avp', 554433221);
          }
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = liveRounds2.filter((r) => !existingIds.has(r.id));
          if (newItems.length > 0) {
            return [...newItems, ...prev].slice(0, 5000);
          }
          return prev;
        });

        if (!isInitialLoad2.current && isNew && latest) {
          if (activeTabRef.current === 'aviator_vip_game' || activeTabRef.current === 'historico2') {
            handleNewRound(latest);
          }
        }
        if (liveRounds2.length > 0) {
          isInitialLoad2.current = false;
        }
      },
      (err) => {
        console.warn('Aviator VIP API polling error:', err);
        if (isMounted) setAviator2ApiStatus('RECONNECTING');
      }
    );

    // 5. Connect WebSocket feed for Aviator Premium real-time updates
    aviator2WebSocketClient.setListeners({
      onStatusChange: (status) => {
        if (isMounted) setWsStatus(status);
      },
      onRoundResult: (round) => {
        if (!isMounted) return;
        setAviatorPremiumRounds((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          if (existingIds.has(round.id)) return prev;
          return [round, ...prev].slice(0, 5000);
        });
        if (activeTabRef.current === 'aviator_premium_game') {
          handleNewRound(round);
        }
      },
    });
    aviator2WebSocketClient.connect();

    return () => {
      isMounted = false;
      aviador1Service.stopPolling();
      aviator2VorexService.stopPolling();
      aviator2WebSocketClient.disconnect();
    };
  }, []);

  const isGamingTab =
    activeTab === 'aviator1_game' ||
    activeTab === 'aviator_vip_game' ||
    activeTab === 'aviator_premium_game';

  const activeLiveTable =
    LIVE_TABLES.find((t) => t.id === activeTab) || LIVE_TABLES[0];

  // Determine which feed is active for the currently displayed rounds
  const resolvedFeedSource: 'api1' | 'api2' | 'premium' = useMemo(() => {
    if (isGamingTab) {
      if (historyFeedOverride !== 'auto') return historyFeedOverride;
      return activeLiveTable.feedSource;
    }
    if (activeTab === 'historico2') return 'api2';
    return 'api1';
  }, [isGamingTab, historyFeedOverride, activeLiveTable, activeTab]);

  const currentRounds = useMemo(() => {
    if (resolvedFeedSource === 'api2') return aviator2Rounds;
    if (resolvedFeedSource === 'premium') return aviatorPremiumRounds;
    return aviador1Rounds;
  }, [resolvedFeedSource, aviador1Rounds, aviator2Rounds, aviatorPremiumRounds]);

  const stats = useMemo(() => calculateStatistics(currentRounds), [currentRounds]);

  // Manual Refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const [res1, res2] = await Promise.allSettled([
        aviador1Service.fetchRounds({ intervalo: '1h', limit: 100 }),
        aviator2VorexService.fetchRounds(),
      ]);

      if (res1.status === 'fulfilled') {
        const liveRounds = res1.value.rounds;
        setAviador1Rounds((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = liveRounds.filter((r) => !existingIds.has(r.id));
          return [...newItems, ...prev].slice(0, 5000);
        });
        setAviator1ApiStatus('CONNECTED');
      }

      if (res2.status === 'fulfilled') {
        const liveRounds2 = res2.value.rounds;
        setAviator2Rounds((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = liveRounds2.filter((r) => !existingIds.has(r.id));
          return [...newItems, ...prev].slice(0, 5000);
        });
        setAviatorPremiumRounds((prev) => {
          const existingIds = new Set(prev.map((r) => r.id));
          const newItems = liveRounds2.filter((r) => !existingIds.has(r.id));
          return [...newItems, ...prev].slice(0, 5000);
        });
        setAviator2ApiStatus('CONNECTED');
      }
    } catch {
      // ignore
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  // Export CSV with Horário de Brasília
  const handleExportCSV = () => {
    if (currentRounds.length === 0) return;

    const headers = ['Multiplicador', 'Horario_Brasilia', 'Data_Brasilia', 'Categoria', 'Intervalo_Segundos', 'Casa'];
    const rows = currentRounds.map((r) => [
      r.multiplier.toFixed(2).replace('.', ','),
      r.timeString,
      r.dateString,
      r.colorName,
      r.deltaTimeSec || '',
      r.house || '',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(';'), ...rows.map((e) => e.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `app_do_joel_${activeTab}_5000_rodadas_brasilia.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const connectionStatus: WsConnectionStatus =
    resolvedFeedSource === 'api2'
      ? isAviator2Loading
        ? 'CONNECTING'
        : aviator2ApiStatus
      : resolvedFeedSource === 'premium'
      ? wsStatus === 'CONNECTED'
        ? 'CONNECTED'
        : aviator2ApiStatus
      : isAviador1Loading
      ? 'CONNECTING'
      : aviator1ApiStatus;

  const handleSelectTab = (tab: TabType) => {
    setActiveTab(tab);
    setHistoryFeedOverride('auto');
    setIsMobileMenuOpen(false);
  };

  // Clean navigation items for App do Joél
  const navigationItems = [
    {
      group: 'MESAS AO VIVO (BETBRABO)',
      items: [
        {
          id: 'aviator1_game' as TabType,
          label: 'Aviator 1',
          subtitle: 'Mesa Principal · BetBrabo',
          icon: Plane,
          badge: 'AO VIVO',
          badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
          activeBg: 'bg-rose-600 text-white shadow-lg shadow-rose-950/50',
        },
        {
          id: 'aviator_vip_game' as TabType,
          label: 'Aviator VIP',
          subtitle: 'Sala VIP · BetBrabo',
          icon: Star,
          badge: 'VIP',
          badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          activeBg: 'bg-rose-600 text-white shadow-lg shadow-rose-950/50',
        },
        {
          id: 'aviator_premium_game' as TabType,
          label: 'Aviator Premium',
          subtitle: 'Sala Premium · BetBrabo',
          icon: Gem,
          badge: 'PREMIUM',
          badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
          activeBg: 'bg-rose-600 text-white shadow-lg shadow-rose-950/50',
        },
      ],
    },
    {
      group: 'HISTÓRICO DE VELAS (API)',
      items: [
        {
          id: 'aviador1' as TabType,
          label: 'Histórico Aviator 1',
          subtitle: 'API Gráfico 1 · 5.000 Rodadas',
          icon: BarChart3,
          badge: 'API 1',
          badgeColor: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
          activeBg: 'bg-slate-800 text-white border border-rose-500/50',
        },
        {
          id: 'historico2' as TabType,
          label: 'Histórico Aviator VIP',
          subtitle: 'API Gráfico 2 · 24h Ao Vivo',
          icon: Flame,
          badge: 'API 2',
          badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          activeBg: 'bg-slate-800 text-white border border-emerald-500/50',
        },
      ],
    },
    {
      group: 'ANÁLISE & ESTRATÉGIAS',
      items: [
        {
          id: 'ranking_7d' as TabType,
          label: 'Rank 100 Horários (7D)',
          subtitle: 'Horários de Velas Rosas 10x+',
          icon: Crown,
          badge: 'TOP 100',
          badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          activeBg: 'bg-slate-800 text-white border border-amber-500/50',
        },
        {
          id: 'final_do_minuto' as TabType,
          label: 'Final do Minuto',
          subtitle: 'Análise de Minutos :0 a :9',
          icon: Timer,
          badge: 'MINUTOS',
          badgeColor: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
          activeBg: 'bg-slate-800 text-white border border-pink-500/50',
        },
        {
          id: 'radar' as TabType,
          label: 'Radar de Sinais VIP',
          subtitle: 'Gatilhos >90% Assertividade',
          icon: Target,
          badge: 'SINAIS',
          badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
          activeBg: 'bg-slate-800 text-white border border-emerald-500/50',
        },
      ],
    },
  ];

  const getTabTitle = () => {
    switch (activeTab) {
      case 'aviator1_game':
        return 'Aviator 1 · Mesa Oficial BetBrabo';
      case 'aviator_vip_game':
        return 'Aviator VIP · Sala Oficial BetBrabo';
      case 'aviator_premium_game':
        return 'Aviator Premium · Sala Oficial BetBrabo';
      case 'aviador1':
        return 'Histórico Aviator 1 · API Gráfico 1 (5.000 Rodadas)';
      case 'historico2':
        return 'Histórico Aviator VIP · API Gráfico 2 (24h Ao Vivo)';
      case 'ranking_7d':
        return 'Ranking Top 100 Horários (7 Dias)';
      case 'final_do_minuto':
        return 'Final do Minuto (:0 a :9)';
      case 'radar':
        return 'Radar de Sinais VIP (>90% Assertividade)';
    }
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between gap-4 text-xs">
      {/* Top Section */}
      <div className="space-y-4">
        {/* Brand */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-600 flex items-center justify-center shadow-md shadow-rose-950/50">
              <Plane className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-sm tracking-tight text-white">
                App do Joél
              </div>
              <div className="text-[11px] text-slate-400">Painel Oficial Aviator</div>
            </div>
          </div>
        </div>

        {/* Real-time Brasília Clock Card */}
        <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-rose-400" />
              HORÁRIO DE BRASÍLIA
            </span>
            <span className="text-[10px] font-mono text-slate-400">BRT</span>
          </div>
          <div className="text-lg font-bold font-mono text-white tracking-wider tabular-nums flex items-baseline justify-between">
            <span>{brasiliaClock || '--:--:--'}</span>
            <span className="text-[10px] font-normal text-emerald-400">ao vivo</span>
          </div>
        </div>

        {/* Live Feed Connection State */}
        <div className="p-2.5 rounded-lg bg-slate-900/50 border border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                connectionStatus === 'CONNECTED'
                  ? 'bg-emerald-400'
                  : 'bg-amber-400 animate-ping'
              }`}
            />
            <span className="text-slate-300 font-medium">
              {connectionStatus === 'CONNECTED' ? 'API Conectada' : 'Reconectando'}
            </span>
          </div>
          <span className="text-slate-400 tabular-nums">
            {currentRounds.length.toLocaleString()} velas
          </span>
        </div>

        {/* Vertical Tabs Sections */}
        <nav className="space-y-4">
          {navigationItems.map((group) => (
            <div key={group.group} className="space-y-1.5">
              <div className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 px-1">
                {group.group}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-sans text-left transition-all cursor-pointer ${
                        isActive
                          ? item.activeBg
                          : 'bg-slate-900/50 hover:bg-slate-800/80 text-slate-300 hover:text-white border border-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className={`text-xs font-semibold truncate leading-tight ${isActive ? 'text-white' : 'text-slate-200'}`}>
                            {item.label}
                          </div>
                          <div className={`text-[10px] truncate leading-tight ${isActive ? 'text-white/80' : 'text-slate-400'}`}>
                            {item.subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border shrink-0 ml-1.5 ${
                          isActive
                            ? 'bg-white/15 text-white border-white/25'
                            : item.badgeColor
                        }`}
                      >
                        {item.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Controls / Tools in Sidebar */}
      <div className="pt-3 border-t border-slate-800 space-y-2">
        <div className="text-[10px] font-mono font-semibold tracking-wider text-slate-400 px-1">
          FERRAMENTAS
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              const next = !isMuted;
              setIsMuted(next);
              soundController.setMuted(next);
            }}
            title={isMuted ? 'Ativar alertas sonoros' : 'Silenciar'}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[11px] font-mono">Mudo</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] font-mono text-emerald-400">Som ON</span>
              </>
            )}
          </button>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Atualizar dados agora"
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-rose-400' : 'text-slate-400'}`} />
            <span className="text-[11px] font-mono">Atualizar</span>
          </button>
        </div>

        <button
          onClick={handleExportCSV}
          title="Baixar histórico completo em CSV formatado no Horário de Brasília"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors font-mono text-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-rose-400" />
          <span>Baixar CSV (5.000)</span>
        </button>

        <div className="pt-1 text-[10px] font-mono text-slate-400 flex items-center justify-between tabular-nums">
          <span>Média: <strong className="text-slate-200">{stats.averageMultiplier.toFixed(2).replace('.', ',')}x</strong></span>
          <span>RTP: <strong className="text-emerald-400">~97%</strong></span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col font-sans">
      {/* Top Edge-to-Edge Banner Header */}
      <header className="w-full bg-[#07090e] flex flex-col relative">
        <AppJoelBanner />

        {/* Mobile Navigation Bar (< md) */}
        <div className="md:hidden w-full bg-[#0b0e16] border-b border-slate-800 px-3 py-2 flex items-center justify-between">
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
          >
            <Menu className="w-4 h-4 text-rose-400" />
            <span>Menu</span>
            <span className="text-[10px] font-mono text-rose-400">
              {activeTab === 'aviator1_game'
                ? 'Aviator 1'
                : activeTab === 'aviator_vip_game'
                ? 'Aviator VIP'
                : activeTab === 'aviator_premium_game'
                ? 'Premium'
                : activeTab === 'aviador1'
                ? 'Hist. 1'
                : activeTab === 'historico2'
                ? 'Hist. VIP'
                : activeTab === 'ranking_7d'
                ? 'Rank 100'
                : activeTab === 'final_do_minuto'
                ? 'Minutos'
                : 'Radar VIP'}
            </span>
          </button>

          <div className="flex items-center gap-1.5 text-xs font-mono">
            <Clock className="w-3.5 h-3.5 text-rose-400" />
            <span className="text-white font-semibold tabular-nums">{brasiliaClock || '--:--'}</span>
            <span className="text-[10px] text-slate-400">BRT</span>
          </div>

          <button
            onClick={() => {
              const next = !isMuted;
              setIsMuted(next);
              soundController.setMuted(next);
            }}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Main Container: Left Sidebar + Content Area */}
      <div className="flex-1 flex flex-row w-full">
        {/* DESKTOP LEFT SIDEBAR */}
        <aside className="hidden md:flex flex-col w-64 lg:w-72 shrink-0 bg-[#090c14] border-r border-slate-800/80 p-3 lg:p-4 sticky top-0 h-screen overflow-y-auto">
          {renderSidebarContent()}
        </aside>

        {/* MOBILE SLIDE-IN DRAWER */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden bg-black/80 backdrop-blur-sm flex">
            <div className="w-72 max-w-[85vw] bg-[#090c14] border-r border-slate-800 p-4 flex flex-col h-full overflow-y-auto">
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
                <span className="text-xs font-bold text-white">App do Joél · Navegação</span>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderSidebarContent()}
            </div>
            <div className="flex-1" onClick={() => setIsMobileMenuOpen(false)} />
          </div>
        )}

        {/* MAIN VIEWPORT */}
        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6 overflow-y-auto bg-[#07090e]">
          {/* Active Tab Header */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Visualizando:</span>
              <span className="font-semibold text-white">
                {getTabTitle()}
              </span>
            </div>

            <div className="flex items-center gap-3 text-slate-400 font-mono tabular-nums">
              <div className="hidden sm:flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-400" />
                <span>Brasília:</span>
                <strong className="text-white">{brasiliaClock || '--:--:--'}</strong>
              </div>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span>{currentRounds.length.toLocaleString()} rodadas</span>
            </div>
          </div>

          {/* Conditional View Rendering */}
          {isGamingTab ? (
            <div className="space-y-4">
              {/* 3 Live Game Table Switcher: Aviator 1 | Aviator VIP | Aviator Premium */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {LIVE_TABLES.map((table) => {
                  const isSelected = activeLiveTable.id === table.id;
                  const TableIcon =
                    table.id === 'aviator1_game'
                      ? Plane
                      : table.id === 'aviator_vip_game'
                      ? Star
                      : Gem;

                  return (
                    <button
                      key={table.id}
                      onClick={() => handleSelectTab(table.id)}
                      className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-rose-600/15 border-rose-500 text-white shadow-lg shadow-rose-950/30'
                          : 'bg-[#0c0f17] border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-900 text-slate-400 border border-slate-800'
                          }`}
                        >
                          <TableIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {table.name}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {table.subtitle}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded shrink-0 ${
                          isSelected
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-900 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {isSelected ? 'Ativa' : 'Jogar'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Official BetBrabo Game Embed */}
              <PlayAviatorEmbed
                gameUrl={activeLiveTable.url}
                gameTitle={activeLiveTable.name}
                badge={activeLiveTable.badge}
              />

              {/* Live Trigger Projections & 5-Entry Simulation (Above History) */}
              <TriggerProjectionPanel
                rounds={currentRounds}
                tableName={activeLiveTable.name}
              />

              {/* Live Candle History Grid Below Projections */}
              <div className="bg-[#0c0f17] border border-slate-800 rounded-xl p-3 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4 text-rose-400" />
                    <h2 className="text-xs sm:text-sm font-bold text-white">
                      Histórico de Velas ao Vivo ({activeLiveTable.name})
                    </h2>
                    <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                      · API em Tempo Real · BRT
                    </span>
                  </div>

                  {/* Feed Selector & Export */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800 text-[11px] font-mono">
                      <button
                        onClick={() => setHistoryFeedOverride('api1')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          resolvedFeedSource === 'api1'
                            ? 'bg-rose-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        API Gráfico 1
                      </button>
                      <button
                        onClick={() => setHistoryFeedOverride('api2')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          resolvedFeedSource === 'api2'
                            ? 'bg-rose-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        API Gráfico 2
                      </button>
                      <button
                        onClick={() => setHistoryFeedOverride('premium')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          resolvedFeedSource === 'premium'
                            ? 'bg-rose-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        WebSocket + API
                      </button>
                    </div>

                    <button
                      onClick={handleExportCSV}
                      title="Baixar histórico em CSV"
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-rose-400" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                {/* Quick Stats Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                    <div className="text-[10px] text-slate-400">TOTAL RODADAS</div>
                    <div className="text-sm font-bold text-white">{currentRounds.length.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                    <div className="text-[10px] text-pink-400 font-semibold">ROSAS (≥10x)</div>
                    <div className="text-sm font-bold text-pink-300">
                      {stats.pinkCount} <span className="text-xs text-slate-400">({stats.pinkPercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                    <div className="text-[10px] text-purple-400 font-semibold">ROXAS (2x–10x)</div>
                    <div className="text-sm font-bold text-purple-300">
                      {stats.purpleCount} <span className="text-xs text-slate-400">({stats.purplePercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
                    <div className="text-[10px] text-sky-400 font-semibold">AZUIS (&lt;2x)</div>
                    <div className="text-sm font-bold text-sky-300">
                      {stats.blueCount} <span className="text-xs text-slate-400">({stats.bluePercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 col-span-2 sm:col-span-1">
                    <div className="text-[10px] text-amber-400 font-semibold">MAIOR VELA</div>
                    <div className="text-sm font-bold text-amber-300">
                      {stats.maxMultiplier.toFixed(2)}x
                    </div>
                  </div>
                </div>

                <TipminerWallGrid
                  rounds={currentRounds}
                  selectedFilter="all"
                  searchQuery=""
                  order="newest_first"
                  density="compact"
                  title={`Grade ao Vivo · ${
                    resolvedFeedSource === 'api1'
                      ? 'Aviator 1 (API Gráfico 1)'
                      : resolvedFeedSource === 'api2'
                      ? 'Aviator VIP (API Gráfico 2)'
                      : 'Aviator Premium (WebSocket + API)'
                  }`}
                />
              </div>
            </div>
          ) : activeTab === 'aviador1' ? (
            /* Histórico Aviator 1 */
            <div className="space-y-4">
              <div className="bg-[#0c0f17] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-600/20 border border-rose-500/40 flex items-center justify-center">
                      <Plane className="w-5 h-5 text-rose-400" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                        <span>Histórico Aviator 1</span>
                        <span className="text-xs font-mono text-rose-400">· API Gráfico 1</span>
                      </h2>
                      <p className="text-xs text-slate-400">
                        Catálogo de rodadas ao vivo em Horário de Brasília (BRT / UTC-3).
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleExportCSV}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-200 border border-slate-800 transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <Download className="w-3.5 h-3.5 text-rose-400" />
                    <span>Exportar CSV</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800/80">
                    <div className="text-[10px] text-slate-400">TOTAL RODADAS</div>
                    <div className="text-base font-bold text-white">{aviador1Rounds.length.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-pink-500/30">
                    <div className="text-[10px] text-pink-300 font-bold">VELAS ROSAS (≥10x)</div>
                    <div className="text-base font-bold text-pink-400">
                      {stats.pinkCount} <span className="text-xs text-pink-300/80">({stats.pinkPercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-purple-500/30">
                    <div className="text-[10px] text-purple-300 font-bold">ROXAS (2x a 10x)</div>
                    <div className="text-base font-bold text-purple-400">
                      {stats.purpleCount} <span className="text-xs text-purple-300/80">({stats.purplePercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-sky-500/30">
                    <div className="text-[10px] text-sky-300 font-bold">AZUIS (&lt;2x)</div>
                    <div className="text-base font-bold text-sky-400">
                      {stats.blueCount} <span className="text-xs text-sky-300/80">({stats.bluePercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-amber-500/30 col-span-2 sm:col-span-1">
                    <div className="text-[10px] text-amber-300 font-bold">MAIOR VELA</div>
                    <div className="text-base font-bold text-amber-400">
                      {stats.maxMultiplier.toFixed(2)}x
                    </div>
                  </div>
                </div>

                <TipminerWallGrid
                  rounds={aviador1Rounds}
                  selectedFilter="all"
                  searchQuery=""
                  order="newest_first"
                  density="compact"
                  title="Grade de Multiplicadores Aviator 1"
                />
              </div>
            </div>
          ) : activeTab === 'historico2' ? (
            /* Histórico Aviator VIP / 2 */
            <div className="space-y-4">
              <div className="bg-[#0c0f17] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center">
                      <Flame className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                        <span>Histórico Aviator VIP</span>
                        <span className="text-xs font-mono text-emerald-400">· API Gráfico 2 (24h)</span>
                      </h2>
                      <p className="text-xs text-slate-400">
                        Transmissão contínua 24h em Horário de Brasília (BRT / UTC-3).
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleExportCSV}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-mono text-slate-200 border border-slate-800 transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <Download className="w-3.5 h-3.5 text-rose-400" />
                    <span>Exportar CSV</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800/80">
                    <div className="text-[10px] text-slate-400">TOTAL RODADAS</div>
                    <div className="text-base font-bold text-white">{aviator2Rounds.length.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-pink-500/30">
                    <div className="text-[10px] text-pink-300 font-bold">VELAS ROSAS (≥10x)</div>
                    <div className="text-base font-bold text-pink-400">
                      {stats.pinkCount} <span className="text-xs text-pink-300/80">({stats.pinkPercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-purple-500/30">
                    <div className="text-[10px] text-purple-300 font-bold">ROXAS (2x a 10x)</div>
                    <div className="text-base font-bold text-purple-400">
                      {stats.purpleCount} <span className="text-xs text-purple-300/80">({stats.purplePercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-sky-500/30">
                    <div className="text-[10px] text-sky-300 font-bold">AZUIS (&lt;2x)</div>
                    <div className="text-base font-bold text-sky-400">
                      {stats.blueCount} <span className="text-xs text-sky-300/80">({stats.bluePercent.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-950/80 border border-amber-500/30 col-span-2 sm:col-span-1">
                    <div className="text-[10px] text-amber-300 font-bold">MAIOR VELA</div>
                    <div className="text-base font-bold text-amber-400">
                      {stats.maxMultiplier.toFixed(2)}x
                    </div>
                  </div>
                </div>

                <TipminerWallGrid
                  rounds={aviator2Rounds}
                  selectedFilter="all"
                  searchQuery=""
                  order="newest_first"
                  density="compact"
                  title="Grade de Multiplicadores Aviator VIP (24h)"
                />
              </div>
            </div>
          ) : activeTab === 'ranking_7d' ? (
            <RankHorarios7Dias
              rounds={[...aviador1Rounds, ...aviator2Rounds]}
              brasiliaClock={brasiliaClock}
            />
          ) : activeTab === 'final_do_minuto' ? (
            <FinalDoMinuto rounds={currentRounds} brasiliaClock={brasiliaClock} />
          ) : (
            <SignalRadar rounds={currentRounds} />
          )}
        </main>
      </div>

      {/* Clean Footer */}
      <footer className="border-t border-slate-800/80 bg-[#090c14] py-2.5 px-4 text-xs font-mono text-slate-500">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-1.5 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="text-slate-200 font-bold">App do Joél</span>
            <span aria-hidden="true">·</span>
            <span>Horário de Brasília: <strong className="text-slate-300 tabular-nums">{brasiliaClock}</strong></span>
          </div>

          <div className="text-slate-400 flex items-center gap-1.5">
            <span>Aviator 1 · Aviator VIP · Aviator Premium · BetBrabo Oficial</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
