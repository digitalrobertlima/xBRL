// Página /baixar/: links certos, sem script, sem promessa de rendimento, sem pedir palavras.
import fs from "node:fs";
const html = fs.readFileSync(new URL("../baixar/index.html", import.meta.url), "utf8");
let falhas = 0;
const ok = (nome, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${nome}`); if (!cond) falhas++; };
const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const apks = links.filter((l) => l.endsWith(".apk"));
ok("tem botão de baixar", apks.length >= 2);
ok("APK só das releases do xBRL (tag fixa android)", apks.every((l) => l.startsWith("https://github.com/digitalrobertlima/xBRL/releases/download/android/")));
ok("links externos só GitHub do xBRL e WhatsApp do dono", links.filter((l) => /^https?:/.test(l)).every((l) => l.startsWith("https://github.com/digitalrobertlima/xBRL") || l.startsWith("https://wa.me/5531982313684")));
ok("sem JavaScript", !/<script/i.test(html) && /script-src 'none'/.test(html));
ok("CSP sem rede", /connect-src 'none'/.test(html));
ok("sem promessa de rendimento", !/(\d+\s*%\s*(a\.a|ao ano)|APY|rende\b|lucro garantido)/i.test(html));
ok("avisa que não é auditado", /auditoria/i.test(html));
ok("nunca pede para digitar palavras num site", !/<input|<form|<textarea/i.test(html));
ok("diz que quem pede as palavras é golpista", /golpista/i.test(html));
ok("explica a senha extra", /senha extra errada não dá erro/i.test(html));
if (falhas) { console.error(`${falhas} falha(s)`); process.exit(1); }
console.log("Tudo certo");
