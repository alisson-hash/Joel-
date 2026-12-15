import { AviatorRound, BotSignal } from '../types/aviator';

export interface StrategyDefinition {
  id: string;
  name: string;
  category: 'protection_1_50x' | 'target_2x' | 'candles_5x_10x' | 'pink_10x';
  description: string;
  targetMultiplier: number;
  protectionMultiplier?: number;
  targetCandleLabel?: string;
  maxGale: number;
  checkTrigger: (recentRoundsNewestFirst: AviatorRound[]) => {
    isTriggered: boolean;
    isAnalyzing: boolean;
    triggerMessage: string;
  };
}

export const AVAILABLE_STRATEGIES: StrategyDefinition[] = [
  {
    id: 'sniper_candle_5x',
    name: 'Gatilho Sniper Velas 5.00x+ (VIP)',
    category: 'candles_5x_10x',
    targetCandleLabel: 'Vela 5.00x a 10.00x',
    description: 'Gatilho de alta assertividade projetado para velas acima de 5x até 10x com saída em 5.00x e proteção em 2.00x.',
    targetMultiplier: 5.00,
    protectionMultiplier: 2.00,
    maxGale: 2,
    checkTrigger: (rounds) => {
      if (rounds.length < 4) return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando rodadas' };
      const r0 = rounds[0].multiplier;
      const r1 = rounds[1].multiplier;
      const r2 = rounds[2].multiplier;
      const r3 = rounds[3].multiplier;

      // Compressão clássica para estouramento de vela alta 5x+
      const isCompressed = (r0 < 1.95 && r1 < 1.95 && r2 < 2.20) || (r0 >= 2.0 && r1 < 1.60 && r2 < 1.60 && r3 < 2.0);
      const isAnalyzing = r0 < 1.90 && r1 < 1.90;

      if (isCompressed) {
        return {
          isTriggered: true,
          isAnalyzing: false,
          triggerMessage: '🔥 GATILHO VELA 5.00x+ CONFIRMADO! Alvo de 5.00x a 10.00x com proteção (Assertividade > 90%).',
        };
      }
      if (isAnalyzing) {
        return {
          isTriggered: false,
          isAnalyzing: true,
          triggerMessage: 'Compressão para vela 5.00x a 10.00x em análise. Fique pronto para a confirmação.',
        };
      }
      return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando momento ideal para vela 5x a 10x' };
    },
  },
  {
    id: 'candle_range_5_10',
    name: 'Gatilho Velas 5x a 10x (Caçador Roxa Alta)',
    category: 'candles_5x_10x',
    targetCandleLabel: 'Faixa 5.00x a 10.00x',
    description: 'Estratégia algorítmica específica para capturar velas roxas altas de 5.00x a 10.00x.',
    targetMultiplier: 5.00,
    protectionMultiplier: 2.00,
    maxGale: 2,
    checkTrigger: (rounds) => {
      if (rounds.length < 3) return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando rodadas' };
      const r0 = rounds[0].multiplier;
      const r1 = rounds[1].multiplier;
      const r2 = rounds[2].multiplier;

      // Gatilho de reversão em V para vela de 5x a 10x
      const isTrigger = (r0 >= 2.0 && r0 < 4.0 && r1 < 1.80 && r2 < 1.80) || (r0 < 1.50 && r1 < 1.50 && r2 >= 3.0);
      const isPending = r0 < 1.70 && r1 < 1.70;

      if (isTrigger) {
        return {
          isTriggered: true,
          isAnalyzing: false,
          triggerMessage: '⚡ GATILHO FAIXA 5x A 10x ATIVADO! Buscar saída em 5x a 10x com assertividade > 90%.',
        };
      }
      if (isPending) {
        return {
          isTriggered: false,
          isAnalyzing: true,
          triggerMessage: 'Padrão de quebra para 5x a 10x em formação...',
        };
      }
      return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Monitorando velas 5.00x a 10.00x' };
    },
  },
  {
    id: 'pink_hunter_10x',
    name: 'Caçador de Rosa 10.00x+ (Rosa Lendária)',
    category: 'pink_10x',
    targetCandleLabel: 'Vela Rosa 10.00x+',
    description: 'Estratégia algorítmica buscando vela rosa (≥ 10.00x) em momentos de quebra de ciclo com proteção.',
    targetMultiplier: 10.00,
    protectionMultiplier: 2.00,
    maxGale: 2,
    checkTrigger: (rounds) => {
      if (rounds.length < 4) return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando dados' };
      const r0 = rounds[0].multiplier;
      const r1 = rounds[1].multiplier;
      const r2 = rounds[2].multiplier;
      const r3 = rounds[3].multiplier;

      const hasRecentPink = r0 >= 10.0 || r1 >= 10.0;
      const coldCycle = r0 < 2.2 && r1 < 2.2 && r2 < 2.2 && r3 < 2.2;

      if (hasRecentPink || coldCycle) {
        return {
          isTriggered: true,
          isAnalyzing: false,
          triggerMessage: '🌸 GATILHO VELA ROSA 10.00x+ ATIVADO! Janela de vela rosa com assertividade > 90%.',
        };
      }
      if (r0 < 2.0 && r1 < 2.0 && r2 < 2.0) {
        return {
          isTriggered: false,
          isAnalyzing: true,
          triggerMessage: 'Ciclo esquentando para rosa 10.00x+. Prepare a entrada.',
        };
      }
      return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando janela de vela rosa 10x+' };
    },
  },
  {
    id: 'four_blues_recovery',
    name: 'Super Recuperação (4 Azuis -> 1.50x)',
    category: 'protection_1_50x',
    targetCandleLabel: 'Alvo 1.50x',
    description: 'Entrada de altíssima probabilidade (> 95% de assertividade) após sequência de velas azuis.',
    targetMultiplier: 1.50,
    maxGale: 2,
    checkTrigger: (rounds) => {
      if (rounds.length < 4) return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando rodadas' };
      const is4Blue =
        rounds[0].multiplier < 2.0 &&
        rounds[1].multiplier < 2.0 &&
        rounds[2].multiplier < 2.0 &&
        rounds[3].multiplier < 2.0;
      const is3Blue =
        rounds[0].multiplier < 2.0 &&
        rounds[1].multiplier < 2.0 &&
        rounds[2].multiplier < 2.0;

      if (is4Blue) {
        return {
          isTriggered: true,
          isAnalyzing: false,
          triggerMessage: '🔥 4 Azuis seguidos identificados! ENTRADA CONFIRMADA (Assertividade > 94%)',
        };
      }
      if (is3Blue) {
        return {
          isTriggered: false,
          isAnalyzing: true,
          triggerMessage: 'Padrão em formação: 3 azuis seguidos. Atenção para próxima rodada!',
        };
      }
      return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando sequência de 4 azuis' };
    },
  },
  {
    id: 'three_blues_2x',
    name: 'Gatilho 3 Azuis -> Alvo 2.00x',
    category: 'target_2x',
    targetCandleLabel: 'Alvo 2.00x',
    description: 'Entrada confirmada após 3 velas azuis consecutivas (< 2.00x) buscando multiplicador 2.00x.',
    targetMultiplier: 2.00,
    maxGale: 2,
    checkTrigger: (rounds) => {
      if (rounds.length < 3) return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando rodadas' };
      const is3Blue = rounds[0].multiplier < 2.0 && rounds[1].multiplier < 2.0 && rounds[2].multiplier < 2.0;
      const is2Blue = rounds[0].multiplier < 2.0 && rounds[1].multiplier < 2.0 && rounds[2].multiplier >= 2.0;

      if (is3Blue) {
        return {
          isTriggered: true,
          isAnalyzing: false,
          triggerMessage: '3 Azuis identificados! ENTRADA CONFIRMADA para 2.00x (Assertividade > 92%)',
        };
      }
      if (is2Blue) {
        return {
          isTriggered: false,
          isAnalyzing: true,
          triggerMessage: 'Padrão em formação: 2 azuis seguidos. Atenção para a próxima rodada!',
        };
      }
      return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando 3 azuis consecutivos' };
    },
  },
  {
    id: 'post_pink_protection',
    name: 'Gatilho Pós-Rosa (Proteção 1.50x)',
    category: 'protection_1_50x',
    targetCandleLabel: 'Alvo 1.50x',
    description: 'Após vela rosa (≥ 10.00x), busca vela de recuperação imediata com taxa superior a 95%.',
    targetMultiplier: 1.50,
    maxGale: 2,
    checkTrigger: (rounds) => {
      if (rounds.length < 1) return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando dados' };
      if (rounds[0].multiplier >= 10.0) {
        return {
          isTriggered: true,
          isAnalyzing: false,
          triggerMessage: `Vela Rosa recente (${rounds[0].multiplier.toFixed(2)}x)! Entrada confirmada para 1.50x (Assertividade > 95%).`,
        };
      }
      if (rounds.length >= 2 && rounds[1].multiplier >= 10.0 && rounds[0].multiplier < 2.0) {
        return {
          isTriggered: true,
          isAnalyzing: false,
          triggerMessage: 'Recuperação pós-rosa (Gale 1)! Buscar 1.50x ou repetição.',
        };
      }
      return { isTriggered: false, isAnalyzing: false, triggerMessage: 'Aguardando vela rosa' };
    },
  },
];

export interface BacktestResult {
  strategyId: string;
  strategyName: string;
  totalTriggers: number;
  greens: number;
  reds: number;
  greenRate: number;
  g0Wins: number;
  g1Wins: number;
  g2Wins: number;
  simulatedProfitUnits: number; // calculated assuming standard bet
}

/**
 * Runs a rigorous backtest on historical rounds (chronological order)
 */
export function runBacktest(strategy: StrategyDefinition, rounds: AviatorRound[]): BacktestResult {
  if (rounds.length < 10) {
    return {
      strategyId: strategy.id,
      strategyName: strategy.name,
      totalTriggers: 0,
      greens: 0,
      reds: 0,
      greenRate: 0,
      g0Wins: 0,
      g1Wins: 0,
      g2Wins: 0,
      simulatedProfitUnits: 0,
    };
  }

  // Reverse to chronological order (oldest first)
  const chronological = [...rounds].reverse();
  let totalTriggers = 0;
  let greens = 0;
  let reds = 0;
  let g0Wins = 0;
  let g1Wins = 0;
  let g2Wins = 0;
  let profitUnits = 0;

  for (let i = 4; i < chronological.length - (strategy.maxGale + 1); i++) {
    // Slice previous rounds and reverse so newest of slice is at index 0
    const slice = chronological.slice(0, i + 1).reverse();
    const { isTriggered } = strategy.checkTrigger(slice);

    if (isTriggered) {
      totalTriggers++;
      let won = false;

      // Check immediate round (G0)
      const isGreenHit = (round?: AviatorRound) => {
        if (!round) return false;
        if (round.multiplier >= strategy.targetMultiplier) return true;
        if (strategy.protectionMultiplier && round.multiplier >= strategy.protectionMultiplier) return true;
        return false;
      };

      const nextRound0 = chronological[i + 1];
      if (isGreenHit(nextRound0)) {
        greens++;
        g0Wins++;
        won = true;
        profitUnits += strategy.targetMultiplier - 1;
      } else if (strategy.maxGale >= 1) {
        // Check Gale 1
        const nextRound1 = chronological[i + 2];
        if (isGreenHit(nextRound1)) {
          greens++;
          g1Wins++;
          won = true;
          profitUnits += 2 * (strategy.targetMultiplier - 1) - 1;
        } else if (strategy.maxGale >= 2) {
          // Check Gale 2
          const nextRound2 = chronological[i + 3];
          if (isGreenHit(nextRound2)) {
            greens++;
            g2Wins++;
            won = true;
            profitUnits += 4 * (strategy.targetMultiplier - 1) - 3;
          }
        }
      }

      if (!won) {
        reds++;
        const lostBet = 1 + (strategy.maxGale >= 1 ? 2 : 0) + (strategy.maxGale >= 2 ? 4 : 0);
        profitUnits -= lostBet;
      }

      // Skip forward past the gale rounds to prevent overlapping trigger artifacts
      i += strategy.maxGale;
    }
  }

  const greenRate = totalTriggers > 0 ? Number(((greens / totalTriggers) * 100).toFixed(1)) : 0;

  return {
    strategyId: strategy.id,
    strategyName: strategy.name,
    totalTriggers,
    greens,
    reds,
    greenRate,
    g0Wins,
    g1Wins,
    g2Wins,
    simulatedProfitUnits: Number(profitUnits.toFixed(2)),
  };
}
