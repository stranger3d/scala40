#!/bin/bash
# Installa l'app su un telefono simulato e la prova. Si lancia dentro l'emulatore (vedi .github/workflows/app.yml)
set -u; P=io.github.stranger3d.scala40; mkdir -p foto; foto() { adb exec-out screencap -p > foto/$1.png; }
adb shell cmd overlay enable com.android.internal.display.cutout.emulation.hole || true
adb shell settings put secure immersive_mode_confirmations confirmed; sleep 2
adb shell settings put global hide_error_dialogs 1 # l'emulatore e' lento: gli avvisi di altre app coprirebbero il gioco
sleep 15
for i in 1 2 3 4 5; do adb shell dumpsys window | grep -q 'Not Responding' || break; adb shell am force-stop com.google.android.apps.nexuslauncher; sleep 6; done
adb shell dumpsys window | grep 'Not Responding' && echo 'resta un avviso di sistema'
adb install -r apk/debug.apk && adb logcat -c
adb shell am start -W -n $P/.MainActivity; foto 1-apertura; sleep 9; foto 2-home
PID=$(adb shell pidof $P | tr -d '\r'); adb forward tcp:9333 localabstract:webview_devtools_remote_$PID
timeout 240 node prova/telefono.cjs; ESITO=$?
adb logcat -d | grep -E "AndroidRuntime|FATAL|$P.*(Error|Exception)|Capacitor/Console.*Error" | head -30
timeout 280 node prova/aggiorna.cjs || ESITO=1
adb install -r apk/mazzo-debug.apk && timeout 200 node prova/mazzo.cjs || ESITO=1
# la versione da consegnare deve almeno aprirsi
adb uninstall $P; adb install apk/prova-firmata.apk && adb logcat -c && adb shell am start -W -n $P/.MainActivity; sleep 9; foto 9-consegna
adb shell pidof $P || { echo 'la versione da consegnare si chiude'; adb logcat -d | grep -A15 FATAL; ESITO=1; }
adb uninstall io.github.stranger3d.creamazzo; adb install apk/prova-firmata-mazzo.apk; adb shell am start -W -n io.github.stranger3d.creamazzo/$P.MainActivity; sleep 7; foto 9b-consegna-mazzo
adb shell pidof io.github.stranger3d.creamazzo || { echo 'Crea mazzo si chiude'; ESITO=1; }
adb logcat -d -s Aggiornamento | tail -5
exit $ESITO
