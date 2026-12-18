// Cartaz e cartõezinhos com QR da pesquisa: gerado no aparelho (vendor/qrcode.mjs, MIT), sem serviço de fora.
import qrcode from "../wallet/src/vendor/qrcode.mjs";

export const ENDERECO = "https://digitalrobertlima.github.io/xBRL/pesquisa/";

const q = qrcode(0, "M");
q.addData(ENDERECO);
q.make();
const svg = q.createSvgTag({ cellSize: 6, margin: 1, scalable: true });
for (const el of document.querySelectorAll(".qr-slot")) el.innerHTML = svg;
for (const el of document.querySelectorAll(".link-slot")) el.textContent = ENDERECO.replace(/^https:\/\//, "");
document.getElementById("imprimir").addEventListener("click", () => window.print());
