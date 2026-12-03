export type Transicao = 'fade' | 'slide' | 'zoom';
export type Ajuste = 'contain' | 'cover';
export type WidgetKind = 'relogio' | 'clima' | 'aniversariantes' | 'aviso' | 'contagem' | 'embed';
export type WidgetProps = Record<string, string | number | boolean | undefined>;

export interface ItemBase {
  nome?: string;          // só aparece no admin
  duracao?: number;       // segundos
  dataInicio?: string;    // 'DD/MM/AAAA HH:MM:SS' (mesmo formato do playlist.json antigo)
  dataFim?: string;
  transicao?: Transicao;  // padrão: fade
  telaCheia?: boolean;    // esconde a barra lateral enquanto este item estiver no ar
}

export interface MediaItem extends ItemBase {
  tipo: 'image' | 'video';
  url: string;
  ajuste?: Ajuste;
}

export interface WidgetItem extends ItemBase {
  tipo: 'widget';
  widget: WidgetKind;
  props?: WidgetProps;
}

export type PlaylistItem = MediaItem | WidgetItem;

export interface Birthday {
  nome: string;
  setor: string;
  dia: number;
  mes: number;
}

export interface WeatherDay { data: string; max: number; min: number; codigo: number }
export interface WeatherData {
  temp: number;
  vento: number;
  codigo: number;
  max: number;
  min: number;
  proximos: WeatherDay[];
}
