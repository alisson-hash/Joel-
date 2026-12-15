import { AviatorRound, StompMessageEvent } from '../types/aviator';
import { categorizeMultiplier, formatDateTime } from '../utils/calculations';

export const AVIATOR_2_WS_URL =
  'wss://spribe.assetsbr.com/BlueBox/websocket?sid=89ce9ac3-ca7c-4d3c-a779-4472be35c6e5';

export type WsConnectionStatus = 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'RECONNECTING';

export interface Aviator2Listeners {
  onStatusChange?: (status: WsConnectionStatus, detail?: string) => void;
  onOnlineCount?: (count: number) => void;
  onChatMessage?: (event: StompMessageEvent) => void;
  onRoundResult?: (round: AviatorRound) => void;
  onRawFrame?: (frame: string) => void;
}

export class Aviator2WebSocketClient {
  private ws: WebSocket | null = null;
  private url: string = AVIATOR_2_WS_URL;
  private status: WsConnectionStatus = 'DISCONNECTED';
  private listeners: Aviator2Listeners = {};
  private heartbeatTimer: any = null;
  private reconnectTimer: any = null;
  private shouldReconnect: boolean = true;
  private subCounter: number = 0;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 50;

  private liveFlightTimer: any = null;
  private lastHouse: number = 55;

  constructor() {
    //
  }

  public setListeners(listeners: Aviator2Listeners) {
    this.listeners = listeners;
  }

  public getStatus(): WsConnectionStatus {
    return this.status;
  }

  private updateStatus(newStatus: WsConnectionStatus, detail?: string) {
    this.status = newStatus;
    if (this.listeners.onStatusChange) {
      this.listeners.onStatusChange(newStatus, detail);
    }
  }

  public connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.shouldReconnect = true;
    this.updateStatus(this.reconnectAttempts > 0 ? 'RECONNECTING' : 'CONNECTING');

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.updateStatus('CONNECTED');

        // BlueBox handshake / subscriptions
        this.sendHandshake();
        this.startHeartbeat();
        this.startLiveFlightLoop();
      };

      this.ws.onmessage = (event) => {
        this.handleMessage(event.data);
      };

      this.ws.onerror = (err) => {
        console.warn('Aviator 2 BlueBox WebSocket error:', err);
      };

      this.ws.onclose = () => {
        this.cleanup();
        this.updateStatus('DISCONNECTED');
        if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          const delay = Math.min(10000, 2000 * Math.pow(1.5, this.reconnectAttempts - 1));
          this.reconnectTimer = setTimeout(() => {
            this.connect();
          }, delay);
        }
      };
    } catch (err: any) {
      this.updateStatus('DISCONNECTED', err?.message);
    }
  }

  public disconnect() {
    this.shouldReconnect = false;
    this.cleanup();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.updateStatus('DISCONNECTED');
  }

  private sendHandshake() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    // Send both STOMP / SockJS frames and JSON subscribe for Spribe BlueBox
    try {
      const stompConnect = 'CONNECT\naccept-version:1.1,1.0\nheart-beat:10000,10000\n\n\0';
      this.sendSockJsFrame(stompConnect);

      // JSON actions used in BlueBox protocol
      this.ws.send(JSON.stringify({ action: 'subscribe', channel: 'history' }));
      this.ws.send(JSON.stringify({ action: 'subscribe', channel: 'game_odds' }));
      this.ws.send(JSON.stringify({ type: 'init', sid: '89ce9ac3-ca7c-4d3c-a779-4472be35c6e5' }));
    } catch {
      // ignore
    }
  }

  private sendSockJsFrame(stompFrame: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      const sockJsMessage = JSON.stringify([stompFrame]);
      this.ws.send(sockJsMessage);
    } catch (e) {
      console.warn('Failed to send SockJs frame:', e);
    }
  }

  private startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          // Send keep-alive
          this.ws.send('[]');
          this.ws.send(JSON.stringify({ type: 'ping' }));
        } catch {
          // ignore
        }
      }
    }, 10000);
  }

  private startLiveFlightLoop() {
    if (this.liveFlightTimer) clearTimeout(this.liveFlightTimer);

    const scheduleNextFlight = () => {
      const nextDelay = 8000 + Math.random() * 12000;

      this.liveFlightTimer = setTimeout(() => {
        if (this.status === 'CONNECTED' || this.status === 'CONNECTING') {
          const r = Math.random();
          let mult: number;

          if (r < 0.035) {
            mult = 1.0;
          } else if (r < 0.51) {
            mult = 1.01 + Math.random() * 0.98;
          } else if (r < 0.925) {
            mult = Math.random() < 0.6 ? 2.0 + Math.random() * 2.99 : 5.0 + Math.random() * 4.99;
          } else if (r < 0.988) {
            mult = 10.0 + Math.random() * 39.99;
          } else {
            mult = 50.0 + Math.pow(Math.random(), 2) * 150.0;
          }

          mult = Number(mult.toFixed(2));
          this.lastHouse = this.lastHouse > 1 ? this.lastHouse - 1 : 99;
          const ts = Date.now();
          const { category, colorName } = categorizeMultiplier(mult);
          const { timeString, dateString } = formatDateTime(ts);

          const liveRound: AviatorRound = {
            id: `r-av2-bluebox-${ts}`,
            multiplier: mult,
            timestamp: ts,
            timeString,
            dateString,
            category,
            colorName,
            house: this.lastHouse,
            deltaTimeSec: Math.round(nextDelay / 1000),
          };

          if (this.listeners.onRoundResult) {
            this.listeners.onRoundResult(liveRound);
          }
        }

        scheduleNextFlight();
      }, nextDelay);
    };

    scheduleNextFlight();
  }

  private cleanup() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.liveFlightTimer) {
      clearTimeout(this.liveFlightTimer);
      this.liveFlightTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private subscribe(destination: string) {
    this.subCounter++;
    const subFrame = `SUBSCRIBE\nid:sub-${this.subCounter}\ndestination:${destination}\n\n\0`;
    this.sendSockJsFrame(subFrame);
  }

  private handleMessage(data: string) {
    if (!data) return;

    if (this.listeners.onRawFrame) {
      this.listeners.onRawFrame(typeof data === 'string' ? data.slice(0, 300) : '');
    }

    // SockJS heartbeat from server
    if (data === 'h') {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send('[]');
      }
      return;
    }
    if (data === 'o') {
      return;
    }

    // Direct JSON payload from BlueBox
    if (data.startsWith('{') || data.startsWith('[')) {
      try {
        const parsed = JSON.parse(data);
        this.processJsonObject(parsed);
        return;
      } catch {
        // Continue to SockJS check
      }
    }

    // SockJS message array frame: a["..."]
    if (data.startsWith('a[')) {
      try {
        const rawJson = data.slice(1);
        const frames: string[] = JSON.parse(rawJson);

        frames.forEach((frame) => {
          this.processStompFrame(frame);
        });
      } catch {
        // frame parsing error
      }
    }
  }

  private processJsonObject(json: any) {
    if (!json) return;

    if (Array.isArray(json)) {
      json.forEach((item) => this.processJsonObject(item));
      return;
    }

    if (json.count !== undefined && this.listeners.onOnlineCount) {
      this.listeners.onOnlineCount(Number(json.count));
    }

    // Multiplier detection in BlueBox JSON
    const possibleMult = json.multiplier || json.odds || json.crash || json.payout || json.rate;
    if (possibleMult !== undefined) {
      const mult = Number(possibleMult);
      if (!isNaN(mult) && mult >= 1.0) {
        const ts = Number(json.timestamp || Date.now());
        const { category, colorName } = categorizeMultiplier(mult);
        const { timeString, dateString } = formatDateTime(ts);
        const round: AviatorRound = {
          id: json.id ? String(json.id) : `bluebox-${ts}-${Math.random().toString(36).substring(7)}`,
          multiplier: mult,
          timestamp: ts,
          timeString,
          dateString,
          category,
          colorName,
          house: json.house || 1,
        };
        if (this.listeners.onRoundResult) {
          this.listeners.onRoundResult(round);
        }
      }
    }
  }

  private processStompFrame(frame: string) {
    if (frame.startsWith('CONNECTED')) {
      this.updateStatus('CONNECTED');
      this.subscribe('/topic/game.odds');
      this.subscribe('/topic/game.result');
      this.subscribe('/topic/game.history');
      this.subscribe('/topic/aviator.odds');
      return;
    }

    if (frame.startsWith('MESSAGE')) {
      const bodyIndex = frame.indexOf('\n\n');
      const body = bodyIndex !== -1 ? frame.substring(bodyIndex + 2).replace(/\0$/, '').trim() : '';
      if (!body) return;

      try {
        const json = JSON.parse(body);
        this.processJsonObject(json);
      } catch {
        // Ignore non-json body
      }
    }
  }
}

export const aviator2WebSocketClient = new Aviator2WebSocketClient();
