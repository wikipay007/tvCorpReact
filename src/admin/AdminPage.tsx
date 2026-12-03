import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { itemValido } from '../lib/playlist';
import type { PlaylistItem, WidgetProps } from '../types';
import { WIDGETS, WIDGET_KINDS } from '../widgets/registry';
import { createApi } from './api';
import { ItemCard, type Draft } from './ItemCard';
import '../styles/admin.css';

const novoId = () => Math.random().toString(36).slice(2, 10);
const comId = (i: PlaylistItem): Draft => ({ ...i, _id: novoId() });

function limparProps(p?: WidgetProps): WidgetProps {
  const out: WidgetProps = {};
  Object.entries(p ?? {}).forEach(([k, v]) => { if (v !== undefined && v !== '') out[k] = v; });
  return out;
}

/** Monta o JSON final (mesmo formato do playlist.json antigo), omitindo campos vazios. */
export function montarJSON(itens: Draft[]): PlaylistItem[] {
  return itens.map(({ _id, ...i }) => {
    const o: Record<string, unknown> = { tipo: i.tipo };
    if (i.tipo === 'widget') {
      o.widget = i.widget;
      const props = limparProps(i.props);
      if (Object.keys(props).length) o.props = props;
    } else {
      o.url = (i.url || '').trim();
      if (i.ajuste === 'cover') o.ajuste = 'cover';
    }
    if ((i.nome || '').trim()) o.nome = i.nome!.trim();
    if (i.duracao && i.duracao > 0) o.duracao = +i.duracao;
    if (i.transicao) o.transicao = i.transicao;
    if (i.telaCheia) o.telaCheia = true;
    if (i.dataInicio) o.dataInicio = i.dataInicio;
    if (i.dataFim) o.dataFim = i.dataFim;
    return o as unknown as PlaylistItem;
  });
}

export default function AdminPage() {
  const api = useMemo(() => createApi(), []);
  const [fase, setFase] = useState<'carregando' | 'login' | 'ok'>(api.precisaLogin ? 'carregando' : 'ok');
  const [itens, setItens] = useState<Draft[]>([]);
  const [sujo, setSujo] = useState(false);
  const [status, setStatus] = useState<{ msg: string; tipo: '' | 'ok' | 'erro' }>({ msg: '', tipo: '' });
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erroLogin, setErroLogin] = useState('');

  useEffect(() => {
    document.documentElement.classList.add('admin');
    document.title = 'Admin · TV Corporativa';
    return () => document.documentElement.classList.remove('admin');
  }, []);

  const msg = (m: string, tipo: '' | 'ok' | 'erro' = '') => setStatus({ msg: m, tipo });
  const alterar = useCallback((fn: (l: Draft[]) => Draft[]) => { setItens(fn); setSujo(true); msg('Alterações não salvas'); }, []);

  // login (somente modo Firebase)
  useEffect(() => {
    if (!api.observarLogin) return;
    let off: (() => void) | undefined;
    let vivo = true;
    api.observarLogin((logado) => vivo && setFase(logado ? 'ok' : 'login')).then((f) => { off = f; });
    return () => { vivo = false; off?.(); };
  }, [api]);

  // carrega a playlist assim que liberado
  useEffect(() => {
    if (fase !== 'ok') return;
    msg('Carregando…');
    api.carregar()
      .then((l) => { setItens(l.map(comId)); msg(''); })
      .catch((e) => { console.error(e); msg('Não foi possível carregar a playlist: ' + e.message, 'erro'); setItens([]); });
  }, [fase, api]);

  useEffect(() => {
    const aoSair = (e: BeforeUnloadEvent) => { if (sujo) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', aoSair);
    return () => window.removeEventListener('beforeunload', aoSair);
  }, [sujo]);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const aoSoltar = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    alterar((l) => arrayMove(l, l.findIndex((i) => i._id === active.id), l.findIndex((i) => i._id === over.id)));
  };

  const adicionar = (novo: PlaylistItem) => {
    alterar((l) => [...l, comId(novo)]);
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 50);
  };
  const adicionarWidget = (k: string) => {
    const kind = k as keyof typeof WIDGETS;
    adicionar({ tipo: 'widget', widget: kind, nome: WIDGETS[kind].label, props: { ...WIDGETS[kind].defaults } });
  };

  const copiar = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(montarJSON(itens), null, 2)); msg('JSON copiado', 'ok'); }
    catch { msg('Não foi possível copiar', 'erro'); }
  };

  const salvar = async () => {
    const semUrl = itens.findIndex((i) => i.tipo !== 'widget' && !(i.url || '').trim());
    if (semUrl !== -1) { msg(`Item #${semUrl + 1} está sem URL`, 'erro'); return; }
    msg('Salvando…');
    try {
      await api.salvar(montarJSON(itens));
      setSujo(false);
      msg('Salvo às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), 'ok');
    } catch (e) {
      console.error(e);
      msg('Erro ao salvar: ' + (e as Error).message, 'erro');
    }
  };

  const importar = (arq?: File) => {
    if (!arq) return;
    arq.text().then((texto) => {
      let lista: unknown;
      try { lista = JSON.parse(texto.replace(/^\uFEFF/, '')); } catch { msg('O arquivo não é um JSON válido', 'erro'); return; }
      if (!Array.isArray(lista)) { msg('O JSON precisa ser uma lista de itens', 'erro'); return; }
      const novos = lista.filter(itemValido).map(comId);
      const ignorados = lista.length - novos.length;
      if (!novos.length) { msg('Nenhum item válido no arquivo', 'erro'); return; }
      const substituir = itens.length > 0 && confirm(`Substituir a lista atual pelos ${novos.length} itens do arquivo?\n\nOK = substituir · Cancelar = adicionar ao final`);
      setItens((l) => (substituir || !l.length ? novos : [...l, ...novos]));
      setSujo(true);
      msg(`${novos.length} itens importados${ignorados ? ` (${ignorados} ignorados)` : ''} — lembre de salvar`);
    });
  };

  if (fase === 'carregando') return <div className="adm" />;

  if (fase === 'login') {
    return (
      <div className="adm adm-login">
        <h1 style={{ margin: '0 0 .4rem' }}>Admin · TV Corporativa</h1>
        <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.currentTarget.nextElementSibling as HTMLButtonElement | null)?.click(); }} />
        <button type="button" className="primario" onClick={() => api.entrar?.(email, senha).catch(() => setErroLogin('E-mail ou senha incorretos.'))}>Entrar</button>
        <div style={{ color: 'var(--erro)', fontSize: '.85rem' }}>{erroLogin}</div>
      </div>
    );
  }

  return (
    <div className="adm">
      <header className="adm-header">
        <h1>Programação da TV</h1>
        <span className={'adm-status ' + status.tipo}>{status.msg}</span>
        <a href="#/" target="_blank" rel="noreferrer" style={{ color: 'var(--acento)', fontSize: '.85rem' }}>Abrir TV ↗</a>
        <button type="button" onClick={() => adicionar({ tipo: 'image', nome: '', url: '' })}>+ Imagem</button>
        <button type="button" onClick={() => adicionar({ tipo: 'video', nome: '', url: '' })}>+ Vídeo</button>
        <select className="adm-add" value="" onChange={(e) => e.target.value && adicionarWidget(e.target.value)} title="Insere um widget na programação">
          <option value="">+ Widget…</option>
          {WIDGET_KINDS.map((k) => <option key={k} value={k}>{WIDGETS[k].icone} {WIDGETS[k].label} — {WIDGETS[k].descricao}</option>)}
        </select>
        <button type="button" title="Carrega um playlist.json do seu computador para editar" onClick={() => document.getElementById('arquivo-json')?.click()}>Importar JSON</button>
        <input id="arquivo-json" type="file" accept=".json,application/json" style={{ display: 'none' }}
          onChange={(e) => { importar(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" onClick={copiar} title="Copia o JSON para a área de transferência">Copiar JSON</button>
        <button type="button" className="primario" disabled={!sujo} onClick={salvar}>Salvar</button>
      </header>

      <main className="adm-main">
        {!itens.length ? (
          <div className="adm-vazio">Playlist vazia. Use “+ Imagem”, “+ Vídeo” ou “+ Widget…”.</div>
        ) : (
          <DndContext sensors={sensores} collisionDetection={closestCenter} onDragEnd={aoSoltar}>
            <SortableContext items={itens.map((i) => i._id)} strategy={verticalListSortingStrategy}>
              {itens.map((item, i) => (
                <ItemCard key={item._id} item={item} indice={i} total={itens.length}
                  onChange={(next) => alterar((l) => l.map((x) => (x._id === next._id ? next : x)))}
                  onRemove={() => alterar((l) => l.filter((x) => x._id !== item._id))}
                  onMove={(dir) => alterar((l) => arrayMove(l, i, i + dir))} />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </main>
    </div>
  );
}
