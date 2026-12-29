// Monitor simples da loja Radar Tech: acessos, visitantes únicos e cliques
// nos botões "Ver na Shopee". Sem IP, sem dado pessoal, sem fingerprint:
// o navegador guarda um id aleatório e aqui ele só é armazenado como hash.
//
// POST  /.netlify/functions/monitor   {tipo:"visita"|"clique", vid, produto?, origem?}
// GET   /.netlify/functions/monitor   header x-painel-key: <PAINEL_KEY>  -> agregados
//
// Dados: Netlify Blobs, um único blob JSON agregado (tráfego baixo).
import { createHash, timingSafeEqual } from 'node:crypto';

const MAX_DIAS = 60;          // guarda no máximo 60 dias de série diária
const MAX_UNICOS = 50000;     // teto de hashes guardados (proteção de tamanho)
const MAX_PRODUTOS = 200;     // teto de ids de produto distintos
const RE_VID = /^[A-Za-z0-9-]{8,64}$/;
const RE_PRODUTO = /^[a-z0-9-]{1,64}$/;
const ORIGENS = new Set(['card', 'modal', 'hero']);
const RE_CAMPANHA = /^[A-Za-z0-9-]{1,48}$/; // código ?origem=RT-... (sem dado pessoal)
const MAX_CAMPANHAS = 200;

export function dadosVazios() {
  return { acessos: 0, unicos: [], cliquesTotal: 0, cliques: {}, origens: {}, campanhas: {}, dias: {}, atualizadoEm: null };
}

export function hashVisitante(vid) {
  return createHash('sha256').update('radar-tech-monitor:' + vid).digest('hex').slice(0, 32);
}

// Aplica um evento já validado sobre o agregado. Pura (testável sem Blobs).
export function aplicarEvento(dados, evento, hash, dia) {
  const d = dados && typeof dados === 'object' ? dados : dadosVazios();
  d.acessos = d.acessos || 0;
  d.unicos = Array.isArray(d.unicos) ? d.unicos : [];
  d.cliquesTotal = d.cliquesTotal || 0;
  d.cliques = d.cliques && typeof d.cliques === 'object' ? d.cliques : {};
  d.origens = d.origens && typeof d.origens === 'object' ? d.origens : {};
  d.campanhas = d.campanhas && typeof d.campanhas === 'object' ? d.campanhas : {};
  d.dias = d.dias && typeof d.dias === 'object' ? d.dias : {};

  const hoje = d.dias[dia] || (d.dias[dia] = { acessos: 0, unicos: [], cliques: 0 });

  if (evento.campanha && (Object.hasOwn(d.campanhas, evento.campanha) || Object.keys(d.campanhas).length < MAX_CAMPANHAS)) {
    const c = d.campanhas[evento.campanha] || (d.campanhas[evento.campanha] = { visitas: 0, cliques: 0 });
    if (evento.tipo === 'visita') c.visitas += 1; else c.cliques += 1;
  }

  if (evento.tipo === 'visita') {
    d.acessos += 1;
    hoje.acessos += 1;
    if (!d.unicos.includes(hash) && d.unicos.length < MAX_UNICOS) d.unicos.push(hash);
    if (!hoje.unicos.includes(hash) && hoje.unicos.length < MAX_UNICOS) hoje.unicos.push(hash);
  } else if (evento.tipo === 'clique') {
    d.cliquesTotal += 1;
    hoje.cliques += 1;
    if (Object.hasOwn(d.cliques, evento.produto) || Object.keys(d.cliques).length < MAX_PRODUTOS) {
      d.cliques[evento.produto] = (Object.hasOwn(d.cliques, evento.produto) ? d.cliques[evento.produto] : 0) + 1;
    }
    if (evento.origem) d.origens[evento.origem] = (d.origens[evento.origem] || 0) + 1;
  }

  // Poda da série diária (mantém os dias mais recentes).
  const dias = Object.keys(d.dias).sort();
  while (dias.length > MAX_DIAS) delete d.dias[dias.shift()];

  d.atualizadoEm = new Date().toISOString();
  return d;
}

// Resumo público para o painel (nunca expõe os hashes).
export function resumir(dados) {
  const d = dados && typeof dados === 'object' ? dados : dadosVazios();
  const dias = Object.keys(d.dias || {}).sort().slice(-14).map((dia) => ({
    dia,
    acessos: d.dias[dia].acessos || 0,
    unicos: (d.dias[dia].unicos || []).length,
    cliques: d.dias[dia].cliques || 0,
  }));
  return {
    acessos: d.acessos || 0,
    unicos: (d.unicos || []).length,
    cliquesTotal: d.cliquesTotal || 0,
    cliques: d.cliques || {},
    origens: d.origens || {},
    campanhas: d.campanhas || {},
    dias,
    atualizadoEm: d.atualizadoEm || null,
  };
}

function json(status, corpo) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function chaveOk(recebida, esperada) {
  if (!recebida || !esperada) return false;
  const a = Buffer.from(String(recebida));
  const b = Buffer.from(String(esperada));
  return a.length === b.length && timingSafeEqual(a, b);
}

// get() devolve null se o blob ainda não existe. Erro de leitura PROPAGA:
// tratar erro como "vazio" faria o próximo POST zerar todo o histórico.
async function lerDados(store) {
  return (await store.get('dados.json', { type: 'json' })) || dadosVazios();
}

export default async (req) => {
  const { getStore } = await import('@netlify/blobs');
  const store = getStore({ name: 'monitor-loja', consistency: 'strong' });

  if (req.method === 'GET') {
    const esperada = process.env.PAINEL_KEY;
    if (!esperada) {
      return json(503, { erro: 'PAINEL_KEY não configurada no Netlify. Configure a variável de ambiente PAINEL_KEY e publique de novo.' });
    }
    const recebida = req.headers.get('x-painel-key');
    if (!chaveOk(recebida, esperada)) return json(401, { erro: 'Chave incorreta.' });
    try { return json(200, resumir(await lerDados(store))); }
    catch { return json(500, { erro: 'Erro ao ler os dados do monitor.' }); }
  }

  if (req.method !== 'POST') return json(405, { erro: 'Método não permitido.' });

  const texto = await req.text();
  if (texto.length > 1024) return json(413, { erro: 'Payload grande demais.' });
  let corpo;
  try { corpo = JSON.parse(texto); } catch { return json(400, { erro: 'JSON inválido.' }); }

  const tipo = corpo && corpo.tipo;
  const vid = corpo && corpo.vid;
  if ((tipo !== 'visita' && tipo !== 'clique') || typeof vid !== 'string' || !RE_VID.test(vid)) {
    return json(400, { erro: 'Evento inválido.' });
  }
  const evento = { tipo };
  if (typeof corpo.campanha === 'string' && RE_CAMPANHA.test(corpo.campanha)) evento.campanha = corpo.campanha;
  if (tipo === 'clique') {
    if (typeof corpo.produto !== 'string' || !RE_PRODUTO.test(corpo.produto)) {
      return json(400, { erro: 'Produto inválido.' });
    }
    evento.produto = corpo.produto;
    if (ORIGENS.has(corpo.origem)) evento.origem = corpo.origem;
  }

  // Read-modify-write simples (consistência forte): adequado ao tráfego baixo.
  // Em rajada simultânea um evento pode se perder — aceitável para um monitor.
  // Se a leitura falhar, NÃO grava (não zera o histórico).
  const dia = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  let dados;
  try {
    dados = aplicarEvento(await lerDados(store), evento, hashVisitante(vid), dia);
    await store.setJSON('dados.json', dados);
  } catch {
    return json(500, { erro: 'Erro ao registrar evento.' });
  }
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
};
