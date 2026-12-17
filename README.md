# BRLS — Real Soberano (Polygon)

> 📄 **[White paper](WHITEPAPER.md)** · 🧪 **[Beta e checklist de produção](BETA.md)** · 🧩 **[Crie um app para a rede BRLS](DESENVOLVEDORES.md)**

> A Caixa Forte (carteira com Bitcoin e os apps) passa a ser desenvolvida aqui também; o repositório `price-monitoring` ficou congelado na v50.4.

**1 BRLS = R$ 1**, lastreado em stablecoins de Real (BRZ, BRLA, BRL1) ou em cripto supercolateralizada (ETH, POL). Sem congelamento, sem confisco, sem servidor. Com marketplace de trabalho: o pagamento fica travado em contrato até o serviço ser cumprido.

- 🌐 Site: https://digitalrobertlima.github.io/xBRL
- 📲 Baixar a Caixa Forte (Android): https://digitalrobertlima.github.io/xBRL/baixar/
- 👛 Carteira: https://digitalrobertlima.github.io/xBRL/wallet/
- 🏊 Guia da pool na Uniswap: https://digitalrobertlima.github.io/xBRL/guia-pool.html

| Pasta / arquivo | O que tem |
|---|---|
| `contracts/` | Foundry: `xBRL` (token BRLS), `ReservaBRL`, `CofreCripto`, `EscrowTrabalho`, `Mensageiro`, `Encaminhador` (ações sem gás, ERC-2771), deploy determinístico e 75 testes |
| `wallet/` | Carteira 100% estática: BIP-39 + AES-256-GCM + biometria, tanque e kit de gás, ações sem gás por QR/link, cofre cripto, trabalhos com códigos/QR, caução, árbitros, conversa cifrada, extrato e comprovante em português |
| `apps/` | Lista aberta de apps da rede (`registro.json`) e um app de exemplo; veja `DESENVOLVEDORES.md` |
| `index.html`, `site.*`, `guia-pool.*` | Página pública e guia da pool |
| `CLAUDE.md` | Manual técnico fixo: invariantes, endereços, identidade visual, comandos |

```bash
git clone --recursive https://github.com/digitalrobertlima/xBRL && cd xBRL/contracts
forge build && forge test
```

⚠️ Contratos ainda **não auditados** externamente. Software livre, sem garantias. Licença MIT. Achou uma falha? Veja [SECURITY.md](SECURITY.md) e o plano de [migração](MIGRACAO.md). Para onde o projeto vai: [ROADMAP.md](ROADMAP.md). Trabalha na rua? Responda a [pesquisa rápida](https://digitalrobertlima.github.io/xBRL/pesquisa/) (3 min, sem nome).
