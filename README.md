# Radar Tech — loja/vitrine de afiliados

Site estático, sem login e sem banco. Identidade: direção B "Vitrine Clara"
(off-white `#FAF8F3` + teal `#00695C`, alerta âmbar `#FFE0B2`/`#5E3400`).

## Estrutura

- `index.html` — home (destaque do dia, categorias, grade, pegadinha avisada, como funciona, FAQ, rodapé de afiliado)
- `styles.v1.css` / `app.v1.js` — assets versionados (anti-cache). Mudou CSS/JS? Salve como `v3` e atualize as referências no `index.html`/`404.html`.
- `produtos.json` — **fonte dos produtos e categorias** (a grade, os chips com contagem, a busca, a ordenação e o modal leem daqui)
- `img/` — fotos reais otimizadas (máx. 900px)
- `favicon.svg`, `404.html`, `netlify.toml` (headers de cache; publish = esta pasta)

## Como atualizar produtos (sem mexer no código)

1. Abra `produtos.json` e copie um bloco de `produtos`.
2. Troque: `id` (único, sem espaço), `nome`, `categorias` (ids de `categorias`; pode ter mais de uma),
   `beneficio`, `pegadinha` (o porém, obrigatório), `acompanha` (lista), `imagem` (arquivo em `img/`),
   `alt`, `link` (URL de afiliado), `ordem` (menor aparece antes), `busca` (palavras extras pra busca).
3. `destaque: true` marca o produto do destaque do dia — só um por vez.
   Atenção: o texto/foto do hero no `index.html` é estático; ao trocar o destaque, atualize também o hero.
4. Categoria nova: adicione em `categorias` (`id`, `nome`, `icone`) — o chip com contagem aparece sozinho.
5. Salve e publique de novo. Sem preço no site: o card manda conferir o preço atual na loja.

## Publicação (coordenador)

Netlify, publish directory = esta pasta, sem build command. Depois de publicar,
conferir no celular (cache) e trocar `og:image`/`canonical` no `index.html` para URL absoluta do domínio.
