// Teste do Laboratório (laboratorio/): monta bilhete e inscrição com moedas falsas, lê de volta,
// confere o primeiro bloco do Bitcoin e as travas (só redes de teste, limites, CSP da página).
// Rodar: node tests/laboratorio.test.mjs
import { readFile } from "node:fs/promises";
import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import { createHash, webcrypto } from "node:crypto";
import vm from "node:vm";

const raiz = new URL("../laboratorio/", import.meta.url);
if (!globalThis.crypto) globalThis.crypto = webcrypto;
vm.runInThisContext(await readFile(new URL("vendor/lab-btc.js", raiz), "utf8"));
vm.runInThisContext(await readFile(new URL("nucleo.js", raiz), "utf8"));
const N = globalThis.LabNucleo, { btc, hex, utf8 } = globalThis.LabBtc;

let falhas = 0, total = 0;
const ok = (nome, cond, extra = "") => { total++; if (cond) console.log(`PASS  ${nome}`); else { falhas++; console.log(`FAIL  ${nome} ${extra}`); } };
const erro = (fn) => { try { fn(); return ""; } catch (e) { return String(e.message || e); } };
const sha = (b) => createHash("sha256").update(b).digest("hex");

// ------------------------------------------------------------ carteira
const chave = "07".repeat(32);
const c = N.carteira(chave);
ok("carteira de teste: endereço tb1q (pagar) e tb1p (guardar inscrições)", c.endereco.startsWith("tb1q") && c.enderecoInscricoes.startsWith("tb1p"));
ok("chave nova tem 32 bytes aleatórios", /^[0-9a-f]{64}$/.test(N.novaChave()) && N.novaChave() !== N.novaChave());
const utxos = [{ txid: "aa".repeat(32), vout: 0, value: 20_000 }, { txid: "bb".repeat(32), vout: 1, value: 3_000 }];

// ------------------------------------------------------------ bilhete
const b = N.montarBilhete({ rede: "testnet4", chave, utxos, texto: "Robert esteve aqui", satsPorVbyte: 2 });
const lidoB = N.lerTransacao(b.hex);
ok("bilhete: o texto volta igual ao ler a transação", lidoB.bilhetes.length === 1 && lidoB.bilhetes[0].texto === "Robert esteve aqui");
ok("bilhete: taxa = tamanho × taxa escolhida", Number(b.taxa) >= Math.ceil(b.vsize * 2) && Number(b.taxa) <= Math.ceil(b.vsize * 2) + 294);
const tx = btc.Transaction.fromRaw(hex.decode(b.hex), { allowUnknownOutputs: true });
const saidas = Array.from({ length: tx.outputsLength }, (_, i) => tx.getOutput(i));
ok("bilhete: usa só a moeda maior e devolve o troco para a própria carteira", b.entradas === 1 && saidas[1].amount === 20_000n - b.taxa && hex.encode(saidas[1].script) === hex.encode(c.pagar.script));
ok("bilhete: a saída do texto não leva dinheiro", saidas[0].amount === 0n && saidas[0].script[0] === 0x6a);
ok("bilhete: mais de 80 bytes é recusado", /limite é 80/.test(erro(() => N.montarBilhete({ rede: "testnet4", chave, utxos, texto: "x".repeat(81), satsPorVbyte: 1 }))));
ok("bilhete: acentos contam em bytes (é = 2)", /82 bytes/.test(erro(() => N.montarBilhete({ rede: "signet", chave, utxos, texto: "é".repeat(41), satsPorVbyte: 1 }))));
ok("bilhete: sem moedas, explica a torneira", /torneira/.test(erro(() => N.montarBilhete({ rede: "testnet4", chave, utxos: [], texto: "oi", satsPorVbyte: 1 }))));
ok("bilhete: moedas que não pagam a taxa são recusadas", /insuficientes/.test(erro(() => N.montarBilhete({ rede: "testnet4", chave, utxos: [{ txid: "cc".repeat(32), vout: 0, value: 150 }], texto: "oi", satsPorVbyte: 2 }))));

// ------------------------------------------------------------ só redes de teste
for (const rede of ["mainnet", "bitcoin", ""]) {
  ok(`recusa escrever na rede "${rede || "vazia"}"`, /só escreve nas redes de teste/.test(erro(() => N.montarBilhete({ rede, chave, utxos, texto: "oi", satsPorVbyte: 1 }))));
}
ok("a rede de verdade existe só para ler", N.REDES.mainnet.teste === false && N.REDES.testnet4.teste && N.REDES.signet.teste);

// ------------------------------------------------------------ inscrição
const texto = utf8.decode("Primeira inscrição do Laboratório BRLS. Feito no Brasil, com calma e com testes.");
const i1 = N.montarInscricao({ rede: "signet", chave, utxos, corpo: texto, tipo: "text/plain;charset=utf-8", satsPorVbyte: 1 });
const prep = btc.Transaction.fromRaw(hex.decode(i1.preparar.hex), { allowUnknownOutputs: true });
const rev = btc.Transaction.fromRaw(hex.decode(i1.revelar.hex), { allowUnknownOutputs: true, allowUnknownInputs: true, disableScriptCheck: true });
ok("inscrição: a revelação gasta a saída 0 da preparação", hex.encode(rev.getInput(0).txid) === i1.preparar.txid && rev.getInput(0).index === 0);
ok("inscrição: preparação manda para um endereço Taproot de teste (tb1p)", i1.enderecoEnvelope.startsWith("tb1p") && btc.Address(btc.TEST_NETWORK).encode(btc.OutScript.decode(prep.getOutput(0).script)) === i1.enderecoEnvelope);
ok("inscrição: a revelação guarda 546 sats na carteira de inscrições (tb1p)", rev.getOutput(0).amount === 546n && hex.encode(rev.getOutput(0).script) === hex.encode(c.guardar.script));
ok("inscrição: o envelope paga exatamente a taxa da revelação + 546", prep.getOutput(0).amount === 546n + i1.revelar.taxa && Number(i1.revelar.taxa) >= i1.revelar.vsize);
const lidoI = N.lerTransacao(i1.revelar.hex);
ok("inscrição: ler a revelação devolve o mesmo conteúdo (hash igual)", lidoI.inscricoes.length === 1 && lidoI.inscricoes[0].sha256 === sha(texto) && lidoI.inscricoes[0].tipo.startsWith("text/plain"));
ok("inscrição: id = txid da revelação + i0", i1.idInscricao === `${i1.revelar.txid}i0` && lidoI.txid === i1.revelar.txid);
ok("inscrição: o conteúdo fica na testemunha (paga 1/4 por byte)", i1.revelar.vsize < texto.length / 4 + 200);

// Miniaturizada (brotli): o explorador abre sozinho pela marca contentEncoding = br
const html = utf8.decode(`<!doctype html><html><body>${"<p>Olá, Bitcoin! Laboratório BRLS.</p>".repeat(60)}</body></html>`);
const br = new Uint8Array(brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }));
const i2 = N.montarInscricao({ rede: "testnet4", chave, utxos, corpo: br, tipo: "text/html;charset=utf-8", comprimido: true, satsPorVbyte: 1 });
const lidoI2 = N.lerTransacao(i2.revelar.hex).inscricoes[0];
ok("miniaturizada: marca 'br' e o conteúdo volta igual depois de descomprimir", lidoI2.codificacao === "br" && sha(brotliDecompressSync(lidoI2.corpo)) === sha(html));
const sem = N.montarInscricao({ rede: "testnet4", chave, utxos, corpo: html, tipo: "text/html;charset=utf-8", satsPorVbyte: 1 });
ok(`miniaturizada: fica mais barata (${sem.revelar.vsize} → ${i2.revelar.vsize} vB)`, i2.revelar.vsize < sem.revelar.vsize / 3);
ok("inscrição: acima de 60 KB é recusada", /60 KB/.test(erro(() => N.montarInscricao({ rede: "testnet4", chave, utxos, corpo: new Uint8Array(60_001), satsPorVbyte: 1 }))));
ok("inscrição: recusa a rede de verdade", /só escreve nas redes de teste/.test(erro(() => N.montarInscricao({ rede: "mainnet", chave, utxos, corpo: texto, satsPorVbyte: 1 }))));

// ------------------------------------------------------------ o bloco 0 (Satoshi, 2009)
const genese = hex.decode(
  "0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c" +
  "0101000000010000000000000000000000000000000000000000000000000000000000000000ffffffff4d04ffff001d0104455468652054696d65732030332f4a616e2f32303039204368616e63656c6c6f72206f6e206272696e6b206f66207365636f6e64206261696c6f757420666f722062616e6b73ffffffff0100f2052a01000000434104678afdb0fe5548271967f1a67130b7105cd6a828e03909a67962e0ea1f61deb649f6bc3f4cef38c4f35504e51ec112de5c384df7ba0b8d578a4c702b6bf11d5fac00000000");
const g = N.lerGenese(genese);
ok("bloco 0: o hash do cabeçalho confere com o bloco do Satoshi", g.confere, g.hashBloco);
ok("bloco 0: tira a manchete do The Times", g.texto === "The Times 03/Jan/2009 Chancellor on brink of second bailout for banks", g.texto);
const g2 = N.lerGenese(Uint8Array.from(genese, (x, i) => (i === 5 ? x ^ 1 : x)));
ok("bloco 0: um byte mexido e o hash não confere mais", !g2.confere);

// ------------------------------------------------------------ custo na rede de verdade
const custo = N.custoNaRedeDeVerdade(1000, 2, 262_000);
ok("custo: 1000 vB a 2 sat/vB = 2000 sats ≈ R$ 5,24", custo.sats === 2000 && Math.abs(custo.reais - 5.24) < 0.01);
ok("custo: sem cotação, não inventa reais", N.custoNaRedeDeVerdade(100, 1, 0).reais === null);

// ------------------------------------------------------------ página
const pag = await readFile(new URL("index.html", raiz), "utf8");
const csp = pag.match(/Content-Security-Policy" content="([^"]+)"/)?.[1] || "";
const conecta = csp.match(/connect-src ([^;]+)/)?.[1].trim().split(/\s+/) || [];
ok("CSP: só fala com o próprio site, o mempool.space e a cotação", conecta.every((x) => ["'self'", "https://mempool.space", "https://economia.awesomeapi.com.br"].includes(x)) && conecta.includes("https://mempool.space"), conecta.join(" "));
ok("CSP: scripts só do próprio site (WebAssembly só para o brotli)", /script-src 'self' 'wasm-unsafe-eval';/.test(csp) && !/unsafe-inline'[^;]*script|script-src[^;]*https?:/.test(csp));
ok("página: carrega a rede educada antes de tudo", pag.indexOf("rede-educada.js") > 0 && pag.indexOf("rede-educada.js") < pag.indexOf("lab.js"));
ok("página: avisa que é só rede de teste e moeda sem valor", /só redes de teste/i.test(pag) && /sem valor/i.test(pag));
ok("página: nunca pede as palavras da carteira de verdade", !/12 palavras|24 palavras|frase-semente/i.test(pag.replace(/nunca[^.]*\./gi, "")));
const lab = await readFile(new URL("lab.js", raiz), "utf8");
ok("lab.js: todo texto de fora passa por esc()", /const esc =/.test(lab) && !/innerHTML\s*=\s*[^`]*\$\{(?!esc\()/.test(lab));
ok("lab.js: a rede de verdade só é usada para ler", !/montar(Bilhete|Inscricao)\(\{\s*rede:\s*"mainnet"/.test(lab));

console.log(`\n${total - falhas}/${total} verificações passaram.`);
process.exit(falhas ? 1 : 0);
