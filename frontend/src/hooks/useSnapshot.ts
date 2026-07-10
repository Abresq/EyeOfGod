import { useEffect, useRef, useState } from 'react';
import type { SnapshotPayload } from '../types';

const EMPTY: SnapshotPayload<never> = {
  updatedAt: null,
  count: 0,
  items: [],
  error: null,
};

/**
 * Sondea un endpoint del backend (que ya cachea la API externa) a intervalos
 * regulares. El frontend nunca llama directamente a OpenSky/AISHub.
 */
export function useSnapshot<T>(url: string, intervalMs = 15000): SnapshotPayload<T> {
  const [payload, setPayload] = useState<SnapshotPayload<T>>(EMPTY as SnapshotPayload<T>);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    async function fetchOnce() {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${url} respondio ${res.status}`);
        const json = (await res.json()) as SnapshotPayload<T>;
        if (!cancelled) setPayload(json);
      } catch (err) {
        if (!cancelled) {
          setPayload((prev) => ({
            ...prev,
            error: err instanceof Error ? err.message : 'error desconocido',
          }));
        }
      }
    }

    fetchOnce();
    timerRef.current = window.setInterval(fetchOnce, intervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(timerRef.current);
    };
  }, [url, intervalMs]);

  return payload;
}
