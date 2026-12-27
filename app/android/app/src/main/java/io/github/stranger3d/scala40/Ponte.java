package io.github.stranger3d.scala40;

import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Quello che la pagina non puo' fare da sola: condividere, avvisare del turno, dire che e' pronta. */
@CapacitorPlugin(name = "Ponte")
public class Ponte extends Plugin {

    static final int TURNO = 1;
    private static final String CANALE = "turno";

    private MainActivity app() {
        return (MainActivity) getActivity();
    }

    @PluginMethod
    public void pronta(PluginCall c) {
        app().pronta = true;
        app().runOnUiThread(app()::mandaBordi);
        c.resolve();
    }

    @PluginMethod
    public void condividi(PluginCall c) {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, c.getString("testo", ""));
        app().startActivity(Intent.createChooser(i, null));
        c.resolve();
    }

    @PluginMethod
    public void permesso(PluginCall c) {
        app().runOnUiThread(app()::chiediNotifiche);
        c.resolve();
    }

    @SuppressLint("MissingPermission")
    @PluginMethod
    public void avvisa(PluginCall c) {
        Context x = getContext();
        if (!app().davanti && NotificationManagerCompat.from(x).areNotificationsEnabled()) {
            x.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CANALE, "Il tuo turno", NotificationManager.IMPORTANCE_HIGH));
            Intent apri = new Intent(x, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
            NotificationManagerCompat.from(x).notify(TURNO, new NotificationCompat.Builder(x, CANALE)
                .setSmallIcon(R.drawable.corona_notifica)
                .setColor(0xFF1D446E)
                .setContentTitle("Tocca a te!")
                .setContentText("I tuoi amici ti aspettano al tavolo.")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(x, 0, apri, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
                .build());
        }
        c.resolve();
    }
}
