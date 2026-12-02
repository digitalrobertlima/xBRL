# BRLS — Beta e checklist de produção

Documento vivo: o que já está pronto, o que falta antes de divulgar em grande escala e como rodar o beta.

## 1. Onde estamos

| Área | Situação |
|---|---|
| Contratos na Polygon (BRLS, Reserva, Cofre, Escrow, Encaminhador, Mensageiro) | ✅ No ar (`wallet/src/deployments/137.json`) |
| Carteira (PWA) e BRLS dentro do APK da Caixa Forte (Tor) | ✅ |
| Vitrine (anúncios, lojas, sacola, comida com entregador) | ✅ |
| Pix ⇄ BRLS de pessoa para pessoa | ✅ |
| Corrida | ❌ Desativada (02/12/2026): sem conferência de CNH, risco jurídico alto |
| Casa dos apps no Início (lista aberta, "em breve", convite a desenvolvedores) | ✅ |
| Várias contas da mesma frase | ✅ |
| App Investir (Meu balanço) e app Entregas (a pé/bicicleta; moto em breve) | ✅ Em revisão |
| Caixa Forte e APK saindo do xBRL (`caixa/`, APK v0.0.1) | ✅ Código pronto · ⏳ falta a chave de assinatura nos Secrets do xBRL |
| Pedidos nunca se perdem + tela acesa | ✅ |
| Endereço e contato vão sozinhos (cifrados) para quem aceitou | ✅ |
| Nota das avaliações visível (média, quantas, nível) | ✅ |
| Retirada no balcão sem taxa de entrega | ✅ |
| Avisos com o app em segundo plano (navegador e APK com plantão) | ✅ |
| White papers (`WHITEPAPER.md` aqui e na Caixa Forte) | ✅ |
| **Auditoria externa dos contratos** | ⏳ Falta — obrigatória antes de divulgação ampla |
| **Parecer jurídico** (regras do Banco Central de ativos virtuais, Pix P2P, CDC) | ⏳ Falta |
| **Termos de uso e política de privacidade** (revisados por advogado) | ⏳ Falta |
| Programa de recompensa por falhas | ⏳ Depois da auditoria |
| Liquidez inicial (caixas Pix ⇄ BRLS e pools BRLS/POL, BRLS/USDT) | ⏳ Montar durante o beta |
| Suporte (canal de atendimento + perguntas frequentes) | ⏳ |
| Vídeos curtos de cada fluxo (anunciar, comprar, contratar, caixa Pix) | ⏳ |

## 2. Beta fechado (30 a 60 dias, BH)

**Quem:** 50 a 100 pessoas — a Pastelândia como primeira loja, alguns entregadores e motoristas conhecidos,
2 ou 3 "caixas" de Pix ⇄ BRLS e clientes de confiança.

**Regras do beta:**
- Valores pequenos (até R$ 100 por operação).
- Todo mundo guarda as palavras em papel antes de colocar dinheiro.
- Problema → print + horário no canal de suporte.

**O que medir (anotar toda semana):**
- pedidos feitos / entregues / cancelados;
- corridas pedidas / feitas / canceladas, e tempo até alguém aceitar;
- quanto tempo para alguém conseguir BRLS pela primeira vez (Pix ⇄ BRLS);
- falhas: tela travada, aviso que não chegou, transação que deu erro;
- depoimentos (com autorização).

## 3. Primeiro anúncio: pastel e caldo de cana (passo a passo)

1. **Tenha um pouco de POL** (taxa da rede; centavos por anúncio). Pela Caixa Forte: Trocar → POL.
2. Abra o BRLS → aba **🛍️ Vitrine** → **➕ Anunciar** → categoria **🍔 Comida**. **Não precisa criar loja.**
   - *Pastel* — preço base — **Sabores** (o cliente escolhe um): Carne, Queijo, Frango, Pizza, Banana (cada um
     pode ter acréscimo, ex.: Queijo + R$ 1,00) — **Adicionais** (opcional, ex.: Catupiry + R$ 2,00) — foto.
   - *Caldo de cana 500 ml* — preço — **Sabores**: Com limão, Sem limão.
   - Entrega: "Retirar ou combinar" ou "O vendedor entrega" (com taxa de entrega). Bairro e cidade.
   - **Deslize para publicar.**
3. (Opcional) **🗂️ Meus anúncios e loja → 🏪 Criar minha loja**: nome, horário, foto, endereço de retirada e
   **entregador da rede** (carro, moto ou bicicleta) com a taxa de entrega.
4. Em **Meus anúncios e loja**, toque em **🔔 Receber pedidos com aviso**. No APK, o celular mostra o aviso fixo
   "BRLS de plantão" enquanto estiver recebendo.
5. Quando chegar um pedido (os sabores aparecem nele): abra-o e toque em **aceitar**. Na entrega, peça o
   **código de entrega** ao cliente (com a comida na mão dele) e digite para receber. Com entregador da rede, o
   entregador mostra o **código de retirada** ao buscar: digite para receber.
6. Acabou? Abra o anúncio → **⏸️ Pausar**. Mudou o preço ou um sabor? **✏️ Editar** (vale a última versão).

## 4. Antes de procurar canais grandes de finanças

- [ ] Relatório de auditoria publicado
- [ ] Parecer jurídico e termos de uso
- [ ] 30+ dias de beta com números reais e depoimentos
- [ ] Liquidez: pelo menos 3 caixas ativos e pools abastecidas
- [ ] Página de riscos clara (o que pode dar errado)
- [ ] Kit para criadores: e-mail curto, vídeo de 60 s, link do app, números do beta, auditoria
- [ ] Publicidade sempre identificada como tal (guia do CONAR para influenciadores)
