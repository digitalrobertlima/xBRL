package app.rdesk.cofre;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.ProxyConfig;
import androidx.webkit.ProxyController;
import androidx.webkit.ServiceWorkerClientCompat;
import androidx.webkit.ServiceWorkerControllerCompat;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayInputStream;
import java.util.Collections;

public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/assets/www/index.html";
    /** Apps de confiança que abrem dentro da carteira: os arquivos vêm DE DENTRO do APK, na origem oficial. */
    static final String APP_HOST = "digitalrobertlima.github.io";
    static final String APP_PATH = "/xBRL/wallet/";
    // Apps só de leitura que também vão dentro do APK (mesma origem oficial; rede pela Caixa Forte, pelo Tor)
    static final String[][] OUTROS_APPS = { { "/brls-investir/", "investir/" }, { "/brls-entregas/", "entregas/" } };
    private static final int REQ_CAMERA = 11;
    private static final int REQ_LOCAL = 13;
    private static final int REQ_NOTIF = 12;
    private static final int REQ_FILE = 13;

    SecureWebView web;
    TorManager tor;
    Bridge bridge;
    private WebViewAssetLoader loader;
    private AppAssets brls;
    private final java.util.LinkedHashMap<String, AppAssets> outros = new java.util.LinkedHashMap<>();
    private PermissionRequest pendingCamera;
    private GeolocationPermissions.Callback pendingLocal;
    private String pendingLocalOrigin;
    private ValueCallback<Uri[]> fileCallback;
    private int pendingNotifId = -1;
    private boolean loaded = false;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        // Nada do cofre aparece em print, gravação de tela ou na miniatura de "recentes" (a menos que o dono libere em Privacidade)
        if (!Pontes.prefs(this).getBoolean("captura_liberada", false)) {
            getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
        }
        getWindow().setStatusBarColor(Color.parseColor("#0c0f16"));
        getWindow().setNavigationBarColor(Color.parseColor("#0c0f16"));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0c0f16"));
        web = new SecureWebView(this);
        web.setBackgroundColor(Color.parseColor("#0c0f16"));
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets i = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime() | WindowInsetsCompat.Type.displayCutout());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(true); // só para o "Estou aqui" do mapa do BRLS (ver onGeolocationPermissionsShowPrompt)
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.SAFE_BROWSING_ENABLE)) WebSettingsCompat.setSafeBrowsingEnabled(s, false);
        CookieManager.getInstance().setAcceptCookie(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        WebView.setWebContentsDebuggingEnabled(false);

        loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        brls = new AppAssets(getAssets(), "brls/");
        for (String[] a : OUTROS_APPS) outros.put(a[0], new AppAssets(getAssets(), a[1]));
        blockServiceWorkers();

        tor = new TorManager(this, st -> { if (bridge != null) bridge.pushTorState(st); });
        TorNet net = new TorNet(tor);
        bridge = new Bridge(this, web, tor, net);
        Atualizador.iniciar(this, tor, net);
        web.addJavascriptInterface(bridge, "RdeskNative");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());

        tor.start();
        lockWebViewNetwork();
    }

    /** O WebView aponta para um proxy que não existe: se algo escapar da ponte, falha em vez de sair. */
    private void lockWebViewNetwork() {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)) {
            ProxyConfig cfg = new ProxyConfig.Builder()
                    .addProxyRule("socks://127.0.0.1:9")
                    .removeImplicitRules()
                    .build();
            ProxyController.getInstance().setProxyOverride(cfg, Runnable::run, this::load);
            web.postDelayed(this::load, 1500);
        } else {
            load();
        }
    }

    /** Service worker não existe aqui dentro (nem do app da carteira): os arquivos já estão no APK. */
    private void blockServiceWorkers() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_BASIC_USAGE)
                || !WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_SHOULD_INTERCEPT_REQUEST)) return;
        ServiceWorkerControllerCompat.getInstance().setServiceWorkerClient(new ServiceWorkerClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest req) { return blocked(); }
        });
    }

    private void load() {
        if (loaded) return;
        loaded = true;
        web.loadUrl(START);
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "utf-8", 403, "Bloqueado",
                Collections.singletonMap("Cache-Control", "no-store"), new ByteArrayInputStream(new byte[0]));
    }

    private void copyLink(String url) {
        if (TorManager.SEM_TOR) {
            // APK direto: abre no navegador do celular
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); return; } catch (Exception ignored) { }
        }
        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("link", url));
        Toast.makeText(this, "Link copiado. Abrir aqui sairia do Tor: cole no Tor Browser.", Toast.LENGTH_LONG).show();
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            String path = u.getPath() == null ? "" : u.getPath();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) {
                if (path.startsWith("/assets/brls/") || path.startsWith("/assets/investir/") || path.startsWith("/assets/entregas/")) return blocked(); // os apps nunca rodam na origem do cofre
                WebResourceResponse r = loader.shouldInterceptRequest(u);
                return r != null ? r : blocked();
            }
            // BRLS: servido de dentro do APK na origem dele (separada do cofre). A rede dele vem pela Caixa Forte (Tor).
            if ("https".equals(u.getScheme()) && APP_HOST.equals(u.getHost()) && path.startsWith(APP_PATH)) {
                WebResourceResponse r = brls.open(path.substring(APP_PATH.length()));
                return r != null ? r : blocked();
            }
            if ("https".equals(u.getScheme()) && APP_HOST.equals(u.getHost())) {
                for (java.util.Map.Entry<String, AppAssets> e : outros.entrySet()) {
                    if (path.startsWith(e.getKey())) {
                        WebResourceResponse r = e.getValue().open(path.substring(e.getKey().length()));
                        return r != null ? r : blocked();
                    }
                }
            }
            return blocked(); // nada sai do WebView direto: só pela ponte, pelo Tor
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
            copyLink(u.toString());
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate();
            return true;
        }
    }

    private class Chrome extends WebChromeClient {
        /** "Estou aqui" no mapa do BRLS: só a origem oficial da carteira, e só com a permissão do Android. Nada sai pela rede. */
        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            Uri o = Uri.parse(origin == null ? "" : origin);
            if (!"https".equals(o.getScheme()) || !APP_HOST.equals(o.getHost())) { cb.invoke(origin, false, false); return; }
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) { cb.invoke(origin, true, false); return; }
            pendingLocal = cb;
            pendingLocalOrigin = origin;
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOCAL);
        }

        @Override
        public void onPermissionRequest(PermissionRequest request) {
            runOnUiThread(() -> {
                boolean wantsCamera = false;
                for (String r : request.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) wantsCamera = true;
                if (!wantsCamera) { request.deny(); return; }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pendingCamera = request;
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
                }
            });
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = cb;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("image/*");
            try {
                startActivityForResult(Intent.createChooser(i, "Escolher imagem do QR"), REQ_FILE);
            } catch (Exception e) {
                fileCallback = null;
                return false;
            }
            return true;
        }

        @Override
        public boolean onConsoleMessage(android.webkit.ConsoleMessage m) {
            return !BuildConfig.DEBUG; // nada no log do sistema na versão final
        }
    }

    void askNotifications(int id) {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            pendingNotifId = id;
            getPreferences(Context.MODE_PRIVATE).edit().putBoolean("notif_asked", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
        } else {
            bridge.notifResult(id);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (code == REQ_CAMERA && pendingCamera != null) {
            if (ok) pendingCamera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pendingCamera.deny();
            pendingCamera = null;
        } else if (code == REQ_LOCAL && pendingLocal != null) {
            boolean algum = false;
            for (int r : results) if (r == PackageManager.PERMISSION_GRANTED) algum = true;
            pendingLocal.invoke(pendingLocalOrigin, algum, false);
            pendingLocal = null;
        } else if (code == REQ_NOTIF && pendingNotifId >= 0) {
            bridge.notifResult(pendingNotifId);
            pendingNotifId = -1;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == REQ_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            fileCallback = null;
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.__rdeskBack&&window.__rdeskBack())||false", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
        });
    }

    // Com o plantão do BRLS ligado (corrida/pedidos), o WebView continua rodando em segundo plano.
    @Override protected void onPause() { super.onPause(); if (!PlantaoService.ativo) web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    // Saiu do app com uma versão nova pronta e o Android deixa atualizar sem perguntar: instala agora
    // (nunca no meio do uso, nem com corrida/pedidos em andamento).
    @Override protected void onStop() {
        super.onStop();
        Atualizador a = Atualizador.atual();
        if (a != null && a.pronto() && a.silencioso() && !PlantaoService.ativo && !isChangingConfigurations()) a.instalar(null);
    }

    @Override
    protected void onDestroy() {
        if (bridge != null) bridge.close();
        if (tor != null) tor.stop();
        if (web != null) {
            web.removeJavascriptInterface("RdeskNative");
            ((ViewGroup) web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }

    @SuppressWarnings("unused")
    private static void hide(View v) { v.setVisibility(View.GONE); }
}
