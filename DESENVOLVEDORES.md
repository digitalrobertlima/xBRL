# Crie um app para a rede BRLS

Qualquer pessoa no mundo pode criar uma função nova para o BRLS: uma vaquinha, o caderninho de fiado da loja, um jeito de dividir a conta de luz. O app roda dentro da Caixa Forte, numa janela própria, e usa a carteira de quem abriu **sem nunca ver a chave**. Tudo que mexe em dinheiro a pessoa confirma deslizando, na própria Caixa Forte.

Este guia diz como o app conversa com a carteira, o que ele pode pedir e como entrar na lista de apps.

> Situação em dezembro de 2026: a casa nova dos apps está sendo construída neste repositório. Ela vai ler a lista aberta [`apps/registro.json`](apps/registro.json). Até ela ficar pronta, a Caixa Forte publicada abre só o app BRLS; os outros aparecem como "em breve".

## Regras que não mudam

1. **O app nunca pede, guarda ou vê as 12 palavras.** Quem assina é a carteira.
2. **Só pede o que precisa** e explica cada pedido em português simples (o campo `descricao` aparece para a pessoa antes de ela deslizar).
3. **Sem servidor obrigatório.** O app pode ter um site, mas o que vale dinheiro fica na blockchain. Se o site cair, o dinheiro de ninguém trava.
4. **Rede educada.** Nada de pedir dados a cada segundo: use os limites de [`wallet/src/rede-educada.js`](wallet/src/rede-educada.js) como referência (avisador ntfy: até 8 por minuto; rotas e busca de endereço: só quando a pessoa pede).
5. **Código aberto**, com licença livre, para qualquer um conferir.
6. **Sem promessa de rendimento** (regra do protocolo: o BRLS não paga juros).

## Como o app conversa com a carteira (a "ponte BRLS")

O app roda num `iframe` da Caixa Forte. A conversa é por `postMessage`, sempre com `brls: 1` na mensagem. A Caixa Forte só fala com a janela do app aberto e com a **origem cadastrada** no registro.

| Direção | Mensagem | Para quê |
| --- | --- | --- |
| app → carteira | `{ brls: 1, tipo: "ola" }` | "Estou pronto." Repita a cada 1 s até receber a ponte. |
| carteira → app | `{ brls: 1, tipo: "ponte", endereco, chainId, nome }` | Endereço de quem abriu, a rede (137 = Polygon) e o nome da carteira. |
| app → carteira | `{ brls: 1, tipo: "pedido", id, method, params, descricao }` | Pedir algo à carteira (lista abaixo). `id` é seu, para casar com a resposta. |
| carteira → app | `{ brls: 1, tipo: "resposta", id, result }` ou `{ …, erro: { code, message } }` | O resultado. Código 4001 = a pessoa recusou. |
| carteira → app | `{ brls: 1, tipo: "conta", endereco }` | A pessoa trocou de carteira. |
| app → carteira | `{ brls: 1, tipo: "abrir-app", app, trabalho? }` | Pede para abrir outro app: `"brls"` (com `trabalho` = número, abre aquele trabalho), `"investir"`, `"entregas"` ou `"bitcoin"` (volta à Caixa Forte). |

Pedidos aceitos (`method`):

| Método | O que faz | A pessoa confirma? |
| --- | --- | --- |
| `eth_accounts`, `eth_requestAccounts` | Devolve `[endereco]`. | Não |
| `eth_chainId` | Devolve a rede (`0x89` = Polygon). | Não |
| `eth_sendTransaction` | Envia uma transação (`from`, `to`, `data`, `value`, `gas`). | Sim, deslizando |
| `eth_signTypedData_v4` | Assina dados estruturados (EIP-712), por exemplo um `permit` de valor exato ou um pedido sem taxa. | Sim, deslizando |
| `personal_sign` | Assina um texto. | Sim, deslizando |
| `brls_chavePublica`, `brls_segredo` | Conversa cifrada (ECDH). Só para apps com permissão `conversa`. | Não |

Leituras da blockchain (saldos, eventos) o app faz sozinho, por um RPC público, sem pedir à carteira.

No app Android a janela do app não tem internet: com `?tor=ponte` na URL, o app manda `{ brls: 1, tipo: "rede", id, url, method, headers, corpo }` e a Caixa Forte busca pelo Tor (`rede-resposta`). O BRLS faz isso em [`wallet/src/rede-ponte.js`](wallet/src/rede-ponte.js); copie e use.

## Um app de exemplo

[`apps/exemplo/index.html`](apps/exemplo/index.html) é um app completo: recebe a ponte, mostra o endereço e pede uma assinatura. Use como ponto de partida.

## Como entrar na lista

1. Abra um *pull request* acrescentando o seu app em [`apps/registro.json`](apps/registro.json):

```json
{
  "id": "vaquinha",
  "nome": "Vaquinha",
  "icone": "🤝",
  "resumo": "Junte dinheiro com amigos para uma causa; ninguém mexe até a meta.",
  "url": "https://seu-usuario.github.io/vaquinha/",
  "origem": "https://seu-usuario.github.io",
  "codigo": "https://github.com/seu-usuario/vaquinha",
  "permissoes": ["enviar", "assinar"],
  "contratos": { "0x…": "Contrato da vaquinha" },
  "situacao": "revisao"
}
```

2. Alguém revisa: o código é aberto, os contratos são verificados no Polygonscan ou no Sourcify, o app segue as regras acima e a linguagem é simples.
3. Aprovado, a `situacao` vira `"ativo"` e o app aparece na casa dos apps.

`situacao` pode ser `"ativo"`, `"revisao"`, `"em-breve"` (o app existe mas ainda não está pronto) ou `"procura-se"` (uma ideia esperando quem a construa).

## Ideias esperando alguém

Os itens com `"situacao": "procura-se"` no registro são lugares guardados para apps que a rede quer e ninguém fez ainda. Escolha um, avise abrindo uma *issue* e mãos à obra.
