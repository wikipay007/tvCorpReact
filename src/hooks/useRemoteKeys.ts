import { useEffect, useRef } from 'react';
import { pause, resume, setFocus } from '@noriginmedia/norigin-spatial-navigation';

const NEXT = new Set(['ArrowRight', 'MediaTrackNext', 'MediaFastForward']);
const PREV = new Set(['ArrowLeft', 'MediaTrackPrevious', 'MediaRewind']);
const OPEN = new Set(['ArrowDown', 'ContextMenu', 'Menu']);
const CLOSE = new Set(['Escape', 'Backspace', 'GoBack', 'ArrowUp']);

/**
 * Controle remoto (Fire TV) e teclado:
 *  → / ⏩  próximo      ← / ⏪  anterior
 *  ↓ / Menu abre os controles na tela (aí as setas navegam entre os botões e OK/Enter aciona)
 *  Voltar / Esc fecha os controles          U  envia CSV de aniversariantes
 */
export function useRemoteKeys({ ativo, controlesAbertos, onNext, onPrev, onUpload, setControles }: {
  ativo: boolean;
  controlesAbertos: boolean;
  onNext: () => void;
  onPrev: () => void;
  onUpload: () => void;
  setControles: (aberto: boolean) => void;
}) {
  const idle = useRef<number>();

  // navegação espacial só fica ligada com os controles abertos (evita conflito com →/← da programação)
  useEffect(() => {
    if (!ativo) return;
    if (controlesAbertos) {
      resume();
      setFocus('CTL-EXPANDIR');
      window.clearTimeout(idle.current);
      idle.current = window.setTimeout(() => setControles(false), 8000);
    } else {
      pause();
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    return () => window.clearTimeout(idle.current);
  }, [ativo, controlesAbertos, setControles]);

  useEffect(() => {
    if (!ativo) return;
    const onKey = (e: KeyboardEvent) => {
      if (controlesAbertos) {
        window.clearTimeout(idle.current);
        idle.current = window.setTimeout(() => setControles(false), 8000);
        if (CLOSE.has(e.key) || e.keyCode === 4) { e.preventDefault(); setControles(false); }
        return;
      }
      if (NEXT.has(e.key) || e.keyCode === 417) onNext();
      else if (PREV.has(e.key) || e.keyCode === 412) onPrev();
      else if (OPEN.has(e.key)) { e.preventDefault(); setControles(true); }
      else if (e.key === 'u' || e.key === 'U') onUpload();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ativo, controlesAbertos, onNext, onPrev, onUpload, setControles]);
}
