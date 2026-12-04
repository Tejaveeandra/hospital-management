import { useEffect, useState } from 'react';
import type { LiveChannel, LiveOpsEvent } from '../types/hospital';

export type TransportMode = 'CONNECTING' | 'WEBSOCKET' | 'SSE' | 'OFFLINE';

/**
 * Connects to Hospital Live Ops Hub via native WebSocket with automatic SSE fallback.
 */
export function useLiveOpsStream(channel: LiveChannel) {
  const [events, setEvents] = useState<LiveOpsEvent[]>([]);
  const [transport, setTransport] = useState<TransportMode>('CONNECTING');

  useEffect(() => {
    const token = localStorage.getItem('token') || localStorage.getItem('_raja_t') || '';
    if (!token) {
      setTransport('OFFLINE');
      return;
    }

    let closed = false;
    let ws: WebSocket | null = null;
    let es: EventSource | null = null;
    let heartbeat: ReturnType<typeof setInterval> | null = null;

    const pushEvent = (evt: LiveOpsEvent) => {
      setEvents((prev) => [evt, ...prev].slice(0, 60));
    };

    const startSseFallback = () => {
      if (closed) return;
      const sseUrl = `/api/notifications/live/stream/${channel}?token=${encodeURIComponent(token)}`;
      es = new EventSource(sseUrl);
      es.onopen = () => {
        if (!closed) setTransport('SSE');
      };
      es.addEventListener('snapshot', (e) => {
        try {
          const parsed = JSON.parse((e as MessageEvent).data);
          if (Array.isArray(parsed.events)) {
            setEvents(parsed.events);
          }
        } catch {
          // ignore
        }
      });
      es.onmessage = (e) => {
        try {
          pushEvent(JSON.parse(e.data));
        } catch {
          // ignore
        }
      };
      ['CRITICAL_LAB_PANIC', 'OPD_TOKEN_UPDATE', 'ER_TRIAGE_UPDATE', 'BED_STATUS_UPDATE', 'LIVE_UPDATE'].forEach(
        (name) => {
          es?.addEventListener(name, (e) => {
            try {
              pushEvent(JSON.parse((e as MessageEvent).data));
            } catch {
              // ignore
            }
          });
        }
      );
      es.onerror = () => {
        if (!closed) setTransport('OFFLINE');
      };
    };

    try {
      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProto}//${window.location.host}/api/notifications/ws/${channel}?token=${encodeURIComponent(token)}`;
      ws = new WebSocket(wsUrl);

      let opened = false;
      ws.onopen = () => {
        opened = true;
        if (!closed) setTransport('WEBSOCKET');
        heartbeat = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send('PING');
          }
        }, 25_000);
      };

      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data);
          if (data.type === 'PONG') return;
          if (data.type === 'SNAPSHOT' && Array.isArray(data.events)) {
            setEvents(data.events);
          } else {
            pushEvent(data);
          }
        } catch {
          // ignore malformed frame
        }
      };

      ws.onerror = () => {
        if (!opened && !closed) {
          ws?.close();
          startSseFallback();
        }
      };

      ws.onclose = () => {
        if (heartbeat) clearInterval(heartbeat);
        if (!opened && !closed) {
          startSseFallback();
        } else if (!closed) {
          setTransport('OFFLINE');
        }
      };
    } catch {
      startSseFallback();
    }

    return () => {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
      ws?.close();
      es?.close();
    };
  }, [channel]);

  return { events, transport };
}

