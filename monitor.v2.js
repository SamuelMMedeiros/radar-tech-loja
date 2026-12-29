/* Monitor simples da loja: conta acesso e clique nos botões "Ver na Shopee".
   Id aleatório guardado no navegador do visitante (localStorage); o servidor
   só armazena o hash. Sem IP, sem dado pessoal. Nunca bloqueia a navegação:
   se a função falhar, a loja segue normal. */
(function () {
  'use strict';
  var ENDPOINT = '/.netlify/functions/monitor';

  function idVisitante() {
    try {
      var id = localStorage.getItem('rt_vid');
      if (!id) {
        id = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 14);
        localStorage.setItem('rt_vid', id);
      }
      return id;
    } catch (e) {
      return null; // navegador sem localStorage: não conta único, segue a vida
    }
  }

  function enviar(evento) {
    try {
      var vid = idVisitante();
      if (!vid) return;
      evento.vid = vid;
      var corpo = JSON.stringify(evento);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([corpo], { type: 'application/json' }));
      } else {
        fetch(ENDPOINT, { method: 'POST', body: corpo, keepalive: true,
          headers: { 'content-type': 'application/json' } }).catch(function () {});
      }
    } catch (e) { /* monitor nunca quebra a loja */ }
  }

  var campanha = (new URLSearchParams(location.search).get('origem') || '');
  if (!/^[A-Za-z0-9-]{1,48}$/.test(campanha)) campanha = '';

  var visita = { tipo: 'visita' };
  if (campanha) visita.campanha = campanha;
  enviar(visita);

  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[data-produto]') : null;
    if (!a) return;
    var ev = { tipo: 'clique', produto: a.getAttribute('data-produto'),
             origem: a.getAttribute('data-origem') || 'card' };
    if (campanha) ev.campanha = campanha;
    enviar(ev);
  }, true);
})();
