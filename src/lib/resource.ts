import { useCallback, useSyncExternalStore } from 'react';

/**
 * Cache compartilhado com atualização periódica (polling).
 * Vários componentes podem usar a mesma chave: há uma única requisição por intervalo,
 * e o último valor continua disponível quando um widget entra no ar (sem "carregando").
 */
interface Entry<T> {
  data: T | undefined;
  listeners: Set<() => void>;
  timer?: number;
  fetcher: () => Promise<T>;
  intervalMs: number;
}
const entries = new Map<string, Entry<any>>();

function run<T>(e: Entry<T>) {
  e.fetcher()
    .then((d) => {
      e.data = d;
      e.listeners.forEach((l) => l());
    })
    .catch((err) => console.warn('Falha ao atualizar, mantendo o último valor:', err));
}

function getEntry<T>(key: string, fetcher: () => Promise<T>, intervalMs: number): Entry<T> {
  let e = entries.get(key) as Entry<T> | undefined;
  if (!e) {
    e = { data: undefined, listeners: new Set(), fetcher, intervalMs };
    entries.set(key, e);
  }
  e.fetcher = fetcher;
  return e;
}

export function usePolled<T>(key: string, fetcher: () => Promise<T>, intervalMs: number): T | undefined {
  const e = getEntry(key, fetcher, intervalMs);
  const subscribe = useCallback(
    (cb: () => void) => {
      e.listeners.add(cb);
      if (e.listeners.size === 1) {
        run(e);
        e.timer = window.setInterval(() => run(e), e.intervalMs);
      }
      return () => {
        e.listeners.delete(cb);
        if (!e.listeners.size) window.clearInterval(e.timer);
      };
    },
    [e],
  );
  return useSyncExternalStore(subscribe, () => e.data);
}

export function mutatePolled<T>(key: string, data: T) {
  const e = entries.get(key);
  if (!e) return;
  e.data = data;
  e.listeners.forEach((l) => l());
}
