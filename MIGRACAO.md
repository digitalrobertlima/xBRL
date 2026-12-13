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
  para eles pelos arquivos em `wallet/src/deployments/`, e a versão antiga fica listada em `137-antigas.json`
  para resgate (a beta já está lá).
- Nenhum texto do projeto promete rendimento, e nenhum chama os contratos de "auditados" enquanto não forem.

## 5. O botão de troca e como ele se protege (pronto desde 13/12/2026)

A carteira troca o saldo de **qualquer** versão antiga pela atual, com o mesmo fluxo da seção 1. Um botão de
migração pede autorização de saldo para um contrato, então ele é exatamente o que um mal-intencionado tentaria
enganar. As travas (`wallet/src/versoes-antigas.js`):

1. **A lista só vem do repositório.** `wallet/src/deployments/137-antigas.json` nomeia os arquivos das versões
   antigas, que vão junto com a carteira (e dentro do APK). Nunca de link, QR, mensagem, blockchain, avisador ou
   endereço digitado. Caminhos de fora da pasta são ignorados.
2. **Forma conferida:** endereços válidos, tesouro igual ao fixo, diferente da versão atual, no máximo 8 lastros
   sem repetição.
3. **Conferida na blockchain antes de qualquer autorização:** o token antigo tem que dizer que a Reserva dele é
   aquela, a Reserva tem que dizer que o token dela é aquele, com o mesmo tesouro e a mesma lista de lastros.
   Qualquer dúvida (até falha de rede) = o app não mexe e avisa: "não aprove nada nesse contrato por outro lugar".
4. **Autorização só do valor exato**, conferida de novo na hora de deslizar; a emissão nova exige receber pelo
   menos 99,5% do lastro que voltou (taxa de 0,1% + spread máximo).
5. **"perigosa":** uma versão pode ser marcada assim no `137-antigas.json` (por exemplo, se a própria Reserva
   antiga for o problema). A carteira mostra o saldo, mas não oferece nenhuma ação.
6. **Um deslize = uma confirmação.** A mesma ação nunca roda duas vezes ao mesmo tempo.

Testes: `wallet/tests/versoes-antigas.test.mjs` tenta enganar a carteira (arquivos falsos, caminhos de fora,
contrato que não confere na rede) e roda no CI. `contracts/test/Migracao.t.sol` publica a versão 1, cria saldos,
publica a versão 2 com um lastro novo e confere: troca perdendo só as duas taxas de 0,1%; emissão pausada não
impede o resgate; posição antiga no cofre continua pagável; migração em massa na fase 2 leva dias, mas sai
inteira; e documenta que, se o lastro for roubado, **não há perda zero**. A troca também foi feita de ponta a
ponta na carteira contra uma Polygon local: 499,50 antigos viraram 498,50 novos (exatos 0,2%), nenhuma
autorização sobrou, e uma versão adulterada no arquivo foi recusada.

## 6. Passo a passo para publicar uma versão nova

1. **Antes de implantar:** copie `wallet/src/deployments/137.json` para `137-<nome>.json` (por exemplo
   `137-v1.json`) e acrescente essa versão em `137-antigas.json`, com `"estado": "resgate"` (ou `"perigosa"`).
   O deploy regrava o `137.json`; sem essa cópia, a carteira perde o caminho até a versão antiga.
2. **Troque o salt** em `contracts/script/DeployPolygon.s.sol` (por exemplo `xBRL.soberano.v2`). Com o mesmo
   salt, contratos sem argumentos (como o `Encaminhador`) seriam **reaproveitados**, e a falha iria junto.
3. Rode o workflow "Deploy dos contratos (automático)".
4. Com a carteira do tesouro, pause a **emissão** de cada lastro na Reserva antiga (o resgate continua aberto).
5. Aviso público: README, landing e uma issue fixada, com o que aconteceu e os números.
6. Suba a versão da carteira e do app (`caixa/version.js`) para o APK levar os arquivos novos.

## 7. O caminho pós-quântico

Ferramentas de IA ficaram boas em achar falhas em código, e computadores quânticos podem um dia quebrar parte
da criptografia de hoje. Ninguém sabe quando. O que dá para fazer agora é saber exatamente o que seria atingido:

| Peça | Criptografia | Com um computador quântico grande |
|---|---|---|
| Contas (12 palavras) e todas as assinaturas: transações, `permit`, `transferWithGas`, `Encaminhador` | ECDSA secp256k1 (a mesma do Bitcoin e do Ethereum) | **Quebrável** (algoritmo de Shor) para qualquer conta cuja chave pública já apareceu, isto é, que já enviou uma transação. Vale para a Polygon inteira, não só para o BRLS. |
| Conversa cifrada no `Mensageiro` e fichas pelo avisador | ECDH secp256k1 + AES-256-GCM | A troca de chaves é **quebrável**. Como a conversa fica para sempre na blockchain, alguém pode guardar agora e decifrar no futuro. |
| Códigos de entrega e de chegada | keccak-256 de 5 a 6 palavras | Continuam de pé, mas a busca encurta (algoritmo de Grover). São curtos de propósito e só valem durante a entrega. |
| AES-256, keccak-256, SHA-256 | simétrica e hashes | Continuam fortes (Grover só reduz pela metade a segurança). |

O plano:

- **O BRLS não precisa mudar para isso:** qualquer tipo de conta pode guardar BRLS, inclusive contas-contrato
  que verificam assinaturas pós-quânticas (padrões do NIST de 2024: ML-DSA/FIPS 204 e SLH-DSA/FIPS 205). Quando
  a Polygon e o Ethereum oferecerem contas assim de forma prática, a carteira ganha um botão para mudar o saldo
  para uma conta nova.
- **As peças que dependem de assinatura ECDSA** (`permit`, `transferWithGas`, `Encaminhador`) e a conversa cifrada
  vão para uma versão nova pelo caminho da seção 6. A conversa passaria a usar troca de chaves híbrida
  (ML-KEM/FIPS 203 junto com ECDH).
- **Hoje:** não guarde na conversa da blockchain nada que precise continuar secreto por muitos anos. Se o risco
  ficar concreto, aumentamos o número de palavras dos códigos.

## 8. O que ainda falta (decisão do dono)

1. **Contrato de reivindicação por foto de saldo**, só para o caso grave de falha que esvazia a Reserva.
2. Os apps **Investir** e **Entregas** leem só a versão atual; numa troca de versão, eles também precisam
   conhecer o `137-antigas.json`.
3. **Auditoria externa** e programa de recompensa por falhas (pendentes no [WHITEPAPER.md](WHITEPAPER.md),
   seção 15).
