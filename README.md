# Radar Tech — loja/vitrine de afiliados

Site estático, sem login e sem banco. Identidade: direção B "Vitrine Clara"
(off-white `#FAF8F3` + teal `#00695C`).
Slogan: "Achado bom eu posto." (decisão Samuel 27/12: sem caixa de alerta nos cards;
informação factual de variação/conteúdo fica nas specs e em "o que acompanha", tom neutro).

## Estrutura

- `index.html` — home (destaque do dia, categorias, grade, curadoria/confiança, como funciona, FAQ, rodapé de afiliado)
- `styles.v6.css` / `app.v7.js` / `monitor.v1.js` — assets versionados (anti-cache). Mudou CSS/JS? Salve com o próximo número e atualize as referências no `index.html`/`404.html`.
- `produtos.json` — **fonte dos produtos e categorias** (a grade, os chips com contagem, a busca, a ordenação e o modal leem daqui)
- `img/` — fotos reais otimizadas (máx. 900px)
- `favicon.svg`, `404.html`, `netlify.toml` (headers de cache; publish = esta pasta)

## Como atualizar produtos (sem mexer no código)

1. Abra `produtos.json` e copie um bloco de `produtos`.
2. Troque: `id` (único, sem espaço), `nome`, `categorias` (ids de `categorias`; pode ter mais de uma),
   `beneficio`, `specsChave`, `specs` (inclui variação e o que não acompanha), `acompanha` (lista), `imagem` (arquivo em `img/`),
   `alt`, `link` (URL de afiliado), `ordem` (menor aparece antes), `busca` (palavras extras pra busca).
3. `destaque: true` marca o produto do destaque do dia — só um por vez.
   Atenção: o texto/foto do hero no `index.html` é estático; ao trocar o destaque, atualize também o hero.
4. Categoria nova: adicione em `categorias` (`id`, `nome`, `icone`) — o chip com contagem aparece sozinho.
5. Salve e publique de novo. Sem preço no site: o card manda conferir o preço atual na loja.

## Publicação (coordenador)

Netlify, publish directory = esta pasta, sem build command. Depois de publicar,
conferir no celular (cache) e trocar `og:image`/`canonical` no `index.html` para URL absoluta do domínio.

## Monitor de acessos e cliques (28/12/2026)

Pedido de Samuel: monitor simples, painel oculto. Conta acessos totais,
visitantes únicos e cliques nos botões "Ver na Shopee" (card, modal e hero),
por produto e por dia (últimos 14 dias no painel; guarda até 60 dias).

- `monitor.v1.js` — script leve no `index.html`: id aleatório no
  `localStorage` do visitante (`rt_vid`), enviado via `sendBeacon`; cliques
  por delegação em `a[data-produto]` (atributo posto no hero do `index.html`
  e nos cards/modal pelo `app.v7.js`). Se a função falhar, a loja segue normal.
- `netlify/functions/monitor.mjs` — POST registra visita/clique (payload
  validado e limitado); GET devolve os agregados **só com a chave certa**.
  Dados em Netlify Blobs (store `monitor-loja`, um blob JSON agregado).
  Privacidade: sem IP, sem dado pessoal, sem fingerprint — o id do visitante
  é armazenado só como hash SHA-256. Visitante único = navegador/dispositivo:
  limpar os dados do navegador, trocar de aparelho ou usar aba anônima conta
  como visitante novo. Em rajada simultânea um evento pode se perder
  (read-modify-write simples, ok pro tráfego da loja).
- `painel.html` — página **não linkada** em lugar nenhum, `noindex/nofollow`:
  https://radartechloja.netlify.app/painel.html — pede a chave e mostra
  acessos, únicos, cliques totais/por produto e últimos dias.

### Configurar a chave (obrigatório no deploy)

A chave **não fica no código**. No Netlify: Site configuration →
Environment variables → adicionar `PAINEL_KEY` com uma senha forte escolhida
por Samuel (escopo: Functions), e publicar de novo. Sem a variável, o painel
mostra "PAINEL_KEY não configurada"; com chave errada, a função responde 401.
A contagem (POST) funciona mesmo antes de configurar a chave.

## Categoria pelo produto + padrão de links (29/12/2026)

- **Sem chip/destaque "Temáticos"** (decisão de Samuel): a categoria é a
  do produto (fones, áudio, bateria, carregadores, cabos, acessórios,
  informática, casa). Produto de tema (Harry Potter, Dragon Ball, GTA)
  entra na categoria dele — garrafa/caneca/apoio de livros = Casa.
  A palavra "tematico" continua só nas palavras de busca do
  `produtos.json`, para quem procurar assim ainda achar.
- **Link direto de produto**: `https://radartechloja.netlify.app/?produto=<id>`
  abre o detalhe do produto (botão compartilhar já usa esse formato).
- **Padrão com origem** (para fila/bio/story onde a gente controla o
  link): `?produto=<id>&origem=<código>`, código curto sem dado pessoal
  (`[A-Za-z0-9-]{1,48}`), ex.: `origem=bio`, `origem=feed-2026-12-30`,
  `origem=story-2026-12-30`, `origem=compartilhado`. O monitor conta
  visita e clique por código (painel oculto, seção "campanhas").
  Link da bio sem produto: `https://radartechloja.netlify.app/?origem=bio`.
- Trocar o link da bio/fila no Instagram segue a rampa vigente — este
  padrão é o formato a usar quando for postar/trocar, sem rajada.
