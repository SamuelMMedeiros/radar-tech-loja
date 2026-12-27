/* Radar Tech — vitrine de afiliados. Dados em produtos.json (edite lá). */
(function () {
  'use strict';
  var grade = document.getElementById('grade');
  var chipsBox = document.getElementById('chips');
  var busca = document.getElementById('busca');
  var ordenar = document.getElementById('ordenar');
  var vazio = document.getElementById('vazio');
  var vazioTitulo = document.getElementById('vazio-titulo');
  var vazioTexto = document.getElementById('vazio-texto');
  var contagem = document.getElementById('contagem');
  var dialogo = document.getElementById('detalhe');
  var categorias = [], produtos = [], catAtual = 'todos', ultimoFoco = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function normalizar(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function nomeCat(id) {
    var c = categorias.filter(function (x) { return x.id === id; })[0];
    return c ? c.nome : id;
  }

  function montarChips() {
    var total = produtos.length;
    var html = '<button class="chip" data-cat="todos" aria-pressed="' + (catAtual === 'todos') + '">Todos <span class="qtd">' + total + '</span></button>';
    categorias.forEach(function (c) {
      var qtd = produtos.filter(function (p) { return p.categorias.indexOf(c.id) > -1; }).length;
      if (qtd === 0) return; /* categoria vazia não entra no menu */
      html += '<button class="chip" data-cat="' + esc(c.id) + '" aria-pressed="' + (catAtual === c.id) + '">' +
        '<span aria-hidden="true">' + esc(c.icone || '') + '</span> ' + esc(c.nome) + ' <span class="qtd">' + qtd + '</span></button>';
    });
    chipsBox.innerHTML = html;
    Array.prototype.forEach.call(chipsBox.querySelectorAll('.chip'), function (chip) {
      chip.addEventListener('click', function () {
        catAtual = chip.dataset.cat;
        montarChips();
        aplicar();
      });
    });
  }

  function precoHTML(p) {
    if (!p.precoRef) return '<p class="preco">Confere o preço atual na Shopee</p>';
    var valor = p.precoRef.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    var nota = p.precoNota ? ' · ' + esc(p.precoNota) : '';
    return '<p class="preco-ref">' + valor + '<small>preço de referência em ' + esc(p.precoData || '') + nota + ' · confere o preço atual na Shopee</small></p>';
  }

  function cardHTML(p) {
    var tags = p.categorias.map(nomeCat).join(' · ');
    var pos = p.imagemPosicao ? ' style="object-position:' + esc(p.imagemPosicao) + '"' : '';
    var selos = (p.selo ? '<span class="selo-presente">🎁 ' + esc(p.selo) + '</span>' : '') +
      (p.destaque ? '<span class="selo-destaque">★ Destaque do dia</span>' : '');
    return '<article class="card">' +
      '<div class="foto"><img src="' + esc(p.imagem) + '" alt="' + esc(p.alt || p.nome) + '" loading="lazy"' + pos + '>' +
      '<span class="tag">' + esc(tags) + '</span><span class="tag-publi">#publi</span>' + selos + '</div>' +
      '<div class="corpo">' +
      '<h3>' + esc(p.nome) + '</h3>' +
      (p.specsChave ? '<p class="specs">' + esc(p.specsChave) + '</p>' : '') +
      '<p class="beneficio">' + esc(p.beneficio) + '</p>' +
      '<p class="pegadinha"><span class="bang" aria-hidden="true">!</span><span><strong>Pegadinha:</strong> ' + esc(p.pegadinha) + '</span></p>' +
      '<div class="rodape-card">' + precoHTML(p) +
      '<div class="acoes-card" style="margin-top:12px">' +
      '<a class="btn" href="' + esc(p.link) + '" target="_blank" rel="sponsored noopener" aria-label="Ver ' + esc(p.nome) + ' na Shopee (abre em nova aba)">Ver na Shopee ↗</a>' +
      '<button type="button" class="btn detalhes" data-detalhe="' + esc(p.id) + '">Detalhes · o que acompanha</button>' +
      '</div>' +
      '<p class="comissao"><b>#publi</b> · ganho comissão pelo link, sem custo extra pra você</p>' +
      '</div></div></article>';
  }

  function aplicar() {
    var termo = normalizar(busca.value.trim());
    var lista = produtos.filter(function (p) {
      var okCat = catAtual === 'todos' || p.categorias.indexOf(catAtual) > -1;
      var texto = normalizar(p.nome + ' ' + (p.busca || '') + ' ' + p.beneficio + ' ' + p.pegadinha + ' ' + (p.acompanha || []).join(' ') + ' ' + (p.loja || '') + ' ' + p.categorias.map(nomeCat).join(' '));
      return okCat && (!termo || texto.indexOf(termo) > -1);
    });
    if (ordenar.value === 'preco') lista.sort(function (a, b) { return (a.precoRef || 1e9) - (b.precoRef || 1e9); });
    else if (ordenar.value === 'az') lista.sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
    else if (ordenar.value === 'za') lista.sort(function (a, b) { return b.nome.localeCompare(a.nome, 'pt-BR'); });
    else lista.sort(function (a, b) { return (a.ordem || 99) - (b.ordem || 99); });

    grade.innerHTML = lista.map(cardHTML).join('');
    Array.prototype.forEach.call(grade.querySelectorAll('[data-detalhe]'), function (btn) {
      btn.addEventListener('click', function () { abrirDetalhe(btn.dataset.detalhe, btn); });
    });

    if (lista.length === 0) {
      vazio.style.display = 'block';
      if (termo) {
        vazioTitulo.textContent = 'Nenhum achado pra “' + busca.value.trim() + '”';
        vazioTexto.textContent = 'Tenta outro termo — fone, bateria, carregador — ou limpa a busca pra ver tudo que está no radar.';
      } else {
        vazioTitulo.textContent = nomeCat(catAtual) + ' chegando no radar';
        vazioTexto.textContent = 'Estamos garimpando os primeiros achados dessa categoria. Enquanto isso, dá uma olhada nos que já estão no ar.';
      }
      contagem.textContent = 'Nenhum produto nesta seleção.';
    } else {
      vazio.style.display = 'none';
      contagem.textContent = lista.length + (lista.length === 1 ? ' achado no radar' : ' achados no radar') +
        (catAtual !== 'todos' ? ' em ' + nomeCat(catAtual) : '') +
        (termo ? ' pra “' + busca.value.trim() + '”' : '') + '.';
    }
  }

  function abrirDetalhe(id, origem) {
    var p = produtos.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    ultimoFoco = origem || document.activeElement;
    var img = document.getElementById('modal-img');
    img.src = p.imagem;
    img.alt = p.alt || p.nome;
    img.style.objectPosition = p.imagemPosicao || '50% 50%';
    document.getElementById('modal-cats').textContent = p.categorias.map(nomeCat).join(' · ');
    document.getElementById('modal-nome').textContent = p.nome;
    document.getElementById('modal-beneficio').textContent = p.beneficio;
    document.getElementById('modal-pegadinha').innerHTML = '<strong>Pegadinha avisada:</strong> ' + esc(p.pegadinha);
    document.getElementById('modal-acompanha').innerHTML =
      (p.acompanha || []).map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('');
    document.getElementById('modal-specs').innerHTML =
      (p.specs || []).map(function (s) { return '<tr><th scope="row">' + esc(s[0]) + '</th><td>' + esc(s[1]) + '</td></tr>'; }).join('');
    document.getElementById('modal-loja').textContent = p.loja ? 'Vendido por: ' + p.loja : '';
    document.getElementById('modal-preco').innerHTML = precoHTML(p);
    var link = document.getElementById('modal-link');
    link.href = p.link;
    link.setAttribute('aria-label', 'Ver ' + p.nome + ' na Shopee (abre em nova aba)');
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
    document.getElementById('modal-fechar').focus();
  }
  function fecharDetalhe() {
    if (dialogo.open) dialogo.close();
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }
  document.getElementById('modal-fechar').addEventListener('click', fecharDetalhe);
  dialogo.addEventListener('click', function (e) { if (e.target === dialogo) fecharDetalhe(); });

  busca.addEventListener('input', aplicar);
  ordenar.addEventListener('change', aplicar);

  fetch('produtos.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (dados) {
      categorias = dados.categorias || [];
      produtos = dados.produtos || [];
      montarChips();
      aplicar();
    })
    .catch(function () {
      grade.innerHTML = '<p class="carregando">O radar falhou ao carregar os achados. Atualiza a página pra tentar de novo.</p>';
      contagem.textContent = '';
    });
})();
