# Escrever no Bitcoin: bilhete, inscrição, miniaturizador, custos e o "selo"

**Data:** 18/12/2026 · **Quem:** Robert, com o Claude · **Onde virou código:** [`laboratorio/`](../laboratorio/)

## A pergunta

Dá para gravar uma versão da Caixa Forte (o código, ou até o APK) de forma imutável na blockchain do
Bitcoin? Como se faz, quanto custa e o que vale a pena gravar? E dá para treinar de graça antes?

## Resposta curta

- **Dá.** O Bitcoin aceita texto, arquivos e até páginas web. Existem três jeitos (abaixo).
- **O APK inteiro não vale a pena:** 29 MB custariam na casa de R$ 19 mil a 1 sat/vB e não cabem numa
  transação só.
- **O que vale:** uma página pequena no Bitcoin com o hash do APK e da chave que assina o app (o "selo"),
  o APK num armazém permanente barato (Arweave) e cópias extras. Quem precisa ser eterno é o hash, não o
  servidor: se uma cópia for adulterada, o hash não bate.
- **Treinar de graça:** sim, nas redes de teste. Foi o que virou o Laboratório.

## O que a Caixa Forte já faz com Bitcoin (conferido no código)

- Endereço bc1q (BIP84), envio com trava contra taxa absurda e opção de acelerar (RBF).
- Assinatura sem internet por QR (`caixa/airgap.js`).
- "Bitcoin sem servidor": o APK usa o Bitcoin Dev Kit e baixa os filtros de bloco (BIP157/158) direto da
  rede, pelo Tor (`caixa/android/.../BtcLuz.kt`).
- Anotação de até 80 bytes numa transação (OP_RETURN), hoje usada nas trocas.
- Exportar descritores para outras carteiras.

## Os três jeitos de escrever

| Jeito | Como funciona | Exemplo real | Custo (rede de verdade, 18/12/2026) |
|---|---|---|---|
| **Bilhete (OP_RETURN)** | Uma saída da transação sem dinheiro, só com dados | O bloco 0 (2009) guarda a manchete do The Times sobre o socorro aos bancos (esse texto fica no script da primeira transação, não num OP_RETURN, mas a ideia é a mesma) | ~200 vB: cerca de R$ 1 a 2 sat/vB |
| **Inscrição** | Duas transações: a primeira prepara um endereço Taproot que esconde o conteúdo; a segunda o revela na testemunha | A inscrição 0 (uma caveira em pixel) e bibliotecas inteiras como p5.js e Three.js | depende do tamanho (tabela abaixo) |
| **Só o hash** | Grava a impressão digital de um arquivo | OpenTimestamps: já registrou os 750 milhões de arquivos do Internet Archive | grátis |

Coisas que aprendemos no caminho:

- **Testemunha custa 1/4.** Desde o SegWit (2017), a parte com assinaturas e scripts pesa 1 unidade por
  byte, contra 4 do resto. Por isso a inscrição sai cerca de 4 vezes mais barata que o mesmo conteúdo num
  OP_RETURN.
- **O limite do OP_RETURN mudou.** O Bitcoin Core 30 (outubro de 2025) subiu o padrão de 80 para 100.000
  bytes. É regra de repasse, não de consenso, e foi polêmica: quem discorda roda outra versão (ex.: Bitcoin
  Knots) com o limite antigo. O laboratório fica nos 80 bytes.
- **OpenTimestamps é grátis** porque junta quantos registros vierem numa única transação do Bitcoin.
- **Inscrição tem uma armadilha:** a moeda que carrega a inscrição pode ser gasta por engano numa taxa.
  Solução: guardar as inscrições num endereço separado e nunca pagar com ele (controle de moedas).

## O miniaturizador: teste real

Comprimimos arquivos da própria Caixa Forte (`bitcoin.js` + `airgap.js`):

| Etapa | Bytes |
|---|---|
| Original | 51.092 |
| gzip -9 | 15.156 |
| xz -9e | 14.328 |
| brotli 11 | 13.646 |
| **minificado + brotli** | **9.672** (81% menor) |

- **Brotli venceu** e tem uma vantagem: o navegador e os exploradores de Ordinals abrem sozinhos
  (a inscrição marca `content-encoding: br`).
- **Biblioteca pesa:** o ethers (o que a Caixa Forte usa) comprime para 139 KB; as bibliotecas scure, só
  com o necessário para Bitcoin, para 52 KB.
- **Reaproveitar o que já está lá** (inscrições "recursivas"): o projeto OCM Dimensions gravou p5.js e
  Three.js uma vez e fez arte 3D com menos de 1 KB chamando essas bibliotecas. Funciona só dentro de um
  explorador de Ordinals; um arquivo que precisa abrir sozinho, offline, tem que levar tudo junto.
- No teste do laboratório, uma página HTML repetitiva caiu de **752 vB para 161 vB** com brotli.

## Quanto custa (18/12/2026)

Taxas do mempool.space: rápida 5, meia hora 4, uma hora 3, econômica 2, mínima 1 sat/vB. BTC a
US$ 45.720 (no dia 9, com o BTC a US$ 48.711, a cotação era R$ 279.000; pela mesma proporção, 1 sat ≈
R$ 0,0026). O BTC caiu cerca de 50% em 2026, o que deixou gravar barato.

| O que gravar | Tamanho comprimido | 1 sat/vB | 2 sat/vB | 5 sat/vB |
|---|---|---|---|---|
| Só o hash (OpenTimestamps) | — | grátis | grátis | grátis |
| Página do "selo" | ~2 KB | ~R$ 2 | ~R$ 4 | ~R$ 9 |
| Pocket só com o nosso código (bibliotecas por referência) | ~15 KB | ~R$ 10 | ~R$ 20 | ~R$ 50 |
| Pocket completo, abre sozinho | ~75 KB | ~R$ 50 | ~R$ 100 | ~R$ 250 |
| Código web inteiro da Caixa Forte | ~256 KB | ~R$ 170 | ~R$ 335 | ~R$ 840 |
| APK (29 MB) | — | ~R$ 19 mil | ~R$ 38 mil | — |

Conta: na inscrição, 4 bytes = 1 vB. Mais umas centenas de vB das duas transações.

## Onde guardar o APK

| Lugar | Custo | Fica para sempre? |
|---|---|---|
| Dentro do Bitcoin | ~R$ 19 mil (mais de 70 gravações) | sim |
| **Arweave** | paga uma vez; estimativas de US$ 1 a 10 por GB, ou seja, centavos para 29 MB | promessa econômica de ~200 anos (um fundo paga o armazenamento) |
| IPFS | grátis | **não**: o endereço (CID) nunca muda, mas o arquivo só fica vivo se alguém mantiver ("pin") |
| GitHub | grátis | não, depende de uma empresa |

### O "selo" (arquitetura escolhida para estudar depois)

1. **Bitcoin:** página pequena com versão, SHA-256 do APK, impressão digital da chave que assina o app,
   onde baixar e como conferir.
2. **Arweave:** o APK e o código daquela versão.
3. **Cópias extras:** GitHub e IPFS (o servidor da Oracle pode manter o "pin", só como reforço).
4. **OpenTimestamps:** prova da data de cada versão.

Três verdades:
- Arquivo eterno não garante que o Android aceite instalar (regra de verificação de desenvolvedor no Brasil
  desde 30/09/2026; o dono decidiu não se registrar por enquanto).
- O app usa serviços de fora que mudam (RPCs, preços, avisador). O que mais dura é o Bitcoin direto pela
  rede, pelo Tor.
- O selo congela o arquivo de instalação; o app instalado continua se atualizando pelo GitHub.
- Páginas HTML inscritas rodam isoladas (sem buscar nada fora do Bitcoin) e a documentação não garante que
  um link para fora funcione ao tocar: a página do selo mostra o link escrito, um QR e o hash.

## As redes do Bitcoin Core

| Rede | Para quê | Situação |
|---|---|---|
| mainnet | dinheiro de verdade | ativa |
| testnet4 | teste público com mineração (BIP-94, desde o Core 28) | ativa |
| signet | teste público com blocos regulares (desde o Core 0.21) | ativa; tem explorador de inscrições (signet.ordinals.com) |
| regtest | rede só sua, bloco na hora | para testes automáticos |
| testnet3 | a antiga | aposentada; as fontes divergem se o Core 30 já a removeu ou não |

O mesmo endereço tb1… vale nas três redes de teste, com saldo separado em cada uma. Moedas de teste:
torneira do mempool.space (login com GitHub) ou coinfaucet.eu.

## O mapa de "tudo que dá para fazer com Bitcoin", no filtro do ROADMAP

| Grupo | Veredito |
|---|---|
| Bitcoin bem feito (endereço novo a cada recebimento, Taproot, controle de moedas, PSBT) | entra (B1) |
| Provas e registros (hash, bilhete, inscrição) | entra (B0, Laboratório, B3) |
| Herança com tempo (Miniscript, como a carteira Liana) | entra (B4) |
| Silent payments (endereço fixo com privacidade) | gaveta: receber no celular sem perder privacidade ainda é pesquisa aberta |
| Lightning, Spark, Ark | gaveta: todos têm um operador no meio. A WalletScrutiny manteve como custodial até um "modo autocustódia" baseado em Spark (Wallet of Satoshi, maio de 2026) |
| Tokens e NFTs no Bitcoin (BRC-20, Runes) | fora: especulação, não serve a nenhuma fase |

## O Laboratório (o que foi construído)

Página [`laboratorio/`](../laboratorio/), só redes de teste:

1. Lê o bloco 0 da rede de verdade e confere o hash do cabeçalho.
2. Cria uma carteira de teste no aparelho (tb1q paga, tb1p guarda as inscrições).
3. Grava um bilhete (até 80 bytes) e lê de volta.
4. Grava uma inscrição (texto ou arquivo até 60 KB), com miniaturizador brotli, e confere o SHA-256 do que
   voltou.
5. Mostra quanto cada coisa custaria na rede de verdade, em sats e reais.

Testes: 37 verificações sem navegador (`tests/laboratorio.test.mjs`, no CI) e 12 num navegador de celular
com o mempool.space simulado (`tests/laboratorio-tela.test.mjs`).

## Perguntas abertas

- A primeira gravação de verdade (B3) deve sair pelo APK, com BDK, ou pela mesma biblioteca da página?
- Qual versão vira a primeira "selada" (v0.1.0)? Portão: apagar tudo, restaurar pelo backup, confirmar a
  atualização automática e duas semanas sem defeito.
- Vale gravar as bibliotecas scure no Bitcoin para o Pocket ficar pequeno, ou o Pocket deve abrir sozinho?

## Fontes

- Bitcoin Core 30 e o OP_RETURN: [The Block](https://www.theblock.co/post/357594/bitcoin-core-devs-merge-controversial-op), [Bitcoinist](https://bitcoinist.com/bitcoin-core-v30-goes-live-op_return-debate/amp)
- Testemunha e inscrições: [Spark — Ordinals e taxas](https://www.spark.money/research/tokens-ordinals-inscription-fee-market-on-chain), [exemplo de custo de imagem de 395 KB](https://bortlesboat.github.io/bitcoin-protocol-guide/examples/ordinal-image.html), [docs.ordinals.com](https://docs.ordinals.com/inscriptions)
- OpenTimestamps: [anúncio do Peter Todd](https://petertodd.org/2016/opentimestamps-announcement), [Internet Archive na Bitcoin Magazine](https://bitcoinmagazine.com/?p=23680)
- Recursão e bibliotecas inscritas: [OCM Dimensions](https://github.com/metagood/OCM-Dimensions), [Kitco](https://www.kitco.com/news/article/2023-06-12/new-ordinals-protocol-feature-could-revolutionize-bitcoin-nfts)
- micro-ordinals (brotli, recuperação): [npm](https://npmjs.com/package/micro-ordinals)
- Taxas e preço: [mempool.space](https://mempool.space/api/v1/fees/recommended), [brapi — BTC em 09/12/2026](https://brapi.dev/news/bitcoin-recupera-us-48-mil-com-fed-no-radar-e-etfs-voltam-85fcedfb), [Times Brasil — queda em 2026](https://timesbrasil.com.br/cripto-brasil/bitcoin-brasileiros-contramao-compram-mais-queda/)
- Arweave e IPFS: [Coinpaprika](https://coinpaprika.com/education/filecoin-vs-arweave), [Chainscore](https://www.chainscorelabs.com/comparisons/storage-ipfs-vs-arweave-vs-filecoin/storage-provider-selection-criteria/arweaves-endowment-model-vs-filecoins-on-demand-payment), [Filebase — pinning](https://filebase.com/blog/what-is-pinning/)
- Redes de teste: [Spark — guia de testnets](https://www.spark.money/tools/bitcoin-testnet-faucet-guide), [Chainstack](https://docs.chainstack.com/docs/bitcoin-testnets), [Datawallet — torneiras](https://www.datawallet.com/de/crypto/get-bitcoin-testnet-tokens)
- Lightning e Spark: [WalletScrutiny](https://gitlab.com/walletscrutiny/walletScrutinyCom/-/work_items/947), [Spark — Lightning wallets](https://www.spark.money/tools/which-bitcoin-lightning-wallet-should-i-use)
- Silent payments: [CryptoSlate](https://cryptoslate.com/bitcoins-newest-mobile-privacy-feature-could-make-your-incoming-money-completely-invisible/), [Bitcoin Optech](https://bitcoinops.org/en/topics/silent-payments/)
- Nós do Bitcoin: [Bitnodes](https://bitnodes.io/nodes/1771039913)

## Primeiro uso no site de verdade (18/12/2026, 20:45): dois tropeços

Foi a primeira vez que o Laboratório rodou fora dos meus testes. O print do Robert mostrou "A impressão digital não confere" ao ler o bloco 0.

1. **A rede educada estraga resposta binária.** Ela guarda cada resposta como texto (`resp.text()`) para repetir o mesmo GET sem pedir de novo. Binário (o `/block/<hash>/raw`) vira lixo ao passar por UTF-8, então o hash nunca batia. Nos testes ela fica desligada em localhost, por isso nada apareceu. Correção: o Laboratório só usa endpoints que devolvem texto (`/block/<hash>/header` e `/tx/<txid>/hex`, em hex) e remonta o bloco no aparelho. O teste de tela agora lê o bloco 0 com `?educada=1`.
2. **O balde do mempool.space é pequeno (10 por minuto).** Abrir a página, ler o bloco 0, criar a carteira e atualizar o saldo já gasta quase tudo, e o envio do bilhete podia ser recusado com "aguardando para não sobrecarregar". Correção: a página espera e tenta de novo sozinha (até 5 vezes, 7 s entre elas) e avisa na tela. Como o pedido recusado nem chega a sair, repetir é seguro.

Lição para os outros apps: teste sempre com `?educada=1` ligado pelo menos uma vez, e nunca passe binário pela rede educada. Pendente: a rede educada poderia guardar o corpo como `arrayBuffer` quando o tipo não for texto/JSON (mexe nas quatro cópias do arquivo).
