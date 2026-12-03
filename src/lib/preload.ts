import type { PlaylistItem } from '../types';

export interface Preloaded { duration?: number }

function withTimeout<T>(p: Promise<T>, ms: number, msg: string): Promise<T> {
  return new Promise<T>((res, rej) => {
    const t = setTimeout(() => rej(new Error(msg)), ms);
    p.then(
      (v) => { clearTimeout(t); res(v); },
      (e) => { clearTimeout(t); rej(e); },
    );
  });
}

/**
 * Carrega/decodifica a mídia ANTES de ela entrar na tela, para a transição nunca
 * mostrar um quadro vazio. Também aquece o cache do navegador.
 */
export function preloadItem(item: PlaylistItem, timeoutMs: number): Promise<Preloaded> {
  if (item.tipo === 'widget') return Promise.resolve({});

  if (item.tipo === 'image') {
    return withTimeout(
      new Promise<Preloaded>((res, rej) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => res({}));
        };
        img.onerror = () => rej(new Error('Falha ao carregar: ' + item.url));
        img.src = item.url;
      }),
      timeoutMs,
      'Tempo esgotado: ' + item.url,
    );
  }

  return withTimeout(
    new Promise<Preloaded>((res, rej) => {
      const v = document.createElement('video');
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.onloadeddata = () => {
        const d = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : undefined;
        v.onloadeddata = null;
        v.removeAttribute('src');
        v.load();
        res({ duration: d });
      };
      v.onerror = () => rej(new Error('Falha ao carregar: ' + item.url));
      v.src = item.url;
    }),
    timeoutMs,
    'Tempo esgotado: ' + item.url,
  );
}
