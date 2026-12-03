import { CONFIG } from '../config';
import type { PlaylistItem } from '../types';
import { getFirebase } from './firebase';

export function itemValido(m: unknown): m is PlaylistItem {
  const i = m as Partial<PlaylistItem> | null;
  if (!i || typeof i !== 'object') return false;
  if (i.tipo === 'widget') return typeof (i as { widget?: unknown }).widget === 'string';
  return (i.tipo === 'image' || i.tipo === 'video') && typeof (i as { url?: unknown }).url === 'string';
}

export function normalizar(raw: unknown): PlaylistItem[] {
  if (!Array.isArray(raw)) throw new Error('A playlist precisa ser uma lista (array)');
  return raw.filter(itemValido).map((i) => ({ ...i }));
}

/** Lê a playlist da fonte configurada (JSON publicado ou Firestore). */
export async function fetchPlaylist(cacheBust = false): Promise<PlaylistItem[]> {
  if (CONFIG.adminModo === 'firebase') {
    const { db, fn } = await getFirebase();
    const snap = await fn.getDoc(fn.doc(db, 'config', 'playlist'));
    return snap.exists() ? normalizar(snap.data().itens ?? []) : [];
  }
  const url = CONFIG.playlistUrl + (cacheBust ? '?t=' + Date.now() : '');
  const resp = await fetch(url, { cache: 'no-store' });
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  return normalizar(await resp.json());
}

/** Usada só até a primeira leitura da playlist (ou se ela estiver inacessível). */
export const PLAYLIST_PADRAO: PlaylistItem[] = [
  {
    tipo: 'image',
    url: 'https://dblpl.s3.us-east-1.amazonaws.com/TV-Corporativa/Aviso+Sala+Reuni%C3%A3o.png',
  },
  {
    tipo: 'video',
    url: 'https://dblpl.s3.us-east-1.amazonaws.com/TV-Corporativa/RH+-+V%C3%ADdeo+.mp4',
  },
];
