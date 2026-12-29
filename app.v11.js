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

  /* Compartilhar achado: link direto ?produto=<id> abre o detalhe. */
  function campanhaAtual() {
    var c = new URLSearchParams(location.search).get('origem') || '';
    return /^[A-Za-z0-9-]{1,48}$/.test(c) ? c : '';
  }
  function linkProduto(p) {
    var c = campanhaAtual();
    return location.origin + location.pathname + '?produto=' + encodeURIComponent(p.id) +
      (c ? '&origem=' + encodeURIComponent(c) : '&origem=compartilhado');
  }
  var toastTimer = null;
  function avisar(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('mostra');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('mostra'); }, 3200);
  }
  function copiarLink(url) {
    function feito() { avisar('Link copiado! Cola onde quiser mandar o achado.'); }
    function falhou() { avisar('Não consegui copiar — o link é ' + url); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(feito, falhou);
      return;
    }
    var ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy') ? feito() : falhou(); }
    catch (e) { falhou(); }
    document.body.removeChild(ta);
  }
  function compartilhar(p) {
    var url = linkProduto(p);
    var dados = {
      title: p.nome + ' — Radar Tech',
      text: 'Olha esse achado no Radar Tech: ' + p.nome,
      url: url
    };
    if (navigator.share) {
      navigator.share(dados).catch(function (e) {
        if (e && e.name === 'AbortError') return; /* pessoa desistiu, sem alarde */
        copiarLink(url);
      });
    } else {
      copiarLink(url);
    }
  }
  function ligarCompartilhar(raiz) {
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-compartilhar]'), function (btn) {
      if (btn.dataset.ligado) return;
      btn.dataset.ligado = '1';
      btn.addEventListener('click', function () {
        var p = produtos.filter(function (x) { return x.id === btn.dataset.compartilhar; })[0];
        if (p) compartilhar(p);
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
      '<p class="beneficio">' + esc(p.beneficio) + '</p>' +
      (p.specsChave ? '<p class="specs">' + esc(p.specsChave) + '</p>' : '') +
      (p.alerta ? '<p class="alerta-card"><b>Antes de pedir:</b> ' + esc(p.alerta) + '</p>' : '') +
      '<div class="rodape-card">' + precoHTML(p) +
      '<div class="acoes-card" style="margin-top:12px">' +
      '<a class="btn" data-produto="' + esc(p.id) + '" data-origem="card" href="' + esc(p.link) + '" target="_blank" rel="sponsored noopener" aria-label="Ver ' + esc(p.nome) + ' na Shopee (abre em nova aba)">Ver na Shopee ↗</a>' +
      '<button type="button" class="btn detalhes" data-detalhe="' + esc(p.id) + '" aria-label="Detalhes e o que acompanha">Detalhes</button>' +
      '<button type="button" class="btn compartilhar" data-compartilhar="' + esc(p.id) + '" aria-label="Compartilhar ' + esc(p.nome) + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg></button>' +
      '</div>' +
      '<p class="comissao"><b>#publi</b> · ganho comissão pelo link, sem custo extra pra você</p>' +
      '</div></div></article>';
  }

  function aplicar() {
    var termo = normalizar(busca.value.trim());
    var lista = produtos.filter(function (p) {
      var okCat = catAtual === 'todos' || p.categorias.indexOf(catAtual) > -1;
      var texto = normalizar(p.nome + ' ' + (p.busca || '') + ' ' + p.beneficio + ' ' + (p.specsChave || '') + ' ' + (p.acompanha || []).join(' ') + ' ' + (p.loja || '') + ' ' + p.categorias.map(nomeCat).join(' '));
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
    ligarCompartilhar(grade);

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
    var alerta = document.getElementById('modal-alerta');
    if (alerta) { alerta.textContent = p.alerta ? 'Antes de pedir: ' + p.alerta : ''; alerta.style.display = p.alerta ? '' : 'none'; }
    document.getElementById('modal-acompanha').innerHTML =
      (p.acompanha || []).map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('');
    document.getElementById('modal-specs').innerHTML =
      (p.specs || []).map(function (s) { return '<tr><th scope="row">' + esc(s[0]) + '</th><td>' + esc(s[1]) + '</td></tr>'; }).join('');
    document.getElementById('modal-loja').textContent = p.loja ? 'Vendido por: ' + p.loja : '';
    document.getElementById('modal-preco').innerHTML = precoHTML(p);
    var link = document.getElementById('modal-link');
    link.href = p.link;
    link.setAttribute('data-produto', p.id);
    link.setAttribute('data-origem', 'modal');
    link.setAttribute('aria-label', 'Ver ' + p.nome + ' na Shopee (abre em nova aba)');
    var btnComp = document.getElementById('modal-compartilhar');
    if (btnComp) {
      btnComp.setAttribute('data-compartilhar', p.id);
      btnComp.setAttribute('aria-label', 'Compartilhar ' + p.nome);
    }
    if (window.history && history.replaceState) {
      var c = campanhaAtual();
      history.replaceState(null, '', location.pathname + '?produto=' + encodeURIComponent(p.id) + (c ? '&origem=' + encodeURIComponent(c) : ''));
    }
    if (!dialogo.open && typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
    document.getElementById('modal-fechar').focus();
  }
  function fecharDetalhe() {
    if (dialogo.open) dialogo.close();
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }
  dialogo.addEventListener('close', function () {
    if (window.history && history.replaceState && /[?&]produto=/.test(location.search)) {
      var c = campanhaAtual();
      history.replaceState(null, '', location.pathname + (c ? '?origem=' + encodeURIComponent(c) : ''));
    }
  });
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
      ligarCompartilhar(document); /* hero + modal (cards já ligados na grade) */
      var direto = new URLSearchParams(location.search).get('produto');
      if (direto && produtos.some(function (p) { return p.id === direto; })) {
        abrirDetalhe(direto, null);
      }
    })
    .catch(function () {
      grade.innerHTML = '<p class="carregando">O radar falhou ao carregar os achados. Atualiza a página pra tentar de novo.</p>';
      contagem.textContent = '';
    });
})();

/* Hero: carrossel de destaques (autoplay 5s, pausa hover/foco/toque, swipe). */
(function () {
  'use strict';
  var caixa = document.getElementById('hero-carrossel');
  if (!caixa) return;
  var slides = Array.prototype.slice.call(caixa.querySelectorAll('.slide'));
  var indicadores = Array.prototype.slice.call(caixa.querySelectorAll('.indicador'));
  var status = document.getElementById('hero-status');
  if (slides.length < 2) return;
  var atual = 0, timer = null, pausado = false;
  var semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  function mostrar(n, manual) {
    atual = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) {
      var ativa = i === atual;
      s.classList.toggle('ativa', ativa);
      if (ativa) { s.removeAttribute('aria-hidden'); s.removeAttribute('inert'); }
      else { s.setAttribute('aria-hidden', 'true'); s.setAttribute('inert', ''); }
    });
    indicadores.forEach(function (b, i) {
      b.classList.toggle('ativo', i === atual);
      if (i === atual) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    if (manual && status) {
      status.textContent = slides[atual].getAttribute('aria-label') || '';
    }
  }
  function parar() { if (timer) { clearInterval(timer); timer = null; } }
  function tocar() {
    parar();
    if (pausado || semMovimento.matches || document.hidden) return;
    timer = setInterval(function () { mostrar(atual + 1, false); }, 5000);
  }
  function manual(n) { mostrar(n, true); tocar(); }

  document.getElementById('hero-anterior').addEventListener('click', function () { manual(atual - 1); });
  document.getElementById('hero-proximo').addEventListener('click', function () { manual(atual + 1); });
  indicadores.forEach(function (b) {
    b.addEventListener('click', function () { manual(parseInt(b.dataset.slide, 10)); });
  });
  caixa.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); manual(atual - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); manual(atual + 1); }
  });
  ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) {
    caixa.addEventListener(ev, function () { pausado = true; parar(); }, { passive: true });
  });
  ['mouseleave', 'focusout'].forEach(function (ev) {
    caixa.addEventListener(ev, function (e) {
      if (ev === 'focusout' && caixa.contains(e.relatedTarget)) return;
      pausado = false; tocar();
    });
  });
  document.addEventListener('visibilitychange', tocar);
  if (semMovimento.addEventListener) semMovimento.addEventListener('change', tocar);

  /* Swipe horizontal sem bloquear a rolagem vertical (touch-action:pan-y). */
  var inicioX = null, arrastou = false;
  caixa.addEventListener('pointerdown', function (e) { inicioX = e.clientX; arrastou = false; });
  caixa.addEventListener('pointerup', function (e) {
    if (inicioX === null) return;
    var dx = e.clientX - inicioX;
    inicioX = null;
    if (Math.abs(dx) > 40) { arrastou = true; manual(atual + (dx < 0 ? 1 : -1)); }
    pausado = false; tocar();
  });
  caixa.addEventListener('click', function (e) {
    if (arrastou) { e.preventDefault(); e.stopPropagation(); arrastou = false; }
  }, true);

  mostrar(0, false);
  tocar();
})();
