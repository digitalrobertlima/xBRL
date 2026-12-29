// Texto para colar numa IA: cabe no limite, avisa dos riscos e não leva nada da carteira.
import fs from "node:fs";
import { RESUMO_IA, TETO_IA } from "../src/resumo-ia.js";
let falhas = 0;
const ok = (nome, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${nome}`); if (!cond) falhas++; };
ok(`cabe em ${TETO_IA} letras (${RESUMO_IA.length})`, TETO_IA === 1500 && RESUMO_IA.length <= TETO_IA);
ok("texto fixo, sem endereço de carteira", !/0x[0-9a-f]{6}|bc1/i.test(RESUMO_IA));
ok("manda a IA não pedir as palavras", /não me peça minhas palavras/.test(RESUMO_IA));
ok("avisa que não é auditado e que não rende", /não passaram por auditoria/.test(RESUMO_IA) && /Não rende juros/.test(RESUMO_IA));
const app = fs.readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const acoes = app.slice(app.indexOf('case "ia":'), app.indexOf('case "copiar-end":'));
ok("a tela só usa o texto fixo", acoes.includes("writeText(RESUMO_IA)") && !/\bS\.|\bK\./.test(acoes));
ok("o arquivo funciona sem internet (sw.js)", fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8").includes('"./src/resumo-ia.js"'));
if (falhas) { console.error(`${falhas} falha(s)`); process.exit(1); }
console.log("Tudo certo");
