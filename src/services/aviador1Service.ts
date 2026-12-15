import { AviatorRound, RawPayout } from '../types/aviator';
import { categorizeMultiplier, formatDateTime, parseRawPayouts } from '../utils/calculations';
import { VorexGrafico2Response, VorexRawRound } from './aviator2VorexService';

export interface Aviador1FetchOptions {
  intervalo?: '1h' | '6h' | '12h' | '24h';
  limit?: number;
}

const STORAGE_KEY = 'app_joel_aviator1_history';

export class Aviador1Service {
  private vorexApiUrl =
    'https://aviator-rodadas.vorexhub.pro/grafico1?chave=f61f4fa7607539c4cb1220734438c5a2fe0c79e6fa72dcd1';
  private fallbackBaseUrl = 'https://app.torredecomando.vip/history_proxy.php';
  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private isPolling = false;
  private lastKnownRoundId: string | null = null;
  private storedRoundsMap = new Map<string, AviatorRound>();

  constructor() {
    this.loadPersistedRounds();
  }

  private loadPersistedRounds() {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: AviatorRound[] = JSON.parse(saved);
        parsed.forEach((r) => this.storedRoundsMap.set(r.id, r));
      }
    } catch {
      // ignore localStorage read errors
    }
  }

  private savePersistedRounds(rounds: AviatorRound[]) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rounds.slice(0, 5000)));
    } catch {
      // ignore localStorage quota errors
    }
  }

  private parseVorexRound(raw: VorexRawRound, index: number): AviatorRound {
    const mult = Number(raw.multiplicador) || 1.0;
    const dateObj = new Date(raw.hora);
    const ts = !isNaN(dateObj.getTime()) ? dateObj.getTime() : Date.now();
    const { category, colorName } = categorizeMultiplier(mult);
    const { timeString, dateString } = formatDateTime(ts);
    const house = (100 - (index % 100)) || 1;

    return {
      id: raw.rodada || `r-vorex1-${ts}-${index}`,
      multiplier: Number(mult.toFixed(2)),
      timestamp: ts,
      timeString,
      dateString,
      category,
      colorName,
      house,
    };
  }

  /**
   * Fetches latest rounds from VorexHub Grafico 1 API (with TorreDeComando fallback)
   */
  public async fetchRounds(options: Aviador1FetchOptions = {}): Promise<{
    rounds: AviatorRound[];
    total: number;
    rawPayouts: RawPayout[];
  }> {
    const cacheBuster = Date.now();

    try {
      const vorexRes = await fetch(`${this.vorexApiUrl}&_t=${cacheBuster}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (vorexRes.ok) {
        const data: VorexGrafico2Response = await vorexRes.json();
        const rawList = data.rodadas || [];
        if (rawList.length > 0) {
          const parsedList = rawList.map((item, idx) => this.parseVorexRound(item, idx));
          parsedList.forEach((r) => this.storedRoundsMap.set(r.id, r));

          const allRounds = Array.from(this.storedRoundsMap.values()).sort(
            (a, b) => b.timestamp - a.timestamp
          );

          // Compute deltaTimeSec between consecutive rounds
          for (let i = 0; i < allRounds.length - 1; i++) {
            allRounds[i].deltaTimeSec = Math.max(
              0,
              Math.round((allRounds[i].timestamp - allRounds[i + 1].timestamp) / 1000)
            );
          }

          this.savePersistedRounds(allRounds);

          return {
            rounds: allRounds,
            total: allRounds.length,
            rawPayouts: [],
          };
        }
      }
    } catch (err) {
      console.warn('Erro ao consultar VorexHub grafico1, tentando fallback:', err);
    }

    // Fallback to torredecomando API
    const intervalo = options.intervalo || '1h';
    const limit = options.limit || 10000;
    const url = `${this.fallbackBaseUrl}?page=1&limit=${limit}&intervalo=${intervalo}&_t=${cacheBuster}`;

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Falha ao carregar dados do Aviator 1: HTTP ${res.status}`);
    }

    const data = await res.json();
    const payouts: RawPayout[] = data.payouts || [];
    const rounds = parseRawPayouts(payouts);

    if (rounds.length > 0) {
      rounds.forEach((r) => this.storedRoundsMap.set(r.id, r));
      const allRounds = Array.from(this.storedRoundsMap.values()).sort(
        (a, b) => b.timestamp - a.timestamp
      );
      this.savePersistedRounds(allRounds);
      return {
        rounds: allRounds,
        total: data.total || allRounds.length,
        rawPayouts: payouts,
      };
    }

    const cached = Array.from(this.storedRoundsMap.values()).sort(
      (a, b) => b.timestamp - a.timestamp
    );

    return {
      rounds: cached,
      total: cached.length,
      rawPayouts: payouts,
    };
  }

  /**
   * Starts automatic polling
   */
  public startPolling(
    intervalMs: number,
    options: Aviador1FetchOptions,
    onSuccess: (rounds: AviatorRound[], isNewRound: boolean, latestRound?: AviatorRound) => void,
    onError: (err: unknown) => void
  ) {
    this.stopPolling();
    this.isPolling = true;

    const execute = async () => {
      try {
        const { rounds } = await this.fetchRounds(options);
        if (rounds.length > 0) {
          const newest = rounds[0];
          const isNew = this.lastKnownRoundId !== null && this.lastKnownRoundId !== newest.id;
          this.lastKnownRoundId = newest.id;
          onSuccess(rounds, isNew, newest);
        } else {
          onSuccess(rounds, false);
        }
      } catch (err) {
        onError(err);
      }
    };

    execute();
    this.pollingTimer = setInterval(execute, Math.max(3000, intervalMs));
  }

  public stopPolling() {
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
      this.pollingTimer = null;
    }
    this.isPolling = false;
  }

  public getPollingStatus(): boolean {
    return this.isPolling;
  }
}

export const aviador1Service = new Aviador1Service();
