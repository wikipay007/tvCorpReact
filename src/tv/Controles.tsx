import type { ReactNode } from 'react';
import { FocusContext, useFocusable } from '@noriginmedia/norigin-spatial-navigation';

function Botao({ focusKey, titulo, onClick, children }: {
  focusKey: string; titulo: string; onClick: () => void; children: ReactNode;
}) {
  // O Enter/OK do controle aciona o clique nativo do <button> (o foco DOM é movido pela navegação).
  const { ref, focused } = useFocusable({ focusKey });
  return (
    <button ref={ref} type="button" className={'ctl-btn' + (focused ? ' focado' : '')}
      title={titulo} aria-label={titulo} onClick={onClick}>
      {children}
    </button>
  );
}

export function Controles({ aberto, expandido, onAnterior, onProximo, onExpandir }: {
  aberto: boolean; expandido: boolean;
  onAnterior: () => void; onProximo: () => void; onExpandir: () => void;
}) {
  const { ref, focusKey } = useFocusable({ focusKey: 'CONTROLES', isFocusBoundary: true, saveLastFocusedChild: true });
  return (
    <FocusContext.Provider value={focusKey}>
      <div ref={ref} className={'controles' + (aberto ? ' aberto' : '')}>
        <Botao focusKey="CTL-ANTERIOR" titulo="Item anterior" onClick={onAnterior}>◀◀</Botao>
        <Botao focusKey="CTL-EXPANDIR" titulo={expandido ? 'Restaurar barra lateral' : 'Expandir mídia'} onClick={onExpandir}>⛶</Botao>
        <Botao focusKey="CTL-PROXIMO" titulo="Próximo item" onClick={onProximo}>▶▶</Botao>
      </div>
    </FocusContext.Provider>
  );
}
