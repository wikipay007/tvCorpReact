import { CONFIG } from '../config';
import { getFirebase } from '../lib/firebase';
import { fetchPlaylist } from '../lib/playlist';
import type { PlaylistItem } from '../types';

export interface AdminApi {
  precisaLogin: boolean;
  observarLogin?: (cb: (logado: boolean) => void) => Promise<() => void>;
  entrar?: (email: string, senha: string) => Promise<void>;
  carregar(): Promise<PlaylistItem[]>;
  salvar(itens: PlaylistItem[]): Promise<void>;
}

const apiFirebase: AdminApi = {
  precisaLogin: true,
  async observarLogin(cb) {
    const { auth, fn } = await getFirebase();
    return fn.onAuth(auth, (u) => cb(!!u));
  },
  async entrar(email, senha) {
    const { auth, fn } = await getFirebase();
    await fn.signIn(auth, email, senha);
  },
  carregar: () => fetchPlaylist(true),
  async salvar(itens) {
    const { db, fn } = await getFirebase();
    // JSON roundtrip remove valores `undefined`, que o Firestore não aceita
    await fn.setDoc(fn.doc(db, 'config', 'playlist'), { itens: JSON.parse(JSON.stringify(itens)) });
  },
};

const apiAws: AdminApi = {
  precisaLogin: false,
  carregar: () => fetchPlaylist(true),
  async salvar(itens) {
    const senha = sessionStorage.getItem('adm-senha') || prompt('Senha do painel:');
    if (!senha) throw new Error('Senha não informada');
    const r = await fetch(CONFIG.lambdaUrl, {
      method: 'POST',
      headers: { Authorization: senha, 'Content-Type': 'application/json' },
      body: JSON.stringify(itens, null, 2),
    });
    if (r.status === 401) { sessionStorage.removeItem('adm-senha'); throw new Error('Senha incorreta'); }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    sessionStorage.setItem('adm-senha', senha);
  },
};

export const createApi = (): AdminApi => (CONFIG.adminModo === 'firebase' ? apiFirebase : apiAws);
