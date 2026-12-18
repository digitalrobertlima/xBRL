# Roadmap do BRLS

> Decisão do dono (Robert), 14/12/2026; revisado em 18/12/2026. Este arquivo decide o que entra e o que fica de fora.
> Revisão uma vez por mês: os números da fase atual contra o portão dela.

## Como este roadmap foi pensado

Segue o método do livro *Good Strategy/Bad Strategy* (Richard Rumelt): primeiro o **diagnóstico** (qual é o
problema real), depois **a regra que guia** as escolhas e, por fim, **as ações**, cada uma preparando a próxima.
Um roadmap bom diz também o que fica de fora.

A inspiração vem de dois casos reais: o Bitcoin rodou no começo praticamente com uma pessoa minerando, e o
Uniswap v1 foi feito por uma pessoa só. Primeiro a coisa funciona para quem fez; depois escala.

## 1. Diagnóstico (14/12/2026)

- **A tecnologia já funciona.** Contratos na Polygon, carteira, app Android que se atualiza sozinho e o
  primeiro uso real:
  - início de dezembro de 2026: primeiro trabalho pago pelo app;
  - o primeiro usuário de fora chegou ao BRLS **sozinho**: comprou cripto na Binance, levou para a Polygon
    como POL e trocou na Uniswap (pela pool WPOL/BRLS);
  - dezembro de 2026: **primeira compra real em uma loja** (um pastel), paga em BRLS.
- **O gargalo não é tecnologia.** O BRLS ainda não paga as contas de ninguém, comerciante pergunta o que fazer
  com o que recebe, e quem nunca mexeu com cripto (por exemplo, o cliente comum de um pet shop) não chega no
  BRLS sozinho.
- **Partida a frio (16/12/2026).** Para pagar, o BRLS perde do Pix: ninguém aceita ainda, nem o criador paga
  as contas com ele. Casos reais apontam a saída: começar por algo útil para **uma pessoa sozinha** (a ideia de
  "vir pela ferramenta e ficar pela rede"), resolver uma dor que já existe (a M-Pesa vendeu "mandar dinheiro
  para casa") e ter entrada e saída fáceis sem o dono do lado (os agentes da M-Pesa). Dar dinheiro não segura
  ninguém: na carteira Chivo, a maioria pegou o bônus de US$ 30 e parou. Antes de construir, perguntar.
- **O BRLS ainda tem custodiante.** O lastro da Reserva (BRZ, BRLA, BRL1) é emitido por empresas que podem
  congelar. A parte sem dono é o **Cofre** (garantia em ETH e POL).
- **Ponto de partida das pools (Uniswap V3, Polygon), todas com liquidez do criador:**

  | Pool | Lados | Situação |
  |---|---|---|
  | BRZ/BRLS | 69,26 BRZ + 64,27 BRLS | aberta |
  | WPOL/BRLS | 42,31 WPOL + 47,36 BRLS | aberta; a porta de entrada mais usada |
  | BRLA/BRLS | 11,02 BRLA + 0 BRLS | esgotada: todo o BRLS foi comprado |

  Taxas acumuladas nas três: cerca de **R$ 0,20**. Com o movimento de hoje, as pools são a porta de entrada da
  rede, não uma fonte de lucro.
- **O Bitcoin já está de pé na Caixa Forte (18/12/2026):** receber e enviar, assinatura sem internet por QR e
  Bitcoin sem servidor (filtros de bloco direto da rede, pelo Tor). Página [`/baixar/`](baixar/) no ar e
  vídeos do canal apontando para ela.
- **O maior risco é a chave do criador (17/12/2026):** ela está gravada nos contratos e não pode ser trocada.
  O susto da senha extra mostrou que backup só vale depois de testado.

## 2. A regra que guia

**O dono é o usuário número 1.** Uma ideia só entra se passar nas quatro perguntas:

1. Funciona com uma pessoa só usando?
2. Não cria custodiante novo?
3. Funciona 24 horas, 7 dias por semana?
4. O dono ganha sem gerir o dinheiro de outras pessoas?

E mais duas: **"serve a qual fase?"** (se não servir a nenhuma, vai para a gaveta) e **"já foi confrontada com
pesquisa e casos reais?"** (antes de qualquer código).

Com uma pessoa só, o único dinheiro novo que entra é o do mercado (preço subir). Taxas, arbitragem e bônus de
liquidação são pagos por outras pessoas. Por isso: o sistema funciona com um; o lucro além do mercado cresce
com o uso.

## 3. As fases

Cada fase tem um **portão**: uma prova medível. A fase seguinte só começa quando o portão passa.

### Fase 0 — Arrumar a casa e selar a primeira versão
Decisões do dono em 18/12/2026: o objetivo número 1 agora é uma **versão estável e imutável** da Caixa Forte.

- ✅ Atualização do app: a v0.0.12 entrou no celular do dono (18/12/2026).
- **Teste de apagar e restaurar:** apagar todos os apps de carteira do celular, restaurar tudo pelo backup
  (inclusive a carteira do criador, com as palavras e a senha extra em papéis separados) e conferir que a
  **atualização automática** funciona sozinha.
- **Meu balanço: em breve** (18/12/2026). Os números ainda têm erros; não mostrar dado falso. Volta quando
  o dono tiver uns dias só para isso (revisar com `?revisar=1`).
- Investir e Entregas continuam **em revisão**.
- **Pesquisa de rua: adiada** (18/12/2026). Cartaz e tirinhas prontos para quando voltar.

**Portão:** teste de apagar e restaurar aprovado, atualização automática conferida e duas semanas usando o
app sem defeito. Essa versão vira a **v0.1.0, a primeira selada** (ver o "selo" na trilha Bitcoin).

### Fase 1 — Portas sempre abertas
- Toda pool com BRLS dos dois lados e preço perto de R$ 1 (pares de real: faixa estreita, por exemplo
  0,99 a 1,01).
- Reabrir a BRLA/BRLS.
- Guia passo a passo no app: "Como chegar no BRLS pela Binance", o mesmo caminho que o primeiro usuário fez.
- Contar quantas carteiras novas compram BRLS.

**Portão:** 30 dias com todas as portas abertas e pelo menos 10 carteiras novas com BRLS.

### Fase 2 — Circulação entre quem já está dentro
- Começar por quem já está na rede (quem trabalha recebendo em BRLS, a loja que já vende em BRLS), não pelo
  cliente que nunca mexeu com cripto.
- O dono como caixa Pix ⇄ BRLS, com valores baixos, para quem não quer usar corretora.
- Pagamento com dinheiro travado antes (escrow) para serviços entre quem já está dentro: acaba o "pago depois".

**Portão:** uma loja recebendo BRLS toda semana e trocando por Pix no mesmo dia, quando quiser.

### Fase 3 — Menos custodiante
- Mais BRLS nascendo do Cofre (garantia em ETH e POL).
- Bitcoin de verdade (rede Bitcoin, sem custodiante) na cesta pessoal, pela Caixa Forte. O caminho está na
  trilha Bitcoin, abaixo.

**Portão:** uma fatia crescente do BRLS em circulação vindo do Cofre, mês a mês.

### Fase 4 — Crescer
- Vídeos curtos, novos comércios do bairro, apps de outros desenvolvedores.
- Só depois das fases 1 a 3 provadas.

## 3b. Trilha Bitcoin

Anda junto com as fases, sem atrasar o portão da fase atual. Estudo completo em
[`descobertas/2026-12-18-escrever-no-bitcoin.md`](descobertas/2026-12-18-escrever-no-bitcoin.md).

| Etapa | O que é | Portão | Serve a |
|---|---|---|---|
| ✅ **Laboratório** (18/12/2026) | [`laboratorio/`](laboratorio/): escrever no Bitcoin nas redes de teste (bilhete, inscrição, miniaturizador) e ler de volta | testes verdes; o dono grava o primeiro bilhete e a primeira inscrição na testnet4 ou signet | aprender; protótipo do B3 |
| **B0** | Prova de cada versão no OpenTimestamps (grátis), pelo workflow do APK | uma versão sai com prova conferida | Fase 0 |
| **Selo** | Página pequena no Bitcoin (hash do APK, impressão digital da chave que assina, onde baixar, como conferir) + APK e código na Arweave + cópias no GitHub e IPFS | a v0.1.0 selada, baixada da Arweave, confere com o hash gravado no Bitcoin | Fase 0 |
| **B1** | Bitcoin bem feito: endereço novo a cada recebimento, Taproot, escolher moedas, PSBT | as mesmas palavras no Sparrow mostram o mesmo saldo e histórico | Fase 3 |
| **B2** | Caixa Forte Pocket: recuperador de emergência em um arquivo HTML, offline | 3 frases geram os mesmos endereços que a Caixa Forte; recuperação feita só com o Pocket na testnet4 | Fase 3 |
| **B3** | "Registrar no Bitcoin" no APK, com o miniaturizador e deslizar para confirmar | passou em regtest, depois testnet4, depois na rede de verdade com valor pequeno | Fase 3 |
| **B4** | Herança com tempo (Miniscript): uma segunda chave só move depois de X meses parado | recuperação por tempo funciona na testnet4 | Fase 3 |

Ordem que importa: escolher moedas (B1) antes de gravar de verdade (B3), para a moeda que carrega a gravação
não ser gasta numa taxa.

## 4. O que fica de fora agora

| Ideia | Por quê |
|---|---|
| Cofre de rendimento (sBRLS) | Contraria a regra "sem rendimento"; na CVM, cota coletiva com taxa de performance tende a ser contrato de investimento coletivo (caso Atlas Quantum, 2019); dependia de WBTC, PAXG e USDC (custodiantes), de pools rasas e da Aave, que travou saques em abril de 2026 |
| Corrida | Risco jurídico sem conferência de CNH (decisão de 02/12/2026) |
| Contratos novos | Só para corrigir falha (ver [MIGRACAO.md](MIGRACAO.md)) |
| Pontes novas entre redes | Ponte com poucas assinaturas é custodiante disfarçado (caso KelpDAO, abril de 2026) |
| Lightning, Spark, Ark | Todos têm um operador no meio; a WalletScrutiny manteve como custodial até um "modo autocustódia" baseado em Spark (maio de 2026) |
| Tokens e NFTs no Bitcoin (BRC-20, Runes) | Especulação; não serve a nenhuma fase |
| Silent payments | Receber no celular sem perder privacidade ainda é pesquisa aberta |
| APK inteiro dentro do Bitcoin | ~R$ 19 mil a 1 sat/vB (29 MB); o selo resolve com o hash por poucos reais |

## 5. Rotina

Uma vez por mês: abrir este arquivo, anotar os números da fase atual e comparar com o portão.
Passou, avança. Não passou, descobrir o porquê antes de inventar coisa nova.

Próxima revisão: **14/01/2027**.
