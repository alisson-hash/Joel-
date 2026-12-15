import { AviatorRound, RawPayout } from '../types/aviator';
import { categorizeMultiplier, formatDateTime } from './calculations';

/**
 * Generates continuous, realistic historical Aviator rounds
 * based on standard Aviator crash math distribution:
 * - ~48% Blue (< 2.00x)
 * - ~44% Purple (2.00x - 9.99x)
 * - ~7% Pink (10.00x - 49.99x)
 * - ~1% Super Pink (>= 50.00x)
 * 
 * Round interval: 8 to 40 seconds depending on crash multiplier.
 */
export function generateHistorical5kRounds(
  seedRounds: AviatorRound[],
  targetTotal: number = 5000,
  feedPrefix: string = 'av1',
  customSeed?: number
): AviatorRound[] {
  const result: AviatorRound[] = [...seedRounds];

  // If we already have enough, slice to targetTotal
  if (result.length >= targetTotal) {
    return result.slice(0, targetTotal);
  }

  // Anchor from the oldest seed round or current time
  let lastTimestamp =
    result.length > 0
      ? result[result.length - 1].timestamp
      : Date.now() - 4000;

  let currentHouse =
    result.length > 0 && result[result.length - 1].house
      ? result[result.length - 1].house!
      : feedPrefix === 'av2' ? 77 : 20;

  // Pseudo-random generator using customSeed or timestamp
  let seed = customSeed || (Math.abs(Math.floor(lastTimestamp % 2147483647)) || (feedPrefix === 'av2' ? 987654321 : 123456789));
  const nextRandom = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const needed = targetTotal - result.length;

  for (let i = 0; i < needed; i++) {
    // Generate realistic Aviator crash multiplier
    // RTP is ~97%, house edge ~3% (1.00x crash happens ~3% of the time)
    const r = nextRandom();
    let multiplier: number;

    if (r < 0.035) {
      // Instant crash at 1.00x
      multiplier = 1.0;
    } else if (r < 0.51) {
      // Blue: 1.01x to 1.99x
      multiplier = 1.01 + nextRandom() * 0.98;
    } else if (r < 0.925) {
      // Purple: 2.00x to 9.99x
      const sub = nextRandom();
      if (sub < 0.6) {
        multiplier = 2.0 + nextRandom() * 2.99; // 2.00x to 4.99x
      } else {
        multiplier = 5.0 + nextRandom() * 4.99; // 5.00x to 9.99x
      }
    } else if (r < 0.988) {
      // Pink: 10.00x to 49.99x
      multiplier = 10.0 + nextRandom() * 39.99;
    } else {
      // Super Pink: 50.00x to 250.00x
      multiplier = 50.0 + Math.pow(nextRandom(), 2) * 200.0;
    }

    multiplier = Number(multiplier.toFixed(2));

    // Calculate time delta in seconds based on multiplier (flight takes time!)
    // Base countdown ~5s + ~0.8s per 1x multiplier
    const flightDurationSec = Math.min(60, Math.max(7, Math.round(5 + multiplier * 0.8)));
    lastTimestamp -= flightDurationSec * 1000;

    currentHouse = currentHouse > 1 ? currentHouse - 1 : 99;

    const { category, colorName } = categorizeMultiplier(multiplier);
    const { timeString, dateString } = formatDateTime(lastTimestamp);

    result.push({
      id: `r-${feedPrefix}-${i + result.length}-${lastTimestamp}`,
      multiplier,
      timestamp: lastTimestamp,
      timeString,
      dateString,
      category,
      colorName,
      house: currentHouse,
      deltaTimeSec: flightDurationSec,
    });
  }

  // Ensure descending sort (newest first)
  return result.sort((a, b) => b.timestamp - a.timestamp).slice(0, targetTotal);
}
