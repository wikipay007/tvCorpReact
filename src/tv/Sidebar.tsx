import { format } from 'date-fns';
import { CONFIG } from '../config';
import { useBirthdayView } from '../hooks/useBirthdays';
import { useNow } from '../hooks/useNow';
import { useWeather } from '../hooks/useWeather';
import { BirthdayList } from '../widgets/BirthdayList';
import { formatarData } from '../widgets/widgets';

export function Sidebar({ escondida, onUpload }: { escondida: boolean; onUpload: () => void }) {
  const agora = useNow(1000);
  const clima = useWeather();
  const { titulo } = useBirthdayView('mes');

  return (
    <aside className={'lateral' + (escondida ? ' escondida' : '')} aria-hidden={escondida}>
      <div className="painel bloco">
        <div className="relogio">{format(agora, 'HH:mm')}</div>
        <div className="data">{formatarData(agora)}</div>
      </div>

      <div className="painel bloco">
        <div className="rotulo"><span>Clima · {CONFIG.cidade}</span></div>
        <div className="clima-corpo">
          <div className="clima-temp">{clima ? clima.temp + '°' : '--°'}</div>
          <div className="clima-extra">
            Máx {clima ? clima.max + '°' : '--°'} · Mín {clima ? clima.min + '°' : '--°'}
            <br />
            Vento {clima ? clima.vento : '--'} km/h
          </div>
        </div>
      </div>

      <div className="painel bloco aniv">
        <div className="rotulo">
          <span><span>🎂</span> <span>{titulo}</span></span>
          <button type="button" className="btn-csv" onClick={onUpload} title="Enviar CSV de aniversariantes (tecla U)">⬆</button>
        </div>
        <BirthdayList variante="lateral" />
      </div>
    </aside>
  );
}
