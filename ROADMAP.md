# Roadmap do BRLS

> Decisão do dono (Robert), 14/12/2026. Este arquivo decide o que entra e o que fica de fora.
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

### Fase 0 — Arrumar a casa (1 a 2 semanas)
- Conferir que a atualização sozinha do app funciona no celular (v0.0.11 em diante).
- **Pesquisa de rua** ([`pesquisa/`](pesquisa/), cartaz com QR em [`pesquisa/qr.html`](pesquisa/qr.html)):
  6 respostas de quem entrega e 6 de pequenos comerciantes. Escolher **uma dor só**, a que mais gente contar com
  um fato do último mês e um valor. Ela decide a porta de entrada (pagamento garantido contra calote, guardar em
  Bitcoin na Caixa Forte ou outra) e o que falta construir (por exemplo, a entrada e saída automática por Pix).
- Conferir o "Meu balanço" do Investir contra o saldo real.
- Marcar Investir e Entregas como ativos.

**Portão:** duas semanas usando o app no dia a dia sem nenhum defeito, e 12 respostas da pesquisa com uma dor escolhida.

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
- Bitcoin de verdade (rede Bitcoin, sem custodiante) na cesta pessoal, pela Caixa Forte.

**Portão:** uma fatia crescente do BRLS em circulação vindo do Cofre, mês a mês.

### Fase 4 — Crescer
- Vídeos curtos, novos comércios do bairro, apps de outros desenvolvedores.
- Só depois das fases 1 a 3 provadas.

## 4. O que fica de fora agora

| Ideia | Por quê |
|---|---|
| Cofre de rendimento (sBRLS) | Contraria a regra "sem rendimento"; na CVM, cota coletiva com taxa de performance tende a ser contrato de investimento coletivo (caso Atlas Quantum, 2019); dependia de WBTC, PAXG e USDC (custodiantes), de pools rasas e da Aave, que travou saques em abril de 2026 |
| Corrida | Risco jurídico sem conferência de CNH (decisão de 02/12/2026) |
| Contratos novos | Só para corrigir falha (ver [MIGRACAO.md](MIGRACAO.md)) |
| Pontes novas entre redes | Ponte com poucas assinaturas é custodiante disfarçado (caso KelpDAO, abril de 2026) |

## 5. Rotina

Uma vez por mês: abrir este arquivo, anotar os números da fase atual e comparar com o portão.
Passou, avança. Não passou, descobrir o porquê antes de inventar coisa nova.
