import { useEffect, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { CONFIG } from '../config';
import type { Playing } from '../hooks/usePlayer';
import type { Transicao } from '../types';
import { WIDGETS } from '../widgets/registry';

/**
 * Crossfade real: o item novo entra POR CIMA do antigo, que continua visível até o fim da
 * transição (sem "mergulho" no fundo escuro). O `exit` usa .99 só para o framer-motion
 * manter o elemento antigo montado durante toda a duração.
 */
const VARIANTES: Record<Transicao, Variants> = {
  fade: { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0.99 } },
  slide: { enter: { opacity: 0, x: '6%' }, center: { opacity: 1, x: '0%' }, exit: { opacity: 0, x: '-6%' } },
  zoom: { enter: { opacity: 0, scale: 1.08 }, center: { opacity: 1, scale: 1 }, exit: { opacity: 0.99, scale: 0.97 } },
};

function Video({ src, loop, fit, onEnded }: { src: string; loop: boolean; fit: 'contain' | 'cover'; onEnded: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.play().catch((err: unknown) => {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.warn('Não foi possível reproduzir o vídeo:', err);
    });
    return () => { v.pause(); v.removeAttribute('src'); v.load(); }; // libera memória após a saída
  }, []);
  return (
    <video ref={ref} className="midia" src={src} style={{ objectFit: fit }}
      muted playsInline autoPlay preload="auto" loop={loop} onEnded={onEnded} />
  );
}

function Conteudo({ playing, onEnded }: { playing: Playing; onEnded: (key: number) => void }) {
  const { item } = playing;
  if (item.tipo === 'widget') {
    const def = WIDGETS[item.widget];
    if (!def) return null;
    const Widget = def.Component;
    return <div className="camada-widget"><Widget props={item.props ?? {}} /></div>;
  }
  const fit = item.ajuste === 'cover' ? 'cover' : 'contain';
  if (item.tipo === 'image') return <img className="midia" src={item.url} alt="" decoding="async" style={{ objectFit: fit }} />;
  return <Video src={item.url} loop={playing.single} fit={fit} onEnded={() => onEnded(playing.key)} />;
}

export function Stage({ playing, onEnded, children }: {
  playing: Playing | null; onEnded: (key: number) => void; children?: ReactNode;
}) {
  const reduzir = useReducedMotion();
  const transicao = reduzir ? 'fade' : playing?.item.transicao ?? 'fade';
  const dur = (reduzir ? 200 : CONFIG.transicaoMs) / 1000;

  return (
    <div className="palco painel">
      <AnimatePresence initial>
        {playing && (
          <motion.div
            key={playing.key}
            className="camada"
            variants={VARIANTES[transicao]}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: dur, ease: [0.4, 0, 0.2, 1] }}
          >
            <Conteudo playing={playing} onEnded={onEnded} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!playing && (
          <motion.div className="vazio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur }}>
            <h1>TV Corporativa</h1>
            <p>Nenhuma playlist ativa no momento.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {CONFIG.mostrarProgresso && playing && playing.durationMs ? (
        <motion.div
          key={'p' + playing.key}
          className="progresso"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: playing.durationMs / 1000, ease: 'linear' }}
        />
      ) : null}

      {children}
    </div>
  );
}
