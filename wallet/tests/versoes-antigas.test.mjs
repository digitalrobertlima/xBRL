// Testes de segurança das versões antigas (sem internet). Rodar: node wallet/tests/versoes-antigas.test.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { validarVersao, carregarVersoesAntigas, conferirNaRede, minimoAoEmitir } from "../src/versoes-antigas.js";

const aqui = dirname(fileURLToPath(import.meta.url));
const dep = (n) => join(aqui, "../src/deployments", n);
const E0 = createRequire(import.meta.url)("../src/vendor/ethers.umd.min.js");
const lerJson = (n) => JSON.parse(readFileSync(dep(n), "utf8"));

let falhas = 0;
const ok = (nome, cond, extra = "") => {
  console.log(`${cond ? "ok  " : "FAIL"} ${nome}${cond ? "" : "  -> " + extra}`);
  if (!cond) falhas++;
};

const TESOURO = "0x2F8Fe2689411Bb336301AD4f2DC4077D433F43d1";
const atual = lerJson("137.json");
const beta = lerJson("137-beta.json");
const ctx = { chainId: 137, atual, tesouro: TESOURO };
const ent = { nome: "beta", arquivo: "137-beta.json", estado: "resgate" };
const clone = (o) => JSON.parse(JSON.stringify(o));
const A = (n) => E0.getAddress("0x" + n.toString(16).padStart(40, "0"));

// ---- validarVersao
ok("arquivo real da beta é aceito", validarVersao(E0, ent, beta, ctx).ok);
ok("estado perigosa também é lido (a carteira só não oferece)", validarVersao(E0, { ...ent, estado: "perigosa" }, beta, ctx).ok);
ok("estado inventado é recusado", !validarVersao(E0, { ...ent, estado: "liberado" }, beta, ctx).ok);
ok("sem estado é recusado", !validarVersao(E0, { nome: "x" }, beta, ctx).ok);
ok("a própria versão atual é recusada (xBRL)", !validarVersao(E0, ent, { ...beta, xBRL: atual.xBRL }, ctx).ok);
ok("a própria versão atual é recusada (Reserva)", !validarVersao(E0, ent, { ...beta, ReservaBRL: atual.ReservaBRL }, ctx).ok);
ok("tesouro diferente é recusado", !validarVersao(E0, ent, { ...beta, treasury: A(7) }, ctx).ok);
ok("sem tesouro é recusado", !validarVersao(E0, ent, { ...beta, treasury: undefined }, ctx).ok);
ok("rede diferente é recusada", !validarVersao(E0, ent, { ...beta, chainId: 1 }, ctx).ok);
ok("endereço zero é recusado", !validarVersao(E0, ent, { ...beta, ReservaBRL: E0.ZeroAddress }, ctx).ok);
ok("token igual à Reserva é recusado", !validarVersao(E0, ent, { ...beta, ReservaBRL: beta.xBRL }, ctx).ok);
const errado = (() => { const a = beta.xBRL; const k = [...a].findIndex((ch, n) => n > 1 && /[a-fA-F]/.test(ch)); return a.slice(0, k) + (a[k] === a[k].toUpperCase() ? a[k].toLowerCase() : a[k].toUpperCase()) + a.slice(k + 1); })();
ok("endereço com checksum errado é recusado", errado !== beta.xBRL && !validarVersao(E0, ent, { ...beta, xBRL: errado }, ctx).ok);
ok("texto no lugar de endereço é recusado", !validarVersao(E0, ent, { ...beta, xBRL: "0xabc" }, ctx).ok);
ok("lastros vazios são recusados", !validarVersao(E0, ent, { ...beta, lastros: [] }, ctx).ok);
ok("lastros repetidos são recusados", !validarVersao(E0, ent, { ...beta, lastros: [beta.lastros[0], beta.lastros[0]] }, ctx).ok);
ok("lastros demais são recusados", !validarVersao(E0, ent, { ...beta, lastros: Array.from({ length: 9 }, (_, i) => A(100 + i)) }, ctx).ok);
ok("nome com HTML é recusado", !validarVersao(E0, { ...ent, nome: "<img src=x onerror=alert(1)>" }, beta, ctx).ok);
ok("null é recusado", !validarVersao(E0, ent, null, ctx).ok && !validarVersao(E0, null, beta, ctx).ok);

// ---- carregarVersoesAntigas: só arquivos do repositório, nada de caminho de fora
const base = pathToFileURL(join(aqui, "../src/x.js"));
const pedidos = [];
function buscarCom(manifesto, extras = {}) {
  return async (url) => {
    const nome = String(url);
    pedidos.push(nome);
    const arq = nome.split("/deployments/")[1];
    const corpo = arq === "137-antigas.json" ? manifesto : extras[arq] ?? (/^[0-9]+-[a-z0-9-]+\.json$/.test(arq || "") ? (() => { try { return lerJson(arq); } catch { return null; } })() : null);
    return { ok: corpo != null, json: async () => corpo };
  };
}
const manifestoMau = { versoes: [
  { nome: "x", arquivo: "../../evil.json", estado: "resgate" },
  { nome: "x", arquivo: "https://evil.example/137-a.json", estado: "resgate" },
  { nome: "x", arquivo: "//evil.example/137-a.json", estado: "resgate" },
  { nome: "x", arquivo: "1-outra-rede.json", estado: "resgate" },
  { nome: "x", arquivo: "137-%2e%2e.json", estado: "resgate" },
  { nome: "x", arquivo: 5, estado: "resgate" },
  { nome: "beta", arquivo: "137-beta.json", estado: "resgate" },
] };
let lista = await carregarVersoesAntigas(E0, 137, atual, TESOURO, buscarCom(manifestoMau), base);
ok("manifesto malicioso: só a versão boa entra", lista.length === 1 && lista[0].nome === "beta", JSON.stringify(lista.map((l) => l.nome)));
ok("nenhum pedido saiu da pasta deployments", pedidos.every((p) => p.startsWith(String(new URL("./deployments/", base)))), pedidos.join(" | "));
lista = await carregarVersoesAntigas(E0, 137, atual, TESOURO, async () => ({ ok: false }), base);
ok("sem manifesto: lista vazia", lista.length === 0);
lista = await carregarVersoesAntigas(E0, 137, atual, TESOURO, async () => { throw new Error("rede"); }, base);
ok("erro de rede: lista vazia, sem quebrar", lista.length === 0);
lista = await carregarVersoesAntigas(E0, 137, atual, TESOURO, buscarCom({ versoes: Array.from({ length: 30 }, () => ({ nome: "beta", arquivo: "137-beta.json", estado: "resgate" })) }), base);
ok("no máximo 8 versões lidas", lista.length === 8, String(lista.length));
const oficial = await carregarVersoesAntigas(E0, 137, atual, TESOURO, buscarCom(lerJson("137-antigas.json")), base);
ok("o manifesto real do repositório carrega", oficial.length >= 1 && oficial.every((v) => v.estado === "resgate" || v.estado === "perigosa"));

// ---- conferirNaRede: o contrato antigo tem que ser mesmo o que o arquivo diz
const v = validarVersao(E0, ent, beta, ctx).versao;
function falsoE({ codigo = "0x60", reservaDoToken = v.ReservaBRL, tokenDaReserva = v.xBRL, tesouro = TESOURO, lastros = v.lastros, quebra = false } = {}) {
  return {
    ...E0,
    Contract: class {
      constructor(end) { this.end = end; }
      async reserva() { if (quebra) throw new Error("x"); return reservaDoToken; }
      async XBRL() { return tokenDaReserva; }
      async CREATOR_TREASURY() { return tesouro; }
      async listaLastros() { return lastros; }
    },
  };
}
const prov = (codigo = "0x60") => ({ getCode: async () => codigo });
const ABIS = { xBRL: [], ReservaBRL: [] };
ok("contrato conferido na rede: aceito", (await conferirNaRede(falsoE(), v, prov(), ABIS, TESOURO)).ok);
ok("sem código no endereço: recusado", !(await conferirNaRede(falsoE(), v, prov("0x"), ABIS, TESOURO)).ok);
ok("token aponta para outra Reserva: recusado", !(await conferirNaRede(falsoE({ reservaDoToken: A(9) }), v, prov(), ABIS, TESOURO)).ok);
ok("Reserva aponta para outro token: recusado", !(await conferirNaRede(falsoE({ tokenDaReserva: A(9) }), v, prov(), ABIS, TESOURO)).ok);
ok("tesouro diferente na rede: recusado", !(await conferirNaRede(falsoE({ tesouro: A(9) }), v, prov(), ABIS, TESOURO)).ok);
ok("lastro a mais na rede: recusado", !(await conferirNaRede(falsoE({ lastros: [...v.lastros, A(9)] }), v, prov(), ABIS, TESOURO)).ok);
ok("lastro trocado na rede: recusado", !(await conferirNaRede(falsoE({ lastros: [A(9), ...v.lastros.slice(1)] }), v, prov(), ABIS, TESOURO)).ok);
ok("erro ao consultar: recusado (na dúvida, não usa)", !(await conferirNaRede(falsoE({ quebra: true }), v, prov(), ABIS, TESOURO)).ok);

// ---- piso de emissão
ok("piso de emissão é 99,5%", minimoAoEmitir(10_000n) === 9_950n);

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
