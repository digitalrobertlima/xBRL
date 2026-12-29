# BRLS — Real Soberano (Polygon)

> 📄 **[White paper](WHITEPAPER.md)** · 🧪 **[Beta e checklist de produção](BETA.md)** · 🧩 **[Crie um app para a rede BRLS](DESENVOLVEDORES.md)**

> A Caixa Forte (carteira com Bitcoin e os apps) passa a ser desenvolvida aqui também; o repositório `price-monitoring` ficou congelado na v50.4.

**1 BRLS = R$ 1**, lastreado em stablecoins de Real (BRZ, BRLA, BRL1) ou em cripto supercolateralizada (ETH, POL). Sem congelamento, sem confisco, sem servidor. Com marketplace de trabalho: o pagamento fica travado em contrato até o serviço ser cumprido.

## 📱 Telas

Em cada imagem: computador, tablet e celular.

**Carteira BRLS**

![Início da carteira BRLS: saldo, primeiros passos e apps](docs/telas/brls-inicio.webp)
![Vitrine: pratos à venda, com preço e bairro](docs/telas/brls-vitrine.webp)
![Trabalhos: reputação, contratar alguém e contratações em andamento](docs/telas/brls-trabalhos.webp)
![Reserva: situação do lastro e compra de BRLS](docs/telas/brls-reserva.webp)
![Perguntar a uma IA: texto que explica o app, com o botão de copiar](docs/telas/brls-ia.webp)

**Caixa Forte**

![Início da Caixa Forte: saldo, preço do Bitcoin, metas e patrimônio](docs/telas/caixa-forte.webp)
![Perguntar a uma IA na Caixa Forte: o mesmo botão, com o texto dela](docs/telas/caixa-forte-ia.webp)

<sub>Telas de dezembro de 2026, com saldos, anúncios e preços inventados, numa rede de teste. Mudou uma tela, atualize a imagem no mesmo PR.</sub>

## 🔗 Todos os links

Lista viva: toda página nova entra aqui no mesmo PR (regra no `CLAUDE.md`).

**BRLS e Caixa Forte**
| Página | Link |
|---|---|
| 🌐 Site do BRLS | https://digitalrobertlima.github.io/xBRL/ |
| 📲 Baixar a Caixa Forte (Android) — link dos vídeos | https://digitalrobertlima.github.io/xBRL/baixar/ |
| 👛 Carteira BRLS no navegador | https://digitalrobertlima.github.io/xBRL/wallet/ |
| 🔐 Caixa Forte no navegador | https://digitalrobertlima.github.io/xBRL/caixa/ |
| 🏊 Guia da pool na Uniswap | https://digitalrobertlima.github.io/xBRL/guia-pool.html |
| 🛵 Pesquisa de rua | https://digitalrobertlima.github.io/xBRL/pesquisa/ |
| 🖨️ Cartaz da pesquisa de rua (imprimir) | https://digitalrobertlima.github.io/xBRL/pesquisa/qr.html |
| 🧪 Laboratório: escrever no Bitcoin (só redes de teste) | https://digitalrobertlima.github.io/xBRL/laboratorio/ |
| 📦 APK da Caixa Forte (versão atual) | https://github.com/digitalrobertlima/xBRL/releases/tag/android |

**Apps da rede BRLS**
| App | Link | Código |
|---|---|---|
| 📈 Investir (Meu balanço: em breve) | https://digitalrobertlima.github.io/brls-investir/ | [brls-investir](https://github.com/digitalrobertlima/brls-investir) |
| 🚲 Entregas | https://digitalrobertlima.github.io/brls-entregas/ | [brls-entregas](https://github.com/digitalrobertlima/brls-entregas) |
| 🚗 Corrida (pausada, sem página) | — | [brls-corrida](https://github.com/digitalrobertlima/brls-corrida) |
| 🗄️ Caixa Forte antiga (congelada na v50.4) | https://digitalrobertlima.github.io/price-monitoring/ | [price-monitoring](https://github.com/digitalrobertlima/price-monitoring) |

**Canal Guru Investidor**
| Página | Link |
|---|---|
| 🎬 Reels Studio (vídeos do canal) | https://digitalrobertlima.github.io/reels-studio/ |
| ▶️ Canal no YouTube | https://www.youtube.com/@guruinvestidorbrasil |

| Pasta / arquivo | O que tem |
|---|---|
| `contracts/` | Foundry: `xBRL` (token BRLS), `ReservaBRL`, `CofreCripto`, `EscrowTrabalho`, `Mensageiro`, `Encaminhador` (ações sem gás, ERC-2771), deploy determinístico e 75 testes |
| `wallet/` | Carteira 100% estática: BIP-39 + AES-256-GCM + biometria, tanque e kit de gás, ações sem gás por QR/link, cofre cripto, trabalhos com códigos/QR, caução, árbitros, conversa cifrada, extrato e comprovante em português |
| `laboratorio/` | Laboratório: grava bilhete (OP_RETURN) e inscrição no Bitcoin, só nas redes de teste, e lê de volta |
| `descobertas/` | Diário de descobertas: o que foi pesquisado e testado, com fontes |
| `apps/` | Lista aberta de apps da rede (`registro.json`) e um app de exemplo; veja `DESENVOLVEDORES.md` |
| `index.html`, `site.*`, `guia-pool.*` | Página pública e guia da pool |
| `CLAUDE.md` | Manual técnico fixo: invariantes, endereços, identidade visual, comandos |

```bash
git clone --recursive https://github.com/digitalrobertlima/xBRL && cd xBRL/contracts
forge build && forge test
```

⚠️ Contratos ainda **não auditados** externamente. Software livre, sem garantias. Licença MIT. Achou uma falha? Veja [SECURITY.md](SECURITY.md) e o plano de [migração](MIGRACAO.md). Para onde o projeto vai: [ROADMAP.md](ROADMAP.md). Trabalha na rua? Responda a [pesquisa rápida](https://digitalrobertlima.github.io/xBRL/pesquisa/) (3 min, sem nome).
