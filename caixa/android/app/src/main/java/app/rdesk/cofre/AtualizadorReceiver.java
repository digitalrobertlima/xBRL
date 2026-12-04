package app.rdesk.cofre;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;

/** Respostas do instalador do Android e aviso de "atualizado" depois que a versão nova entrou. */
public final class AtualizadorReceiver extends BroadcastReceiver {
    static final String ACAO = "app.rdesk.cofre.ATUALIZACAO";

    @SuppressWarnings("deprecation")
    @Override
    public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) { avisarAtualizado(c); return; }
        if (!ACAO.equals(i.getAction())) return;
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            // Primeira vez (ou Android antigo): o Android mostra "Deseja atualizar este app?"
            Intent conf = Build.VERSION.SDK_INT >= 33 ? i.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class) : i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (conf != null) {
                conf.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { c.startActivity(conf); } catch (Exception e) { Atualizador.falhou("Abra o app e toque em atualizar."); }
            }
            return;
        }
        if (st == PackageInstaller.STATUS_SUCCESS) return;
        if (st == PackageInstaller.STATUS_FAILURE_ABORTED) { Atualizador.falhou("Atualização cancelada. Toque para tentar de novo."); return; }
        String msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
        Atualizador.falhou("O Android não instalou" + (msg == null ? "." : ": " + msg));
    }

    private static void avisarAtualizado(Context c) {
        try {
            if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) return;
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                if (nm.getNotificationChannel("avisos") == null) nm.createNotificationChannel(new NotificationChannel("avisos", "Avisos do cofre", NotificationManager.IMPORTANCE_DEFAULT));
                b = new Notification.Builder(c, "avisos");
            } else b = new Notification.Builder(c);
            b.setSmallIcon(R.drawable.ic_aviso).setContentTitle("Caixa Forte atualizada")
                    .setContentText("Agora na " + BuildConfig.VERSION_NAME + ". Toque para abrir.").setAutoCancel(true)
                    .setContentIntent(PlantaoService.abrirApp(c));
            nm.notify(7101, b.build());
        } catch (Exception ignored) { }
    }
}
