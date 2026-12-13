# Migração: o que fazemos se um contrato tiver uma falha

> Este documento é público de propósito. Se você achou uma falha, veja o [SECURITY.md](SECURITY.md).
> Contratos **não auditados**. Nada aqui é garantia: é o plano e o que já foi feito de verdade.

## 1. O que aconteceu em 25/11/2026 (a troca beta → produção)

Os contratos do BRLS **não têm proxy, nem botão de atualização, nem dono com poder sobre saldos**. Isso é
de propósito (ninguém pode mexer no seu dinheiro), mas tem um preço: para mudar qualquer regra, a única saída é
**publicar contratos novos em endereços novos** e levar as pessoas para eles. Foi o que fizemos uma vez:

| | Beta | Produção (atual) |
|---|---|---|
| Quando (horário de Brasília) | 25/11/2026, por volta das 12h17 | 25/11/2026, por volta das 15h29 |
| Nome do token | "xBRL Real Soberano" (`xBRL`) | "Real Soberano" (`BRLS`) |
| Endereço do token | `0x39343A1d28bc75187089545c5EfE7575aB2d8a74` | `0x3F5FD15e3D5250AE6700Bfd8f1aDb6b74afcA1d4` |
| Salt do CREATE2 | `xBRL.soberano.beta2` | `xBRL.soberano.v1` |
| Limites | Reserva até R$ 1.000, cofre até R$ 500 por cripto | Sem teto total (teto diário por lastro mantido) |
| Arquivo com os endereços | `wallet/src/deployments/137-beta.json` | `wallet/src/deployments/137.json` |

**Por que mudou.** Pelo histórico (commit `7feddbb`, PR #18), a produção trouxe: o nome BRLS, o `Encaminhador`
(ações sem gás, ERC-2771), o kit de gás, o fim do teto da beta e mais testes. **Nenhum commit registra uma falha
de segurança como motivo.** A beta foi um ensaio público com limites baixos e avisos, e a produção substituiu
a beta cerca de três horas depois.

**Como as pessoas passaram de um para o outro** (PR #21, `wallet/src/app.js`, ação `beta-resgatar`).
A carteira detecta saldo na versão antiga e mostra "Trocar pela versão nova". Um toque faz, em sequência:

1. autoriza a Reserva antiga a queimar o seu saldo antigo;
2. **resgata** na Reserva antiga e recebe o lastro (BRZ, BRLA ou BRL1) de volta;
3. autoriza a Reserva nova;
4. **emite** BRLS novo com o lastro que voltou.

Custo: duas taxas de 0,1% e um pouco de POL. Ninguém precisou de permissão de ninguém.

## 2. Por que isso funcionou, e onde para de funcionar

Funcionou porque a Reserva antiga **tinha lastro de sobra** e o **resgate nunca pode ser pausado**. A migração
foi, na prática, "sair da porta antiga e entrar pela nova". Isso depende de três coisas:

- a Reserva antiga continua com o lastro (nenhuma falha a esvaziou);
- cada pessoa faz o seu passo (**não existe migração automática**: ninguém, nem o criador, consegue mover o
  saldo de outra pessoa);
- o resgate antigo continua funcionando.

Por isso **"nenhuma perda" não pode ser prometido para qualquer falha**. Se a falha deixar alguém tirar o lastro
da Reserva, esse dinheiro saiu, e nenhum contrato novo o traz de volta.

## 3. O plano para cada tipo de falha

| Onde está a falha | O que acontece com o dinheiro | O que fazemos |
|---|---|---|
| **Escrow, Mensageiro ou Encaminhador** (sem custódia do BRLS em circulação, só o dinheiro de trabalhos em andamento) | O BRLS em carteiras fica seguro. Trabalhos em andamento seguem pelas regras de prazo do próprio contrato (revisão de 3 dias, disputa de 30 dias, reembolso por prazo). | Publicamos Escrow novo, o app para de criar trabalhos no antigo e mostra o aviso. Trabalhos antigos terminam pelos prazos. |
| **Reserva ou Cofre**, sem perda de lastro (descoberta antes de alguém explorar) | Tudo segue resgatável. | 1) o dono pausa a **emissão** (única coisa que ele pode pausar; o resgate nunca pausa); 2) aviso público; 3) contratos novos em salt novo; 4) todos usam o fluxo da seção 1. |
| **Token BRLS** (por exemplo, emissão indevida) | O saldo falso pode ser resgatado contra lastro real e **diluir** os demais. | Pausa da emissão, aviso, contratos novos e migração pelo resgate. Se houve emissão indevida, a Reserva pode não cobrir todos: a perda seria dividida e **dita com números**, não escondida. |
| **Falha que esvazia a Reserva** | **Há perda.** | Honestidade primeiro: relatório público com o que saiu e quem sobrou. Contrato novo com **lista de reivindicação por foto do saldo** antes do ataque, pagando o que sobrou proporcionalmente. Isso **ainda não existe** (ver seção 5). |

## 4. O que o repositório vai dizer a quem achar uma falha

- Como avisar com segurança: [SECURITY.md](SECURITY.md).
- Compromisso público: se uma falha real for confirmada, publicamos contratos novos, o app passa a apontar
  para eles pelos arquivos em `wallet/src/deployments/`, e a versão antiga fica listada como "versão antiga"
  para resgate, como a beta ficou em `137-beta.json`.
- Nenhum texto do projeto promete rendimento, e nenhum chama os contratos de "auditados" enquanto não forem.

## 5. O que ainda falta construir (decisão do dono)

Hoje a carteira só sabe migrar **uma** versão antiga, e só a chamada `beta`. Para o plano acima valer para a
próxima vez, faltam:

1. **Lista de versões antigas** (`137-antiga-1.json`, `137-antiga-2.json`...) e um botão "Trocar pela versão
   nova" que funcione com qualquer uma delas, com o mesmo fluxo da seção 1. É uma mudança pequena na carteira.
2. **Teste de simulação**: um teste automático que publica "versão 1", cria saldos, publica "versão 2" e confere
   que todo mundo consegue trocar sem perder nada (e que a soma de lastro e BRLS fecha).
3. **Contrato de reivindicação por foto de saldo**, só para o caso grave de falha que esvazia a Reserva.
4. **Auditoria externa** e programa de recompensa por falhas (já listados como pendentes no
   [WHITEPAPER.md](WHITEPAPER.md), seção 15).
