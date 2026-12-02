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

## 4. Entregar a chave ao GitHub (sem copiar texto à mão)
```bash
gh auth login                                   # entre com a sua conta do GitHub
base64 -w0 caixa-forte.jks | gh secret set ANDROID_KEYSTORE_B64 -R digitalrobertlima/xBRL
gh secret set ANDROID_KEY_ALIAS -R digitalrobertlima/xBRL --body caixaforte
gh secret set ANDROID_KEYSTORE_PASS -R digitalrobertlima/xBRL   # cola a senha quando pedir
```
O GitHub guarda os três valores cifrados. Nem o próprio GitHub, nem ninguém com acesso ao repositório, consegue ler um Secret depois de salvo: ele só é usado na hora de assinar o APK.

## 5. Publicar
No GitHub, abra **Actions → App Android → Run workflow** (ou faça qualquer mudança em `caixa/`). O APK assinado aparece em **Releases**. O workflow também grava em `certificado.txt` a impressão digital (SHA-256) da chave: todas as versões futuras devem mostrar **a mesma**.

## Por que o app tem um nome novo
O app antigo (RDESK, `app.rdesk.cofre`) foi assinado com outra chave, e o Android não deixa uma chave nova instalar por cima. Por isso, desde a v0.0.1, o app se chama **Caixa Forte** (`app.brls.caixa`) e instala **ao lado** do antigo. Abra o novo, restaure com as suas palavras, confira os saldos e, se quiser, desinstale o antigo.
