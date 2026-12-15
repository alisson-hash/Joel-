import { AviatorRound } from '../types/aviator';

export type TriggerTypeId =
  | 'baixas_101_109'
  | 'finais_iguais_111_199'
  | 'crescente'
  | 'decrescente';

export interface TriggerDefinitionInfo {
  id: TriggerTypeId;
  name: string;
  shortName: string;
  ruleLabel: string;
  description: string;
}

export const TRIGGER_DEFINITIONS: TriggerDefinitionInfo[] = [
  {
    id: 'baixas_101_109',
    name: 'Baixas 1.01x até 1.09x',
    shortName: '1.01x – 1.09x',
    ruleLabel: 'Vela entre 1,01x e 1,09x',
    description: 'Identifica velas baixas de 1,01x a 1,09x e aguarda uma vela > 2,00x para liberar 5 entradas.',
  },
  {
    id: 'finais_iguais_111_199',
    name: 'Finais Iguais (1.11x – 1.99x)',
    shortName: 'Finais Iguais',
    ruleLabel: '1,11x · 1,22x · ... · 1,99x',
    description: 'Detecta decimais repetidos de 1,11x até 1,99x e aguarda uma vela > 2,00x para liberar 5 entradas.',
  },
  {
    id: 'crescente',
    name: 'Sequência Crescente',
    shortName: 'Crescente',
    ruleLabel: 'Ex: 1,01x → 1,02x ou 1,01x → 2,01x',
    description: 'Detecta duas velas seguidas em formato crescente (+0,01x, +0,10x ou +1,00x) e aguarda > 2,00x.',
  },
  {
    id: 'decrescente',
    name: 'Sequência Decrescente',
    shortName: 'Decrescente',
    ruleLabel: 'Ex: 1,02x → 1,01x ou 2,01x → 1,01x',
    description: 'Detecta duas velas seguidas em formato decrescente (-0,01x, -0,10x ou -1,00x) e aguarda > 2,00x.',
  },
];

export interface SimulatedEntrySlot {
  entryNumber: number; // 1..5
  round?: AviatorRound;
  status: 'pending' | 'hit_pink_10x' | 'hit_5x_10x' | 'below_5x';
}

export interface TriggerCycleSimulation {
  triggerId: TriggerTypeId;
  triggerName: string;
  triggerLabel: string; // e.g. "1,04x" or "1,01x → 2,01x"
  triggerRounds: AviatorRound[];
  triggerTime: string;
  confirmationRound?: AviatorRound; // First round > 2.00x after trigger
  state: 'awaiting_purple' | 'in_progress' | 'completed';
  entries: SimulatedEntrySlot[]; // Always 5 slots
  hit5x: boolean;
  hit10x: boolean;
  highestIn5: number;
  roundsAgo: number;
}

export interface TriggerMomentStats {
  info: TriggerDefinitionInfo;
  // Overall & recent window stats
  totalCycles: number;
  wins5x: number;
  wins10x: number;
  assertiveness5x: number; // %
  assertiveness10x: number; // %
  // Recent momentum (last 300 rounds)
  recentCycles: number;
  recentWins10x: number;
  recentAssertiveness10x: number; // %
  recentWins5x: number;
  recentAssertiveness5x: number; // %
  latestSimulation: TriggerCycleSimulation | null;
  recentSimulations: TriggerCycleSimulation[];
  scoreFor10xNow: number;
}

export interface TriggerProjectionReport {
  activeLiveProjection: TriggerCycleSimulation | null;
  rankedTriggers: TriggerMomentStats[];
  bestFor10xNow: TriggerMomentStats | null;
  totalRoundsAnalyzed: number;
}

function toCents(val: number): number {
  return Math.round(val * 100);
}

/**
 * Checks if a single round matches 1.01x - 1.09x
 */
function isBaixa101a109(mult: number): boolean {
  const c = toCents(mult);
  return c >= 101 && c <= 109;
}

/**
 * Checks if a single round matches 1.11x, 1.22x, ..., 1.99x
 */
function isFinalIgual111a199(mult: number): boolean {
  const c = toCents(mult);
  if (c < 111 || c > 199) return false;
  const dec = c % 100;
  const d1 = Math.floor(dec / 10);
  const d2 = dec % 10;
  return d1 === d2 && d1 >= 1;
}

/**
 * Checks if chronological pair (prev -> curr) matches Crescente format:
 * e.g. 1.01 -> 1.02 (+0.01), 1.01 -> 2.01 (+1.00), or +0.10
 */
function isCrescentePair(prev: number, curr: number): boolean {
  const diff = toCents(curr) - toCents(prev);
  return diff === 1 || diff === 10 || diff === 100;
}

/**
 * Checks if chronological pair (prev -> curr) matches Decrescente format:
 * e.g. 1.02 -> 1.01 (-0.01), 2.01 -> 1.01 (-1.00), or -0.10
 */
function isDecrescentePair(prev: number, curr: number): boolean {
  const diff = toCents(curr) - toCents(prev);
  return diff === -1 || diff === -10 || diff === -100;
}

function formatMultPt(val: number): string {
  return `${val.toFixed(2).replace('.', ',')}x`;
}

/**
 * Evaluates a trigger occurring at chronological index `triggerEndIdx`
 * Rule: Wait for the first candle > 2.00x (or >= 2.00x) after trigger, then evaluate next 5 entries.
 */
function evaluateCycleAt(
  chronological: AviatorRound[],
  triggerEndIdx: number,
  triggerInfo: TriggerDefinitionInfo,
  triggerRounds: AviatorRound[],
  triggerLabel: string
): TriggerCycleSimulation {
  const totalLen = chronological.length;
  const roundsAgo = totalLen - 1 - triggerEndIdx;

  // Step 1: Wait for first candle > 2.00x after triggerEndIdx
  let confirmIdx = -1;
  for (let j = triggerEndIdx + 1; j < totalLen; j++) {
    if (chronological[j].multiplier > 2.0) {
      confirmIdx = j;
      break;
    }
  }

  if (confirmIdx === -1) {
    // Still waiting for a > 2.00x purple/pink candle
    const emptyEntries: SimulatedEntrySlot[] = Array.from({ length: 5 }, (_, idx) => ({
      entryNumber: idx + 1,
      status: 'pending',
    }));
    return {
      triggerId: triggerInfo.id,
      triggerName: triggerInfo.name,
      triggerLabel,
      triggerRounds,
      triggerTime: chronological[triggerEndIdx].timeString,
      state: 'awaiting_purple',
      entries: emptyEntries,
      hit5x: false,
      hit10x: false,
      highestIn5: 0,
      roundsAgo,
    };
  }

  // Step 2: Simulate up to 5 entries immediately after confirmation candle
  const entries: SimulatedEntrySlot[] = [];
  let hit5x = false;
  let hit10x = false;
  let highestIn5 = 0;

  for (let e = 1; e <= 5; e++) {
    const entryIdx = confirmIdx + e;
    if (entryIdx < totalLen) {
      const r = chronological[entryIdx];
      if (r.multiplier > highestIn5) highestIn5 = r.multiplier;

      let status: SimulatedEntrySlot['status'] = 'below_5x';
      if (r.multiplier >= 10.0) {
        status = 'hit_pink_10x';
        hit10x = true;
        hit5x = true;
      } else if (r.multiplier >= 5.0) {
        status = 'hit_5x_10x';
        hit5x = true;
      }

      entries.push({
        entryNumber: e,
        round: r,
        status,
      });
    } else {
      entries.push({
        entryNumber: e,
        status: 'pending',
      });
    }
  }

  const allCompleted = entries.every((slot) => slot.status !== 'pending');

  return {
    triggerId: triggerInfo.id,
    triggerName: triggerInfo.name,
    triggerLabel,
    triggerRounds,
    triggerTime: chronological[triggerEndIdx].timeString,
    confirmationRound: chronological[confirmIdx],
    state: allCompleted ? 'completed' : 'in_progress',
    entries,
    hit5x,
    hit10x,
    highestIn5,
    roundsAgo,
  };
}

/**
 * Analyzes all 4 user-defined triggers on `rounds` (newest-first) and builds live 5-entry projections + assertiveness ranking.
 */
export function analyzeTriggerProjections(rounds: AviatorRound[]): TriggerProjectionReport {
  if (rounds.length < 5) {
    return {
      activeLiveProjection: null,
      rankedTriggers: TRIGGER_DEFINITIONS.map((info) => ({
        info,
        totalCycles: 0,
        wins5x: 0,
        wins10x: 0,
        assertiveness5x: 0,
        assertiveness10x: 0,
        recentCycles: 0,
        recentWins10x: 0,
        recentAssertiveness10x: 0,
        recentWins5x: 0,
        recentAssertiveness5x: 0,
        latestSimulation: null,
        recentSimulations: [],
        scoreFor10xNow: 0,
      })),
      bestFor10xNow: null,
      totalRoundsAnalyzed: rounds.length,
    };
  }

  // Chronological order: oldest -> newest
  const chronological = [...rounds].reverse();
  const totalLen = chronological.length;
  const recentCutoffIdx = Math.max(0, totalLen - 350);

  const cyclesByTrigger: Record<TriggerTypeId, TriggerCycleSimulation[]> = {
    baixas_101_109: [],
    finais_iguais_111_199: [],
    crescente: [],
    decrescente: [],
  };

  // Track last index where each trigger resolved so we avoid double-counting overlapping cycles
  const lastCycleEndIdx: Record<TriggerTypeId, number> = {
    baixas_101_109: -1,
    finais_iguais_111_199: -1,
    crescente: -1,
    decrescente: -1,
  };

  for (let i = 0; i < totalLen; i++) {
    const r = chronological[i];

    // 1. Baixas 1.01x - 1.09x
    if (isBaixa101a109(r.multiplier) && i > lastCycleEndIdx.baixas_101_109) {
      const sim = evaluateCycleAt(
        chronological,
        i,
        TRIGGER_DEFINITIONS[0],
        [r],
        formatMultPt(r.multiplier)
      );
      cyclesByTrigger.baixas_101_109.push(sim);
      if (sim.confirmationRound) {
        const confIdx = chronological.indexOf(sim.confirmationRound);
        lastCycleEndIdx.baixas_101_109 = confIdx + 5;
      } else {
        lastCycleEndIdx.baixas_101_109 = totalLen;
      }
    }

    // 2. Finais Iguais 1.11x - 1.99x
    if (isFinalIgual111a199(r.multiplier) && i > lastCycleEndIdx.finais_iguais_111_199) {
      const sim = evaluateCycleAt(
        chronological,
        i,
        TRIGGER_DEFINITIONS[1],
        [r],
        formatMultPt(r.multiplier)
      );
      cyclesByTrigger.finais_iguais_111_199.push(sim);
      if (sim.confirmationRound) {
        const confIdx = chronological.indexOf(sim.confirmationRound);
        lastCycleEndIdx.finais_iguais_111_199 = confIdx + 5;
      } else {
        lastCycleEndIdx.finais_iguais_111_199 = totalLen;
      }
    }

    // 3 & 4. Crescente & Decrescente pairs
    if (i > 0) {
      const prev = chronological[i - 1];

      if (isCrescentePair(prev.multiplier, r.multiplier) && i > lastCycleEndIdx.crescente) {
        const sim = evaluateCycleAt(
          chronological,
          i,
          TRIGGER_DEFINITIONS[2],
          [prev, r],
          `${formatMultPt(prev.multiplier)} → ${formatMultPt(r.multiplier)}`
        );
        cyclesByTrigger.crescente.push(sim);
        if (sim.confirmationRound) {
          const confIdx = chronological.indexOf(sim.confirmationRound);
          lastCycleEndIdx.crescente = confIdx + 5;
        } else {
          lastCycleEndIdx.crescente = totalLen;
        }
      }

      if (isDecrescentePair(prev.multiplier, r.multiplier) && i > lastCycleEndIdx.decrescente) {
        const sim = evaluateCycleAt(
          chronological,
          i,
          TRIGGER_DEFINITIONS[3],
          [prev, r],
          `${formatMultPt(prev.multiplier)} → ${formatMultPt(r.multiplier)}`
        );
        cyclesByTrigger.decrescente.push(sim);
        if (sim.confirmationRound) {
          const confIdx = chronological.indexOf(sim.confirmationRound);
          lastCycleEndIdx.decrescente = confIdx + 5;
        } else {
          lastCycleEndIdx.decrescente = totalLen;
        }
      }
    }
  }

  // Compile statistics per trigger
  const statsList: TriggerMomentStats[] = TRIGGER_DEFINITIONS.map((info) => {
    const allCycles = cyclesByTrigger[info.id];
    const completed = allCycles.filter((c) => c.state === 'completed');

    const totalCycles = completed.length;
    const wins5x = completed.filter((c) => c.hit5x).length;
    const wins10x = completed.filter((c) => c.hit10x).length;

    const assertiveness5x = totalCycles > 0 ? Number(((wins5x / totalCycles) * 100).toFixed(1)) : 0;
    const assertiveness10x = totalCycles > 0 ? Number(((wins10x / totalCycles) * 100).toFixed(1)) : 0;

    // Recent window (~last 350 rounds)
    const recentCompleted = completed.filter((c) => c.roundsAgo <= totalLen - recentCutoffIdx);
    const recentCycles = recentCompleted.length;
    const recentWins10x = recentCompleted.filter((c) => c.hit10x).length;
    const recentWins5x = recentCompleted.filter((c) => c.hit5x).length;

    const recentAssertiveness10x =
      recentCycles > 0 ? Number(((recentWins10x / recentCycles) * 100).toFixed(1)) : assertiveness10x;
    const recentAssertiveness5x =
      recentCycles > 0 ? Number(((recentWins5x / recentCycles) * 100).toFixed(1)) : assertiveness5x;

    // Weighted score favoring current momentum for 10x+ + solid sample reliability
    const sampleWeight = Math.min(1, totalCycles / 12);
    const scoreFor10xNow =
      (recentAssertiveness10x * 0.65 + assertiveness10x * 0.35) * sampleWeight +
      recentAssertiveness5x * 0.1;

    const latestSimulation = allCycles.length > 0 ? allCycles[allCycles.length - 1] : null;
    const recentSimulations = [...allCycles].reverse().slice(0, 6);

    return {
      info,
      totalCycles,
      wins5x,
      wins10x,
      assertiveness5x,
      assertiveness10x,
      recentCycles,
      recentWins10x,
      recentAssertiveness10x,
      recentWins5x,
      recentAssertiveness5x,
      latestSimulation,
      recentSimulations,
      scoreFor10xNow,
    };
  });

  // Rank triggers by current assertiveness for 10x+
  const rankedTriggers = [...statsList].sort((a, b) => {
    if (b.scoreFor10xNow !== a.scoreFor10xNow) {
      return b.scoreFor10xNow - a.scoreFor10xNow;
    }
    return b.assertiveness10x - a.assertiveness10x;
  });

  // Determine the single most urgent active live projection (either awaiting_purple or in_progress, or most recent completed)
  const allLiveCandidates = statsList
    .map((s) => s.latestSimulation)
    .filter((sim): sim is TriggerCycleSimulation => sim !== null);

  // Prefer in_progress > awaiting_purple > most recent overall
  const inProgress = allLiveCandidates
    .filter((s) => s.state === 'in_progress')
    .sort((a, b) => a.roundsAgo - b.roundsAgo);

  const awaiting = allLiveCandidates
    .filter((s) => s.state === 'awaiting_purple')
    .sort((a, b) => a.roundsAgo - b.roundsAgo);

  const mostRecentAny = [...allLiveCandidates].sort((a, b) => a.roundsAgo - b.roundsAgo);

  const activeLiveProjection =
    inProgress[0] || awaiting[0] || mostRecentAny[0] || null;

  return {
    activeLiveProjection,
    rankedTriggers,
    bestFor10xNow: rankedTriggers[0] || null,
    totalRoundsAnalyzed: rounds.length,
  };
}
