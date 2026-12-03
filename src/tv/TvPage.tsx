import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CONFIG } from '../config';
import { enviarCsvManual, useBirthdays } from '../hooks/useBirthdays';
import { usePlayer } from '../hooks/usePlayer';
import { usePlaylist } from '../hooks/usePlaylist';
import { useRemoteKeys } from '../hooks/useRemoteKeys';
import { useReinicioDiario, useWakeLock } from '../hooks/useWakeLock';
import type { PlaylistItem } from '../types';
import { WIDGETS } from '../widgets/registry';
import { Controles } from './Controles';
import { Sidebar } from './Sidebar';
import { Stage } from './Stage';
import '../styles/tv.css';

const jaIniciada = () => {
  try { return !!sessionStorage.getItem('tv-auto'); } catch { return false; }
};

export default function TvPage() {
  const [params] = useSearchParams();
  const auto = params.has('auto') || jaIniciada();

  const [iniciada, setIniciada] = useState(false);
  const [expandido, setExpandido] = useState(false);
  const [controles, setControles] = useState(false);
  const inputCsv = useRef<HTMLInputElement>(null);

  const { playlist, pronta } = usePlaylist();
  const aniversariantes = useBirthdays();
  const anivRef = useRef(aniversariantes);
  anivRef.current = aniversariantes;

  const disponivel = useCallback((item: PlaylistItem) => {
    if (item.tipo !== 'widget') return true;
    const def = WIDGETS[item.widget];
    return def?.disponivel ? def.disponivel(item.props ?? {}, { aniversariantes: anivRef.current, agora: new Date() }) : true;
  }, []);

  const { playing, next, prev, notifyEnded } = usePlayer({
    playlist, active: iniciada && pronta, isAvailable: disponivel,
  });

  const iniciar = useCallback(() => {
    const raiz = document.documentElement;
    if (raiz.requestFullscreen && !document.fullscreenElement) raiz.requestFullscreen().catch(() => {});
    setIniciada(true);
  }, []);

  useEffect(() => { if (auto && pronta && !iniciada) iniciar(); }, [auto, pronta, iniciada, iniciar]);

  useWakeLock(iniciada);
  useReinicioDiario(CONFIG.reiniciarPaginaAs);

  const abrirCsv = useCallback(() => inputCsv.current?.click(), []);
  useRemoteKeys({ ativo: iniciada, controlesAbertos: controles, onNext: next, onPrev: prev, onUpload: abrirCsv, setControles });

  // Tela cheia automática por item (campo "telaCheia") ou manual (botão ⛶)
  const cheia = expandido || !!playing?.item.telaCheia;

  // Mouse (uso em PC/admin): mostra os controles por alguns segundos
  useEffect(() => {
    if (!iniciada) return;
    let t: number;
    const aoMover = () => {
      document.body.classList.add('mouse-ativo');
      window.clearTimeout(t);
      t = window.setTimeout(() => document.body.classList.remove('mouse-ativo'), 3000);
    };
    window.addEventListener('mousemove', aoMover);
    return () => { window.removeEventListener('mousemove', aoMover); window.clearTimeout(t); document.body.classList.remove('mouse-ativo'); };
  }, [iniciada]);

  return (
    <>
      {!iniciada && (
        <div className="tela-inicial">
          <button type="button" autoFocus onClick={iniciar}>▶ Iniciar TV Corporativa</button>
        </div>
      )}

      <div className={'tv' + (iniciada ? ' on' : '') + (cheia ? ' expandido' : '')}>
        <Stage playing={playing} onEnded={notifyEnded}>
          <Controles aberto={controles} expandido={expandido} onAnterior={prev} onProximo={next} onExpandir={() => setExpandido((v) => !v)} />
        </Stage>
        <Sidebar escondida={cheia} onUpload={abrirCsv} />
      </div>

      <input
        ref={inputCsv}
        type="file"
        accept=".csv,.txt,text/csv"
        style={{ display: 'none' }}
        onChange={(e) => {
          const arq = e.target.files?.[0];
          e.target.value = '';
          if (arq) arq.arrayBuffer().then(enviarCsvManual);
        }}
      />
    </>
  );
}
