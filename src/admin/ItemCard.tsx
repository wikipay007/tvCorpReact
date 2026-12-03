import { CSS } from '@dnd-kit/utilities';
import { useSortable } from '@dnd-kit/sortable';
import type { ReactNode } from 'react';
import { brToLocal, localToBr, periodStatus } from '../lib/dates';
import type { PlaylistItem, Transicao, WidgetKind } from '../types';
import { WIDGETS, WIDGET_KINDS, type FieldDef } from '../widgets/registry';

export type Draft = PlaylistItem & { _id: string };

function Campo({ rotulo, larga, children }: { rotulo: string; larga?: boolean; children: ReactNode }) {
  return <label className={larga ? 'larga' : undefined}>{rotulo}{children}</label>;
}

function CampoWidget({ def, valor, onChange }: { def: FieldDef; valor: unknown; onChange: (v: string | number | undefined) => void }) {
  const v = valor === undefined || valor === null ? '' : String(valor);
  let controle: ReactNode;
  switch (def.type) {
    case 'textarea':
      controle = <textarea value={v} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} />;
      break;
    case 'select':
      controle = (
        <select value={v} onChange={(e) => onChange(e.target.value)}>
          {def.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case 'datetime':
      controle = <input type="datetime-local" value={v} onChange={(e) => onChange(e.target.value)} />;
      break;
    case 'number':
      controle = <input type="number" step="any" value={v} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />;
      break;
    default:
      controle = <input type={def.type === 'url' ? 'url' : 'text'} value={v} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} />;
  }
  return <Campo rotulo={def.label} larga={def.wide}>{controle}</Campo>;
}

export function ItemCard({ item, indice, total, onChange, onRemove, onMove }: {
  item: Draft; indice: number; total: number;
  onChange: (next: Draft) => void; onRemove: () => void; onMove: (dir: -1 | 1) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item._id });
  const estilo = { transform: CSS.Transform.toString(transform), transition };
  const status = periodStatus(item);
  const rotuloStatus = { sempre: 'Sempre', 'no-ar': 'No período', agendado: 'Agendado', expirado: 'Expirado' }[status];

  const def = item.tipo === 'widget' ? WIDGETS[item.widget] : undefined;

  const miniatura =
    item.tipo === 'image' && item.url ? <img src={item.url} alt="" />
    : item.tipo === 'video' ? '🎬 vídeo'
    : item.tipo === 'widget' ? <span>{def?.icone}<br />{def?.label}</span>
    : 'sem prévia';

  return (
    <div ref={setNodeRef} style={estilo} className={'adm-item' + (isDragging ? ' arrastando' : '')}>
      <div className="adm-alca" title="Arraste para reordenar" {...attributes} {...listeners}>⠿</div>
      <div className="adm-thumb">{miniatura}</div>

      <div className="adm-campos">
        <div className="adm-topo larga">
          <span className="adm-num">#{indice + 1}</span>
          <span className={'adm-badge ' + status}>{rotuloStatus}</span>
        </div>

        <Campo rotulo="Nome (só no admin)" larga>
          <input type="text" maxLength={120} value={item.nome ?? ''} placeholder={item.tipo === 'widget' ? 'Ex.: Aniversariantes do mês' : 'Ex.: Aviso Sala de Reunião'}
            onChange={(e) => onChange({ ...item, nome: e.target.value })} />
        </Campo>

        {item.tipo === 'widget' ? (
          <>
            <Campo rotulo="Widget">
              <select value={item.widget} onChange={(e) => {
                const k = e.target.value as WidgetKind;
                onChange({ ...item, widget: k, props: { ...WIDGETS[k].defaults } });
              }}>
                {WIDGET_KINDS.map((k) => <option key={k} value={k}>{WIDGETS[k].icone} {WIDGETS[k].label}</option>)}
              </select>
            </Campo>
            {def?.fields.map((f) => (
              <CampoWidget key={f.key} def={f} valor={item.props?.[f.key]}
                onChange={(v) => onChange({ ...item, props: { ...item.props, [f.key]: v } })} />
            ))}
          </>
        ) : (
          <>
            <Campo rotulo="Tipo">
              <select value={item.tipo} onChange={(e) => onChange({ ...item, tipo: e.target.value as 'image' | 'video' })}>
                <option value="image">Imagem</option>
                <option value="video">Vídeo</option>
              </select>
            </Campo>
            <Campo rotulo="Ajuste">
              <select value={item.ajuste === 'cover' ? 'cover' : 'contain'} onChange={(e) => onChange({ ...item, ajuste: e.target.value as 'contain' | 'cover' })}>
                <option value="contain">Sem cortes</option>
                <option value="cover">Preencher tela</option>
              </select>
            </Campo>
            <Campo rotulo="URL da mídia" larga>
              <input type="url" value={item.url} placeholder="https://..." onChange={(e) => onChange({ ...item, url: e.target.value })} />
            </Campo>
          </>
        )}

        <Campo rotulo="Duração (seg)">
          <input type="number" min={0} value={item.duracao ?? ''} placeholder={item.tipo === 'widget' ? String(def?.defaultDuracao ?? 15) : 'padrão'}
            onChange={(e) => onChange({ ...item, duracao: e.target.value ? Number(e.target.value) : undefined })} />
        </Campo>
        <Campo rotulo="Transição">
          <select value={item.transicao ?? ''} onChange={(e) => onChange({ ...item, transicao: (e.target.value || undefined) as Transicao | undefined })}>
            <option value="">Padrão (fade)</option>
            <option value="fade">Fade</option>
            <option value="slide">Deslizar</option>
            <option value="zoom">Zoom</option>
          </select>
        </Campo>
        <Campo rotulo="Layout">
          <select value={item.telaCheia ? '1' : ''} onChange={(e) => onChange({ ...item, telaCheia: e.target.value ? true : undefined })}>
            <option value="">Com barra lateral</option>
            <option value="1">Tela cheia</option>
          </select>
        </Campo>
        <Campo rotulo="Começa em">
          <input type="datetime-local" value={brToLocal(item.dataInicio)} onChange={(e) => onChange({ ...item, dataInicio: localToBr(e.target.value) })} />
        </Campo>
        <Campo rotulo="Termina em">
          <input type="datetime-local" value={brToLocal(item.dataFim)} onChange={(e) => onChange({ ...item, dataFim: localToBr(e.target.value) })} />
        </Campo>
      </div>

      <div className="adm-acoes">
        <button type="button" title="Subir" disabled={indice === 0} onClick={() => onMove(-1)}>↑</button>
        <button type="button" title="Descer" disabled={indice === total - 1} onClick={() => onMove(1)}>↓</button>
        <button type="button" title="Remover" onClick={() => { if (confirm('Remover este item?')) onRemove(); }}>🗑</button>
      </div>
    </div>
  );
}
