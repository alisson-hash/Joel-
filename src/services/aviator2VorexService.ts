import { AviatorRound } from '../types/aviator';
import { categorizeMultiplier, formatDateTime } from '../utils/calculations';

export interface VorexRawRound {
  rodada: string;
  multiplicador: number;
  hora: string; // e.g. "2026-10-09T11:38:00-03:00"
}

export interface VorexGrafico2Response {
  grafico: number;
  atualizado_em: string;
  rodadas: VorexRawRound[];
}

export class Aviator2VorexService {
  private apiUrl =
    'https://aviator-rodadas.vorexhub.pro/grafico2?chave=f61f4fa7607539c4cb1220734438c5a2fe0c79e6fa72dcd1';
  private pollingTimer: any = null;
  private isPolling = false;
  private lastKnownRoundId: string | null = null;
  private storedRoundsMap = new Map<string, AviatorRound>();

  constructor() {
    this.loadPersistedRounds();
  }

  /**
   * Carrega rodadas reais salvas localmente das últimas 24 horas
   */
  private loadPersistedRounds() {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem('app_joel_aviator2_vorex_history');
      if (saved) {
        const parsed: AviatorRound[] = JSON.parse(saved);
        parsed.forEach((r) => this.storedRoundsMap.set(r.id, r));
      }
    } catch (e) {
      console.warn('Erro ao carregar histórico persistido de Aviator 2:', e);
    }
  }

  /**
   * Persiste as rodadas acumuladas
   */
  private savePersistedRounds(rounds: AviatorRound[]) {
    if (typeof window === 'undefined') return;
    try {
      // Manter até 5000 rodadas
      const toSave = rounds.slice(0, 5000);
      localStorage.setItem('app_joel_aviator2_vorex_history', JSON.stringify(toSave));
    } catch {
      // Ignora erro de quota do localStorage
    }
  }

  /**
   * Converte uma rodada da API VorexHub em formato AviatorRound unificado
   */
  public parseVorexRound(raw: VorexRawRound, index: number, total: number): AviatorRound {
    const mult = Number(raw.multiplicador) || 1.0;
    const dateObj = new Date(raw.hora);
    const ts = !isNaN(dateObj.getTime()) ? dateObj.getTime() : Date.now();

    const { category, colorName } = categorizeMultiplier(mult);
    const { timeString, dateString } = formatDateTime(ts);

    // Calcular número da casa pseudo-sequencial para a visualização
    const house = (100 - (index % 100)) || 1;

    return {
      id: raw.rodada || `r-vorex-${ts}-${index}`,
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
   * Faz requisição à API oficial do Aviator 2 na VorexHub
   */
  public async fetchRounds(): Promise<{
    rounds: AviatorRound[];
    rawResponse: VorexGrafico2Response;
  }> {
    const cacheBuster = Date.now();
    const url = `${this.apiUrl}&_t=${cacheBuster}`;

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`Falha ao conectar na API Aviator 2 VorexHub: HTTP ${res.status}`);
    }

    const data: VorexGrafico2Response = await res.json();
    const rawList = data.rodadas || [];

    const parsedList = rawList.map((item, idx) =>
      this.parseVorexRound(item, idx, rawList.length)
    );

    // Salvar no mapa em memória
    parsedList.forEach((r) => this.storedRoundsMap.set(r.id, r));

    // Ordenar decrescente (mais recente primeiro)
    const allRounds = Array.from(this.storedRoundsMap.values()).sort(
      (a, b) => b.timestamp - a.timestamp
    );

    this.savePersistedRounds(allRounds);

    return {
      rounds: allRounds,
      rawResponse: data,
    };
  }

  /**
   * Inicia monitoramento ao vivo 24 horas da API VorexHub
   */
  public startPolling(
    intervalMs: number = 3000,
    onSuccess: (
      rounds: AviatorRound[],
      isNewRound: boolean,
      latestRound?: AviatorRound
    ) => void,
    onError: (err: any) => void
  ) {
    this.stopPolling();
    this.isPolling = true;

    const execute = async () => {
      try {
        const { rounds } = await this.fetchRounds();
        if (rounds.length > 0) {
          const newest = rounds[0];
          const isNew =
            this.lastKnownRoundId !== null && this.lastKnownRoundId !== newest.id;
          this.lastKnownRoundId = newest.id;
          onSuccess(rounds, isNew, newest);
        } else {
          onSuccess(rounds, false);
        }
      } catch (err) {
        onError(err);
      }
    };

    // Execução imediata
    execute();

    // Polling contínuo (padrão a cada 3 segundos para rodadas 24h em tempo real)
    this.pollingTimer = setInterval(execute, Math.max(2500, intervalMs));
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

  public getStoredRounds(): AviatorRound[] {
    return Array.from(this.storedRoundsMap.values()).sort(
      (a, b) => b.timestamp - a.timestamp
    );
  }
}

export const aviator2VorexService = new Aviator2VorexService();
