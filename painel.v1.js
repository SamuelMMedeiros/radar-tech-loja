(function () {
  'use strict';
  var form = document.getElementById('form');
  var msg = document.getElementById('msg');

  function linha(celulas) {
    var tr = document.createElement('tr');
    celulas.forEach(function (c, i) {
      var td = document.createElement('td');
      if (i > 0) td.className = 'n';
      td.textContent = c;
      tr.appendChild(td);
    });
    return tr;
  }

  async function carregar(chave) {
    msg.textContent = '';
    var nomes = {};
    try {
      var pj = await (await fetch('produtos.json')).json();
      (pj.produtos || []).forEach(function (p) { nomes[p.id] = p.nome; });
    } catch (e) { /* sem nomes, mostra o id */ }

    var r = await fetch('/.netlify/functions/monitor', { headers: { 'x-painel-key': chave } });
    var dados = await r.json().catch(function () { return {}; });
    if (!r.ok) {
      msg.textContent = dados.erro || ('Erro ' + r.status + ' ao ler o monitor.');
      document.getElementById('resultado').hidden = true;
      return;
    }
    sessionStorage.setItem('rt_painel_chave', chave);
    document.getElementById('acessos').textContent = dados.acessos;
    document.getElementById('unicos').textContent = dados.unicos;
    document.getElementById('cliques').textContent = dados.cliquesTotal;

    var pp = document.getElementById('por-produto');
    pp.innerHTML = '';
    var ids = Object.keys(dados.cliques || {}).sort(function (a, b) { return dados.cliques[b] - dados.cliques[a]; });
    if (!ids.length) pp.appendChild(linha(['Nenhum clique ainda', 0]));
    ids.forEach(function (id) { pp.appendChild(linha([nomes[id] || id, dados.cliques[id]])); });

    var o = dados.origens || {};
    document.getElementById('origens').textContent =
      'Cliques por lugar: destaque ' + (o.hero || 0) + ' · card ' + (o.card || 0) + ' · detalhe ' + (o.modal || 0);
    var pc = document.getElementById('por-campanha');
    pc.innerHTML = '';
    var camps = Object.keys(dados.campanhas || {}).sort(function (a, b) { return (dados.campanhas[b].cliques - dados.campanhas[a].cliques) || (dados.campanhas[b].visitas - dados.campanhas[a].visitas); });
    if (!camps.length) pc.appendChild(linha(['Nenhuma visita com ?origem= ainda', 0, 0]));
    camps.forEach(function (c) { pc.appendChild(linha([c, dados.campanhas[c].visitas || 0, dados.campanhas[c].cliques || 0])); });
    var pd = document.getElementById('por-dia');
    pd.innerHTML = '';
    (dados.dias || []).slice().reverse().forEach(function (d) {
      pd.appendChild(linha([d.dia.split('-').reverse().join('/'), d.acessos, d.unicos, d.cliques]));
    });
    document.getElementById('atualizado').textContent = dados.atualizadoEm
      ? 'Último evento: ' + new Date(dados.atualizadoEm).toLocaleString('pt-BR') : '';
    document.getElementById('resultado').hidden = false;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    carregar(document.getElementById('chave').value.trim())
      .catch(function () { msg.textContent = 'Não consegui falar com a função do monitor.'; });
  });

  var salva = sessionStorage.getItem('rt_painel_chave');
  if (salva) { document.getElementById('chave').value = salva; form.requestSubmit(); }
})();
