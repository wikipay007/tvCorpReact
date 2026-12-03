const env = import.meta.env;
const num = (v: unknown, d: number) =>
  v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : d;

export const CONFIG = {
  // Playlist
  playlistUrl:
    (env.VITE_PLAYLIST_URL as string) ||
    'https://dblpl.s3.us-east-1.amazonaws.com/TV-Corporativa/playlist.json',
  atualizarPlaylistMin: num(env.VITE_PLAYLIST_REFRESH_MIN, 5),
  transicaoMs: num(env.VITE_TRANSITION_MS, 1400),
  duracaoPadraoImagemSeg: 10,
  timeoutCarregamentoMs: 20000,
  mostrarProgresso: true,
  reiniciarPaginaAs: (env.VITE_RELOAD_AT as string) || null, // 'HH:MM'

  // Admin
  adminModo: ((env.VITE_ADMIN_MODE as string) === 'firebase' ? 'firebase' : 'aws') as
    | 'aws'
    | 'firebase',
  lambdaUrl:
    (env.VITE_LAMBDA_URL as string) ||
    'https://bqxcdejtlrxfjqro6t35erteaq0jhrgk.lambda-url.us-east-1.on.aws/',
  firebase: {
    apiKey: (env.VITE_FIREBASE_API_KEY as string) ?? '',
    authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string) ?? '',
    projectId: (env.VITE_FIREBASE_PROJECT_ID as string) ?? '',
    appId: (env.VITE_FIREBASE_APP_ID as string) ?? '',
  },

  // Clima (Open-Meteo)
  cidade: 'Vargem Grande Paulista',
  latitude: -23.5997,
  longitude: -47.0233,
  atualizarClimaMin: 15,

  // Aniversariantes (todos os CSVs são somados; o mês exibido é o atual)
  aniversariantesUrls: (
    (env.VITE_BIRTHDAYS_URLS as string) ||
    './data/aniversariantes_novembro_adp_ordenado.csv,./data/aniversariantes_dezembro_adp_ordenado.csv'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  atualizarAnivMin: 30,
};
