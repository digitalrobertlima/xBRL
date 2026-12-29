// Texto que a pessoa cola em qualquer IA para tirar dúvidas sobre o app (pedido do dono, 26/12/2026).
// Só EXPLICA o app: é fixo, sem nada da carteira de ninguém. Nunca pôr aqui endereço, saldo, chave ou palavras.
// Teto de 1.500 letras, conferido em wallet/tests/resumo-ia.test.mjs.
export const TETO_IA = 1500;
export const RESUMO_IA = `Tenho dúvidas sobre a carteira BRLS (Real Soberano). Use os fatos abaixo e me responda em português simples, com passos curtos. Se a resposta não estiver aqui, diga que não sabe.

REGRA: não me peça minhas palavras, PIN ou chave. Se eu mandar, me avise para parar.

O QUE É
- Carteira em que 1 BRLS é feito para valer R$ 1, na rede Polygon. Funciona no navegador, sem cadastro e sem servidor próprio.
- O lastro são reais digitais de outras empresas (BRZ, BRLA e BRL1) ou cripto deixada em garantia, com folga.

COMO FUNCIONA
- A carteira nasce de 12 ou 24 palavras. Quem perde as palavras e o aparelho perde o dinheiro: ninguém recupera.
- Todo pagamento é confirmado deslizando o dedo e não tem volta.
- Dá para enviar, receber, comprar e vender na Vitrine e contratar trabalho. No trabalho, o dinheiro fica travado num contrato até o combinado ser cumprido.
- Trocar com a Reserva custa 0,1%, mais até 0,4% conforme o lastro. Trabalho paga 0,1%. Enviar BRLS não tem taxa do app, só a da rede, paga em POL.

CUIDADOS
- Os contratos não passaram por auditoria independente. Use só valores pequenos.
- Não rende juros. Quem prometer rendimento está mentindo.
- O valor depende de os lastros valerem o que prometem.
- Ninguém do BRLS pede suas palavras.

Site: https://digitalrobertlima.github.io/xBRL/

MINHA DÚVIDA: `;
