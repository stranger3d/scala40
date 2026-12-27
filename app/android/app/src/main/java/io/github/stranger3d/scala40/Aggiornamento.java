package io.github.stranger3d.scala40;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONObject;

/**
 * Tiene aggiornato il gioco senza reinstallare l'app: scarica dal sito il pacchetto nuovo, lo controlla e lo mette da parte.
 * Senza rete si gioca con l'ultimo scaricato; se un pacchetto non parte, si torna a quello dentro l'APK.
 */
class Aggiornamento {

    /** Cresce quando il gioco ha bisogno di funzioni Android nuove: i pacchetti che ne chiedono di piu' vogliono un APK nuovo. */
    static final int PONTE = 1;
    private static final int MASSIMO = 20 << 20;

    private final Context x;
    private final SharedPreferences p;
    private final File radice;

    Aggiornamento(Context x) {
        this.x = x;
        p = x.getSharedPreferences("aggiornamento", Context.MODE_PRIVATE);
        radice = new File(x.getFilesDir(), "gioco");
    }

    /** La cartella del gioco scaricato, o null se va usato quello dentro l'APK. */
    synchronized File attivo() {
        int v = p.getInt("v", 0);
        if (v == 0) return null;
        File d = new File(radice, "" + v);
        if (v <= interna() || !new File(d, "index.html").isFile()) {
            p.edit().remove("v").remove("prove").commit();
            cancella(radice);
            return null;
        }
        int prove = p.getInt("prove", 0);
        if (prove >= 2) { // due avvii di fila senza arrivare in fondo
            scarta();
            return null;
        }
        p.edit().putInt("prove", prove + 1).commit();
        return d;
    }

    void partita() {
        p.edit().remove("prove").apply();
    }

    synchronized void scarta() {
        Log.w("Aggiornamento", "scartata la versione " + p.getInt("v", 0));
        p.edit().putInt("scarto", p.getInt("v", 0)).remove("v").remove("prove").commit();
    }

    /** "pari", "pronta" (scaricata, da applicare) oppure "apk" (serve un'app nuova). */
    synchronized String cerca() throws Exception {
        JSONObject j = new JSONObject(new String(prendi("versione.json?t=" + System.currentTimeMillis(), 1 << 16), StandardCharsets.UTF_8));
        int v = j.getInt("v");
        if (v <= Math.max(interna(), p.getInt("v", 0)) || v == p.getInt("scarto", 0)) return "pari";
        if (j.getInt("ponte") > PONTE) return "apk";
        byte[] zip = prendi(j.getString("file"), MASSIMO);
        StringBuilder h = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256").digest(zip)) h.append(String.format(Locale.ROOT, "%02x", b));
        if (!h.toString().equals(j.getString("sha256"))) throw new IOException("pacchetto diverso da quello annunciato");
        File bozza = new File(radice, "bozza"), d = new File(radice, "" + v);
        cancella(bozza);
        cancella(d);
        estrai(zip, bozza);
        if (!new File(bozza, "index.html").isFile() || !bozza.renameTo(d)) throw new IOException("pacchetto incompleto");
        p.edit().putInt("v", v).remove("prove").commit(); // al prossimo avvio si parte da qui
        File[] vecchie = radice.listFiles();
        String usata = p.getString("usata", "");
        if (vecchie != null) for (File f : vecchie) if (!f.equals(d) && !f.getName().equals(usata)) cancella(f);
        return "pronta";
    }

    /** Da ricordare perche' la pagina aperta legge ancora i suoi file da li'. */
    void inUso(File d) {
        p.edit().putString("usata", d == null ? "" : d.getName()).commit();
    }

    private int interna() {
        try (InputStream i = x.getAssets().open("public/versione.json")) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            copia(i, o, 1 << 16);
            return new JSONObject(o.toString("UTF-8")).getInt("v");
        } catch (Exception e) {
            return 0;
        }
    }

    private static byte[] prendi(String nome, int max) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(BuildConfig.SITO + BuildConfig.PERCORSO + nome).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(15000);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("risposta " + c.getResponseCode());
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            copia(c.getInputStream(), o, max);
            return o.toByteArray();
        } finally {
            c.disconnect();
        }
    }

    private static void estrai(byte[] zip, File in) throws IOException {
        String base = in.getCanonicalPath() + File.separator;
        int resto = MASSIMO * 2;
        try (ZipInputStream z = new ZipInputStream(new ByteArrayInputStream(zip))) {
            for (ZipEntry e; (e = z.getNextEntry()) != null;) {
                File f = new File(in, e.getName());
                if (!f.getCanonicalPath().startsWith(base)) throw new IOException("percorso non ammesso");
                if (e.isDirectory()) continue;
                f.getParentFile().mkdirs();
                try (OutputStream o = new FileOutputStream(f)) {
                    resto -= copia(z, o, resto);
                }
            }
        }
    }

    private static int copia(InputStream i, OutputStream o, int max) throws IOException {
        byte[] b = new byte[16384];
        int tot = 0;
        for (int n; (n = i.read(b)) > 0;) {
            if ((tot += n) > max) throw new IOException("troppo grande");
            o.write(b, 0, n);
        }
        return tot;
    }

    private static void cancella(File f) {
        File[] l = f.listFiles();
        if (l != null) for (File g : l) cancella(g);
        f.delete();
    }
}
