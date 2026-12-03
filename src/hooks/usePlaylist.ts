import { useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';
import { fetchPlaylist, PLAYLIST_PADRAO } from '../lib/playlist';
import type { PlaylistItem } from '../types';

/** Lê a playlist e a atualiza sozinha; só troca quando o conteúdo realmente mudou. */
export function usePlaylist() {
  const [playlist, setPlaylist] = useState<PlaylistItem[]>(PLAYLIST_PADRAO);
  const [pronta, setPronta] = useState(false);
  const assinatura = useRef(JSON.stringify(PLAYLIST_PADRAO));

  useEffect(() => {
    let vivo = true;
    const ler = async () => {
      try {
        if (CONFIG.adminModo === 'aws' && !CONFIG.playlistUrl) return;
        const nova = await fetchPlaylist();
        const s = JSON.stringify(nova);
        if (vivo && s !== assinatura.current) {
          assinatura.current = s;
          setPlaylist(nova);
        }
      } catch (err) {
        console.warn('Não foi possível atualizar a playlist, mantendo a atual:', err);
      } finally {
        if (vivo) setPronta(true);
      }
    };
    ler();
    const t = setInterval(ler, CONFIG.atualizarPlaylistMin * 60 * 1000);
    return () => { vivo = false; clearInterval(t); };
  }, []);

  return { playlist, pronta };
}
