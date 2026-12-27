# Dal Colorato, Scala 40

Scala 40 da giocare insieme dal telefono: contro il computer oppure a distanza con un link d'invito, senza account.

- `motore.js`: regole, punteggi e avversari guidati dal computer.
- `carte.js`: disegni originali delle carte.
- `gioco.js`: pagina di gioco.
- `rete.js`: partita a distanza. Lo stato viaggia cifrato con il codice della partita su server MQTT pubblici. Non c'è un arbitro centrale: un esperto potrebbe leggere le carte degli altri dal proprio telefono.
- `test/`: `node test/motore.cjs` per le regole, `node test/partita.cjs` per partite intere nel browser.

Caratteri: Josefin Slab e Figtree (SIL Open Font License). Libreria: MQTT.js (licenza in `mqtt.LICENSE.md`).
- `mio.js`: mazzo disegnato da chi gioca, letto da un foglio PNG o SVG e tenuto sul telefono. I file base sono in `base/`; si rifanno con `strumenti/` (base.cjs, base.py, immagini.cjs, psd.cjs, in quest'ordine).
- `aggiorna/`: il gioco impacchettato per l'app Android, che lo scarica da sola quando `v` cresce. A ogni versione, dopo aver alzato `?v=` in `index.html`, dal ramo `app-android` aggiornato con main (vale anche per `crea/` e `crea.js?v=`): `cd app && npm run prepara && node pacchetto.cjs <main>`. `test/pacchetto.cjs` controlla che non sia rimasto indietro.
- `crea/`: l'app "Crea mazzo": fotografa le carte un seme per volta, le ritaglia (`trova.js`) e manda il mazzo al gioco. Nel browser gira su `crea/`; l'APK si fa dal ramo `app-android`.
