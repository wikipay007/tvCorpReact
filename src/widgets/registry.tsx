import type { ComponentType } from 'react';
import type { Birthday, WidgetKind, WidgetProps } from '../types';
import {
  AniversariantesWidget, AvisoWidget, ClimaWidget, ContagemWidget, EmbedWidget, RelogioWidget,
  contagemDisponivel,
} from './widgets';

export interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'datetime' | 'url' | 'number';
  options?: { value: string; label: string }[];
  placeholder?: string;
  wide?: boolean;
}
export interface WidgetCtx { aniversariantes: Birthday[]; agora: Date }

export interface WidgetDef {
  label: string;
  icone: string;
  descricao: string;
  defaultDuracao: number; // segundos
  defaults: WidgetProps;
  fields: FieldDef[];
  Component: ComponentType<{ props: WidgetProps }>;
  /** Se retornar false, o widget é pulado na programação (ex.: ninguém faz aniversário hoje). */
  disponivel?: (props: WidgetProps, ctx: WidgetCtx) => boolean;
}

/**
 * COMO CRIAR UM NOVO WIDGET
 * 1) Crie o componente em widgets.tsx (recebe { props }).
 * 2) Adicione o nome em WidgetKind (types.ts).
 * 3) Registre-o aqui — o admin gera o formulário automaticamente a partir de `fields`.
 */
export const WIDGETS: Record<WidgetKind, WidgetDef> = {
  relogio: {
    label: 'Relógio', icone: '🕒', descricao: 'Hora e data em tela grande',
    defaultDuracao: 10, defaults: {},
    fields: [{ key: 'titulo', label: 'Título (opcional)', type: 'text', wide: true }],
    Component: RelogioWidget,
  },
  clima: {
    label: 'Clima', icone: '⛅', descricao: 'Temperatura atual e próximos 3 dias',
    defaultDuracao: 15, defaults: {},
    fields: [
      { key: 'cidade', label: 'Cidade (rótulo)', type: 'text', placeholder: 'padrão do sistema' },
      { key: 'latitude', label: 'Latitude', type: 'number', placeholder: 'padrão' },
      { key: 'longitude', label: 'Longitude', type: 'number', placeholder: 'padrão' },
    ],
    Component: ClimaWidget,
  },
  aniversariantes: {
    label: 'Aniversariantes', icone: '🎂', descricao: 'Lista em tela cheia (mês ou só hoje)',
    defaultDuracao: 20, defaults: { escopo: 'mes' },
    fields: [{
      key: 'escopo', label: 'Mostrar', type: 'select',
      options: [{ value: 'mes', label: 'Mês inteiro' }, { value: 'hoje', label: 'Só hoje (pula se ninguém)' }],
    }],
    Component: AniversariantesWidget,
    disponivel: (props, ctx) =>
      props.escopo !== 'hoje' ||
      ctx.aniversariantes.some((a) => a.dia === ctx.agora.getDate() && a.mes === ctx.agora.getMonth() + 1),
  },
  aviso: {
    label: 'Aviso', icone: '📢', descricao: 'Título e texto destacados',
    defaultDuracao: 15, defaults: { tema: 'padrao' },
    fields: [
      { key: 'titulo', label: 'Título', type: 'text', wide: true },
      { key: 'texto', label: 'Texto', type: 'textarea', wide: true },
      {
        key: 'tema', label: 'Tema', type: 'select',
        options: [{ value: 'padrao', label: 'Padrão' }, { value: 'alerta', label: 'Alerta' }, { value: 'sucesso', label: 'Comemoração' }],
      },
    ],
    Component: AvisoWidget,
  },
  contagem: {
    label: 'Contagem regressiva', icone: '⏳', descricao: 'Dias, horas e minutos até uma data',
    defaultDuracao: 15, defaults: {},
    fields: [
      { key: 'titulo', label: 'Título', type: 'text', placeholder: 'Ex.: Faltam para o evento', wide: true },
      { key: 'alvo', label: 'Data e hora alvo', type: 'datetime' },
    ],
    Component: ContagemWidget,
    disponivel: (props, ctx) => contagemDisponivel(props, ctx.agora),
  },
  embed: {
    label: 'Página web', icone: '🌐', descricao: 'Incorpora uma página (dashboard, cardápio…)',
    defaultDuracao: 30, defaults: {},
    fields: [{ key: 'url', label: 'URL da página', type: 'url', placeholder: 'https://…', wide: true }],
    Component: EmbedWidget,
  },
};

export const WIDGET_KINDS = Object.keys(WIDGETS) as WidgetKind[];
