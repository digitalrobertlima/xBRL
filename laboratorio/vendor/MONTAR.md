# Bibliotecas do Laboratório

Guardadas aqui (sem CDN, regra do `CLAUDE.md`). Montadas em 18/12/2026.

| Arquivo | O que é | Versão | Licença |
|---|---|---|---|
| `lab-btc.js` | `@scure/btc-signer` + `micro-ordinals` + `@scure/base` + `@noble/curves` (secp256k1) + `@noble/hashes` (sha256), num pacote só (`globalThis.LabBtc`) | 2.5.0 · 0.4.0 · 2.5.1 · 2.5.0 · 2.5.0 | MIT (avisos no fim do arquivo) |
| `brotli_wasm.js` + `brotli_wasm_bg.wasm` | compressão brotli no navegador (WebAssembly), usada pelo miniaturizador | brotli-wasm 3.0.1 (`pkg.web`) | Apache-2.0 |

Para montar de novo:

```bash
mkdir /tmp/lab && cd /tmp/lab && npm init -y
npm i @scure/btc-signer@2.5.0 micro-ordinals@0.4.0 @scure/base@2.5.1 @noble/curves@2.5.0 @noble/hashes@2.5.0 brotli-wasm@3.0.1 esbuild
cat > entrada.js <<'JS'
import * as btc from '@scure/btc-signer';
import * as ord from 'micro-ordinals';
import { hex, utf8 } from '@scure/base';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha2.js';
globalThis.LabBtc = { btc, ord, hex, utf8, secp256k1, sha256 };
JS
npx esbuild entrada.js --bundle --minify --format=iife --legal-comments=eof --outfile=lab-btc.js
cp node_modules/brotli-wasm/pkg.web/brotli_wasm.js node_modules/brotli-wasm/pkg.web/brotli_wasm_bg.wasm .
```

Depois de trocar, rode `node tests/laboratorio.test.mjs` e `node tests/laboratorio-tela.test.mjs`.
