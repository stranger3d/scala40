/* Disegni originali delle carte, in SVG 250x350. */
const Carte = (() => {
  // vesti: 0 classica, 1 circolo elegante (avorio e oro), 2 moderno pulito (un seme grande)
  const INCHIOSTRI = [['#d3222b', '#17181c', '#1c3f7c', '#e9b03a'], ['#a02a2a', '#231d18', '#1f3a56', '#c9a55d'], ['#e0343a', '#14161a', '#7f5fe0', '#b79cff'], ['#b3202c', '#16264f', '#1f6b52', '#d9a441'], ['#d8141f', '#0c0d10', '#2d63c8', '#ffc83d'], ['#a8402b', '#23413f', '#7d9a83', '#c8963e'], , ['#e5384f', '#5a2d82', '#7ed0c0', '#ffc93c'], ['#e8372c', '#1d1a26', '#2b6be0', '#ffd83d'], ['#e0344f', '#4334b8', '#3fbf8a', '#ffd257'], ['#a4243b', '#22284f', '#3d4fa8', '#d8a23c'], ['#c8322d', '#241d33', '#5b5fc7', '#f3b93f'], ['#ff8f86', '#a9b8ff', '#7fe3b4', '#f4dfa6']]; // da 3 a 5: i mazzi di mazzi.js; da 7 a 9: sederi.js; da 10 a 12: maghi.js
  let [RED, INK, BLUE, GOLD] = INCHIOSTRI[0]; const SKIN = '#f6dcc0';
  const color = s => s < 2 ? RED : INK;
  // semi in un quadrato 100x100
  const PIP = [
    'M50 95C38 72 8 55 8 29 8 13 19 5 30 5 40 5 47 11 50 21 53 11 60 5 70 5 81 5 92 13 92 29 92 55 62 72 50 95Z',
    'M50 3C60 22 74 38 91 50 74 62 60 78 50 97 40 78 26 62 9 50 26 38 40 22 50 3Z',
    'M50 4A22 22 0 0 1 66 41 22 22 0 1 1 55 66C56 78 60 88 66 96H34C40 88 44 78 45 66A22 22 0 1 1 34 41 22 22 0 0 1 50 4Z',
    'M50 3C62 26 92 42 92 64 92 77 82 84 72 84 64 84 57 80 54 73 55 83 58 90 63 97H37C42 90 45 83 46 73 43 80 36 84 28 84 18 84 8 77 8 64 8 42 38 26 50 3Z'];
  const pip = (s, x, y, z, flip) => `<path d="${PIP[s]}" fill="${color(s)}" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${z / 100}) translate(-50 -50)"/>`;
  const both = g => g + `<g transform="rotate(180 125 175)">${g}</g>`;
  const index = (s, r) => {
    const t = Motore.RANKS[r], one = x => `<text x="${x}" y="${t === 'J' && GOLD === '#c9a55d' ? 51 : 58}" text-anchor="middle" font-size="${t === '10' ? 60 : t === 'Q' ? 56 : 68}" ${t === '10' ? 'letter-spacing="-7"' : ''} fill="${color(s)}" stroke="${color(s)}" stroke-width="1.6">${t}</text>` + pip(s, x, 84, 30);
    return both(one(t === '10' ? 30 : 29) + one(t === '10' ? 218 : 221));
  };
  // posizioni dei semi grandi: colonne L C R, righe da 0 (alto) a 1 (basso)
  const L = 84, R = 166, C = 125, Y = f => 52 + f * 246;
  const LAY = { 2: [[C, 0]], 3: [[C, 0], [C, .5]], 4: [[L, 0], [R, 0]], 5: [[L, 0], [R, 0], [C, .5]], 6: [[L, 0], [R, 0], [L, .5], [R, .5]], 7: [[L, 0], [R, 0], [L, .5], [R, .5], [C, .25]], 8: [[L, 0], [R, 0], [L, .5], [R, .5], [C, .25]], 9: [[L, 0], [R, 0], [L, .333], [R, .333], [C, .5]], 10: [[L, 0], [R, 0], [L, .333], [R, .333], [C, .167]] };
  const pips = (s, r) => LAY[r].map(([x, f]) => pip(s, x, Y(f), 46) + (f < .5 && !(r === 7 && f === .25) ? pip(s, x, Y(1 - f), 46, true) : '')).join('');
  const mark = (y, k = 1) => `<g transform="translate(125 ${y}) scale(${k})"><circle cx="-18" r="5" fill="${RED}"/><circle cx="-6" r="5" fill="${GOLD}"/><circle cx="6" r="5" fill="#2b9b74"/><circle cx="18" r="5" fill="${BLUE}"/><text y="24" text-anchor="middle" font-size="17" fill="${INK}">Dal Colorato</text></g>`;

  /* Figure originali: mezza figura con seme grande, copricapo tagliato dalla cornice, vesti a motivi e un oggetto in mano */
  function court(s, r) {
    const LN = '#1c2c66', YL = '#f0c02e', l = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`, t = `fill="none" stroke="${LN}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"`;
    const a = s % 2 ? BLUE : RED, b = s % 2 ? RED : BLUE, P = (d, f, x = l) => `<path d="${d}" fill="${f}" ${x}/>`, rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
    const small = (x, y, z, k = 0) => `<g transform="rotate(${k} ${x} ${y})">${pip(s, x, y, z)}</g>`;
    // rosone sulla manica, a petali
    const rose = (x, y, R, c1, c2, n) => `<g transform="translate(${x} ${y})"><circle r="${R}" fill="${YL}" ${l}/><circle r="${R - 4}" fill="${c1}" ${l}/>${rep(n, i => `<circle cx="0" cy="${-R + 10}" r="2.6" fill="${s % 3 ? '#fff' : YL}" transform="rotate(${i * 360 / n})"/>`)}<circle r="${R - 16}" fill="${c2}" ${l}/>${rep(12, i => `<path d="M0 0C-5 -9 -4 -${R - 20} 0 -${R - 18} 4 -${R - 20} 5 -9 0 0Z" fill="${i % 2 ? '#fff' : YL}" ${l.replace('1.5', '.9')} transform="rotate(${i * 30})"/>`)}<circle r="5" fill="${RED}" ${l}/></g>`;
    const hand = (x, y, f = 1) => `<g transform="translate(${x} ${y}) scale(${f} 1)">${P('M-9 -8Q-2 -13 7 -9L9 6Q2 12 -8 8Z', '#fff')}<path d="M-9 -4H3M-9 0H4M-9 4H3" ${t}/></g>`;
    const flower = (x, y, c) => `<g transform="translate(${x} ${y})">${P('M0 6Q3 22 -1 38', 'none', `stroke="${INK}" stroke-width="4"`)}${P('M0 6Q3 22 -1 38', 'none', `stroke="#2b8a6a" stroke-width="2"`)}${P('M1 20Q11 10 16 16 11 26 1 22Z', '#2b8a6a')}${rep(5, i => `<circle cy="-7.5" r="6" fill="${c}" ${l} transform="rotate(${i * 72})"/>`)}<circle r="4.4" fill="${c === YL ? RED : YL}" ${l}/></g>`;
    // veste
    const chest = P('M98 122H172L166 176H104Z', '#fff') + rep(7, i => `<path d="M104 ${134 + i * 6}Q135 ${146 + i * 6} 166 ${134 + i * 6}" ${t}/>`) +
      P('M98 120L135 176H118L88 126Z', a) + P('M172 120L135 176H152L182 126Z', a) + rep(5, i => `<circle cx="${103 + i * 5.6}" cy="${131 + i * 8.6}" r="2" fill="${YL}"/><circle cx="${167 - i * 5.6}" cy="${131 + i * 8.6}" r="2" fill="${YL}"/>`) + small(135, 143, 12);
    const robe = P('M60 178V142Q74 124 100 118L122 178Z', b) + P('M190 178V138Q184 124 170 118L148 178Z', b) + chest + rose(66, 176, 42, a, s > 1 ? INK : BLUE, 14) + rose(188, 180, 36, a, s > 1 ? INK : BLUE, 12);
    const collar = P('M97 116Q135 140 173 116L176 126Q135 154 94 126Z', YL) + rep(7, i => { const u = (i - 3) / 3; return small(135 + u * 31, 137 - u * u * 13, 7.5, -u * 24); });
    const belt = P('M60 168H190V182H60Z', YL) + P('M60 171H190V179H60Z', b) + rep(9, i => `<path d="M${71 + i * 13.5} 171.5l4 3.5-4 3.5-4-3.5z" fill="#fff"/>`);
    // volto di tre quarti
    const eye = x => `<path d="M${x - 6} 83Q${x} 77.5 ${x + 6} 83 ${x} 87 ${x - 6} 83Z" fill="#fff" stroke="${LN}" stroke-width="1.2"/><circle cx="${x - .8}" cy="82.6" r="2.4" fill="${LN}"/><path d="M${x - 7} 76Q${x} 71 ${x + 7} 75" ${t}/><path d="M${x - 4} 88.5Q${x} 90 ${x + 4} 88.5" fill="none" stroke="${LN}" stroke-width=".8"/>`;
    const face = P('M114 62H157V90C157 107 146 119 135 119 123 118 114 106 113 90Z', '#fff') + eye(124) + eye(143) + `<path d="M131 78Q131 90 127.500 95 130 99 135 96.500" ${t}/><path d="M125 105Q129 102.500 132 104 135 102.500 140 105 132 110 125 105Z" fill="${RED}" stroke="${LN}" stroke-width=".9"/><path d="M130 112.500h5" ${t}/>`;
    const lock = (d, c, n, x0, dx, y0, y1, k) => P(d, c) + rep(n, i => `<path d="M${x0 + i * dx} ${y0}Q${x0 + i * dx + k} ${(y0 + y1) / 2} ${x0 + i * dx} ${y1}" ${t}/>`);
    const H = [YL, '#fff', '#9a5a2a', INK][s] === INK ? '#6b4a34' : [YL, '#fff', '#9a5a2a'][s];
    const jewels = (y, c) => rep(5, i => `<circle cx="${113 + i * 11}" cy="${y}" r="2.6" fill="${c}" ${l.replace('1.5', '.9')}/>`);
    let g;
    if (r === 13) g = robe + lock('M112 62C98 74 104 88 96 98 94 110 106 114 113 106Z', H, 3, 104, 4, 72, 104, -4) + lock('M157 62C172 74 166 88 175 98 177 110 164 114 156 106Z', H, 3, 160, 4, 72, 104, 4) + collar + face +
      P('M113 88C116 98 120 101 126 101 132 99 137 99 142 101 150 101 154 98 157 88 160 108 152 130 135 140 118 130 110 108 113 88Z', H) + `<path d="M126 105.500Q133 110 140 105.500" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round"/>` + rep(6, i => `<path d="M${120 + i * 6} ${112}Q${122 + i * 5} 122 ${128 + i * 2.8} 134" ${t}/>`) +
      P('M106 66L98 28H172L164 66Q135 58 106 66Z', a) + P('M106 66L96 34 116 50 122 26 135 48 148 26 154 50 174 34 164 66Q135 58 106 66Z', YL) + P('M106 66Q135 57 164 66V72Q135 63 106 72Z', '#fff') + jewels(62.5, RED) +
      P('M177 24H185V104H177Z', '#fff') + `<path d="M181 26V102" ${t}/>` + P('M168 104H190V110H168Z', YL) + P('M178 110H184V130H178Z', b) + hand(179, 122, -1);
    else if (r === 12) g = robe + P('M110 26C96 50 100 82 90 122H116L122 40Z', b) + P('M158 26C176 50 172 82 184 122H154L148 40Z', b) + lock('M116 44C104 60 110 84 101 114 108 122 116 118 118 104Z', H, 3, 108, 4, 66, 112, -3) + lock('M154 44C168 60 160 84 171 114 164 122 154 118 152 104Z', H, 3, 157, 4, 66, 112, 3) + collar + face +
      P('M113 74C114 54 126 46 135 46S156 54 157 74C150 66 143 60 135 58 127 60 120 66 113 74Z', H) + `<path d="M118 66Q124 55 134 52M152 66Q146 55 136 52M121 70Q127 60 134 56M149 70Q143 60 136 56" ${t}/>` +
      P('M112 50L104 26H166L158 50Q135 40 112 50Z', YL) + P('M112 50Q135 40 158 50V55Q135 45 112 55Z', a) + rep(3, i => small(121 + i * 14, i === 1 ? 35 : 37, 10)) + `<circle cx="113" cy="104" r="3" fill="${YL}" ${l}/><circle cx="157" cy="104" r="3" fill="${YL}" ${l}/>` +
      flower(76, 98, s % 2 ? RED : YL) + hand(77, 134);
    else g = robe + lock('M113 62C102 70 107 88 98 98 92 106 100 116 108 110 113 108 115 104 115 98Z', H, 3, 105, 4, 72, 106, -3) + lock('M157 62C174 70 166 88 176 98 184 106 174 118 164 112 158 108 155 104 155 98Z', H, 3, 160, 4, 72, 108, 4) + collar + face +
      P('M113 74Q124 64 135 66 147 64 157 74V62H113Z', H) + `<path d="M118 70V63M125 67V62M132 66V62M139 66V62M146 67V62M152 70V63" ${t}/>` +
      P('M104 66L96 28H174L166 66Q135 56 104 66Z', a) + rep(3, i => P(`M${106 + i * 20} 30L${111 + i * 20} 50H${127 + i * 16}L${124 + i * 20} 30Z`, i % 2 ? '#fff' : YL)) + P('M104 66Q135 56 166 66V73Q135 63 104 73Z', INK) + jewels(64, YL) +
      P('M178 24H184V176H178Z', YL) + rep(9, i => `<path d="M178 ${44 + i * 15}l6 -6v6l-6 6z" fill="${RED}"/>`) + P('M178 44C166 44 160 36 158 30 168 34 174 32 178 28Z', '#fff') + P('M184 30L190 38V50L184 46Z', '#fff') + hand(180, 124, -1);
    const half = `<g clip-path="url(#mezza)">${g}</g>` + pip(s, 84, 55, 40);
    return `<rect x="60" y="28" width="130" height="294" fill="#fff"/>` + both(half) + `<g clip-path="url(#fig)">${belt}</g><rect x="60" y="28" width="130" height="294" fill="none" stroke="${LN}" stroke-width="1.6"/>`;
  }
  function joker(red) { // giullare nel medaglione, quattro assi a ventaglio, stelle agli angoli
    const a = red ? RED : INK, l = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
    const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 5.6 : 13.5, t = i * Math.PI / 5; return (r * Math.sin(t)).toFixed(1) + ' ' + (-r * Math.cos(t)).toFixed(1); }).join('L');
    const corner = x => `<g transform="translate(${x} 36)"><circle r="17" fill="none" stroke="${a}" stroke-width="3.6"/><path d="M${star}Z" fill="${a}"/></g>`;
    const petals = Array.from({ length: 32 }, (_, i) => `<path d="M-6 -66Q0 -84 6 -66" transform="rotate(${i * 11.25})"/>`).join('');
    const ace = (s, r) => `<g transform="rotate(${r}) translate(0 74)"><rect x="-18" y="-25" width="36" height="50" rx="4" fill="#fff" ${l}/>${pip(s, 0, 2, 19)}${pip(s, -11, 18, 7, true)}${pip(s, 11, 18, 7, true)}</g>`;
    return both(corner(29) + corner(221)) + `<g transform="translate(125 152)"><g fill="#fff" stroke="${INK}" stroke-width="1.6">${petals}<circle r="67"/><circle r="62"/></g><circle r="57" fill="${INK}"/>${ace(3, 68)}${ace(1, 24)}${ace(2, -24)}${ace(0, -68)}</g>
<path d="M97 122C88 92 66 82 52 98 46 108 48 122 52 134 64 118 78 122 90 142Z" fill="${GOLD}" ${l}/><path d="M153 122C162 92 184 82 198 98 204 108 202 122 198 134 186 118 172 122 160 142Z" fill="${RED}" ${l}/><circle cx="52" cy="138" r="7" fill="${RED}" ${l}/><circle cx="198" cy="138" r="7" fill="${GOLD}" ${l}/>
<path d="M88 160C82 118 100 92 125 92S168 118 162 160Z" fill="${red ? BLUE : '#2b8a6a'}" ${l}/><path d="M125 92V130" ${l}/>
<path d="M92 156C84 150 80 158 84 166 87 172 92 172 94 170M158 156C166 150 170 158 166 166 163 172 158 172 156 170" fill="${SKIN}" ${l}/><path d="M92 146C100 130 114 130 125 142 136 130 150 130 158 146V168C158 192 142 204 125 204S92 192 92 168Z" fill="${SKIN}" ${l}/>
<path d="M103 149q7-6 13 0M134 149q7-6 13 0" fill="none" ${l}/><g fill="${INK}"><circle cx="110" cy="156" r="3"/><circle cx="140" cy="156" r="3"/></g><circle cx="125" cy="167" r="6" fill="${RED}" ${l}/><g fill="${RED}" opacity=".35"><circle cx="103" cy="170" r="6"/><circle cx="147" cy="170" r="6"/></g><path d="M106 177Q125 184 144 177 140 196 125 196T106 177Z" fill="#fff" ${l}/><path d="M112 186Q125 191 138 186" fill="none" stroke="${INK}" stroke-width="1.4"/>
<text x="128" y="276" text-anchor="middle" font-size="30" letter-spacing="6" fill="${INK}" stroke="${INK}">JOLLY</text>` + mark(292, .85);
  }
  // veste moderna: indice, un solo seme grande; figure con la lettera in cornice
  const plain = k => {
    if (k > 51) { const a = k === 52 ? RED : INK, star = z => 'M' + Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? z * .42 : z, u = i * Math.PI / 5; return (q * Math.sin(u)).toFixed(1) + ' ' + (-q * Math.cos(u)).toFixed(1); }).join('L') + 'Z', c = x => `<path d="${star(19)}" fill="${a}" transform="translate(${x} 36)"/>`; return both(c(31) + c(219)) + `<path d="${star(66)}" fill="${BLUE}" stroke="${BLUE}" stroke-width="8" stroke-linejoin="round" transform="translate(125 160)"/><text x="125" y="272" text-anchor="middle" font-size="34" letter-spacing="2" fill="${INK}">JOLLY</text>`; }
    const s = Math.floor(k / 13), n = k % 13 + 1;
    return index(s, n) + (n > 10 ? `<rect x="62" y="34" width="126" height="282" rx="16" fill="${color(s)}" fill-opacity=".07" stroke="${color(s)}" stroke-width="5"/><text x="125" y="182" text-anchor="middle" font-size="132" fill="${color(s)}">${Motore.RANKS[n]}</text>` + pip(s, 125, 246, 72) : pip(s, 125, 175, 112));
  };
  const face = k => k > 51 ? joker(k === 52) : (() => { const s = Math.floor(k / 13), r = k % 13 + 1; return index(s, r) + (r > 10 ? court(s, r) : r > 1 ? pips(s, r) : pip(s, 125, 175, 104) + (s === 0 ? mark(262) : '')); })();

  // Retro: reticolo, piccoli rombi e volute calcolate, specchiate sui due assi
  function back(BLUE, NAVY) {
    const spiral = (x, y, r, a0, turns, dir, k = .2) => { let d = ''; for (let i = 0; i <= 36; i++) { const t = i / 36, a = a0 + dir * t * turns * 6.283, q = r * Math.exp(-t * turns * 6.283 * k); d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return d; };
    const q = [ // un quarto del fregio, con l'origine al centro
      'M0 26C16 34 20 52 8 66 26 60 44 44 38 22', 'M26 0C40 6 52 4 62 -8', 'M0 78C14 74 30 78 34 92 38 108 20 116 12 104', 'M0 132V78M0 132C4 122 14 120 20 126 26 134 18 142 10 138',
      'M38 22C52 34 72 28 72 10 72 4 68 0 62 0', spiral(52, 50, 19, 2.6, 1.5, 1), spiral(26, 92, 9, 0, 1, -1), spiral(60, 14, 11, 1.4, 1.2, -1), 'M33 52C38 72 56 78 70 66', 'M8 66C10 74 18 76 26 74'].join('');
    const four = `<g transform="translate(125 175)"><g id="q"><path d="${q}"/><path d="${q}" transform="scale(-1 1)"/></g><use href="#q" transform="scale(1 -1)"/></g>`;
    let di = ''; for (let y = 0; y < 21; y++) for (let x = 0; x < 13; x++) di += `M${41 + x * 14} ${40.5 + y * 13.45}l3 5-3 5-3-5z`;
    const star = Array.from({ length: 8 }, (_, i) => `<path d="M0 -15L3.5 -5 0 -2 -3.5 -5Z" transform="rotate(${i * 45}) scale(${i % 2 ? .75 : 1})"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350"><defs><pattern id="p" width="7" height="10" patternUnits="userSpaceOnUse"><rect width="7" height="10" fill="#fff"/><path d="M0 0L7 10M7 0L0 10" stroke="${BLUE}" stroke-width="1.7"/></pattern></defs><rect width="250" height="350" fill="url(#p)"/><rect x="25" y="25" width="200" height="300" rx="5" fill="${NAVY}"/><rect x="29" y="29" width="192" height="292" rx="3" fill="none" stroke="#fff" stroke-width="2.4"/><path d="${di}" fill="none" stroke="#fff" stroke-width="1.1"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="${NAVY}" stroke-width="15">${four}</g><g stroke="#fff" stroke-width="2.6">${four.replace(/id="q"/, 'id="w"').replace('#q', '#w')}</g></g><g transform="translate(125 175)"><circle r="24" fill="${NAVY}" stroke="#fff" stroke-width="3"/><circle r="18.5" fill="none" stroke="#fff" stroke-width="1"/><g fill="#fff">${star}</g></g></svg>`;
  }
  function backPlain(c, d) { // riga diagonale e quattro semi
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350"><defs><pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="36" height="36" fill="${d}"/><rect width="18" height="36" fill="${c}"/></pattern></defs><rect width="250" height="350" fill="#fff"/><rect x="16" y="16" width="218" height="318" rx="12" fill="url(#p)"/>${[[0, 98, 146], [2, 152, 146], [3, 98, 204], [1, 152, 204]].map(([s, x, y]) => `<path d="${PIP[s]}" fill="#fff" transform="translate(${x} ${y}) scale(.42) translate(-50 -50)"/>`).join('')}</svg>`;
  }
  const url = x => 'url("data:image/svg+xml,' + encodeURIComponent(x) + '")';
  // dorsi di ogni veste: blu, rosso, verde, nero
  const backs = [[['#1c3f7c', '#122a55'], ['#c5303a', '#a81e2a'], ['#2b7d5c', '#175a40'], ['#4a4a52', '#1d1d22']].map(c => url(back(...c))),
    [['#24405f', '#14283f'], ['#6d2029', '#4d141c'], ['#1f5a45', '#0f3a2c'], ['#3a332c', '#1d1814']].map(c => url(back(...c).replaceAll('#fff', '#d0ad66'))),
    [['#3566b8', '#29529a'], ['#c23b45', '#a52d37'], ['#2c8765', '#20704f'], ['#3b4250', '#2b313d']].map(c => url(backPlain(...c)))];
  const paint = (k, v) => v === 6 ? mia(k) : v > 9 ? Maghi.lista[v - 10].faccia(k) : v > 6 ? Sederi.lista[v - 7].faccia(k) : v > 2 ? Mazzi.lista[v - 3].faccia(k) : v === 2 ? plain(k) : v ? face(k).replaceAll('#fff', '#f7f0de').replaceAll('#f0c02e', '#d2ae5e') : face(k);
  // mazzo caricato da chi gioca; "multiply" lascia passare la tinta delle combinazioni in mano
  const mia = (k, u = Mio.url[k]) => u ? `<image href="${u}" width="250" height="350" preserveAspectRatio="none" style="mix-blend-mode:multiply"/>` : face(k);
  const defs = (v = 0) => ([RED, INK, BLUE, GOLD] = INCHIOSTRI[v] || INCHIOSTRI[0], 0) || Mazzi.defs + Sederi.defs + Maghi.defs + '<clipPath id="mezza"><path d="M60 28H190V175H60Z"/></clipPath><clipPath id="fig"><path d="M60 28H190V322H60Z"/></clipPath>' + Array.from({ length: 54 }, (_, k) => `<symbol id="k${k}" viewBox="0 0 250 350">${paint(k, v)}</symbol>`).join('') + PIP.map((d, s) => `<symbol id="s${s}" viewBox="0 0 100 100"><path d="${d}" fill="${v === 9 ? Sederi.scure[s] : v === 12 ? Maghi.tinte[s] : color(s)}"/></symbol>`).join('');
  const con = (ink, fn) => { const prima = [RED, INK, BLUE, GOLD]; [RED, INK, BLUE, GOLD] = ink; const x = fn(); [RED, INK, BLUE, GOLD] = prima; return x; };
  const prova = (k, v) => con(INCHIOSTRI[v] || INCHIOSTRI[0], () => paint(k, v)); // una carta di un altro mazzo, per l'anteprima
  const dipinta = (k, ink) => con(ink, () => face(k)); // la carta ricca con altri inchiostri
  return { defs, PIP, backs, prova, dipinta };
})();
