# Segurança

Os contratos do BRLS **não foram auditados**. Se você achou uma falha, obrigado: avisar antes de divulgar
protege todo mundo que usa o BRLS.

## Como avisar

1. Abra a aba **Security** deste repositório e escolha **Report a vulnerability** (relato privado do GitHub).
2. Descreva o que dá para fazer, em qual contrato e função, e como repetir (um teste em Foundry ajuda muito).
3. **Não** publique o passo a passo em issue, vídeo ou rede social antes de falarmos. Uma issue pública só
   serve para dizer "mandei um relato privado".

Quem avisa de forma responsável tem o crédito público do achado, se quiser.

## O que acontece depois

- Confirmamos o recebimento e reproduzimos a falha.
- Se for real, seguimos o plano de [MIGRACAO.md](MIGRACAO.md): pausar a emissão (único poder do dono),
  publicar contratos novos e levar todo mundo para eles pelo resgate, com aviso público e números.
- Os contratos não têm proxy: a correção é sempre um **contrato novo**, com endereço novo.
- O caminho pós-quântico (o que seria atingido e o plano) está em [MIGRACAO.md](MIGRACAO.md), seção 7.

## O que vale como falha

Qualquer forma de: tirar dinheiro de quem não autorizou; criar BRLS sem lastro ou garantia; travar um resgate
ou um pagamento que deveria sair; fazer o dono ou qualquer outra pessoa ter poder sobre saldos de terceiros.

## Escopo

Contratos em `contracts/src/` nos endereços do `wallet/src/deployments/137.json`, a carteira (`wallet/`) e o
app Caixa Forte (`caixa/`). Falhas em serviços de terceiros (Polygon, Chainlink, Uniswap, emissores de BRZ,
BRLA e BRL1) devem ir para os responsáveis por eles.
