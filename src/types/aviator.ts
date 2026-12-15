export interface RawPayout {
  id: string;
  value: number;
  multiplier: number;
  timestamp: number;
  color?: string;
  colorName?: string;
  cor_categoria?: string;
  created_at?: string;
  house?: number;
  casa?: number;
  glass?: boolean;
  hash?: string | null;
  jogo?: string;
}

export type MultiplierCategory = 'blue' | 'purple' | 'pink' | 'super_pink';

export interface AviatorRound {
  id: string;
  multiplier: number;
  timestamp: number;
  timeString: string;
  dateString: string;
  category: MultiplierCategory;
  colorName: 'azul' | 'roxo' | 'rosa' | 'super_rosa';
  house?: number;
  deltaTimeSec?: number;
}

export interface StatisticsData {
  totalRounds: number;
  blueCount: number;
  bluePercent: number;
  purpleCount: number;
  purplePercent: number;
  pinkCount: number;
  pinkPercent: number;
  superPinkCount: number;
  superPinkPercent: number;
  averageMultiplier: number;
  medianMultiplier: number;
  maxMultiplier: number;
  minMultiplier: number;
  currentStreak: {
    category: MultiplierCategory;
    count: number;
  };
  maxBlueStreak: number;
  maxPurpleStreak: number;
  maxPinkStreak: number;
  timeSinceLastPinkSec: number;
  lastPinkMultiplier?: number;
  lastPinkTimestamp?: number;
}

export interface MinuteHeatmapCell {
  minute: number;
  roundsCount: number;
  pinkCount: number;
  pinks: { multiplier: number; timestamp: number; timeStr: string }[];
  highestMultiplier: number;
  averageMultiplier: number;
}

export interface BotSignal {
  id: string;
  timestamp: number;
  timeString: string;
  strategyName: string;
  targetMultiplier: number;
  stopMultiplier?: number;
  status: 'ANALYZING' | 'TRIGGERED' | 'WIN' | 'LOSS';
  resultMultiplier?: number;
  galeLevel?: number;
  description: string;
}

export type WsConnectionStatus = 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'RECONNECTING';

export interface StompMessageEvent {
  id: string;
  timestamp: number;
  destination: string;
  senderName?: string;
  text?: string;
  type?: string;
  onlineCount?: number;
  raw?: any;
}
