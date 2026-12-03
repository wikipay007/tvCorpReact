# TV Corporativa · React

Conversão da TV corporativa (`index.html` + `app.js` + `admin.html`) para React + TypeScript + Vite.
O formato do `playlist.json`, o endpoint de salvar (Lambda) e os CSVs de aniversariantes continuam compatíveis.

## Rodar
```bash
npm install
npm run dev        # desenvolvimento
npm run build      # gera a pasta dist/ (copie para o servidor da empresa)
```
- TV: `http://servidor/` (use `/#/?auto` para iniciar sozinha, sem o botão "Iniciar")
- Admin: `http://servidor/#/admin`  (antigo `admin.html`)

As rotas usam `#` de propósito: o app funciona em qualquer servidor estático, sem configurar redirecionamento.

## Bibliotecas e por quê
| Biblioteca | Uso |
|---|---|
| `framer-motion` | Transições fluidas (crossfade, deslizar, zoom) com aceleração de GPU |
| `@noriginmedia/norigin-spatial-navigation` | Navegação por D-pad do controle remoto (Fire TV) |
| `@dnd-kit/*` | Arrastar para reordenar a programação no admin |
| `papaparse` | Leitura robusta dos CSVs de aniversariantes |
| `date-fns` | Datas em português (relógio, clima, contagem) |
| `firebase` | Opcional (modo `firebase`); só é baixado ao abrir o admin |

## Como a transição fica fluida
- O próximo item é **carregado e decodificado antes** da troca, com o atual ainda na tela (nunca há quadro preto).
- O item seguinte é **pré-carregado** enquanto o atual está no ar (vídeos pesados começam a baixar antes).
- O novo item entra **por cima** do antigo (crossfade sem "mergulho" no escuro); o vídeo antigo segue tocando até o fim da transição.
- A barra lateral recolhe/expande com animação; barra de progresso fina mostra o tempo do item.
- Por item você escolhe a transição: `fade`, `slide` ou `zoom` (padrão `fade`). Duração global: `VITE_TRANSITION_MS`.

## Widgets na programação
No admin: **+ Widget…** insere um widget como qualquer item (arraste para ordenar, defina duração, período e transição).

| Widget | O que mostra | Observação |
|---|---|---|
| `relogio` | Hora e data em tela grande | |
| `clima` | Temperatura atual e próximos 3 dias | cidade/lat/long opcionais |
| `aniversariantes` | Lista em tela cheia | `escopo: "hoje"` pula o widget se ninguém fizer aniversário |
| `aviso` | Título + texto (temas padrão, alerta, comemoração) | |
| `contagem` | Dias/horas/min/seg até uma data | some sozinho depois da data |
| `embed` | Incorpora uma página | sites que bloqueiam iframe não funcionam |

Exemplo no `playlist.json`:
```json
{ "tipo": "widget", "widget": "aviso", "duracao": 15, "telaCheia": true,
  "props": { "titulo": "Plantão de dúvidas", "texto": "Quinta, 14h", "tema": "alerta" } }
```
Veja `public/playlist.exemplo.json`.

**Criar um widget novo:** (1) componente em `src/widgets/widgets.tsx`; (2) nome em `WidgetKind` (`src/types.ts`);
(3) registrar em `src/widgets/registry.tsx` com `fields` — o formulário do admin é gerado automaticamente.

## Campos de cada item
`tipo` (`image` | `video` | `widget`), `url`, `nome` (só admin), `duracao` (seg), `ajuste` (`contain` | `cover`),
`dataInicio` / `dataFim` (`DD/MM/AAAA HH:MM:SS`), `transicao`, `telaCheia` (esconde a barra lateral enquanto o item está no ar),
`widget` + `props` (somente widgets).

## Controle remoto / teclado
- `→` ou ⏩ próximo · `←` ou ⏪ anterior
- `↓` ou Menu: abre os controles na tela (setas navegam, OK aciona); Voltar/Esc fecha
- `U`: envia CSV de aniversariantes (fica salvo no navegador como reserva)

## Configuração (`.env`, opcional)
Copie `.env.example` para `.env`. Sem `.env` valem os mesmos endereços da versão HTML. Cidade/coordenadas do clima ficam em `src/config.ts`.
Os CSVs em `public/data/` são somados; o mês exibido é o atual (ou o mais próximo com dados).

## Pontos de atenção
- Testado em Chromium (type-check, build e simulação da programação). **Ainda não foi testado no Fire TV.**
  Se o navegador do aparelho for antigo, adicione `@vitejs/plugin-legacy` ao `vite.config.ts`.
- Vídeos de ~100 MB: o app só pré-carrega o início do próximo vídeo. Para eventos pesados, o ideal é gerar uma versão
  comprimida (720p/1080p, H.264) para a TV.
- Modo `firebase`: a TV lê `config/playlist` do Firestore sem login, então a regra de leitura desse documento precisa ser pública.
# tvCorp
# tvCorpReact
