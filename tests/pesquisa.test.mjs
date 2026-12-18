// Pesquisa de rua: todo caminho termina, é curto, não fala de BRLS e o link do WhatsApp sai certo.
import { PERGUNTAS, INICIO, FIM, NUMERO, MAX_TEXTO, proxima, montarMensagem, linkWhatsApp } from "../pesquisa/perguntas.js";
import fs from "node:fs";

let falhas = 0;
const ok = (nome, cond, det = "") => { console.log((cond ? "PASS" : "FAIL") + "  " + nome + (det ? "  -> " + det : "")); if (!cond) falhas++; };

// 1. Toda pergunta aponta para perguntas que existem.
const ids = Object.keys(PERGUNTAS);
const alvos = [];
for (const id of ids) {
  const p = PERGUNTAS[id];
  if (p.tipo === "escolha") for (const op of p.opcoes) alvos.push([id, proxima(id, op.id)]);
  if (p.tipo === "texto") alvos.push([id, proxima(id, "algo")], [id, proxima(id, "")]);
}
const quebrados = alvos.filter(([, a]) => !PERGUNTAS[a]);
ok("todo próximo passo existe", quebrados.length === 0, JSON.stringify(quebrados));

// 2. Todos os caminhos (contados sem guardar cada um: são milhões de combinações):
//    terminam no fim, sem laço, com no máximo 15 respostas.
const respostasDe = (id) => (PERGUNTAS[id].tipo === "escolha" ? PERGUNTAS[id].opcoes.map((o) => o.id) : ["x".repeat(MAX_TEXTO + 50), ""]);
const memo = new Map();
const alcancadas = new Set();
let semLaco = true;
function medir(id, pilha) {
  if (id === FIM) return { caminhos: 1, maior: 0 };
  if (pilha.has(id)) { semLaco = false; return { caminhos: 0, maior: 0 }; }
  alcancadas.add(id);
  if (memo.has(id)) return memo.get(id);
  pilha.add(id);
  let caminhos = 0, maior = 0;
  for (const r of respostasDe(id)) {
    const m = medir(proxima(id, r), pilha);
    caminhos += m.caminhos; maior = Math.max(maior, m.maior + 1);
  }
  pilha.delete(id);
  const res = { caminhos, maior };
  memo.set(id, res);
  return res;
}
const total = medir(INICIO, new Set());
ok("sem laço", semLaco);
ok("todos os caminhos terminam no fim", total.caminhos > 1000, `${total.caminhos.toLocaleString("pt-BR")} caminhos`);
ok("no máximo 14 perguntas + o 'Bora' no caminho mais longo (estudo SurveyMonkey)", total.maior <= 15, `${total.maior}`);
ok("toda pergunta é alcançável", ids.filter((i) => i !== FIM).every((i) => alcancadas.has(i)), ids.filter((i) => i !== FIM && !alcancadas.has(i)).join(","));
// Caminho mais longo, com os textos no limite, para testar a mensagem.
function maisLongo() {
  const h = []; let id = INICIO;
  while (id !== FIM) {
    const r = respostasDe(id).reduce((a, b) => (medir(proxima(id, b), new Set()).maior > medir(proxima(id, a), new Set()).maior ? b : a));
    h.push({ id, resposta: r }); id = proxima(id, r);
  }
  return h;
}
const longo = maisLongo();
ok("o caminho mais longo é o que foi medido", longo.length === total.maior, `${longo.length}`);
// Um caminho curto, pulando as perguntas de escrever.
function pulandoTextos() {
  const h = []; let id = INICIO;
  while (id !== FIM) { const r = PERGUNTAS[id].tipo === "texto" ? "" : respostasDe(id)[0]; h.push({ id, resposta: r }); id = proxima(id, r); }
  return h;
}
const curto = pulandoTextos();

// 3. Começa fácil e não vende nada.
ok("a primeira pergunta é de tocar, não de escrever", PERGUNTAS[INICIO].tipo === "escolha" && PERGUNTAS[proxima(INICIO, "bora")].tipo === "escolha");
const textoTodo = JSON.stringify(PERGUNTAS, (k, v) => (typeof v === "function" ? undefined : v));
ok("não fala de BRLS nem de Real Soberano (The Mom Test)", !/BRLS|Real Soberano|xBRL/i.test(textoTodo));
ok("não pergunta 'você usaria' (opinião sobre o futuro)", !/usaria|compraria|acha uma boa ideia/i.test(textoTodo));
ok("não pede nome, CPF nem telefone", !/seu nome\?|CPF|telefone|e-mail/i.test(textoTodo.replace("Não peço seu nome", "")));
const antesDoTexto = longo.findIndex((h) => PERGUNTAS[h.id].tipo === "texto");
ok("perguntas de escrever ficam para depois (nunca nas 5 primeiras)", antesDoTexto >= 5, `primeira na posição ${antesDoTexto + 1}`);
const curtas = ids.flatMap((i) => (i === INICIO || i === FIM ? [] : [PERGUNTAS[i].fala.at(-1)])).every((f) => f.split(/\s+/).length <= 14);
ok("perguntas curtas (até 14 palavras)", curtas);

// 4. A mensagem e o link.
const msg = montarMensagem(longo);
ok("mensagem começa identificando a pesquisa", msg.startsWith("Pesquisa de rua"));
ok("texto digitado é cortado no limite", !msg.includes("x".repeat(MAX_TEXTO + 1)));
ok("pergunta pulada não vai na mensagem", !/: *$/m.test(montarMensagem(curto)) && !montarMensagem(curto).includes("Maior problema"));
const link = linkWhatsApp(longo);
ok("link vai para o WhatsApp do Robert", link.startsWith(`https://wa.me/${NUMERO}?text=`) && NUMERO === "5531982313684");
ok("link curto o bastante para abrir no celular, mesmo no caminho mais longo e com textos no máximo", link.length < 4000, `${link.length} caracteres`);
ok("acentos e emojis vão codificados", !/[ \n•ç]/.test(link.split("?text=")[1]));
const pergunta = { id: "perda_conta", resposta: "golpe <script>alert(1)</script> & tal" };
ok("texto com símbolos vai inteiro e codificado", decodeURIComponent(linkWhatsApp([pergunta]).split("?text=")[1]).includes("<script>alert(1)</script> & tal"));

// 5. A página não fala com a internet e não guarda nada.
const ui = fs.readFileSync(new URL("../pesquisa/pesquisa.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../pesquisa/index.html", import.meta.url), "utf8");
ok("sem fetch, sem localStorage, sem cookie", !/fetch\(|localStorage|sessionStorage|document\.cookie|XMLHttpRequest|sendBeacon/.test(ui));
ok("nada vira HTML na conversa (só textContent)", !/innerHTML|insertAdjacentHTML|outerHTML/.test(ui));
ok("CSP proíbe qualquer conexão", /connect-src 'none'/.test(html));
ok("sem script ou fonte de fora", !/<script[^>]+src="https?:|<link[^>]+href="https?:/.test(html));

const cartaz = fs.readFileSync(new URL("../pesquisa/qr.html", import.meta.url), "utf8");
ok("cartaz não fala de BRLS, cripto nem prêmio (não contamina a resposta)", !/BRLS|cripto|bitcoin|pr[êe]mio|sorteio|ganhe/i.test(cartaz));
ok("cartaz sem rede e sem script de fora", /connect-src 'none'/.test(cartaz) && !/<script[^>]+src="https?:/.test(cartaz));

console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
