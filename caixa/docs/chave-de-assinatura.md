# Criar a chave de assinatura do app Android (pelo celular, com o Termux)

A chave de assinatura prova que um APK novo saiu do mesmo dono que o anterior. **Só o dono tem a chave.** Se ela se perder, nenhum APK futuro instala por cima do atual. Por isso, guarde duas cópias em lugares diferentes.

## 1. Instalar o Termux e as ferramentas
Instale o **Termux** pelo F-Droid (a versão da Play Store é antiga). Depois, no Termux:

```bash
pkg update -y && pkg install -y openjdk-17 gh
termux-setup-storage        # permite salvar a cópia de segurança em Downloads
```

## 2. Criar a chave
```bash
cd ~
keytool -genkeypair -v -storetype PKCS12 -keystore caixa-forte.jks -alias caixaforte \
  -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=Caixa Forte, O=BRLS, C=BR"
```
O `keytool` pede uma senha duas vezes. Use uma senha **longa** (umas 5 palavras aleatórias) e anote no papel.

## 3. Guardar as cópias de segurança
```bash
cp caixa-forte.jks ~/storage/downloads/
```
Copie esse arquivo para um pendrive ou outro aparelho **offline**. A senha fica no papel, separada do arquivo. Sem o arquivo **e** a senha, não há como publicar atualizações.

### Conferir se a cópia abre e é a certa
Em alguns celulares o `keytool` trava no Termux ("Native registration unable to find class"). O `openssl` faz a conferência sem ele. A senha é pedida na tela e não aparece enquanto você digita:
```bash
pkg install -y openssl-tool
openssl pkcs12 -in ~/storage/downloads/caixa-forte.jks -nokeys | openssl x509 -noout -fingerprint -sha256
openssl pkcs12 -in ~/storage/downloads/caixa-forte.jks -nokeys | grep friendlyName
```
- A primeira conferência mostra a impressão digital. Ela deve ser igual à do `certificado.txt` da última versão em [Releases](https://github.com/digitalrobertlima/xBRL/releases).
- A segunda mostra o **alias** da chave, depois de `friendlyName:`. Você vai usar esse nome no passo 5.
- `invalid password` quer dizer senha errada: tente de novo.

## 4. Criar o ambiente protegido no GitHub
A chave fica num **ambiente** do GitHub, e não nos Secrets gerais do repositório. Assim ela só é usada na `main` e depois da sua aprovação.

1. Abra [Settings → Environments](https://github.com/digitalrobertlima/xBRL/settings/environments) e toque em **New environment**.
2. Use exatamente o nome `assinatura-android`.
3. Marque **Required reviewers** e escolha a sua conta. Deixe **Prevent self-review** desmarcado, senão você não consegue aprovar.
4. Desmarque **Allow administrators to bypass configured protection rules**.
5. Em **Deployment branches and tags**, escolha **Selected branches and tags** e adicione só `main`.
6. Salve.

## 5. Entregar a chave ao GitHub (sem copiar texto à mão)
No Termux. Os comandos supõem que o arquivo está em Downloads (`~/storage/downloads`). Se o alias que apareceu no passo 3 não for `caixaforte`, troque no terceiro comando:
```bash
gh auth login                                   # entre com a sua conta do GitHub
base64 -w0 ~/storage/downloads/caixa-forte.jks | gh secret set ANDROID_KEYSTORE_B64 --env assinatura-android -R digitalrobertlima/xBRL
gh secret set ANDROID_KEY_ALIAS --env assinatura-android -R digitalrobertlima/xBRL --body caixaforte
gh secret set ANDROID_KEYSTORE_PASS --env assinatura-android -R digitalrobertlima/xBRL   # cola a senha quando pedir
```
O GitHub guarda os três valores cifrados e não mostra um Secret depois de salvo.

**Se a chave já estava nos Secrets gerais do repositório:** publique primeiro uma versão pelo ambiente e confira que o certificado é o mesmo. Só então apague os três valores antigos em [Settings → Secrets and variables → Actions](https://github.com/digitalrobertlima/xBRL/settings/secrets/actions), na parte **Repository secrets**. Enquanto eles existirem lá, a proteção do ambiente não vale por completo. **Não apague nada sem ter a cópia do passo 3.**

## 6. Publicar
No GitHub, abra **Actions → App Android → Run workflow** na `main` (ou faça qualquer mudança em `caixa/`, em `wallet/` ou no próprio workflow). A execução para e espera: toque em **Review deployments** e aprove. O APK assinado aparece em **Releases**. O workflow também grava em `certificado.txt` a impressão digital (SHA-256) da chave: todas as versões futuras devem mostrar **a mesma**.

Nos outros ramos, o app é compilado e testado com uma chave de teste, e nada é publicado.

## Por que o app tem um nome novo
O app antigo (RDESK, `app.rdesk.cofre`) foi assinado com outra chave, e o Android não deixa uma chave nova instalar por cima. Por isso, desde a v0.0.1, o app se chama **Caixa Forte** (`app.brls.caixa`) e instala **ao lado** do antigo. Abra o novo, restaure com as suas palavras, confira os saldos e, se quiser, desinstale o antigo.
