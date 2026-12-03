import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';
import { isInPeriod } from '../lib/dates';
import { itemValido } from '../lib/playlist';
import { preloadItem } from '../lib/preload';
import type { PlaylistItem } from '../types';
import { WIDGETS } from '../widgets/registry';

export interface Playing {
  key: number;
  item: PlaylistItem;
  index: number;
  single: boolean;
  durationMs: number | null; // null = sem barra de progresso (item único em loop, vídeo sem duração)
}

const RECHECK_MS = 30000;
const EMPTY_RETRY_MS = 5000;
const ERROR_RETRY_MS = 3000;

function pickNext(atual: number, validos: number[], dir: 1 | -1): number {
  if (dir === 1) return validos.find((i) => i > atual) ?? validos[0];
  for (let k = validos.length - 1; k >= 0; k--) if (validos[k] < atual) return validos[k];
  return validos[validos.length - 1];
}

/**
 * Motor da programação. Regras:
 *  - só entra no ar o que está dentro do período (dataInicio/dataFim) e disponível (widgets);
 *  - o próximo item é carregado ANTES da troca, com o atual ainda na tela (sem quadro vazio);
 *  - o item seguinte é pré-carregado enquanto o atual está no ar;
 *  - item único: fica em loop e a programação é reavaliada a cada 30 s.
 */
export function usePlayer({ playlist, active, isAvailable }: {
  playlist: PlaylistItem[];
  active: boolean;
  isAvailable?: (item: PlaylistItem) => boolean;
}) {
  const [playing, setPlaying] = useState<Playing | null>(null);

  const playlistRef = useRef(playlist);
  playlistRef.current = playlist;
  const availRef = useRef(isAvailable);
  availRef.current = isAvailable;

  const indexRef = useRef(-1);
  const keyRef = useRef(0);
  const genRef = useRef(0);
  const timerRef = useRef<number>();
  const currentRef = useRef<Playing | null>(null);

  const agendar = (ms: number, fn: () => void) => {
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(fn, ms);
  };

  const validos = useCallback(() => {
    const agora = new Date();
    const pl = playlistRef.current;
    const lista: number[] = [];
    pl.forEach((m, i) => {
      if (itemValido(m) && isInPeriod(m, agora) && (availRef.current ? availRef.current(m) : true)) lista.push(i);
    });
    return lista;
  }, []);

  const go = useCallback(async (dir: 1 | -1 = 1): Promise<void> => {
    window.clearTimeout(timerRef.current);
    const gen = ++genRef.current;
    const lista = validos();

    if (!lista.length) {
      currentRef.current = null;
      indexRef.current = -1;
      setPlaying(null);
      agendar(EMPTY_RETRY_MS, () => void go(dir));
      return;
    }

    const idx = pickNext(indexRef.current, lista, dir);
    if (lista.length === 1 && idx === indexRef.current && currentRef.current) {
      agendar(RECHECK_MS, () => void go(dir));
      return;
    }

    const item = playlistRef.current[idx];
    let pre;
    try {
      pre = await preloadItem(item, CONFIG.timeoutCarregamentoMs);
    } catch (err) {
      console.error(err);
      if (gen !== genRef.current) return;
      indexRef.current = idx;
      agendar(ERROR_RETRY_MS, () => void go(dir));
      return;
    }
    if (gen !== genRef.current) return;

    indexRef.current = idx;
    const single = lista.length === 1;
    let durationMs: number | null;
    let timerMs: number;

    if (single) {
      durationMs = null;
      timerMs = RECHECK_MS;
    } else if (item.duracao && item.duracao > 0) {
      durationMs = timerMs = item.duracao * 1000;
    } else if (item.tipo === 'video') {
      durationMs = pre.duration ? pre.duration * 1000 : null;
      timerMs = (pre.duration ?? 300) * 1000 + 15000; // rede de segurança; o normal é o evento "ended"
    } else if (item.tipo === 'widget') {
      durationMs = timerMs = (WIDGETS[item.widget]?.defaultDuracao ?? 15) * 1000;
    } else {
      durationMs = timerMs = CONFIG.duracaoPadraoImagemSeg * 1000;
    }

    const novo: Playing = { key: ++keyRef.current, item, index: idx, single, durationMs };
    currentRef.current = novo;
    setPlaying(novo);
    agendar(timerMs, () => void go(1));

    // aquece o próximo item enquanto este está no ar
    const prox = pickNext(idx, lista, 1);
    if (prox !== idx) preloadItem(playlistRef.current[prox], CONFIG.timeoutCarregamentoMs).catch(() => {});
  }, [validos]);

  /** Chamado pelo <video> quando termina (só avança se o vídeo não tem duração fixa). */
  const notifyEnded = useCallback((key: number) => {
    const cur = currentRef.current;
    if (!cur || cur.key !== key || cur.single) return;
    if (cur.item.tipo === 'video' && !(cur.item.duracao && cur.item.duracao > 0)) void go(1);
  }, [go]);

  useEffect(() => {
    if (!active) return;
    indexRef.current = -1;
    void go(1);
    return () => {
      genRef.current++;
      window.clearTimeout(timerRef.current);
    };
  }, [active, playlist, go]);

  return {
    playing,
    next: useCallback(() => void go(1), [go]),
    prev: useCallback(() => void go(-1), [go]),
    notifyEnded,
  };
}
