import { AviatorRound, MultiplierCategory, RawPayout, StatisticsData, MinuteHeatmapCell } from '../types/aviator';

export function categorizeMultiplier(val: number): { category: MultiplierCategory; colorName: 'azul' | 'roxo' | 'rosa' | 'super_rosa' } {
  if (val >= 50.0) {
    return { category: 'super_pink', colorName: 'super_rosa' };
  }
  if (val >= 10.0) {
    return { category: 'pink', colorName: 'rosa' };
  }
  if (val >= 2.0) {
    return { category: 'purple', colorName: 'roxo' };
  }
  return { category: 'blue', colorName: 'azul' };
}

// Brasília Time (UTC-3 / America/Sao_Paulo) formatters
const brasiliaTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const brasiliaDateFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatDateTime(ts: number): { timeString: string; dateString: string } {
  const normalizedTs = ts > 0 && ts < 2000000000 ? ts * 1000 : ts;
  const d = new Date(normalizedTs);
  return {
    timeString: brasiliaTimeFormatter.format(d),
    dateString: brasiliaDateFormatter.format(d),
  };
}

export function parseRawPayouts(rawList: RawPayout[]): AviatorRound[] {
  // Sort descending by timestamp (newest first)
  const sorted = [...rawList].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  return sorted.map((item, idx) => {
    const val = Number(item.multiplier || item.value || 1.0);
    const ts = Number(item.timestamp || Date.now());
    const { category, colorName } = categorizeMultiplier(val);
    const { timeString, dateString } = formatDateTime(ts);

    let deltaTimeSec: number | undefined;
    if (idx < sorted.length - 1 && sorted[idx + 1].timestamp) {
      deltaTimeSec = Math.max(0, Math.round((ts - sorted[idx + 1].timestamp) / 1000));
    }

    return {
      id: item.id || `round-${ts}-${idx}`,
      multiplier: Number(val.toFixed(2)),
      timestamp: ts,
      timeString,
      dateString,
      category,
      colorName,
      house: item.house || item.casa,
      deltaTimeSec,
    };
  });
}

export function calculateStatistics(rounds: AviatorRound[]): StatisticsData {
  if (rounds.length === 0) {
    return {
      totalRounds: 0,
      blueCount: 0,
      bluePercent: 0,
      purpleCount: 0,
      purplePercent: 0,
      pinkCount: 0,
      pinkPercent: 0,
      superPinkCount: 0,
      superPinkPercent: 0,
      averageMultiplier: 0,
      medianMultiplier: 0,
      maxMultiplier: 0,
      minMultiplier: 0,
      currentStreak: { category: 'blue', count: 0 },
      maxBlueStreak: 0,
      maxPurpleStreak: 0,
      maxPinkStreak: 0,
      timeSinceLastPinkSec: 0,
    };
  }

  const total = rounds.length;
  let blueCount = 0;
  let purpleCount = 0;
  let pinkCount = 0;
  let superPinkCount = 0;
  let sumMultiplier = 0;
  let maxMultiplier = rounds[0].multiplier;
  let minMultiplier = rounds[0].multiplier;

  let currentStreakCategory: MultiplierCategory = rounds[0].category;
  let currentStreakCount = 0;

  let maxBlueStreak = 0;
  let maxPurpleStreak = 0;
  let maxPinkStreak = 0;

  let tempStreakCategory: MultiplierCategory | null = null;
  let tempStreakCount = 0;

  let lastPinkTs: number | undefined;
  let lastPinkMult: number | undefined;

  // Note: rounds is newest first
  for (let i = 0; i < rounds.length; i++) {
    const r = rounds[i];
    const val = r.multiplier;
    sumMultiplier += val;
    if (val > maxMultiplier) maxMultiplier = val;
    if (val < minMultiplier) minMultiplier = val;

    if (r.category === 'blue') {
      blueCount++;
    } else if (r.category === 'purple') {
      purpleCount++;
    } else if (r.category === 'pink') {
      pinkCount++;
    } else if (r.category === 'super_pink') {
      superPinkCount++;
      pinkCount++; // super pink is also >=10x
    }

    if (!lastPinkTs && (r.category === 'pink' || r.category === 'super_pink')) {
      lastPinkTs = r.timestamp;
      lastPinkMult = r.multiplier;
    }
  }

  // Calculate current streak from newest round backwards
  for (let i = 0; i < rounds.length; i++) {
    const cat = rounds[i].category === 'super_pink' ? 'pink' : rounds[i].category;
    const baseCat = currentStreakCategory === 'super_pink' ? 'pink' : currentStreakCategory;
    if (cat === baseCat) {
      currentStreakCount++;
    } else {
      break;
    }
  }

  // Calculate maximum streaks (iterate chronologically: reverse)
  const chronological = [...rounds].reverse();
  chronological.forEach((r) => {
    const cat = r.category === 'super_pink' ? 'pink' : r.category;
    if (cat === tempStreakCategory) {
      tempStreakCount++;
    } else {
      tempStreakCategory = cat;
      tempStreakCount = 1;
    }

    if (cat === 'blue' && tempStreakCount > maxBlueStreak) maxBlueStreak = tempStreakCount;
    if (cat === 'purple' && tempStreakCount > maxPurpleStreak) maxPurpleStreak = tempStreakCount;
    if (cat === 'pink' && tempStreakCount > maxPinkStreak) maxPinkStreak = tempStreakCount;
  });

  // Calculate Median
  const sortedValues = [...rounds].map((r) => r.multiplier).sort((a, b) => a - b);
  const mid = Math.floor(sortedValues.length / 2);
  const medianMultiplier =
    sortedValues.length % 2 !== 0
      ? sortedValues[mid]
      : Number(((sortedValues[mid - 1] + sortedValues[mid]) / 2).toFixed(2));

  // Time since last pink
  const now = Date.now();
  const timeSinceLastPinkSec = lastPinkTs ? Math.max(0, Math.floor((now - lastPinkTs) / 1000)) : 0;

  return {
    totalRounds: total,
    blueCount,
    bluePercent: Number(((blueCount / total) * 100).toFixed(1)),
    purpleCount,
    purplePercent: Number(((purpleCount / total) * 100).toFixed(1)),
    pinkCount,
    pinkPercent: Number(((pinkCount / total) * 100).toFixed(1)),
    superPinkCount,
    superPinkPercent: Number(((superPinkCount / total) * 100).toFixed(1)),
    averageMultiplier: Number((sumMultiplier / total).toFixed(2)),
    medianMultiplier,
    maxMultiplier: Number(maxMultiplier.toFixed(2)),
    minMultiplier: Number(minMultiplier.toFixed(2)),
    currentStreak: {
      category: currentStreakCategory,
      count: currentStreakCount,
    },
    maxBlueStreak,
    maxPurpleStreak,
    maxPinkStreak,
    timeSinceLastPinkSec,
    lastPinkMultiplier: lastPinkMult,
    lastPinkTimestamp: lastPinkTs,
  };
}

/**
 * Builds the 60-minute heatmap matrix (:00 to :59)
 */
export function buildMinuteHeatmap(rounds: AviatorRound[]): MinuteHeatmapCell[] {
  const map: { [minute: number]: MinuteHeatmapCell } = {};

  for (let m = 0; m < 60; m++) {
    map[m] = {
      minute: m,
      roundsCount: 0,
      pinkCount: 0,
      pinks: [],
      highestMultiplier: 0,
      averageMultiplier: 0,
    };
  }

  const minuteSums: { [minute: number]: number } = {};

  rounds.forEach((r) => {
    // Extract minute from Brasília formatted timeString (HH:mm:ss)
    const minPart = r.timeString ? parseInt(r.timeString.split(':')[1], 10) : new Date(r.timestamp).getMinutes();
    const min = isNaN(minPart) ? 0 : Math.min(59, Math.max(0, minPart));
    const cell = map[min];

    cell.roundsCount++;
    minuteSums[min] = (minuteSums[min] || 0) + r.multiplier;
    if (r.multiplier > cell.highestMultiplier) {
      cell.highestMultiplier = r.multiplier;
    }

    if (r.category === 'pink' || r.category === 'super_pink') {
      cell.pinkCount++;
      cell.pinks.push({
        multiplier: r.multiplier,
        timestamp: r.timestamp,
        timeStr: r.timeString,
      });
    }
  });

  for (let m = 0; m < 60; m++) {
    if (map[m].roundsCount > 0) {
      map[m].averageMultiplier = Number(
        (minuteSums[m] / map[m].roundsCount).toFixed(2)
      );
    }
  }

  return Object.values(map);
}

/**
 * Frequency ranges for histogram
 */
export interface MultiplierRangeBin {
  label: string;
  min: number;
  max: number;
  count: number;
  percent: number;
  color: string;
}

export function calculateDistributionBins(rounds: AviatorRound[]): MultiplierRangeBin[] {
  const bins: MultiplierRangeBin[] = [
    { label: '1.00x - 1.19x', min: 1.0, max: 1.19, count: 0, percent: 0, color: '#1e3a8a' },
    { label: '1.20x - 1.49x', min: 1.2, max: 1.49, count: 0, percent: 0, color: '#2563eb' },
    { label: '1.50x - 1.99x', min: 1.5, max: 1.99, count: 0, percent: 0, color: '#38bdf8' },
    { label: '2.00x - 4.99x', min: 2.0, max: 4.99, count: 0, percent: 0, color: '#9333ea' },
    { label: '5.00x - 9.99x', min: 5.0, max: 9.99, count: 0, percent: 0, color: '#c084fc' },
    { label: '10.00x - 49.99x', min: 10.0, max: 49.99, count: 0, percent: 0, color: '#ec4899' },
    { label: '50.00x+', min: 50.0, max: Infinity, count: 0, percent: 0, color: '#f59e0b' },
  ];

  if (rounds.length === 0) return bins;

  rounds.forEach((r) => {
    const val = r.multiplier;
    for (const b of bins) {
      if (val >= b.min && val <= b.max) {
        b.count++;
        break;
      }
    }
  });

  bins.forEach((b) => {
    b.percent = Number(((b.count / rounds.length) * 100).toFixed(1));
  });

  return bins;
}
