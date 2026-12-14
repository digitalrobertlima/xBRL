// O preço do gás não pode depender do "posto de gás" da Polygon (responde 403 pelo Tor e travava a emissão).
import fs from "node:fs";
import http from "node:http";
const src = fs.readFileSync(new URL("../src/vendor/ethers.umd.min.js", import.meta.url), "utf8");
const m = { exports: {} };
new Function("module", "exports", src)(m, m.exports);
globalThis.ethers = globalThis.ethers || m.exports;
const { ProvedorRotativo } = await import("../src/rpc.js");

let falhas = 0;
const ok = (nome, cond, det = "") => { console.log((cond ? "PASS" : "FAIL") + "  " + nome + (det ? "  -> " + det : "")); if (!cond) falhas++; };

const chamadas = [];
const srv = http.createServer((req, res) => {
  let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => {
    const j = JSON.parse(b); const um = (j) => {
      chamadas.push(j.method);
      const r = { eth_chainId: "0x89", eth_gasPrice: "0x" + (40n * 10n ** 9n).toString(16), eth_maxPriorityFeePerGas: "0x" + (30n * 10n ** 9n).toString(16),
        eth_getBlockByNumber: { number: "0x1", hash: "0x" + "11".repeat(32), parentHash: "0x" + "22".repeat(32), timestamp: "0x1", nonce: "0x0000000000000000", difficulty: "0x0", gasLimit: "0x1c9c380", gasUsed: "0x0", miner: "0x" + "00".repeat(20), extraData: "0x", baseFeePerGas: "0x" + (25n * 10n ** 9n).toString(16), transactions: [] } }[j.method];
      return { jsonrpc: "2.0", id: j.id, result: r ?? null };
    };
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(Array.isArray(j) ? j.map(um) : um(j)));
  });
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${srv.address().port}`;
try {
  const p = new ProvedorRotativo([url], 137);
  ok("rede sem plugin do posto de gás", !p._network.getPlugin("org.ethers.plugins.network.FetchUrlFeeDataPlugin"));
  const fd = await p.getFeeData();
  ok("preço do gás vem do próprio RPC", fd.gasPrice === 40n * 10n ** 9n, String(fd.gasPrice));
  ok("prioridade vem do próprio RPC", fd.maxPriorityFeePerGas === 30n * 10n ** 9n, String(fd.maxPriorityFeePerGas));
  ok("a rede continua sendo a 137 (Polygon)", p._network.chainId === 137n);
} finally { srv.close(); }
console.log(falhas ? `${falhas} falha(s)` : "Tudo certo");
process.exit(falhas ? 1 : 0);
