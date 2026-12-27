package io.github.stranger3d.scala40;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.IntentCompat;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.ServerPath;
import java.io.File;

public class MainActivity extends BridgeActivity {

    volatile boolean pronta; // la pagina e' disegnata: l'apertura puo' andarsene
    volatile boolean davanti;
    Uri arrivo; // il mazzo mandato da "Crea mazzo", finche' la pagina non lo prende
    Aggiornamento agg;
    File gioco; // la versione scaricata in uso, null = quella dentro l'APK
    private Insets bordi = Insets.NONE;

    @Override
    protected void onCreate(Bundle stato) {
        SplashScreen apertura = SplashScreen.installSplashScreen(this);
        long inizio = SystemClock.uptimeMillis();
        apertura.setKeepOnScreenCondition(() -> !pronta && SystemClock.uptimeMillis() - inizio < 3000);
        registerPlugin(Ponte.class);
        agg = new Aggiornamento(this);
        gioco = agg.attivo();
        agg.inUso(gioco);
        if (gioco != null) bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.BASE_PATH, gioco.getPath()));
        super.onCreate(stato);
        if (stato == null) guarda(getIntent());
        EdgeToEdge.enable(this);

        // il tavolo arriva fino ai bordi, anche accanto alla fotocamera
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams a = getWindow().getAttributes();
            a.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(a);
        }
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(android.R.id.content), (v, i) -> {
            bordi = i.getInsets(WindowInsetsCompat.Type.displayCutout());
            v.setPadding(0, 0, 0, i.getInsets(WindowInsetsCompat.Type.ime()).bottom); // la tastiera non copre la chat
            mandaBordi();
            int tutti = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime();
            return new WindowInsetsCompat.Builder(i).setInsets(tutti, Insets.NONE).build();
        });

        // Indietro chiude la finestra aperta nel gioco; se non ce n'e', mette l'app da parte senza perdere la partita
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("!!(window.indietro && window.indietro())", r -> {
                    if (!"true".equals(r)) moveTaskToBack(true);
                });
            }
        });
        intero();
    }

    private void guarda(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction()) || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        arrivo = IntentCompat.getParcelableExtra(i, Intent.EXTRA_STREAM, Uri.class);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        guarda(i);
        if (arrivo != null) getBridge().getWebView().evaluateJavascript("window.arrivato && window.arrivato()", null);
    }

    /** Riapre la pagina con la versione piu' nuova che parte. */
    void ricarica() {
        gioco = agg.attivo();
        agg.inUso(gioco);
        if (gioco != null) getBridge().setServerBasePath(gioco.getPath());
        else getBridge().setServerAssetPath("public");
    }

    void mandaBordi() {
        WebView w = getBridge() == null ? null : getBridge().getWebView();
        if (w == null) return;
        float d = getResources().getDisplayMetrics().density;
        String js = "window.bordi && window.bordi(" + bordi.top / d + "," + bordi.right / d + "," + bordi.bottom / d + "," + bordi.left / d + ")";
        w.post(() -> w.evaluateJavascript(js, null));
    }

    private void intero() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    void chiediNotifiche() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ActivityCompat.requestPermissions(this, new String[] { Manifest.permission.POST_NOTIFICATIONS }, 40);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean attiva) {
        super.onWindowFocusChanged(attiva);
        if (attiva) intero();
    }

    @Override
    public void onResume() {
        super.onResume();
        davanti = true;
        getSystemService(NotificationManager.class).cancel(Ponte.TURNO);
    }

    @Override
    public void onPause() {
        davanti = false;
        super.onPause();
    }
}
