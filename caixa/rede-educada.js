// =====================================================================
// Rede educada — o app nunca vira "aquele computador que pede demais".
// Todos os pedidos para fora passam por aqui (depois da ponte do APK, se houver), com um limite por
// servidor bem abaixo do que cada serviço público aceita:
//   - balde de pedidos por servidor (rajada + recarga por minuto);
//   - o mesmo GET dentro de poucos segundos usa a resposta guardada (e pedidos iguais ao mesmo tempo viram um);
//   - nas leituras da blockchain que não mudam (rede) ou mudam devagar (bloco atual, saldos), idem;
//   - servidor respondeu 429/503: recua (respeita Retry-After; senão 15 s, 30 s, 1 min… até 10 min).
// Sem o servidor, o app continua: usa a última resposta guardada ou trata como "sem rede" (já sabe lidar).
// Mesmo arquivo no BRLS (wallet/src/rede-educada.js), na Caixa Forte (caixa/rede-educada.js) e no brls-investir (src/rede-educada.js).
// Limites públicos de referência (dez/2026): ntfy recarrega 1 pedido a cada 5 s por IP (rajada 60);
// Nominatim 1 por segundo; servidor de rotas OSRM é só demonstração; RPCs gratuitos ~25 pedidos/s.
// No Tor muita gente sai pelo mesmo IP: por isso a folga é grande.
// =====================================================================
(function (g) {
  "use strict";
  if (g.__redeEducada || typeof g.fetch !== "function") return;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(g.location?.hostname || "");
  // Nos testes locais fica desligada, a não ser que o teste peça (?educada=1)
  if (local && !/[?&]educada=1\b/.test(g.location?.search || "")) return;

  const nativo = g.fetch.bind(g);
  const REGRAS = [
    { nome: "avisador", re: /(^|\.)ntfy\.sh$|(^|\.)ntfy\.4d2\.org$/, porMin: 8, rajada: 12, cacheGet: 15_000 },
    { nome: "busca", re: /(^|\.)nominatim\.openstreetmap\.org$/, porMin: 20, rajada: 2, espacoMs: 1_100, cacheGet: 3_600_000 },
    { nome: "rotas", re: /(^|\.)router\.project-osrm\.org$/, porMin: 6, rajada: 3, cacheGet: 3_600_000 },
    { nome: "mapa", re: /(^|\.)tile\.openstreetmap\.org$/, porMin: 240, rajada: 80 },
    { nome: "precos", re: /coingecko|llama\.fi|binance\.com|geckoterminal|awesomeapi|coinbase|kraken|cryptocompare/, porMin: 6, rajada: 4, cacheGet: 45_000 },
    { nome: "explorador", re: /(^|\.)blockscout\.com$/, porMin: 90, rajada: 30, cacheGet: 30_000 },
    { nome: "bancocentral", re: /(^|\.)olinda\.bcb\.gov\.br$/, porMin: 6, rajada: 3, cacheGet: 600_000 },
    { nome: "bitcoin", re: /mempool\.|blockstream\.info|blockchair|insight\.dash|bitcoin-austria/, porMin: 10, rajada: 6, cacheGet: 20_000 },
    { nome: "rpc", re: /./, porMin: 240, rajada: 60, rpc: true },
  ];
  // Leituras da blockchain que podem repetir a última resposta por um instante
  const CACHE_RPC = { eth_chainId: 3_600_000, net_version: 3_600_000, eth_blockNumber: 2_000, eth_gasPrice: 10_000, eth_getBalance: 1_500, eth_call: 1_500, eth_getCode: 600_000 };
  const ESPERA_MAX = 3_000;
  const servidores = new Map(); // host → { fichas, em, ate, falhas, regra, pedidos }
  const guardado = new Map(); // chave → { em, status, headers, corpo }
  const emVoo = new Map(); // chave → Promise<Response>

  const regraDe = (host) => REGRAS.find((r) => r.re.test(host));
  function estado(host) {
    let s = servidores.get(host);
    if (!s) {
      const regra = regraDe(host);
      servidores.set(host, (s = { regra, fichas: regra.rajada, em: Date.now(), ate: 0, falhas: 0, pedidos: [], ultimo: 0 }));
    }
    return s;
  }
  function recarregar(s) {
    const agora = Date.now();
    s.fichas = Math.min(s.regra.rajada, s.fichas + ((agora - s.em) / 60_000) * s.regra.porMin);
    s.em = agora;
  }
  const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
  async function vez(s) {
    for (;;) {
      const agora = Date.now();
      if (s.ate > agora) return false; // recuando
      recarregar(s);
      const espaco = s.regra.espacoMs ? s.ultimo + s.regra.espacoMs - agora : 0;
      if (s.fichas >= 1 && espaco <= 0) {
        s.fichas -= 1;
        s.ultimo = agora;
        s.pedidos.push(agora);
        if (s.pedidos.length > 600) s.pedidos.splice(0, 300);
        return true;
      }
      const falta = Math.max(espaco, ((1 - s.fichas) * 60_000) / s.regra.porMin);
      if (falta > ESPERA_MAX) return false;
      await dormir(Math.ceil(falta));
    }
  }
  const SEM = new Set(["content-encoding", "content-length", "transfer-encoding"]);
  const cabecalhos = (r) => [...r.headers].filter(([k]) => !SEM.has(k.toLowerCase()));
  const responder = (c, id) => {
    let corpo = c.corpo;
    if (id !== undefined && c.json) { try { const j = JSON.parse(corpo); j.id = id; corpo = JSON.stringify(j); } catch { /* mantém */ } }
    return new Response(corpo, { status: c.status, headers: c.headers });
  };
  function recuar(s, resp) {
    s.falhas = Math.min(s.falhas + 1, 6);
    const ra = Number(resp?.headers?.get?.("retry-after"));
    const ms = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 600_000) : Math.min(15_000 * 2 ** (s.falhas - 1), 600_000);
    s.ate = Date.now() + ms;
  }

  async function educado(input, init) {
    let url;
    try { url = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url, g.location?.href); } catch { return nativo(input, init); }
    if (!/^https?:$/.test(url.protocol) || url.origin === g.location?.origin || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)) return nativo(input, init);
    const s = estado(url.host);
    const metodo = String(init?.method || (typeof input === "object" && input.method) || "GET").toUpperCase();
    // Chave de cache: GET pelo endereço; leitura de blockchain pelo método e parâmetros
    let chave = null;
    let validade = 0;
    let idRpc;
    if (metodo === "GET" && s.regra.cacheGet) { chave = `G ${url.href}`; validade = s.regra.cacheGet; }
    else if (metodo === "POST" && s.regra.rpc && typeof init?.body === "string") {
      try {
        const b = JSON.parse(init.body);
        const bloco = b?.params?.[b.params.length - 1];
        if (!Array.isArray(b) && CACHE_RPC[b?.method] && (b.method !== "eth_call" && b.method !== "eth_getBalance" || bloco === "latest")) {
          chave = `R ${url.host} ${b.method} ${JSON.stringify(b.params || [])}`;
          validade = CACHE_RPC[b.method];
          idRpc = b.id;
        }
      } catch { /* não é JSON-RPC simples */ }
    }
    const c = chave && guardado.get(chave);
    if (c && Date.now() - c.em < validade) return responder(c, idRpc);
    if (chave && emVoo.has(chave)) return emVoo.get(chave).then((x) => responder(x, idRpc));
    const tarefa = (async () => {
      if (!(await vez(s))) {
        if (c) return c; // sem vez: a última resposta, mesmo velha
        throw new TypeError(`Rede educada: aguardando para não sobrecarregar ${url.host}`);
      }
      const resp = await nativo(input, init);
      if (resp.status === 429 || resp.status === 503) {
        recuar(s, resp);
        if (c) return c;
        return { em: Date.now(), status: resp.status, headers: cabecalhos(resp), corpo: await resp.text(), json: false, erro: true };
      }
      s.falhas = 0;
      if (!chave || !resp.ok) return { direto: resp };
      const corpo = await resp.text();
      const novo = { em: Date.now(), status: resp.status, headers: cabecalhos(resp), corpo, json: !!idRpc || idRpc === 0 };
      guardado.set(chave, novo);
      if (guardado.size > 400) guardado.delete(guardado.keys().next().value);
      return novo;
    })();
    if (chave) emVoo.set(chave, tarefa);
    try {
      const r = await tarefa;
      return r.direto || responder(r, idRpc);
    } finally {
      if (chave) emVoo.delete(chave);
    }
  }

  g.fetch = educado;
  g.__redeEducada = {
    /** Pedidos por servidor no último minuto (para os testes e para a tela de diagnóstico). */
    porMinuto() {
      const agora = Date.now();
      return Object.fromEntries([...servidores].map(([h, s]) => [h, s.pedidos.filter((t) => agora - t < 60_000).length]));
    },
    recuando: () => Object.fromEntries([...servidores].filter(([, s]) => s.ate > Date.now()).map(([h, s]) => [h, Math.round((s.ate - Date.now()) / 1000)])),
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
