// Teste da tela do Laboratório num navegador de celular, com o mempool.space simulado.
// Confere: lê o bloco 0, cria a carteira de teste, grava bilhete e inscrição miniaturizada (brotli em
// WebAssembly, sob a CSP da página), o que foi enviado lê de volta igual, sem erro de JavaScript nem de CSP.
// Rodar (usa o Playwright da Caixa Forte): node tests/laboratorio-tela.test.mjs
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliDecompressSync } from "node:zlib";
import vm from "node:vm";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(join(raiz, "caixa", "package.json"))("playwright");
vm.runInThisContext(await readFile(join(raiz, "laboratorio/vendor/lab-btc.js"), "utf8"));
vm.runInThisContext(await readFile(join(raiz, "laboratorio/nucleo.js"), "utf8"));
const N = globalThis.LabNucleo, { hex } = globalThis.LabBtc;

const tipos = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".png": "image/png" };
const servidor = createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const corpo = await readFile(join(raiz, p.endsWith("/") ? p + "index.html" : p));
    res.writeHead(200, { "content-type": tipos[extname(p.endsWith("/") ? "x.html" : p)] || "application/octet-stream" });
    res.end(corpo);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const porta = servidor.address().port;

let falhas = 0, total = 0;
const ok = (nome, cond, extra = "") => { total++; if (cond) console.log(`PASS  ${nome}`); else { falhas++; console.log(`FAIL  ${nome} ${extra}`); } };

const GENESE = hex.decode("0100000000000000000000000000000000000000000000000000000000000000000000003ba3edfd7a7b12b27ac72c3e67768f617fc81bc3888a51323a9fb8aa4b1e5e4a29ab5f49ffff001d1dac2b7c0101000000010000000000000000000000000000000000000000000000000000000000000000ffffffff4d04ffff001d0104455468652054696d65732030332f4a616e2f32303039204368616e63656c6c6f72206f6e206272696e6b206f66207365636f6e64206261696c6f757420666f722062616e6b73ffffffff0100f2052a01000000434104678afdb0fe5548271967f1a67130b7105cd6a828e03909a67962e0ea1f61deb649f6bc3f4cef38c4f35504e51ec112de5c384df7ba0b8d578a4c702b6bf11d5fac00000000");
const enviadas = new Map(); // txid → hex
const ordem = [];
let gastas = new Set();
let naVerdade = 0;

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const erros = [], csp = [];
pagina.on("pageerror", (e) => erros.push(e.message));
pagina.on("console", (m) => { if (m.type() === "error") (/Content Security Policy/i.test(m.text()) ? csp : erros).push(m.text()); });

await pagina.route("https://economia.awesomeapi.com.br/**", (r) => r.fulfill({ json: { BTCBRL: { bid: "262000" } } }));
await pagina.route("https://mempool.space/**", async (route) => {
  const u = new URL(route.request().url()), p = u.pathname;
  if (route.request().method() === "POST" && p.startsWith("/api/")) naVerdade++;
  if (p.endsWith("/v1/fees/recommended")) return route.fulfill({ json: { fastestFee: 5, halfHourFee: p.startsWith("/api") ? 4 : 1, hourFee: 3, economyFee: 2, minimumFee: 1 } });
  if (p === `/api/block/${N.GENESE}/header`) return route.fulfill({ body: Buffer.from(GENESE.slice(0, 80)).toString("hex"), contentType: "text/plain" });
  if (p === `/api/tx/${N.GENESE_TX}/hex`) return route.fulfill({ body: Buffer.from(GENESE.slice(81)).toString("hex"), contentType: "text/plain" });
  if (p === `/api/block/${N.GENESE}/raw`) { naVerdade++; return route.fulfill({ status: 500, body: "binário não deve ser pedido" }); }
  let m = p.match(/^\/(testnet4|signet)\/api\/address\/(tb1[a-z0-9]+)\/utxo$/);
  if (m) {
    const c = N.carteira(await pagina.evaluate(() => globalThis.__lab.S.chave));
    if (m[2] !== c.endereco) return route.fulfill({ json: [] });
    const lista = [{ txid: "ab".repeat(32), vout: 0, value: 50_000, status: { confirmed: true } }].filter((u) => !gastas.has(`${u.txid}:${u.vout}`));
    for (const [txid, h] of enviadas) { // troco das transações enviadas volta como moeda
      const tx = globalThis.LabBtc.btc.Transaction.fromRaw(hex.decode(h), { allowUnknownOutputs: true, allowUnknownInputs: true, disableScriptCheck: true });
      for (let i = 0; i < tx.outputsLength; i++) if (hex.encode(tx.getOutput(i).script) === hex.encode(c.pagar.script) && !gastas.has(`${txid}:${i}`)) lista.push({ txid, vout: i, value: Number(tx.getOutput(i).amount) });
    }
    return route.fulfill({ json: lista });
  }
  if (route.request().method() === "POST" && /^\/(testnet4|signet)\/api\/tx$/.test(p)) {
    const h = route.request().postData();
    const tx = globalThis.LabBtc.btc.Transaction.fromRaw(hex.decode(h), { allowUnknownOutputs: true, allowUnknownInputs: true, disableScriptCheck: true });
    for (let i = 0; i < tx.inputsLength; i++) gastas.add(`${hex.encode(tx.getInput(i).txid)}:${tx.getInput(i).index}`);
    enviadas.set(tx.id, h); ordem.push(tx.id);
    return route.fulfill({ body: tx.id, contentType: "text/plain" });
  }
  m = p.match(/^\/(testnet4|signet|api)\/?(?:api\/)?tx\/([0-9a-f]{64})\/hex$/);
  if (m && enviadas.has(m[2])) return route.fulfill({ body: enviadas.get(m[2]), contentType: "text/plain" });
  return route.fulfill({ status: 404, body: "" });
});

// Bloco 0 com a rede educada LIGADA (como no site de verdade): ela guarda respostas como texto e estraga binário (/raw)
await pagina.goto(`http://127.0.0.1:${porta}/laboratorio/?educada=1`);
await pagina.click('[data-acao="genese"]');
await pagina.waitForSelector(".satoshi");
ok("bloco 0 (rede educada ligada): mostra a manchete e confirma o hash", (await pagina.textContent(".satoshi")).includes("Chancellor on brink") && (await pagina.textContent("#genese")).includes("confere"));
// O resto do fluxo, no modo rápido (sem a fila da rede educada)
await pagina.goto(`http://127.0.0.1:${porta}/laboratorio/`);

await pagina.click('[data-acao="criar"]');
await pagina.waitForSelector(".end-teste");
await pagina.waitForFunction(() => globalThis.__lab.S.saldo === 50000);
ok("carteira de teste: endereço tb1q, QR e saldo", /^tb1q/.test((await pagina.textContent(".end-teste .codigo")).trim()) && (await pagina.isVisible(".qr svg")) && (await pagina.textContent(".saldo-teste")).includes("50.000"));

await pagina.fill("#bilhete", "Robert esteve aqui");
ok("bilhete: conta os bytes e mostra o custo na rede de verdade em reais", (await pagina.textContent("#bilhete-bytes")) === "18" && /R\$/.test(await pagina.textContent("#bilhete-custo")));
await pagina.click('[data-acao="bilhete"]');
await pagina.waitForSelector("#bilhete-res .ok");
const tBilhete = ordem.at(-1);
ok("bilhete: o que foi enviado tem o texto num OP_RETURN", N.lerTransacao(enviadas.get(tBilhete)).bilhetes[0]?.texto === "Robert esteve aqui");
await pagina.waitForSelector("#bilhete-res .voltou", { timeout: 60_000 });
ok("bilhete: leu de volta e conferiu", (await pagina.textContent("#bilhete-res .voltou")).includes("voltou igualzinho"));

await pagina.waitForFunction((t) => globalThis.__lab.S.utxos.some((u) => u.txid === t), tBilhete, { timeout: 15_000 });
const texto = "Laboratório BRLS: primeira inscrição. ".repeat(40);
await pagina.fill("#ins-texto", texto);
await pagina.waitForFunction(() => /Miniaturizador/.test(document.querySelector("#ins-custo").textContent), null, { timeout: 15_000 });
ok("miniaturizador: mostra antes → depois (brotli em WebAssembly)", /% menor/.test(await pagina.textContent("#ins-custo")));
await pagina.click('[data-acao="inscricao"]');
await pagina.waitForSelector("#ins-res .ok >> nth=1");
const [tPrep, tRev] = ordem.slice(-2);
const lida = N.lerTransacao(enviadas.get(tRev)).inscricoes[0];
ok("inscrição: preparar e depois revelar (2 envios, nessa ordem)", lida && globalThis.LabBtc.hex.encode(globalThis.LabBtc.btc.Transaction.fromRaw(hex.decode(enviadas.get(tRev)), { allowUnknownInputs: true, disableScriptCheck: true }).getInput(0).txid) === tPrep);
ok("inscrição: comprimida com brotli e volta igual ao texto", lida.codificacao === "br" && brotliDecompressSync(lida.corpo).toString("utf8") === texto);
await pagina.waitForSelector("#ins-res .voltou", { timeout: 60_000 });
ok("inscrição: leu de volta, mostrou o texto e a impressão digital bateu", (await pagina.textContent("#ins-res .voltou")).includes("impressão digital bate") && (await pagina.textContent("#ins-res .previa pre")).startsWith("Laboratório BRLS"));
await pagina.screenshot({ path: join(raiz, "tests", "laboratorio-tela.png"), fullPage: true });

ok("nada foi enviado para a rede de verdade", naVerdade === 0 && enviadas.size === 3);
ok("sem erros de JavaScript", erros.length === 0, erros.join(" | "));
ok("sem violação de CSP", csp.length === 0, csp.join(" | "));

await navegador.close();
servidor.close();
console.log(`\n${total - falhas}/${total} verificações passaram.`);
process.exit(falhas ? 1 : 0);
