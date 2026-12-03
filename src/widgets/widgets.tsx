import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CONFIG } from '../config';
import { useBirthdayView } from '../hooks/useBirthdays';
import { useNow } from '../hooks/useNow';
import { useWeather } from '../hooks/useWeather';
import { descreverClima } from '../lib/weather';
import type { WidgetProps } from '../types';
import { BirthdayList } from './BirthdayList';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const formatarData = (d: Date) => cap(format(d, "EEEE, d 'de' MMMM", { locale: ptBR }));
const txt = (v: unknown, padrao = '') => (v === undefined || v === null || v === '' ? padrao : String(v));

export function RelogioWidget({ props }: { props: WidgetProps }) {
  const agora = useNow(1000);
  return (
    <div className="w-centro">
      {props.titulo ? <div className="w-rotulo">{txt(props.titulo)}</div> : null}
      <div className="w-relogio">{format(agora, 'HH:mm')}</div>
      <div className="w-sub">{formatarData(agora)}</div>
    </div>
  );
}

export function ClimaWidget({ props }: { props: WidgetProps }) {
  const lat = props.latitude ? Number(props.latitude) : CONFIG.latitude;
  const lon = props.longitude ? Number(props.longitude) : CONFIG.longitude;
  const clima = useWeather(lat, lon);
  const cidade = txt(props.cidade, CONFIG.cidade);
  if (!clima) return <div className="w-centro"><div className="w-sub">Carregando clima…</div></div>;
  const atual = descreverClima(clima.codigo);
  return (
    <div className="w-centro">
      <div className="w-rotulo">Clima · {cidade}</div>
      <div className="w-clima-topo">
        <span className="w-clima-icone">{atual.icone}</span>
        <span className="w-clima-temp">{clima.temp}°</span>
      </div>
      <div className="w-sub">{atual.texto} · Máx {clima.max}° · Mín {clima.min}° · Vento {clima.vento} km/h</div>
      <div className="w-clima-dias">
        {clima.proximos.map((d) => {
          const info = descreverClima(d.codigo);
          const dia = new Date(d.data + 'T12:00:00');
          return (
            <div key={d.data} className="w-clima-dia">
              <div className="w-clima-dia-nome">{cap(format(dia, 'EEEE', { locale: ptBR }))}</div>
              <div className="w-clima-dia-icone">{info.icone}</div>
              <div>{d.max}° <span className="suave">/ {d.min}°</span></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AniversariantesWidget({ props }: { props: WidgetProps }) {
  const escopo = props.escopo === 'hoje' ? 'hoje' : 'mes';
  const { titulo } = useBirthdayView(escopo);
  return (
    <div className="w-aniv">
      <div className="w-aniv-titulo">🎂 {titulo}</div>
      <BirthdayList variante="palco" escopo={escopo} />
    </div>
  );
}

export function AvisoWidget({ props }: { props: WidgetProps }) {
  const tema = txt(props.tema, 'padrao');
  return (
    <div className={'w-centro w-aviso tema-' + tema}>
      {props.titulo ? <h1 className="w-aviso-titulo">{txt(props.titulo)}</h1> : null}
      {props.texto ? <p className="w-aviso-texto">{txt(props.texto)}</p> : null}
    </div>
  );
}

export function contagemDisponivel(props: WidgetProps, agora: Date) {
  const alvo = props.alvo ? new Date(String(props.alvo)) : null;
  return !!alvo && !Number.isNaN(alvo.getTime()) && alvo > agora;
}

export function ContagemWidget({ props }: { props: WidgetProps }) {
  const agora = useNow(1000);
  const alvo = props.alvo ? new Date(String(props.alvo)) : null;
  const dif = alvo ? Math.max(0, alvo.getTime() - agora.getTime()) : 0;
  const dias = Math.floor(dif / 86400000);
  const horas = Math.floor(dif / 3600000) % 24;
  const min = Math.floor(dif / 60000) % 60;
  const seg = Math.floor(dif / 1000) % 60;
  const bloco = (n: number, r: string) => (
    <div className="w-conta-bloco"><div className="w-conta-num">{String(n).padStart(2, '0')}</div><div className="w-conta-rot">{r}</div></div>
  );
  return (
    <div className="w-centro">
      <div className="w-rotulo">{txt(props.titulo, 'Contagem regressiva')}</div>
      <div className="w-conta">{bloco(dias, 'dias')}{bloco(horas, 'horas')}{bloco(min, 'min')}{bloco(seg, 'seg')}</div>
    </div>
  );
}

export function EmbedWidget({ props }: { props: WidgetProps }) {
  const url = txt(props.url);
  if (!url) return <div className="w-centro"><div className="w-sub">Informe uma URL.</div></div>;
  return <iframe className="w-embed" src={url} title="conteúdo incorporado" sandbox="allow-scripts allow-same-origin allow-forms" referrerPolicy="no-referrer" />;
}
