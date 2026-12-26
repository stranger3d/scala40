/* Tre mazzi originali per Dal Colorato, ispirati ai generi in commercio (circolo, casino', d'epoca), senza marchi ne' disegni di altri, in SVG 250x350. Ogni mazzo: faccia(k) con k 0-53, dorso(c) con c 0-3 = blu, rosso, verde, nero. */
const Mazzi = (() => {
  const PIP = Carte.PIP, R = Motore.RANKS, seme = k => Math.floor(k / 13), val = k => k % 13 + 1;
  const due = g => g + `<g transform="rotate(180 125 175)">${g}</g>`;
  const pip = (s, x, y, z, f, flip) => `<path d="${PIP[s]}" fill="${f}" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${z / 100}) translate(-50 -50)"/>`;
  const L = 82, D = 168, C = 125;
  const POS = { 1: [[C, .5]], 2: [[C, 0]], 3: [[C, 0], [C, .5]], 4: [[L, 0], [D, 0]], 5: [[L, 0], [D, 0], [C, .5]], 6: [[L, 0], [D, 0], [L, .5], [D, .5]], 7: [[L, 0], [D, 0], [L, .5], [D, .5], [C, .25]], 8: [[L, 0], [D, 0], [L, .5], [D, .5], [C, .25]], 9: [[L, 0], [D, 0], [L, .333], [D, .333], [C, .5]], 10: [[L, 0], [D, 0], [L, .333], [D, .333], [C, .167]] };
  const semi = (s, r, fn, y0 = 60, h = 230) => POS[r].map(([x, f]) => fn(s, x, y0 + f * h, false) + (f < .5 && !(r === 7 && f === .25) ? fn(s, x, y0 + (1 - f) * h, true) : '')).join('');

  /* Figure geometriche: mezzo busto fatto di forme semplici. Colori per ruolo: v veste, o oro, c capelli, p pelle, b bianco, l linea */
  const occhi = [['l', 'M110 82a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z'], ['l', 'M132 82a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z']];
  const FIG = {
    11: [['c', 'M88 112V72H162V112Q162 122 152 122H98Q88 122 88 112Z'], ['v', 'M44 176C46 140 84 126 125 126S204 140 206 176Z'], ['b', 'M92 129L125 170 158 129Q125 119 92 129Z'], ['p', 'M112 106H138V132L125 146 112 132Z'], ['p', 'M100 64H150V92A25 25 0 0 1 100 92Z'], ...occhi, ['a', 'M116 100H134Q132 108 125 108T116 100Z'], ['o', 'M84 64C82 38 104 26 128 26 154 26 168 42 166 64Z'], ['l', 'M78 60H172V71H78Z'], ['b', 'M146 44C152 16 178 8 194 20 194 40 172 52 150 54Z']],
    12: [['c', 'M80 134V82A45 42 0 0 1 170 82V134Z'], ['v', 'M44 176C46 146 84 130 125 130S204 146 206 176Z'], ['p', 'M104 132C112 128 113 122 113 106H137C137 122 138 128 146 132 142 152 108 152 104 132Z'], ['p', 'M100 66H150V90A25 27 0 0 1 100 90Z'], ['c', 'M98 80C98 56 114 52 125 52S152 56 152 80C146 66 136 62 125 62S104 66 98 80Z'], ...occhi, ['a', 'M117 99Q125 94 133 99 125 109 117 99Z'], ['o', 'M96 54L88 24 108 38 125 14 142 38 162 24 154 54Q125 44 96 54Z'], ['o', 'M92 106a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z'], ['o', 'M146 106a6 6 0 1 0 12 0a6 6 0 1 0 -12 0Z'], ['o', 'M102 137Q125 160 148 137L152 143Q125 172 98 143Z']],
    13: [['v', 'M40 176C42 138 84 124 125 124S208 138 210 176Z'], ['o', 'M84 131L108 176H92L66 140Z'], ['o', 'M166 131L142 176H158L184 140Z'], ['c', 'M94 64H156V104H94Z'], ['p', 'M102 62H148V100H102Z'], ...occhi, ['c', 'M94 88C104 98 114 94 125 94S146 98 156 88C160 122 146 146 125 152 104 146 90 122 94 88Z'], ['a', 'M116 106H134Q132 113 125 113T116 106Z'], ['o', 'M88 60L80 20 104 38 125 12 146 38 170 20 162 60Z'], ['l', 'M88 56H162V67H88Z']],
    0: [['v', 'M56 262C58 222 92 212 125 212S192 222 194 262Z'], ['o', 'M70 214L92 246 108 218 125 250 142 218 158 246 180 214Q125 190 70 214Z'], ['x', 'M92 150C80 96 44 96 34 142 28 100 60 66 98 84 112 92 124 112 125 142Z'], ['y', 'M158 150C170 96 206 96 216 142 222 100 190 66 152 84 138 92 126 112 125 142Z'], ['z', 'M92 146C88 108 104 74 125 56 146 74 162 108 158 146Q125 130 92 146Z'], ['p', 'M92 142Q125 126 158 142V170A33 36 0 0 1 92 170Z'], ['l', 'M106 160a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z'], ['l', 'M134 160a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z'], ['a', 'M104 178H146Q142 198 125 198T104 178Z'], ['o', 'M24 148a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z'], ['o', 'M206 148a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z'], ['o', 'M115 50a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z']]
  };

  const testo = (t, x, y, z, f, fam, peso = 700, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${fam}" font-weight="${peso}" font-size="${z}" fill="${f}" ${extra}>${t}</text>`;
  const giro = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const forme = (r, c, st = '') => FIG[r].map(([q, d]) => c[q] ? `<path d="${d}" fill="${c[q]}" ${st}/>` : '').join('');

  /* ---- 1. Da circolo: bianco, bordo' e blu, figure ricche, dorso a ventagli ---- */
  const CR = '#b3202c', CB = '#16264f', CV = '#1f6b52', CO = '#d9a441';
  const circolo = {
    nome: 'Da circolo', fondo: '#fff',
    faccia(k) {
      const F = 'Josefin Slab', tinge = x => x.replaceAll('#f0c02e', CO).replaceAll('#1c2c66', CB).replaceAll('#2b8a6a', CV).replaceAll('#9a5a2a', '#8a4b2a').replaceAll('url(#mezza)', 'url(#mezzaM)').replaceAll('url(#fig)', 'url(#figM)');
      if (k > 51) return tinge(Carte.dipinta(k, [CR, CB, CV, CO])).replaceAll('<text', `<text font-family="${F}" font-weight="700"`);
      const s = seme(k), r = val(k), f = s < 2 ? CR : CB, t = R[r], ix = x => testo(t, x, t === 'J' ? 52 : 57, t === '10' ? 53 : 62, f, F, 700, `stroke="${f}" stroke-width="2.4" ${t === '10' ? 'letter-spacing="-7"' : ''}`) + pip(s, x, 85, 32, f);
      if (r > 10) return due(ix(30) + ix(220)) + tinge(Carte.dipinta(k, [CR, CB, CV, CO])).replace(/<text[\s\S]*?<\/text>/g, '').replace(/^[\s\S]*?(?=<rect x="60")/, '') + `<rect x="55.500" y="23.500" width="139" height="303" rx="3" fill="none" stroke="${CO}" stroke-width="2.4"/>`;
      if (r === 1) return due(ix(30) + ix(220)) + `<g transform="translate(125 175)">${giro(24, i => `<path d="M0 -70L6 -88 0 -104 -6 -88Z" fill="${i % 2 ? CO : f}" transform="rotate(${i * 15}) ${i % 2 ? 'scale(.94)' : ''}"/>`)}<circle r="66" fill="none" stroke="${f}" stroke-width="2.5"/><circle r="60" fill="none" stroke="${CO}" stroke-width="2.5"/></g>` + pip(s, 125, 177, 88, f);
      return due(ix(30) + ix(220)) + semi(s, r, (s, x, y, q) => pip(s, x, y, 50, f, q), 52, 246);
    },
    dorso(n) { // ventagli incisi, sfalsati come squame
      const a = [CB, CR, CV, '#23242a'][n], o = []; for (let j = 0; j < 14; j++) for (let i = -1; i < 7; i++) { const x = 25 + i * 40 + (j % 2 ? 20 : 0), y = 38 + j * 23; o.push(`<use href="#v" x="${x}" y="${y}"/>`); }
      return `<defs><g id="v"><circle r="20" fill="${a}"/><g fill="none" stroke="#fff"><circle r="19.200" stroke-width="1.800"/><circle r="14" stroke-width="1.200"/><circle r="8.500" stroke-width="1.200"/></g><circle cy="-2" r="3.200" fill="#fff"/>${giro(7, q => `<path d="M0 -9V-13.500" stroke="#fff" stroke-width="1.300" transform="rotate(${-78 + q * 26})"/>`)}</g></defs><rect width="250" height="350" fill="#fff"/><g clip-path="url(#dor)"><rect width="250" height="350" fill="${a}"/>${o.join('')}</g><rect x="17" y="17" width="216" height="316" rx="6" fill="none" stroke="${a}" stroke-width="4"/><g transform="translate(125 175)"><ellipse rx="52" ry="66" fill="#fff" stroke="${a}" stroke-width="3"/><ellipse rx="45" ry="59" fill="${a}"/></g>${[0, 1, 2, 3].map(i => pip(i, [125, 145, 125, 105][i], [143, 175, 207, 175][i], 27, '#fff')).join('')}`;
    }
  };

  /* ---- 2. Da casino': indice gigante, si legge da lontano ---- */
  const KR = '#d8141f', KN = '#0c0d10';
  const casino = {
    nome: 'Da casinò', fondo: '#fff',
    faccia(k) {
      const F = 'Sora';
      if (k > 51) { const c = k === 52 ? KR : KN; return due(giro(5, i => testo('JOLLY'[i], 25, 44 + i * 25, 25, c, F, 800))) + `<g transform="translate(20 26) scale(.88)">${forme(0, { v: c, o: '#ffc83d', p: '#ffe3c8', l: KN, a: KR, x: c, y: '#ffc83d', z: k === 52 ? KN : KR })}</g>`; }
      const s = seme(k), r = val(k), f = s < 2 ? KR : KN, t = R[r], d = t === '10';
      const ix = testo(t, d ? 54 : 48, 84, d ? 78 : t === 'Q' ? 80 : 88, f, F, 800, d ? 'letter-spacing="-8"' : '') + pip(s, 46, t === 'Q' ? 134 : 124, 54, f);
      if (r > 10) return `<rect x="88" y="16" width="146" height="318" rx="12" fill="${s < 2 ? '#fdeceb' : '#e9ecf3'}"/><g clip-path="url(#cas)"><g transform="translate(36 0)">${due(forme(r, { v: f, o: '#ffc83d', c: s < 2 ? '#5a2417' : '#2a2f3d', p: '#ffe3c8', b: '#fff', l: KN, a: KR }))}</g><path d="M88 175H234" stroke="#fff" stroke-width="5"/></g><g>${ix}</g>`;
      return ix + pip(s, 163, 232, r === 1 ? 142 : 128, f);
    },
    dorso(n) { // losanghe nette, bordo largo
      const [a, b] = [['#12326e', '#2d63c8'], ['#15171c', KR], ['#0d3b2a', '#2a8f63'], ['#15171c', '#767b85']][n], o = ['', '']; for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) o[(i + j) % 2] += `M${29 + i * 24} ${17 + j * 19.75}l12 9.875-12 9.875-12-9.875z`;
      return `<rect width="250" height="350" fill="#fff"/><g clip-path="url(#dor)"><rect width="250" height="350" fill="${a}"/><path d="${o[0]}" fill="#fff" fill-opacity=".92"/><path d="${o[1]}" fill="${b}"/></g><g transform="translate(125 175)"><path d="M0 -74L62 0 0 74 -62 0Z" fill="#fff"/><path d="M0 -62L52 0 0 62 -52 0Z" fill="${a}"/><path d="M-26 20V-14L-12 -3 0 -21 12 -3 26 -14V20Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></g>`;
    }
  };

  /* ---- 3. D'epoca: avorio, inchiostri antichi, linee morbide di primo Novecento ---- */
  const ER = '#a8402b', EB = '#23413f', EO = '#c8963e', EA = '#f5ecd6', EL = '#7d9a83';
  const epoca = {
    nome: "D'epoca", fondo: EA,
    faccia(k) {
      const F = 'Cormorant Garamond', st = `stroke="#2b211a" stroke-width="2.200" stroke-linejoin="round"`;
      const raggi = (y, n, r1, r2) => giro(n, i => `<path d="M125 ${y - r1}V${y - r2}" stroke="${EO}" stroke-width="3" stroke-linecap="round" transform="rotate(${-90 + i * 180 / (n - 1)} 125 ${y})"/>`);
      const ramo = `<g fill="none" stroke="${EL}" stroke-width="3" stroke-linecap="round"><path d="M22 128C22 150 34 158 32 175"/></g><path d="M23 138C32 134 38 138 40 146 32 150 26 146 23 138ZM29 158C20 154 14 158 12 166 20 170 26 166 29 158Z" fill="${EL}"/>`;
      if (k > 51) { const c = k === 52 ? ER : EB; return due(testo('J', 30, 52, 56, c, F, 700, `stroke="${c}" stroke-width="1.200"`) + `<g transform="translate(30 86) scale(.62)">${giro(8, i => `<path d="M0 0C7 -8 7 -16 0 -22 -7 -16 -7 -8 0 0Z" fill="${i % 2 ? EO : c}" transform="rotate(${i * 45})"/>`)}</g>`) + `<circle cx="125" cy="164" r="92" fill="#ead9b4"/><circle cx="125" cy="164" r="86" fill="none" stroke="${EO}" stroke-width="2.500"/><g transform="translate(0 6)">${forme(0, { v: c, o: EO, p: '#f3d9b8', l: '#2b211a', a: ER, x: c, y: EO, z: k === 52 ? EB : ER }, st)}</g>` + testo('Jolly', 125, 316, 46, c, F); }
      const s = seme(k), r = val(k), f = s < 2 ? ER : EB, t = R[r], ix = testo(t, t === '10' ? 33 : 31, t === 'J' ? 52 : 62, t === '10' ? 58 : t === 'J' ? 58 : 66, f, F, 700, `style="font-variant-numeric:lining-nums" stroke="${f}" stroke-width="1.400" ${t === '10' ? 'letter-spacing="-6"' : ''}`) + pip(s, 31, 91, 32, f);
      if (r > 10) return `<rect x="52" y="20" width="146" height="310" rx="72" fill="#ead9b4"/><g clip-path="url(#epo)">${due(`<circle cx="125" cy="84" r="54" fill="${EA}"/>` + raggi(84, 13, 58, 68) + forme(r, { v: f, o: EO, c: r === 12 ? '#8a4a24' : '#4a3324', p: '#f3d9b8', b: EA, l: '#2b211a', a: ER }, st))}<path d="M52 175H198" stroke="${EO}" stroke-width="5"/></g><rect x="52" y="20" width="146" height="310" rx="72" fill="none" stroke="#2b211a" stroke-width="2.400"/>` + due(ix + ramo);
      const petali = giro(12, i => `<path d="M0 -62C13 -74 13 -92 0 -106 -13 -92 -13 -74 0 -62Z" fill="${i % 2 ? EO : EL}" transform="rotate(${i * 30})"/>`);
      return due(ix) + (r === 1 ? `<g transform="translate(125 175)">${petali}<circle r="58" fill="${EA}" stroke="#2b211a" stroke-width="2.200"/></g>` + pip(s, 125, 177, 76, f) : semi(s, r, (s, x, y, q) => pip(s, x, y, 48, f, q), 54, 242));
    },
    dorso(n) { // piume di pavone
      const [a, b] = [['#1f3a56', '#40668c'], ['#5c2420', '#8a3b2e'], [EB, '#3d6a62'], ['#2a221c', '#5f4f40']][n], o = []; for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { const x = 25 + i * 50 + (j % 2 ? 25 : 0), y = 34 + j * 30; o.push(`<use href="#v" x="${x}" y="${y}"/>`); }
      return `<defs><g id="v"><path d="M0 34C-22 22 -27 4 -25 -6A25 25 0 0 1 25 -6C27 4 22 22 0 34Z" fill="${a}" stroke="${EO}" stroke-width="2"/><path d="M0 26C-13 16 -16 4 -15 -4A15 15 0 0 1 15 -4C16 4 13 16 0 26Z" fill="${b}"/><circle cy="-3" r="8" fill="${EO}"/><circle cy="-2" r="4" fill="${a}"/><path d="M0 10V28" stroke="${EO}" stroke-width="1.800" stroke-linecap="round"/></g></defs><rect width="250" height="350" fill="${EA}"/><g clip-path="url(#dor)"><rect width="250" height="350" fill="${a}"/>${o.join('')}</g><rect x="17" y="17" width="216" height="316" rx="6" fill="none" stroke="${EO}" stroke-width="4"/>`;
    }
  };
  const defs = '<clipPath id="mezzaM"><path d="M60 28H190V175H60Z"/></clipPath><clipPath id="figM"><path d="M60 28H190V322H60Z"/></clipPath><clipPath id="cas"><rect x="88" y="16" width="146" height="318" rx="12"/></clipPath><clipPath id="epo"><rect x="52" y="20" width="146" height="310" rx="72"/></clipPath>';
  const lista = [circolo, casino, epoca], DOR = '<clipPath id="dor"><rect x="17" y="17" width="216" height="316" rx="6"/></clipPath>';
  lista.forEach(m => Carte.backs.push([0, 1, 2, 3].map(c => 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350">${DOR}${m.dorso(c)}</svg>`) + '")')));
  return { lista, defs };
})();
