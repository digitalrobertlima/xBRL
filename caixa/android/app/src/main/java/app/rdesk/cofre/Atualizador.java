package app.rdesk.cofre;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;

/**
 * O app se atualiza sozinho (decisão do dono, 04/12/2026).
 * 1. Baixa o APK da página de versões do xBRL pelo Tor (endereço montado AQUI, nunca vindo da página).
 * 2. Confere o SHA-256 publicado junto e, antes de instalar, que o APK novo é deste app, da versão pedida
 *    e assinado com a MESMA chave do app instalado (o Android também recusa outra chave).
 * 3. Instala pelo instalador do Android. Na primeira vez o Android pergunta; a partir do Android 12, depois
 *    que o próprio app se instalou uma vez, as próximas atualizações entram sem perguntar.
 */
final class Atualizador {
    private static final Pattern TAG = Pattern.compile("^android-v(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$");
    private static final String BASE = "https://github.com/digitalrobertlima/xBRL/releases/download/";
    private static final long MAX_APK = 200L * 1024 * 1024;
    private static Atualizador unico;

    private final Context ctx;
    private final TorManager tor;
    private final TorNet net;
    private volatile String estado = "parado"; // parado · baixando · conferindo · pronto · permissao · instalando · erro
    private volatile String erro = "", versao = "";
    private volatile long baixado = 0, total = 0;
    private volatile int codigoNovo = 0;
    private volatile File arquivo;

    private Atualizador(Context ctx, TorManager tor, TorNet net) {
        this.ctx = ctx.getApplicationContext();
        this.tor = tor;
        this.net = net;
    }

    static synchronized Atualizador iniciar(Context ctx, TorManager tor, TorNet net) {
        if (unico == null) unico = new Atualizador(ctx, tor, net);
        return unico;
    }

    static Atualizador atual() { return unico; }

    /** O instalador do Android respondeu que não instalou. */
    static void falhou(String msg) {
        Atualizador a = unico;
        if (a == null) return;
        a.erro = msg;
        // Com o arquivo já conferido, continua "pronto" para tentar de novo com um toque
        a.estado = a.arquivo != null && a.arquivo.exists() ? "pronto" : "erro";
    }

    JSONObject estado() {
        JSONObject o = new JSONObject();
        try {
            o.put("estado", estado);
            o.put("versao", versao);
            o.put("baixado", baixado);
            o.put("total", total);
            o.put("erro", erro);
            o.put("silencioso", silencioso());
            o.put("permissao", podeInstalar());
        } catch (Exception ignored) { }
        return o;
    }

    boolean pronto() { return "pronto".equals(estado) && arquivo != null && arquivo.exists(); }

    boolean redeLimitada() {
        try {
            ConnectivityManager cm = (ConnectivityManager) ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
            return cm == null || cm.isActiveNetworkMetered();
        } catch (Exception e) { return true; }
    }

    private boolean podeInstalar() {
        return Build.VERSION.SDK_INT < 26 || ctx.getPackageManager().canRequestPackageInstalls();
    }

    /** Android 12+ e o próprio app foi quem instalou a versão atual: atualiza sem perguntar. */
    boolean silencioso() {
        if (Build.VERSION.SDK_INT < 31) return false;
        try {
            String quem = ctx.getPackageManager().getInstallSourceInfo(ctx.getPackageName()).getInstallingPackageName();
            return ctx.getPackageName().equals(quem);
        } catch (Exception e) { return false; }
    }

    private static String nomeApk(String ver) {
        String pre = BuildConfig.TOR ? "rdesk-" : "rdesk-direto-";
        String abi = Build.SUPPORTED_ABIS.length > 0 ? Build.SUPPORTED_ABIS[0] : "";
        String suf = "arm64-v8a".equals(abi) ? "-arm64" : "armeabi-v7a".equals(abi) ? "-arm32" : "";
        return pre + ver + suf + ".apk";
    }

    synchronized void baixar(String tag) {
        if ("baixando".equals(estado) || "conferindo".equals(estado) || "instalando".equals(estado)) return;
        Matcher m = TAG.matcher(tag == null ? "" : tag);
        if (!m.matches()) { estado = "erro"; erro = "Versão inválida."; return; }
        int a = Integer.parseInt(m.group(1)), b = Integer.parseInt(m.group(2)), c = Integer.parseInt(m.group(3));
        int code = 100000 + a * 10000 + b * 100 + c;
        if (code <= BuildConfig.VERSION_CODE) { estado = "parado"; return; }
        if (code == codigoNovo && pronto()) return;
        versao = "v" + a + "." + b + "." + c;
        codigoNovo = code;
        estado = "baixando";
        erro = "";
        baixado = 0;
        total = 0;
        arquivo = null;
        Thread t = new Thread(this::rodar, "atualizador");
        t.setDaemon(true);
        t.start();
    }

    private void rodar() {
        try {
            if (!TorManager.SEM_TOR && !tor.awaitReady(180_000)) throw new IOException("O Tor ainda não conectou.");
            String ver = versao;
            String base = BASE + "android-" + ver + "/";
            String nome = nomeApk(ver);
            OkHttpClient c = net.clienteDownload();
            String esperado = null;
            for (String linha : texto(c, base + "rdesk-" + ver + ".sha256").split("\n")) {
                String[] p = linha.trim().split("\\s+");
                if (p.length == 2 && p[1].equals(nome)) esperado = p[0].toLowerCase(Locale.ROOT);
            }
            if (esperado == null || !esperado.matches("[0-9a-f]{64}")) throw new IOException("A versão " + ver + " não tem conferência para " + nome + ".");

            File dir = new File(ctx.getCacheDir(), "atualizacao");
            File[] velhos = dir.listFiles();
            if (velhos != null) for (File f : velhos) //noinspection ResultOfMethodCallIgnored
                f.delete();
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Sem espaço para baixar.");
            File f = new File(dir, nome);
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            Request r = new Request.Builder().url(base + nome).header("User-Agent", TorNet.UA).build();
            try (Response resp = c.newCall(r).execute()) {
                if (!resp.isSuccessful()) throw new IOException("O download respondeu " + resp.code() + ".");
                ResponseBody body = resp.body();
                if (body == null) throw new IOException("Download vazio.");
                total = body.contentLength();
                try (InputStream in = body.byteStream(); OutputStream out = new FileOutputStream(f)) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        if (baixado + n > MAX_APK) throw new IOException("Arquivo grande demais.");
                        md.update(buf, 0, n);
                        out.write(buf, 0, n);
                        baixado += n;
                    }
                }
            }
            estado = "conferindo";
            StringBuilder hex = new StringBuilder();
            for (byte x : md.digest()) hex.append(String.format(Locale.ROOT, "%02x", x));
            if (!hex.toString().equals(esperado)) throw new IOException("O arquivo chegou diferente do publicado. Tente de novo.");
            conferirAssinatura(f);
            arquivo = f;
            estado = "pronto";
        } catch (Exception e) {
            estado = "erro";
            erro = e.getMessage() == null ? "Falha ao baixar." : e.getMessage();
        }
    }

    private static String texto(OkHttpClient c, String url) throws IOException {
        Request r = new Request.Builder().url(url).header("User-Agent", TorNet.UA).build();
        try (Response resp = c.newCall(r).execute()) {
            if (!resp.isSuccessful() || resp.body() == null) throw new IOException("A lista de conferência respondeu " + resp.code() + ".");
            byte[] b = resp.body().bytes();
            if (b.length > 65536) throw new IOException("Lista de conferência grande demais.");
            return new String(b, StandardCharsets.UTF_8);
        }
    }

    @SuppressWarnings("deprecation")
    private void conferirAssinatura(File f) throws Exception {
        PackageManager pm = ctx.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo novo = pm.getPackageArchiveInfo(f.getPath(), flags);
        if (novo == null) throw new IOException("O arquivo baixado não é um app válido.");
        if (!ctx.getPackageName().equals(novo.packageName)) throw new IOException("O arquivo baixado é de outro app.");
        long vc = Build.VERSION.SDK_INT >= 28 ? novo.getLongVersionCode() : novo.versionCode;
        if (vc != codigoNovo) throw new IOException("O arquivo baixado não é da versão " + versao + ".");
        if (Build.VERSION.SDK_INT >= 28) {
            List<String> a = certs(novo), b = certs(pm.getPackageInfo(ctx.getPackageName(), flags));
            if (a.isEmpty() || !a.equals(b)) throw new IOException("O arquivo baixado não foi assinado com a chave deste app. Não vou instalar.");
        }
        // Android 7 a 8.1: o próprio Android recusa a instalação se a chave for outra.
    }

    private static List<String> certs(PackageInfo p) {
        List<String> out = new ArrayList<>();
        if (Build.VERSION.SDK_INT < 28 || p == null || p.signingInfo == null) return out;
        Signature[] s = p.signingInfo.hasMultipleSigners() ? p.signingInfo.getApkContentsSigners() : p.signingInfo.getSigningCertificateHistory();
        if (s == null) return out;
        for (Signature x : s) out.add(x.toCharsString());
        if (!p.signingInfo.hasMultipleSigners() && out.size() > 1) out = out.subList(out.size() - 1, out.size()); // chave atual
        out = new ArrayList<>(out);
        Collections.sort(out);
        return out;
    }

    /** Instala o APK já conferido. `act` pode ser nulo (instalação silenciosa ao sair do app). */
    void instalar(Activity act) {
        if (!pronto()) return;
        if (!podeInstalar()) {
            if (act == null) return;
            estado = "permissao";
            try {
                act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName())));
            } catch (Exception ignored) { }
            estado = "pronto";
            erro = "Libere \"Permitir desta fonte\" para a Caixa Forte, volte e toque de novo.";
            return;
        }
        final File f = arquivo;
        estado = "instalando";
        erro = "";
        Thread t = new Thread(() -> {
            try {
                PackageInstaller pi = ctx.getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                p.setAppPackageName(ctx.getPackageName());
                p.setSize(f.length());
                if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                int id = pi.createSession(p);
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = new FileInputStream(f); OutputStream out = s.openWrite("app.apk", 0, f.length())) {
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                        s.fsync(out);
                    }
                    Intent i = new Intent(ctx, AtualizadorReceiver.class).setAction(AtualizadorReceiver.ACAO);
                    int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    PendingIntent pend = PendingIntent.getBroadcast(ctx, id, i, fl);
                    s.commit(pend.getIntentSender());
                }
            } catch (Exception e) {
                estado = "pronto";
                erro = "O Android não aceitou a instalação: " + e.getMessage();
            }
        }, "atualizador-instala");
        t.setDaemon(true);
        t.start();
    }
}
