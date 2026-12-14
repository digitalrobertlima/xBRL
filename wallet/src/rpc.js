// =====================================================================
// BRLS — conexão com a Polygon por vários servidores públicos (troca sozinho se um recusar)
// =====================================================================
const E = globalThis.ethers;

// RPC que troca sozinho de servidor quando um nó público recusa (403, limite, "archive", fora do ar).
// Erros legítimos da própria transação (revert, saldo, nonce) não trocam de servidor: voltam para a tela.
const CHAVE_DESCANSO = "xbrl.rpc.descanso";
// Maior intervalo de blocos que cada servidor aceita em eth_getLogs (aprendido quando ele recusa; vale 24 h).
const CHAVE_LIMITE = "xbrl.rpc.limite";
const REDONDOS = [100_000, 50_000, 20_000, 10_000, 5_000, 3_000, 2_000, 1_000, 500, 100];
const intervalo = (p) => { try { return Number(BigInt(p.toBlock) - BigInt(p.fromBlock)) + 1; } catch { return 0; } };
const hex = (n) => "0x" + n.toString(16);
const ERRO_LEGITIMO = /revert|execution|insufficient funds|nonce|underpriced|already known|known transaction|intrinsic gas|gas required exceeds/i;
export class ProvedorRotativo extends E.JsonRpcApiProvider {
  constructor(urls, chainId) {
    // Rede SEM os plugins de fábrica do ethers: o da Polygon consulta o "posto de gás" da própria Polygon
    // (gasstation.polygon.technology), que responde 403 pelo Tor e travava a emissão. Sem plugin, o preço do
    // gás vem do próprio RPC (eth_gasPrice / eth_maxPriorityFeePerGas), que já passa pela rede educada.
    const base = E.Network.from(chainId);
    const net = new E.Network(base.name, base.chainId);
    // Pelo Tor (app Android da Caixa Forte) cada pedido demora mais: consulta com menos frequência e espera mais.
    const lenta = !!globalThis.BRLS_REDE_LENTA;
    super(net, { staticNetwork: net, batchMaxCount: 1, cacheTimeout: -1, polling: true, pollingInterval: urls[0].includes("127.0.0.1") ? 1000 : lenta ? 4000 : 2000 });
    this._espera = lenta ? 45_000 : 12_000;
    this._urls = urls;
    this._atual = 0;
    // chave → até quando não pedir a ele. Chave = url (servidor inteiro) ou url + "|logs" (só eth_getLogs).
    // Fica guardado no aparelho: abrir o app de novo não volta a bater em quem já recusou.
    this._descanso = new Map();
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_DESCANSO) || "{}");
      const agora = Date.now();
      for (const [k, ate] of Object.entries(salvo)) if (ate > agora) this._descanso.set(k, ate);
    } catch { /* sem armazenamento: só na memória */ }
    this._limite = new Map();
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_LIMITE) || "{}");
      const agora = Date.now();
      for (const [k, v] of Object.entries(salvo)) if (v?.ate > agora && v.max > 0) this._limite.set(k, v);
    } catch { /* ok */ }
  }

  _gravarLimite() {
    try { localStorage.setItem(CHAVE_LIMITE, JSON.stringify(Object.fromEntries(this._limite))); } catch { /* ok */ }
  }

  _gravarDescanso() {
    try {
      const agora = Date.now();
      const o = {};
      for (const [k, ate] of this._descanso) if (ate > agora + 60_000) o[k] = ate; // só os descansos longos
      localStorage.setItem(CHAVE_DESCANSO, JSON.stringify(o));
    } catch { /* ok */ }
  }

  _descansando(url, logs, agora) {
    return this._descanso.get(url) > agora || (logs && this._descanso.get(url + "|logs") > agora);
  }

  /** Servidor que recusou descansa: sem chave/bloqueado (401/403) 6 h; limite (429, "usage limit") 15 min; o resto 30 s. */
  _descansar(url, e, logs, span = 0) {
    const m = String(e?.message || e);
    // 400/413 / "range too large" em eth_getLogs: o servidor só não aceita esse intervalo de blocos.
    // Guarda o maior intervalo "redondo" abaixo do que falhou; os próximos pedidos grandes são fatiados para ele.
    if (logs && /respondeu (400|413)\b|too large|range|block range|more than|limit exceeded/i.test(m) && !/respondeu (401|403|429)\b/.test(m)) {
      const max = REDONDOS.find((r) => r < span);
      if (max) {
        const antes = this._limite.get(url)?.max || Infinity;
        this._limite.set(url, { max: Math.min(antes, max), ate: Date.now() + 24 * 3600_000 });
        this._gravarLimite();
        return;
      }
      // Recusou até um intervalo pequeno: aí sim descansa só para logs (1 h)
      this._descanso.set(url + "|logs", Date.now() + 3600_000);
      this._gravarDescanso();
      return;
    }
    const ms = /respondeu (401|403)\b/.test(m) ? 6 * 3600_000 : /respondeu 429|usage limit|rate limit|too many|-32001|-32005/i.test(m) ? 15 * 60_000 : 30_000;
    this._descanso.set(url, Date.now() + ms);
    if (ms > 60_000) this._gravarDescanso();
  }

  async _send(payload) {
    const corpo = JSON.stringify(payload);
    const unico = Array.isArray(payload) ? payload[0] : payload;
    let ultimo;
    const agora = Date.now();
    const ordem = this._urls.map((_, n) => (this._atual + n) % this._urls.length);
    // Primeiro os que não estão descansando; se todos estiverem, tenta mesmo assim (o app nunca para)
    const logs = unico?.method === "eth_getLogs";
    const span = logs ? intervalo(unico.params?.[0] || {}) : 0;
    const cabe = (k) => !span || !(this._limite.get(this._urls[k])?.max < span);
    const vez = ordem.filter((k) => cabe(k) && !this._descansando(this._urls[k], logs, agora)).concat(ordem.filter((k) => cabe(k) && this._descansando(this._urls[k], logs, agora)));
    // Nenhum servidor aceita esse intervalo: fatia aqui mesmo, no tamanho que o melhor deles aceita (sem pedido recusado).
    if (span && !vez.length) return this._fatiar(unico, Math.max(...this._urls.map((u) => this._limite.get(u)?.max || 0)));
    for (const k of vez) {
      const url = this._urls[k];
      try {
        const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: corpo, signal: AbortSignal.timeout(this._espera) });
        if (!r.ok) throw new Error(`servidor ${new URL(url).host} respondeu ${r.status}`);
        const j = await r.json();
        const lista = Array.isArray(j) ? j : [j];
        // Transação já enviada por um servidor anterior: não é erro, devolve o hash.
        if (unico?.method === "eth_sendRawTransaction" && lista[0]?.error && /already known|known transaction/i.test(String(lista[0].error.message))) {
          return [{ jsonrpc: "2.0", id: unico.id, result: E.keccak256(unico.params[0]) }];
        }
        const ruim = lista.find((x) => x?.error && x.error.code !== 3 && !ERRO_LEGITIMO.test(String(x.error.message || "")));
        if (ruim) throw new Error(`servidor ${new URL(url).host}: ${ruim.error.message}`);
        this._atual = k;
        return lista;
      } catch (e) {
        ultimo = e;
        this._descansar(url, e, logs, span);
      }
    }
    // Aprendeu agora que o intervalo era grande demais: refaz em pedaços menores em vez de desistir
    if (span) {
      const menor = Math.max(0, ...this._urls.map((u) => this._limite.get(u)?.max || 0).filter((x) => x < span));
      if (menor) return this._fatiar(unico, menor);
    }
    throw ultimo;
  }

  /** eth_getLogs em pedaços de até `max` blocos, juntando as respostas numa só. */
  async _fatiar(unico, max) {
    const p = unico.params[0];
    const fim = BigInt(p.toBlock);
    const result = [];
    for (let de = BigInt(p.fromBlock); de <= fim; de += BigInt(max)) {
      const ate = de + BigInt(max) - 1n < fim ? de + BigInt(max) - 1n : fim;
      const [r] = await this._send({ ...unico, params: [{ ...p, fromBlock: hex(de), toBlock: hex(ate) }] });
      if (r?.error) return [r];
      result.push(...(r?.result || []));
    }
    return [{ jsonrpc: "2.0", id: unico.id, result }];
  }
}
