// =====================================================================
// Versões antigas do protocolo: só para a pessoa trocar o saldo antigo pela versão atual.
//
// SEGURANÇA (esta é a parte que um mal-intencionado tentaria enganar):
//  1. A lista vem SÓ de arquivos do próprio repositório, empacotados com a carteira
//     (deployments/<rede>-antigas.json e os arquivos que ele nomeia). Nunca de link, QR, mensagem,
//     blockchain, avisador ou parâmetro de endereço.
//  2. Cada versão passa por validarVersao() (forma, endereços, tesouro fixo, diferente da atual).
//  3. Antes de qualquer autorização, conferirNaRede() confere NA BLOCKCHAIN que o contrato antigo é mesmo
//     a Reserva daquele token, com o mesmo tesouro e a mesma lista de lastros.
//  4. Uma versão marcada "perigosa" nunca é oferecida: o saldo nela não é tocado pela carteira.
// =====================================================================

export const ESTADOS = Object.freeze(["resgate", "perigosa"]);
const MAX_VERSOES = 8;
const MAX_LASTROS = 8;
const NOME_ARQUIVO = /^[0-9]{1,9}-[a-z0-9-]{1,40}\.json$/;

const igual = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/** Confere a forma de uma versão antiga. Não faz rede. Devolve { ok, versao } ou { ok:false, motivo }. */
export function validarVersao(E, entrada, dados, ctx) {
  const no = (motivo) => ({ ok: false, motivo });
  try {
    if (!entrada || typeof entrada !== "object") return no("entrada inválida");
    if (!ESTADOS.includes(entrada.estado)) return no("estado desconhecido");
    if (!dados || typeof dados !== "object") return no("arquivo inválido");
    if (Number(dados.chainId) !== Number(ctx.chainId)) return no("rede diferente");
    const xBRL = E.getAddress(dados.xBRL);
    const reserva = E.getAddress(dados.ReservaBRL);
    if (xBRL === E.ZeroAddress || reserva === E.ZeroAddress || igual(xBRL, reserva)) return no("endereços inválidos");
    if (igual(xBRL, ctx.atual.xBRL) || igual(reserva, ctx.atual.ReservaBRL)) return no("é a própria versão atual");
    if (!igual(E.getAddress(dados.treasury), ctx.tesouro)) return no("tesouro diferente do fixo");
    if (!Array.isArray(dados.lastros) || dados.lastros.length < 1 || dados.lastros.length > MAX_LASTROS) return no("lastros inválidos");
    const lastros = dados.lastros.map((l) => E.getAddress(l));
    if (new Set(lastros.map((l) => l.toLowerCase())).size !== lastros.length) return no("lastros repetidos");
    const nome = String(entrada.nome ?? "").slice(0, 40);
    if (!/^[A-Za-z0-9 ._-]{1,40}$/.test(nome)) return no("nome inválido");
    return { ok: true, versao: { nome, estado: entrada.estado, xBRL, ReservaBRL: reserva, lastros, treasury: E.getAddress(dados.treasury) } };
  } catch {
    return no("endereço inválido");
  }
}

/** Lê o manifesto e os arquivos das versões antigas, só dentro da carteira (mesma origem). */
export async function carregarVersoesAntigas(E, chainId, atual, tesouro, buscar, base) {
  const lista = [];
  try {
    const r = await buscar(new URL(`./deployments/${chainId}-antigas.json`, base), { cache: "no-cache" });
    if (!r.ok) return lista;
    const manifesto = await r.json();
    const entradas = Array.isArray(manifesto?.versoes) ? manifesto.versoes.slice(0, MAX_VERSOES) : [];
    for (const ent of entradas) {
      if (typeof ent?.arquivo !== "string" || !NOME_ARQUIVO.test(ent.arquivo) || !ent.arquivo.startsWith(`${chainId}-`)) continue;
      try {
        const ra = await buscar(new URL(`./deployments/${ent.arquivo}`, base), { cache: "no-cache" });
        if (!ra.ok) continue;
        const res = validarVersao(E, ent, await ra.json(), { chainId, atual, tesouro });
        if (res.ok) lista.push(res.versao);
      } catch {
        /* arquivo ruim: ignora */
      }
    }
  } catch {
    /* sem manifesto: nenhuma versão antiga */
  }
  return lista;
}

/** Confere NA BLOCKCHAIN que a versão antiga é o que o arquivo diz. Qualquer dúvida = não usar. */
export async function conferirNaRede(E, v, provider, ABIS, tesouro) {
  try {
    const [codToken, codReserva] = await Promise.all([provider.getCode(v.xBRL), provider.getCode(v.ReservaBRL)]);
    if (codToken === "0x" || codReserva === "0x") return { ok: false, motivo: "contrato sem código nesse endereço" };
    const token = new E.Contract(v.xBRL, ABIS.xBRL, provider);
    const reserva = new E.Contract(v.ReservaBRL, ABIS.ReservaBRL, provider);
    // Primeiro o token (o lado que o arquivo não consegue falsificar): ele diz qual é a Reserva dele.
    if (!igual(await token.reserva(), v.ReservaBRL)) return { ok: false, motivo: "o token não aponta para essa Reserva" };
    const [tokenDaReserva, tes, lastros] = await Promise.all([reserva.XBRL(), reserva.CREATOR_TREASURY(), reserva.listaLastros()]);
    if (!igual(tokenDaReserva, v.xBRL)) return { ok: false, motivo: "a Reserva não aponta para esse token" };
    if (!igual(tes, tesouro)) return { ok: false, motivo: "tesouro diferente do fixo" };
    const a = lastros.map((x) => x.toLowerCase()).sort();
    const b = v.lastros.map((x) => x.toLowerCase()).sort();
    if (a.length !== b.length || a.some((x, i) => x !== b[i])) return { ok: false, motivo: "lastros diferentes do arquivo" };
    return { ok: true };
  } catch {
    return { ok: false, motivo: "não deu para conferir na rede agora" };
  }
}

/** Menor quantia aceita ao emitir na versão nova: tolera até 0,5% (taxa de 0,1% + spread máximo de 0,4%). */
export const minimoAoEmitir = (recebido) => (recebido * 9950n) / 10000n;
