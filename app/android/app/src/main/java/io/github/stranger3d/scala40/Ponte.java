package io.github.stranger3d.scala40;

import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** Quello che la pagina non puo' fare da sola: condividere, avvisare del turno, dire che e' pronta, aggiornarsi. */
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
        app().agg.partita();
        app().runOnUiThread(app()::mandaBordi);
        c.resolve();
    }

    /** Da "Crea mazzo": consegna il foglio con le carte al gioco. */
    @PluginMethod
    public void manda(PluginCall c) {
        try {
            File f = new File(getContext().getCacheDir(), "mazzo.webp");
            try (FileOutputStream o = new FileOutputStream(f)) {
                o.write(Base64.decode(c.getString("dati", ""), Base64.DEFAULT));
            }
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_SEND).setType("image/webp").putExtra(Intent.EXTRA_STREAM, u)
                .setClassName("io.github.stranger3d.scala40", MainActivity.class.getName())
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            i.setClipData(ClipData.newRawUri(null, u));
            app().startActivity(i);
            c.resolve(new JSObject().put("stato", "mandato"));
        } catch (ActivityNotFoundException e) {
            c.resolve(new JSObject().put("stato", "manca"));
        } catch (Exception e) {
            c.reject("" + e);
        }
    }

    /** Nel gioco: l'immagine arrivata da un'altra app, una volta sola. */
    @PluginMethod
    public void ricevuto(PluginCall c) {
        Uri u = app().arrivo;
        app().arrivo = null;
        if (u == null) {
            c.resolve();
            return;
        }
        new Thread(() -> {
            try (InputStream i = getContext().getContentResolver().openInputStream(u)) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] b = new byte[65536];
                for (int n; (n = i.read(b)) > 0;) {
                    o.write(b, 0, n);
                    if (o.size() > 40 << 20) throw new IOException("troppo grande");
                }
                String tipo = getContext().getContentResolver().getType(u);
                c.resolve(new JSObject().put("tipo", tipo == null ? "image/*" : tipo).put("dati", Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP)));
            } catch (Exception e) {
                c.reject("" + e);
            }
        }).start();
    }

    @PluginMethod
    public void aggiorna(PluginCall c) {
        new Thread(() -> {
            String stato;
            try {
                stato = app().agg.cerca();
            } catch (Exception e) { // senza rete si gioca con quello che c'e'
                stato = "no";
                Log.i("Aggiornamento", "" + e);
            }
            Log.i("Aggiornamento", stato);
            c.resolve(new JSObject().put("stato", stato));
        }).start();
    }

    @PluginMethod
    public void applica(PluginCall c) {
        c.resolve();
        app().runOnUiThread(app()::ricarica);
    }

    /** La pagina scaricata non si disegna: si torna a quella dentro l'APK. */
    @PluginMethod
    public void guasta(PluginCall c) {
        c.resolve();
        app().runOnUiThread(() -> {
            if (app().gioco == null) return;
            app().agg.scarta();
            app().ricarica();
        });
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
