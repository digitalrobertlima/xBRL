// Cartaz com QR da pesquisa: gerado no aparelho (vendor/qrcode.mjs, MIT), sem serviço de fora.
import qrcode from "../wallet/src/vendor/qrcode.mjs";

export const ENDERECO = "https://digitalrobertlima.github.io/xBRL/pesquisa/";

const q = qrcode(0, "M");
q.addData(ENDERECO);
q.make();
document.getElementById("qr").innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
document.getElementById("link").textContent = ENDERECO.replace(/^https:\/\//, "");
document.getElementById("imprimir").addEventListener("click", () => window.print());
