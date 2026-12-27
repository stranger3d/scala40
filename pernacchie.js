/* Pernacchie calcolate campione per campione, senza registrazioni: colpi d'aria irregolari tra due labbra molli, che fanno suonare il corpo intorno.
   d durata in secondi, f altezza in Hz lungo il suono, i irregolarita' dei colpi, s soffio, u umido, c coda che si spezza (parte finale), v volume. */
const Pernacchie = (() => {
  const TIPI = {
    soffio: { d: .24, f: [120, 105], i: .22, s: .8, u: 0, c: .5, v: .6 },
    secca: { d: .17, f: [125, 100, 85], i: .1, s: .25, u: 0, c: .2, v: 1 },
    lunga: { d: 1.05, f: [92, 84, 88, 98, 112], i: .07, s: .2, u: .1, c: .18, v: 1 },
    tromba: { d: .6, f: [150, 205, 225, 215, 250], i: .035, s: .15, u: 0, c: .15, v: .9 },
    fischio: { d: .42, f: [260, 330, 310, 420], i: .04, s: .3, u: 0, c: .2, v: .65 },
    bolla: { d: .6, f: [95, 75, 105, 70], i: .3, s: .4, u: 1, c: .5, v: 1 },
    grossa: { d: .75, f: [105, 82, 74, 66], i: .12, s: .35, u: .25, c: .35, v: 1 },
    finale: { d: 1.7, f: [140, 195, 180, 95, 88, 82, 70], i: .09, s: .3, u: .35, c: .4, v: 1 }
  };
  const caso = q => 1 + (Math.random() * 2 - 1) * q;
  const lungo = (L, x) => { const p = Math.min(.9999, x) * (L.length - 1), k = p | 0; return L[k] + (L[k + 1] - L[k]) * (p - k); };
  function risuona(x, R, f, q, g, y) { // un filtro che risuona a f, sommato in y
    const w = 2 * Math.PI * f / R, a = Math.sin(w) / (2 * q), n = 1 + a, b0 = a / n, a1 = -2 * Math.cos(w) / n, a2 = (1 - a) / n;
    for (let i = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; i < x.length; i++) { const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] += v * g; }
  }
  function fai(nome, R = 22050, T = TIPI[nome]) { // T.nota: intonata, senza inciampi, per le canzoncine
    const d = T.d * (T.nota ? 1 : caso(.18)), alt = T.nota ? 1 : caso(.12), corpo = caso(.12), N = Math.ceil((d + .12) * R), colpi = new Float32Array(N), aria = new Float32Array(N), y = new Float32Array(N);
    let t = .004, deriva = 0, salta = 0;
    while (t < d) {
      const x = t / d, fine = Math.max(0, (x - 1 + T.c) / T.c); // 0 nel corpo del suono, da 0 a 1 nella coda
      deriva = deriva * .85 + (Math.random() - .5) * T.i * .9;
      let P = 1 / (lungo(T.f, x) * alt * (1 + deriva) * caso(T.i)) * (1 + fine * fine * (T.nota ? 0 : .9));
      if (!T.nota && !salta && Math.random() < T.i * .5 + fine * .22) { P *= 1.5 + Math.random() * .9; salta = 1; } else salta = 0; // le labbra si richiudono un attimo
      const forza = Math.min(1, .35 + t / .025) * (1 - .75 * fine) * caso(.12 + T.i * 1.6), apre = P * (.45 + Math.random() * .2), a = Math.round(t * R), n = Math.max(4, Math.round(Math.min(apre, .007) * R));
      for (let k = 0; k < n && a + k < N; k++) { // l'aria esce piano e si chiude di colpo: e' lo schiocco di ogni colpo
        const u = k / n, flusso = u < .7 ? .5 - .5 * Math.cos(Math.PI * u / .7) : Math.cos(Math.PI / 2 * (u - .7) / .3);
        colpi[a + k] += forza * (u < .7 ? Math.sin(Math.PI * u / .7) * .45 : -Math.sin(Math.PI / 2 * (u - .7) / .3) * 1.5);
        aria[a + k] += forza * flusso * (Math.random() * 2 - 1);
      }
      if (Math.random() < T.u * .5) { // bollicina: un attimo di nota che sale
        const b = a + (Math.random() * P * R | 0), m = R * (.008 + Math.random() * .014) | 0, f0 = 450 + Math.random() * 700; let fase = 0;
        for (let k = 0; k < m && b + k < N; k++) { fase += 2 * Math.PI * f0 * (1 + k / m * .8) / R; y[b + k] += Math.sin(fase) * Math.sin(Math.PI * k / m) * .22 * T.u * caso(.5); }
      }
      t += P;
    }
    risuona(colpi, R, 270 * corpo, 1.6, 1, y); risuona(colpi, R, 560 * corpo, 2.6, .8, y); risuona(colpi, R, 1150 * corpo, 3, .45, y); risuona(colpi, R, 2300 * corpo, 2.5, .25, y);
    risuona(aria, R, 900 * corpo, .8, .9 * T.s, y); risuona(aria, R, 2800, .8, .8 * T.s, y);
    let max = 0; for (let i = 0; i < N; i++) max = Math.max(max, Math.abs(y[i]));
    for (let i = 0; i < N; i++) y[i] = Math.tanh(y[i] / max * 1.6) * .85 * T.v; // un po' schiacciato, come l'aria forzata
    for (const [s, g] of [[.011, .2], [.019, .14], [.031, .1], [.047, .06]]) for (let k = Math.round(s * R), i = N - 1; i >= k; i--) y[i] += y[i - k] * g; // la stanza intorno
    for (let i = 0, n = R * .03 | 0; i < n; i++) y[N - 1 - i] *= i / n;
    return y;
  }
  /* Canzoncine originali: [nota MIDI, quanti tempi, nota a cui scivola]; 0 = pausa. Sotto, dove c'e', il basso a colpetti secchi */
  const CANTI = {
    cala1: { t: .11, voce: [[55, 1], [59, 1], [62, 1], [60, .5], [64, 2.5]] },
    cala2: { t: .11, voce: [[62, 1], [57, .5], [59, .5], [60, 1], [67, 2.5]] },
    cala3: { t: .11, voce: [[52, .5], [55, .5], [60, 1], [59, .5], [57, .5], [62, 2.5]] },
    apre: { t: .13, voce: [[50, 1], [50, .5], [54, .5], [57, 1], [55, .5], [57, .5], [62, 1], [61, .5], [64, .5], [66, 3]] },
    ruba: { t: .13, voce: [[48, .5], [0, .5], [51, .5], [0, .5], [50, .5], [0, .5], [53, .5], [0, .5], [52, .5], [55, .5], [58, .5], [70, 2.5, 75]] }, // in punta di piedi, poi lo strillo
    manoVinta: { t: .15, voce: [[55, 1], [59, 1], [57, 1], [62, 1], [60, .5], [62, .5], [67, 4]] },
    manoPersa: { t: .2, voce: [[60, 1.5], [57, .5], [58, 1.5], [54, .5], [55, 1], [53, 1], [48, 4, 41]] },
    vinta: { t: .17, voce: [[55, 1], [55, .5], [57, .5], [59, 1], [62, 1], [60, 1], [59, .5], [57, .5], [59, 2], [57, 1], [57, .5], [59, .5], [60, 1], [64, 1], [62, .5], [60, .5], [59, .5], [57, .5], [55, 1], [59, 1], [62, 1], [66, 1], [67, 1], [0, .5], [62, .5], [67, 5]],
      basso: [[43, 2], [50, 2], [43, 2], [50, 2], [45, 2], [50, 2], [45, 2], [50, 2], [43, 2], [50, 2], [43, 2]] },
    persa: { t: .27, voce: [[57, 2], [56, 1], [57, 1], [53, 2], [52, 2], [55, 1.5], [53, .5], [52, 1], [50, 1], [49, 2], [0, .5], [50, .5], [45, 5, 38]],
      basso: [[38, 2], [45, 2], [38, 2], [45, 2], [43, 2], [45, 2], [45, 2]] }
  };
  function canta(nome, R = 22050) {
    const { t, voce, basso = [] } = CANTI[nome], hz = m => 440 * 2 ** ((m - 69) / 12), somma = L => L.reduce((a, n) => a + n[1], 0), out = new Float32Array(Math.ceil((Math.max(somma(voce), somma(basso)) * t + .3) * R));
    const suona = (L, forza, corta) => { let a = 0; L.forEach(([m, q, giu], k) => {
      if (m) {
        const ultima = k === L.length - 1 && !corta, y = fai('', R, { nota: 1, d: q * t * (corta ? .4 : .88), f: giu ? [hz(m), hz(m), hz((m + giu) / 2), hz(giu)] : [hz(m) * .97, hz(m), hz(m), hz(m), hz(m)], i: ultima && giu ? .03 : .008, s: .18, u: giu < m ? .4 : 0, c: .15, v: forza });
        for (let i = 0, o = Math.round(a * t * R); i < y.length && o + i < out.length; i++) out[o + i] += y[i];
      }
      a += q;
    }); };
    suona(voce, .8); suona(basso, .35, true); return out;
  }
  return { fai, canta, canti: CANTI, tipi: Object.keys(TIPI) };
})();
if (typeof module !== 'undefined') module.exports = Pernacchie;
