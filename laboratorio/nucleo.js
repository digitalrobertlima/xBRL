// =====================================================================
// Laboratório — o "miolo" (sem tela e sem internet): monta e lê transações que escrevem no Bitcoin.
// Usado pela página (lab.js) e pelos testes (tests/laboratorio.test.mjs).
//
// Só redes de teste: testnet4 e signet. Todo endereço sai com o prefixo de teste (tb1…), então uma
// transação daqui nem seria aceita na rede de verdade. A rede de verdade só aparece para LER.
//
// Dois jeitos de escrever:
//   1. Bilhete (OP_RETURN): uma saída sem dinheiro, só com até 80 bytes de texto.
//   2. Inscrição: duas transações. A primeira ("preparar") manda moedas para um endereço Taproot que
//      esconde o conteúdo; a segunda ("revelar") gasta essas moedas mostrando o conteúdo na testemunha
//      (witness), que custa 1/4 por byte.
// Bibliotecas: @scure/btc-signer + micro-ordinals (vendor/lab-btc.js, ver vendor/MONTAR.md).
// =====================================================================
(function (g) {
  "use strict";
  const L = () => g.LabBtc;

  const REDES = {
    testnet4: { nome: "testnet4", api: "https://mempool.space/testnet4/api", ver: "https://mempool.space/testnet4", ordinals: "", teste: true },
    signet: { nome: "signet", api: "https://mempool.space/signet/api", ver: "https://mempool.space/signet", ordinals: "https://signet.ordinals.com", teste: true },
    mainnet: { nome: "rede de verdade", api: "https://mempool.space/api", ver: "https://mempool.space", ordinals: "https://ordinals.com", teste: false },
  };
  const BILHETE_MAX = 80; // limite clássico do OP_RETURN (o padrão antigo; o Bitcoin Core 30 aceita mais)
  const INSCRICAO_MAX = 60_000; // o laboratório para em 60 KB (aprender não precisa de mais)
  const POSTAGEM = 546n; // moedas que "carregam" a inscrição na saída da revelação
  const POEIRA = 294n; // troco menor que isso a rede não aceita (P2WPKH)
  const GENESE = "000000000019d6689c085ae165831e934ff763ae46a2a6c172b3f1b60a8ce26f";
  const GENESE_TX = "4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b"; // única transação do bloco 0

  function exigirTeste(rede) {
    if (!REDES[rede] || !REDES[rede].teste) throw new Error("O laboratório só escreve nas redes de teste (testnet4 e signet).");
  }

  // ------------------------------------------------------------ carteira de teste
  function novaChave() {
    const k = new Uint8Array(32);
    g.crypto.getRandomValues(k);
    return L().hex.encode(k);
  }
  function carteira(chaveHex) {
    const { btc, hex, secp256k1 } = L();
    const chave = hex.decode(chaveHex);
    if (chave.length !== 32) throw new Error("Chave de teste inválida.");
    const pub = secp256k1.getPublicKey(chave, true);
    const xonly = btc.utils.pubSchnorr(chave);
    const pagar = btc.p2wpkh(pub, btc.TEST_NETWORK); // tb1q… — recebe da torneira e paga as taxas
    const guardar = btc.p2tr(xonly, undefined, btc.TEST_NETWORK); // tb1p… — guarda as inscrições (nunca usado para pagar)
    return { chave, pub, xonly, pagar, guardar, endereco: pagar.address, enderecoInscricoes: guardar.address };
  }

  // ------------------------------------------------------------ escolher moedas e taxa
  function ordenar(utxos) {
    return utxos.map((u) => ({ txid: u.txid, vout: u.vout, valor: BigInt(u.value) })).sort((a, b) => (b.valor > a.valor ? 1 : b.valor < a.valor ? -1 : 0));
  }
  function taxaDe(vsize, satsPorVbyte) { return BigInt(Math.ceil(vsize * satsPorVbyte)); }

  // Monta, assina e devolve; se o troco não cobrir a taxa, pega mais uma moeda (da maior para a menor)
  function montarPagando(c, utxos, saidas, satsPorVbyte) {
    const { btc } = L();
    const lista = ordenar(utxos);
    if (!lista.length) throw new Error("A carteira de teste está sem moedas. Pegue moedas de graça na torneira.");
    const pagar = saidas.reduce((s, o) => s + o.valor, 0n);
    for (let n = 1; n <= lista.length; n++) {
      const usadas = lista.slice(0, n);
      const entra = usadas.reduce((s, u) => s + u.valor, 0n);
      const tentar = (troco) => {
        const tx = new btc.Transaction({ allowUnknownOutputs: true });
        for (const u of usadas) tx.addInput({ txid: u.txid, index: u.vout, witnessUtxo: { script: c.pagar.script, amount: u.valor } });
        for (const o of saidas) tx.addOutput({ script: o.script, amount: o.valor });
        if (troco > 0n) tx.addOutput({ script: c.pagar.script, amount: troco });
        tx.sign(c.chave);
        tx.finalize();
        return tx;
      };
      const rascunho = tentar(entra - pagar > POEIRA ? entra - pagar : 0n);
      const taxa = taxaDe(rascunho.vsize, satsPorVbyte);
      let troco = entra - pagar - taxa;
      if (troco < 0n) continue;
      if (troco <= POEIRA) troco = 0n; // troco pequeno vira taxa
      const tx = tentar(troco);
      return { tx, hex: L().hex.encode(tx.extract()), txid: tx.id, vsize: tx.vsize, taxa: entra - pagar - troco, troco, entradas: usadas.length };
    }
    const total = lista.reduce((s, u) => s + u.valor, 0n);
    throw new Error(`Moedas de teste insuficientes: tem ${total} sats, precisa de mais de ${pagar} sats + a taxa.`);
  }

  // ------------------------------------------------------------ 1. bilhete (OP_RETURN)
  function bytesDe(texto) { return typeof texto === "string" ? L().utf8.decode(texto) : texto; }
  function montarBilhete({ rede, chave, utxos, texto, satsPorVbyte }) {
    exigirTeste(rede);
    const { btc } = L();
    const dados = bytesDe(texto);
    if (!dados.length) throw new Error("Escreva alguma coisa no bilhete.");
    if (dados.length > BILHETE_MAX) throw new Error(`O bilhete tem ${dados.length} bytes; o limite é ${BILHETE_MAX}.`);
    const c = carteira(chave);
    const script = btc.Script.encode(["RETURN", dados]);
    return montarPagando(c, utxos, [{ script, valor: 0n }], satsPorVbyte);
  }

  // ------------------------------------------------------------ 2. inscrição (preparar + revelar)
  function inscricaoDe(corpo, tipo, comprimido) {
    const tags = { contentType: tipo || "text/plain;charset=utf-8" };
    if (comprimido) tags.contentEncoding = "br";
    return { tags, body: corpo };
  }
  function montarInscricao({ rede, chave, utxos, corpo, tipo, comprimido = false, satsPorVbyte }) {
    exigirTeste(rede);
    const { btc, ord } = L();
    if (!corpo || !corpo.length) throw new Error("Escolha o que gravar.");
    if (corpo.length > INSCRICAO_MAX) throw new Error(`O laboratório grava até ${INSCRICAO_MAX / 1000} KB; este tem ${(corpo.length / 1000).toFixed(1)} KB.`);
    const c = carteira(chave);
    const extras = [ord.OutOrdinalReveal];
    const insc = inscricaoDe(corpo, tipo, comprimido);
    // Endereço que "esconde" a inscrição: só abre mostrando o envelope e assinando com a nossa chave
    const envelope = btc.p2tr(undefined, ord.p2tr_ord_reveal(c.xonly, [insc]), btc.TEST_NETWORK, false, extras);

    const revelar = (txid, valor) => {
      const tx = new btc.Transaction({ customScripts: extras });
      tx.addInput({ ...envelope, txid, index: 0, witnessUtxo: { script: envelope.script, amount: valor } });
      tx.addOutput({ script: c.guardar.script, amount: POSTAGEM });
      tx.sign(c.chave, undefined, new Uint8Array(32));
      tx.finalize();
      return tx;
    };
    // Tamanho da revelação (não depende do txid): calcula a taxa dela antes
    const taxaRevelar = taxaDe(revelar("00".repeat(32), 1_000_000n).vsize, satsPorVbyte);
    const valorEnvelope = POSTAGEM + taxaRevelar;

    const preparar = montarPagando(c, utxos, [{ script: envelope.script, valor: valorEnvelope }], satsPorVbyte);
    const rev = revelar(preparar.txid, valorEnvelope);
    return {
      enderecoEnvelope: envelope.address,
      preparar,
      revelar: { hex: L().hex.encode(rev.extract()), txid: rev.id, vsize: rev.vsize, taxa: taxaRevelar },
      idInscricao: `${rev.id}i0`,
      custoTotal: preparar.taxa + taxaRevelar + POSTAGEM,
      bytesNaTestemunha: corpo.length,
    };
  }

  // ------------------------------------------------------------ ler de volta (qualquer rede)
  const imprimivel = (b) => b.every((x) => x === 9 || x === 10 || x === 13 || (x >= 32 && x < 127) || x >= 128);
  function textoOuHex(bytes) {
    const { hex } = L();
    try {
      const t = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      if (imprimivel([...bytes])) return { texto: t, hex: hex.encode(bytes) };
    } catch { /* não é texto */ }
    return { texto: "", hex: hex.encode(bytes) };
  }
  function lerTransacao(hexTx) {
    const { btc, ord, hex, sha256 } = L();
    const tx = btc.Transaction.fromRaw(hex.decode(hexTx), { allowUnknownOutputs: true, allowUnknownInputs: true, disableScriptCheck: true });
    const bilhetes = [];
    for (let i = 0; i < tx.outputsLength; i++) {
      const s = tx.getOutput(i).script;
      if (!s || s[0] !== 0x6a) continue;
      let dados = new Uint8Array();
      try { dados = btc.Script.decode(s).slice(1).filter((p) => p instanceof Uint8Array).reduce((a, p) => new Uint8Array([...a, ...p]), new Uint8Array()); } catch { dados = s.slice(2); }
      bilhetes.push({ saida: i, ...textoOuHex(dados), bytes: dados.length });
    }
    const inscricoes = [];
    for (let i = 0; i < tx.inputsLength; i++) {
      const w = tx.getInput(i).finalScriptWitness;
      if (!w) continue;
      let lidas;
      try { lidas = ord.parseWitness(w); } catch { lidas = undefined; }
      (lidas || []).forEach((x, n) => inscricoes.push({
        entrada: i, ordem: n, tipo: x.tags.contentType || "", codificacao: x.tags.contentEncoding || "",
        corpo: x.body, bytes: x.body.length, sha256: hex.encode(sha256(x.body)),
      }));
    }
    return { txid: tx.id, vsize: tx.vsize, bilhetes, inscricoes };
  }

  // O primeiro bloco do Bitcoin (2009): confere o hash do cabeçalho e tira o texto que o Satoshi deixou
  function lerGenese(bloco) {
    const { sha256, hex } = L();
    const cab = bloco.slice(0, 80);
    const hashBloco = hex.encode(sha256(sha256(cab)).reverse());
    let p = 80;
    const varint = () => { const v = bloco[p++]; if (v < 0xfd) return v; const n = v === 0xfd ? 2 : v === 0xfe ? 4 : 8; let x = 0; for (let i = 0; i < n; i++) x += bloco[p + i] * 2 ** (8 * i); p += n; return x; };
    varint(); // nº de transações
    p += 4; // versão da transação
    varint(); // nº de entradas
    p += 36; // entrada "vinda do nada" (moedas novas)
    const tam = varint();
    const script = bloco.slice(p, p + tam);
    // O script de entrada é uma lista de "empurrões" de dados: o texto é o maior empurrão legível
    let melhor = "";
    for (let q = 0; q < script.length;) {
      const op = script[q++];
      let tam = 0;
      if (op >= 1 && op <= 75) tam = op;
      else if (op === 0x4c) tam = script[q++];
      else if (op === 0x4d) { tam = script[q] | (script[q + 1] << 8); q += 2; }
      else continue;
      const dados = script.slice(q, q + tam);
      q += tam;
      if (dados.every((b) => b >= 32 && b < 127) && dados.length > melhor.length) melhor = String.fromCharCode(...dados);
    }
    return { hashBloco, confere: hashBloco === GENESE, texto: melhor };
  }

  // Quanto custaria na rede de verdade (vbytes × taxa de lá)
  function custoNaRedeDeVerdade(vsize, satsPorVbyte, reaisPorBtc) {
    const sats = Math.ceil(vsize * satsPorVbyte);
    return { sats, reais: reaisPorBtc > 0 ? (sats / 1e8) * reaisPorBtc : null };
  }

  g.LabNucleo = { REDES, BILHETE_MAX, INSCRICAO_MAX, POSTAGEM, GENESE, GENESE_TX, novaChave, carteira, montarBilhete, montarInscricao, lerTransacao, lerGenese, custoNaRedeDeVerdade };
})(typeof globalThis !== "undefined" ? globalThis : this);
