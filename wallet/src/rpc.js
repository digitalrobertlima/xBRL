// =====================================================================
// BRLS — conexão com a Polygon por vários servidores públicos (troca sozinho se um recusar)
// =====================================================================
const E = globalThis.ethers;

// RPC que troca sozinho de servidor quando um nó público recusa (403, limite, "archive", fora do ar).
// Erros legítimos da própria transação (revert, saldo, nonce) não trocam de servidor: voltam para a tela.
const ERRO_LEGITIMO = /revert|execution|insufficient funds|nonce|underpriced|already known|known transaction|intrinsic gas|gas required exceeds/i;
export class ProvedorRotativo extends E.JsonRpcApiProvider {
  constructor(urls, chainId) {
    const net = E.Network.from(chainId);
    // Pelo Tor (app Android da Caixa Forte) cada pedido demora mais: consulta com menos frequência e espera mais.
    const lenta = !!globalThis.BRLS_REDE_LENTA;
    super(net, { staticNetwork: net, batchMaxCount: 1, cacheTimeout: -1, polling: true, pollingInterval: urls[0].includes("127.0.0.1") ? 1000 : lenta ? 4000 : 2000 });
    this._espera = lenta ? 45_000 : 12_000;
    this._urls = urls;
    this._atual = 0;
    this._descanso = new Map(); // url → até quando não pedir nada a ele
  }

  /** Servidor que recusou descansa: sem chave/bloqueado (401/403) 6 h; limite (429, "usage limit") 15 min; o resto 30 s. */
  _descansar(url, e) {
    const m = String(e?.message || e);
    const ms = /respondeu (401|403)\b/.test(m) ? 6 * 3600_000 : /respondeu 429|usage limit|rate limit|too many|-32001|-32005/i.test(m) ? 15 * 60_000 : 30_000;
    this._descanso.set(url, Date.now() + ms);
  }

  async _send(payload) {
    const corpo = JSON.stringify(payload);
    const unico = Array.isArray(payload) ? payload[0] : payload;
    let ultimo;
    const agora = Date.now();
    const ordem = this._urls.map((_, n) => (this._atual + n) % this._urls.length);
    // Primeiro os que não estão descansando; se todos estiverem, tenta mesmo assim (o app nunca para)
    const vez = ordem.filter((k) => !(this._descanso.get(this._urls[k]) > agora)).concat(ordem.filter((k) => this._descanso.get(this._urls[k]) > agora));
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
        this._descansar(url, e);
      }
    }
    throw ultimo;
  }
}

