import { useBirthdayView, type BirthdayRow } from '../hooks/useBirthdays';
import { AutoScroll } from './AutoScroll';

function Linha({ a }: { a: BirthdayRow }) {
  return (
    <div className={'aniv-item' + (a.hoje ? ' hoje' : a.passou ? ' passou' : '')}>
      <div className="aniv-dia">{String(a.dia).padStart(2, '0')}</div>
      <div>
        <div className="aniv-nome">{a.nome}{a.hoje ? ' 🎉' : ''}</div>
        {a.setor && <div className="aniv-setor">{a.setor}</div>}
      </div>
    </div>
  );
}

export function BirthdayList({ variante, escopo = 'mes' }: { variante: 'lateral' | 'palco'; escopo?: 'mes' | 'hoje' }) {
  const { itens } = useBirthdayView(escopo);
  if (!itens.length) {
    return <div className="vazio-aniv">{escopo === 'hoje' ? 'Nenhum aniversariante hoje.' : 'Nenhum aniversariante cadastrado.'}</div>;
  }
  const chave = (a: BirthdayRow) => `${a.mes}-${a.dia}-${a.nome}`;
  return variante === 'lateral' ? (
    <AutoScroll className="lista-aniv">{itens.map((a) => <Linha key={chave(a)} a={a} />)}</AutoScroll>
  ) : (
    <AutoScroll className="aniv-palco-lista" pxPorSeg={30}>
      <div className="aniv-grade">{itens.map((a) => <Linha key={chave(a)} a={a} />)}</div>
    </AutoScroll>
  );
}
