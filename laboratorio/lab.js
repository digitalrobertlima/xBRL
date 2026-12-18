// =====================================================================
// Laboratório — a tela. Lê o primeiro bloco, cria a carteira de teste, grava bilhete e inscrição
// nas redes de teste e lê tudo de volta. O miolo (montar e ler transações) está em nucleo.js.
// Internet: só mempool.space (testnet4, signet e leitura da rede de verdade) e a cotação BTC-BRL,
// sempre pela rede educada (carregada antes, em index.html).
// =====================================================================
import qrcode from "../wallet/src/vendor/qrcode.mjs";

const N = globalThis.LabNucleo, B = globalThis.LabBtc;
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const n = (v) => Number(v).toLocaleString("pt-BR");
const reais = (v) => (v === null || !Number.isFinite(v) ? "" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: v < 1 ? 4 : 2 }));
const kb = (x) => (x >= 1000 ? `${(x / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} KB` : `${x} bytes`);
const CH = "xbrl.lab.";
const guarda = { ler: (k, d) => { try { return localStorage.getItem(CH + k) ?? d; } catch { return d; } }, por: (k, v) => { try { localStorage.setItem(CH + k, v); } catch { /* sem espaço */ } } };

const S = {
  rede: ["testnet4", "signet"].includes(guarda.ler("rede")) ? guarda.ler("rede") : "testnet4",
  chave: guarda.ler("chave", ""),
  utxos: [], guardadas: 0, saldo: null,
  taxaTeste: 1, taxaReal: null, reaisPorBtc: 0,
  ins: { modo: "texto", corpo: null, tipo: "", nome: "" },
  ocupado: false,
};

// ------------------------------------------------------------ internet
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
// A rede educada recusa quando o balde do mempool.space esvazia (o pedido nem sai). Esperar e tentar de novo é seguro.
async function pedir(url, opcoes) {
  for (let t = 0; ; t++) {
    try { const r = await fetch(url, opcoes); if (t) esperaMsg(""); return r; } catch (e) {
      if (t >= 5 || !/Rede educada: aguardando/.test(String(e?.message))) throw e;
      esperaMsg(`Esperando a vez para não sobrecarregar o mempool.space… (${t + 1}/5)`);
      await dormir(7_000);
    }
  }
}
const esperaMsg = (m) => { const el = $("#espera"); if (el) el.textContent = m; };
async function api(rede, caminho, opcoes) {
  const r = await pedir(N.REDES[rede].api + caminho, opcoes);
  if (!r.ok) throw new Error((await r.text().catch(() => "")) || `O servidor respondeu ${r.status}.`);
  return r;
}
const enviar = async (rede, hex) => (await api(rede, "/tx", { method: "POST", body: hex, headers: { "content-type": "text/plain" } })).text();
const hexDa = async (rede, txid) => (await api(rede, `/tx/${txid}/hex`)).text();

async function lerTaxas() {
  try { const t = await (await api(S.rede, "/v1/fees/recommended")).json(); S.taxaTeste = Math.min(20, Math.max(1, t.halfHourFee || 1)); } catch { S.taxaTeste = 1; }
  try { const t = await (await api("mainnet", "/v1/fees/recommended")).json(); S.taxaReal = t.halfHourFee || null; } catch { S.taxaReal = null; }
  try { const c = await (await fetch("https://economia.awesomeapi.com.br/json/last/BTC-BRL")).json(); S.reaisPorBtc = Number(c?.BTCBRL?.bid) || 0; } catch { S.reaisPorBtc = 0; }
  custoBilhete(); custoInscricao();
}

// ------------------------------------------------------------ 1. ler
async function lerGenese() {
  const alvo = $("#genese");
  alvo.innerHTML = `<p class="mudo">Buscando o bloco 0…</p>`;
  try {
    // Só endpoints que devolvem TEXTO (hex): a rede educada guarda respostas como texto e estragaria o binário (/raw)
    const cab = (await (await api("mainnet", `/block/${N.GENESE}/header`)).text()).trim();
    const tx = (await hexDa("mainnet", N.GENESE_TX)).trim();
    const bloco = B.hex.decode(`${cab}01${tx}`); // cabeçalho + "1 transação" + a transação (o bloco 0 tem uma só)
    const g = N.lerGenese(bloco);
    alvo.innerHTML = `<blockquote class="satoshi">${esc(g.texto)}</blockquote>
      <p class="${g.confere ? "ok" : "erro"}">${g.confere ? "✔ A impressão digital do bloco confere: é mesmo o bloco do Satoshi." : "✖ A impressão digital não confere. Algo veio errado."}</p>
      <p class="mudo">É a manchete do jornal The Times de 3/1/2009, sobre o governo britânico prestes a socorrer os bancos de novo.</p>`;
  } catch (e) { alvo.innerHTML = `<p class="erro">Não deu para ler agora: ${esc(e.message)}</p>`; }
}

function mostrarLido(l, rede) {
  const partes = [];
  for (const b of l.bilhetes) partes.push(`<div class="achado"><b>📝 Bilhete</b> (${n(b.bytes)} bytes)<blockquote>${b.texto ? esc(b.texto) : `<code>${esc(b.hex)}</code>`}</blockquote></div>`);
  for (const i of l.inscricoes) {
    const ver = N.REDES[rede].ordinals ? ` · <a href="${esc(N.REDES[rede].ordinals)}/inscription/${esc(l.txid)}i${esc(i.ordem)}" target="_blank" rel="noopener noreferrer">ver no explorador de inscrições</a>` : "";
    partes.push(`<div class="achado"><b>🔏 Inscrição</b> · ${esc(i.tipo || "sem tipo")}${i.codificacao ? ` · comprimida (${esc(i.codificacao)})` : ""} · ${kb(i.bytes)}${ver}
      <div class="previa" data-ordem="${esc(i.ordem)}"></div><p class="mudo">Impressão digital (SHA-256): <code>${esc(i.sha256)}</code></p></div>`);
  }
  return partes.join("") || `<p class="mudo">Esta transação não tem bilhete nem inscrição. É só dinheiro indo de um lado para o outro.</p>`;
}

async function previa(alvo, inscricoes) {
  for (const i of inscricoes) {
    const lugar = alvo.querySelector(`.previa[data-ordem="${i.ordem}"]`);
    if (!lugar) continue;
    let corpo = i.corpo;
    try { if (i.codificacao === "br") corpo = (await brotli()).decompress(corpo); } catch { lugar.innerHTML = `<p class="mudo">Não deu para descomprimir aqui.</p>`; continue; }
    if (/^image\//.test(i.tipo)) {
      const url = URL.createObjectURL(new Blob([corpo], { type: i.tipo }));
      lugar.innerHTML = `<img alt="Imagem gravada na inscrição" src="${esc(url)}">`;
    } else if (/^text\/|json|javascript|svg/.test(i.tipo)) {
      const t = new TextDecoder().decode(corpo);
      lugar.innerHTML = `<pre>${esc(t.length > 3000 ? t.slice(0, 3000) + "\n…" : t)}</pre>`;
    }
  }
}

async function lerTx(ev) {
  ev.preventDefault();
  const rede = $("#ler-rede").value, txid = $("#ler-txid").value.trim().toLowerCase(), alvo = $("#lido");
  if (!/^[0-9a-f]{64}$/.test(txid)) { alvo.innerHTML = `<p class="erro">O código da transação tem 64 letras e números.</p>`; return; }
  alvo.innerHTML = `<p class="mudo">Lendo…</p>`;
  try {
    const l = N.lerTransacao(await hexDa(rede, txid));
    alvo.innerHTML = mostrarLido(l, rede) + `<p class="mudo"><a href="${esc(N.REDES[rede].ver)}/tx/${esc(txid)}" target="_blank" rel="noopener noreferrer">Abrir no explorador</a></p>`;
    previa(alvo, l.inscricoes);
  } catch (e) { alvo.innerHTML = `<p class="erro">Não deu para ler: ${esc(e.message)}</p>`; }
}

// ------------------------------------------------------------ 2. carteira de teste
function cart() { return S.chave ? N.carteira(S.chave) : null; }
function qr(texto) {
  const q = qrcode(0, "M"); q.addData(texto); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
function desenharCarteira() {
  marcarRede();
  const c = cart(), alvo = $("#carteira");
  if (!c) {
    alvo.innerHTML = `<p>Para escrever, você precisa de umas moedas de teste. A página cria uma carteira só para isso, guardada neste aparelho.</p>
      <button class="btn sec" data-acao="criar">🧪 Criar carteira de teste</button>`;
    return;
  }
  const saldo = S.saldo === null ? "—" : `${n(S.saldo)} sats de teste`;
  alvo.innerHTML = `
    <div class="end-teste"><div class="qr" aria-hidden="true">${qr(c.endereco)}</div>
      <div><p class="mudo">Endereço para receber (${esc(S.rede)})</p><p class="codigo quebra">${esc(c.endereco)}</p>
      <button class="btn sec" data-acao="copiar">📋 Copiar endereço</button></div></div>
    <p class="saldo-teste">Saldo: <b>${esc(saldo)}</b>${S.guardadas ? ` · ${n(S.guardadas)} inscrição(ões) guardada(s) em tb1p…` : ""}</p>
    <div class="linha-botoes"><button class="btn sec" data-acao="saldo">🔄 Atualizar saldo</button>
      <a class="btn sec" href="${esc(N.REDES[S.rede].ver)}/address/${esc(c.endereco)}" target="_blank" rel="noopener noreferrer">🔎 Ver no explorador</a></div>
    <details class="perigo"><summary>Apagar a carteira de teste</summary>
      <p class="mudo">As moedas de teste somem com ela. Não tem valor nenhum, mas você teria que pedir na torneira de novo.</p>
      <button class="btn sec" data-acao="apagar">🗑️ Apagar</button></details>`;
}
function marcarRede() { document.querySelectorAll('input[name="rede"]').forEach((r) => { r.checked = r.value === S.rede; }); }

async function atualizarSaldo() {
  const c = cart(); if (!c) return;
  try {
    const [u, g] = await Promise.all([(await api(S.rede, `/address/${c.endereco}/utxo`)).json(), (await api(S.rede, `/address/${c.enderecoInscricoes}/utxo`)).json()]);
    S.utxos = u; S.saldo = u.reduce((s, x) => s + x.value, 0); S.guardadas = g.length;
  } catch (e) { S.saldo = null; aviso(`Não deu para ler o saldo: ${e.message}`); }
  desenharCarteira();
}
function aviso(t) { const a = $("#carteira"); a.insertAdjacentHTML("beforeend", `<p class="erro">${esc(t)}</p>`); }

// ------------------------------------------------------------ custos
function linhaCusto(vsizeTeste, taxaTeste, vsizeReal) {
  const real = S.taxaReal ? N.custoNaRedeDeVerdade(vsizeReal, S.taxaReal, S.reaisPorBtc) : null;
  return `<p>Aqui (teste): <b>~${n(Math.ceil(vsizeTeste * taxaTeste))} sats de teste</b>, de graça.</p>
    ${real ? `<p class="mudo">Na rede de verdade, com a taxa de agora (${n(S.taxaReal)} sat/vB), seria ~${n(real.sats)} sats${real.reais !== null ? ` ≈ <b>${esc(reais(real.reais))}</b>` : ""}.</p>` : ""}`;
}
function custoBilhete() {
  const bytes = new TextEncoder().encode($("#bilhete").value).length;
  $("#bilhete-bytes").textContent = String(bytes);
  $("#bilhete-bytes").parentElement.classList.toggle("passou", bytes > N.BILHETE_MAX);
  const vs = 141 + bytes; // 1 entrada P2WPKH, bilhete e troco
  $("#bilhete-custo").innerHTML = bytes ? linhaCusto(vs, S.taxaTeste, vs) : "";
}

let brotliPronto = null;
function brotli() {
  if (!brotliPronto) brotliPronto = import("./vendor/brotli_wasm.js").then(async (m) => { await m.default(); return m; });
  return brotliPronto;
}
async function corpoInscricao() {
  let corpo = S.ins.modo === "texto" ? new TextEncoder().encode($("#ins-texto").value) : S.ins.corpo;
  const tipo = S.ins.modo === "texto" ? "text/plain;charset=utf-8" : S.ins.tipo || "application/octet-stream";
  if (!corpo || !corpo.length) return null;
  const original = corpo;
  let comprimido = false;
  if ($("#ins-mini").checked) {
    try {
      const br = (await brotli()).compress(corpo, { quality: 11 });
      if (br.length < corpo.length) { corpo = br; comprimido = true; }
    } catch { /* sem brotli: grava sem comprimir */ }
  }
  return { corpo, original, tipo, comprimido };
}
let contaCusto = 0;
async function custoInscricao() {
  const vez = ++contaCusto, alvo = $("#ins-custo");
  const c = await corpoInscricao();
  if (vez !== contaCusto) return;
  if (!c) { alvo.innerHTML = ""; return; }
  const vs = (bytes) => 160 + 110 + Math.ceil((bytes + 80) / 4); // preparar + revelar (testemunha a 1/4)
  const mini = c.comprimido ? `<p>Miniaturizador: <b>${kb(c.original.length)} → ${kb(c.corpo.length)}</b> (${Math.round(100 - (100 * c.corpo.length) / c.original.length)}% menor).</p>` : (S.ins && $("#ins-mini").checked ? `<p class="mudo">Comprimir não ajudou neste conteúdo (pequeno ou já comprimido).</p>` : "");
  const limite = c.corpo.length > N.INSCRICAO_MAX ? `<p class="erro">Passou de ${N.INSCRICAO_MAX / 1000} KB, o limite do laboratório.</p>` : "";
  const semMini = c.comprimido && S.taxaReal ? `<p class="mudo">Sem miniaturizar, na rede de verdade: ~${n(N.custoNaRedeDeVerdade(vs(c.original.length), S.taxaReal, S.reaisPorBtc).sats)} sats.</p>` : "";
  alvo.innerHTML = mini + limite + linhaCusto(vs(c.corpo.length), S.taxaTeste, vs(c.corpo.length)) + semMini;
}

// ------------------------------------------------------------ 3 e 4. gravar
function exigirCarteira() {
  if (!S.chave) throw new Error("Crie a carteira de teste primeiro (passo 2).");
  if (!S.utxos.length) throw new Error("A carteira de teste está sem moedas. Pegue na torneira e toque em \"Atualizar saldo\".");
}
async function confirmarDepois(alvo, rede, txid, lerEsperado) {
  // Lê de volta da blockchain (a transação já fica visível no mempool antes de confirmar)
  for (let t = 0; t < 6; t++) {
    await new Promise((r) => setTimeout(r, 4_000 + t * 3_000));
    try {
      const l = N.lerTransacao(await hexDa(rede, txid));
      alvo.insertAdjacentHTML("beforeend", `<div class="voltou"><p><b>Lido de volta da blockchain:</b></p>${mostrarLido(l, rede)}${lerEsperado(l)}</div>`);
      previa(alvo, l.inscricoes);
      return;
    } catch { /* ainda não chegou no servidor */ }
  }
  alvo.insertAdjacentHTML("beforeend", `<p class="mudo">Ainda não deu para ler de volta. Use "Ler qualquer transação" no passo 1 daqui a pouco.</p>`);
}
const linkTx = (rede, txid, rotulo) => `<a href="${esc(N.REDES[rede].ver)}/tx/${esc(txid)}" target="_blank" rel="noopener noreferrer">${esc(rotulo)}</a>`;

async function gravarBilhete() {
  const alvo = $("#bilhete-res");
  try {
    exigirCarteira();
    const texto = $("#bilhete").value;
    const b = N.montarBilhete({ rede: S.rede, chave: S.chave, utxos: S.utxos, texto, satsPorVbyte: S.taxaTeste });
    alvo.innerHTML = `<p class="mudo">Enviando para a ${esc(S.rede)}…</p>`;
    const txid = await enviar(S.rede, b.hex);
    alvo.innerHTML = `<p class="ok">✔ Bilhete enviado! ${linkTx(S.rede, txid, "Ver a transação")}</p>
      <p class="mudo">Tamanho ${n(b.vsize)} vB · taxa ${n(b.taxa)} sats de teste. Ele entra num bloco em uns 10 minutos, mas já dá para ler.</p>`;
    $("#bilhete").value = ""; custoBilhete();
    atualizarSaldoDepois();
    confirmarDepois(alvo, S.rede, txid, (l) => (l.bilhetes.some((x) => x.texto === texto) ? `<p class="ok">✔ O texto voltou igualzinho.</p>` : `<p class="erro">✖ O texto que voltou é diferente.</p>`));
  } catch (e) { alvo.innerHTML = `<p class="erro">${esc(e.message)}</p>`; }
}

async function gravarInscricao() {
  const alvo = $("#ins-res");
  try {
    exigirCarteira();
    const c = await corpoInscricao();
    if (!c) throw new Error("Escreva um texto ou escolha um arquivo.");
    const esperado = B.hex.encode(B.sha256(c.corpo));
    const i = N.montarInscricao({ rede: S.rede, chave: S.chave, utxos: S.utxos, corpo: c.corpo, tipo: c.tipo, comprimido: c.comprimido, satsPorVbyte: S.taxaTeste });
    // Guarda as duas antes de enviar: se a revelação falhar, dá para mandar de novo depois
    guarda.por(`pendente.${S.rede}`, JSON.stringify({ revelar: i.revelar.hex, txid: i.revelar.txid }));
    alvo.innerHTML = `<p class="mudo">1/2 Preparando o envelope…</p>`;
    const t1 = await enviar(S.rede, i.preparar.hex);
    alvo.innerHTML = `<p class="ok">✔ 1/2 Envelope preparado. ${linkTx(S.rede, t1, "Ver")}</p><p class="mudo">2/2 Revelando o conteúdo…</p>`;
    const t2 = await enviar(S.rede, i.revelar.hex);
    guarda.por(`pendente.${S.rede}`, "");
    const ver = N.REDES[S.rede].ordinals ? ` · <a href="${esc(N.REDES[S.rede].ordinals)}/inscription/${esc(t2)}i0" target="_blank" rel="noopener noreferrer">ver no explorador de inscrições</a> (aparece depois que entrar num bloco)` : "";
    alvo.innerHTML = `<p class="ok">✔ 1/2 Envelope preparado. ${linkTx(S.rede, t1, "Ver")}</p>
      <p class="ok">✔ 2/2 Conteúdo revelado! ${linkTx(S.rede, t2, "Ver a transação")}${ver}</p>
      <p class="mudo">Inscrição <code>${esc(i.idInscricao)}</code> · custo total ${n(i.custoTotal)} sats de teste (taxas + 546 que carregam a inscrição).</p>`;
    atualizarSaldoDepois();
    confirmarDepois(alvo, S.rede, t2, (l) => (l.inscricoes.some((x) => x.sha256 === esperado) ? `<p class="ok">✔ A impressão digital bate: é o mesmo conteúdo, byte por byte.</p>` : `<p class="erro">✖ A impressão digital não bate.</p>`));
  } catch (e) {
    const p = guarda.ler(`pendente.${S.rede}`, "");
    alvo.innerHTML = `<p class="erro">${esc(e.message)}</p>${p ? `<button class="btn sec" data-acao="reenviar">🔁 Mandar a revelação de novo</button>` : ""}`;
  }
}
async function reenviar() {
  const p = JSON.parse(guarda.ler(`pendente.${S.rede}`, "") || "null"), alvo = $("#ins-res");
  if (!p) return;
  try { const t = await enviar(S.rede, p.revelar); guarda.por(`pendente.${S.rede}`, ""); alvo.innerHTML = `<p class="ok">✔ Revelação enviada. ${linkTx(S.rede, t, "Ver")}</p>`; }
  catch (e) { alvo.innerHTML = `<p class="erro">Ainda não foi: ${esc(e.message)}. Espere o envelope aparecer no explorador e tente de novo.</p><button class="btn sec" data-acao="reenviar">🔁 Tentar de novo</button>`; }
}
function atualizarSaldoDepois() { setTimeout(atualizarSaldo, 5_000); }

// ------------------------------------------------------------ eventos
async function vez(fn) { if (S.ocupado) return; S.ocupado = true; try { await fn(); } finally { S.ocupado = false; } }
document.addEventListener("click", (ev) => {
  const a = ev.target.closest("[data-acao]")?.dataset.acao;
  const aba = ev.target.closest("[data-ins]")?.dataset.ins;
  if (aba) {
    S.ins.modo = aba;
    document.querySelectorAll("[data-ins]").forEach((b) => { b.classList.toggle("ativa", b.dataset.ins === aba); b.setAttribute("aria-selected", String(b.dataset.ins === aba)); });
    $("#ins-texto").hidden = aba !== "texto";
    if (aba === "arquivo") $("#ins-arquivo").click();
    custoInscricao();
    return;
  }
  if (!a) return;
  if (a === "genese") vez(lerGenese);
  if (a === "criar") { S.chave = N.novaChave(); guarda.por("chave", S.chave); desenharCarteira(); atualizarSaldo(); }
  if (a === "saldo") vez(atualizarSaldo);
  if (a === "copiar") navigator.clipboard?.writeText(cart().endereco).then(() => { ev.target.textContent = "✔ Copiado"; }, () => {});
  if (a === "apagar") { S.chave = ""; S.utxos = []; S.saldo = null; guarda.por("chave", ""); desenharCarteira(); }
  if (a === "bilhete") vez(gravarBilhete);
  if (a === "inscricao") vez(gravarInscricao);
  if (a === "reenviar") vez(reenviar);
});
document.addEventListener("change", async (ev) => {
  if (ev.target.name === "rede") { S.rede = ev.target.value; guarda.por("rede", S.rede); S.utxos = []; S.saldo = null; desenharCarteira(); atualizarSaldo(); lerTaxas(); }
  if (ev.target.id === "ins-arquivo" && ev.target.files[0]) {
    const f = ev.target.files[0];
    S.ins.corpo = new Uint8Array(await f.arrayBuffer()); S.ins.tipo = f.type; S.ins.nome = f.name;
    custoInscricao();
  }
  if (ev.target.id === "ins-mini") custoInscricao();
});
document.addEventListener("input", (ev) => { if (ev.target.id === "bilhete") custoBilhete(); if (ev.target.id === "ins-texto") custoInscricao(); });
$("#form-ler").addEventListener("submit", lerTx);

desenharCarteira();
atualizarSaldo();
lerTaxas();
globalThis.__lab = { S, atualizarSaldo };
