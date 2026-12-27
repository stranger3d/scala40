/* Chi organizza le partite puo' togliere un giocatore. Senza account, lo si riconosce da un codice segreto che ha solo lui: il codice apre la chiave
   qui sotto (cifrata, quindi puo' stare in pubblico) e con quella ogni espulsione viene firmata. Gli altri telefoni controllano la firma e ignorano le altre. */
const Capo = (() => {
  const CHIAVE = { x: 'esK5HukFQB2PlD1EtR6DrQncf0AaFObkd0LroQxJObI', y: 'wZIBDC_QJptbY3wa8tzlsj6SNTVlHA1nl0efpyPBw5s' }, BUSTA = { sale: 'TPTaySLU27q1+o6Bi9uFRQ==', iv: 'kqa/jN+2TDh3H4Cc', ct: 'tz+UXm51zqC+x9FnVi8wKTVJml3ZkqP3DsDksX01Flouy4pGZqVdeY6BPemkFtwPWKa710fvoIi627IEB1TS9jfCNIjKR/uB1eR3AjJTHkehfTjxcnRosvpuUuMzr19S/vl18/10P4h3mHM1LhdSxPe0BKiSfdKhjsgG7OHoykFG/txoQwUY9D8fPWYfX1BOX1orUcvdUbLoJw==' };
  const LETTERE = 'BIT3bvc3jFINrNr4iymMQ6qa3OQLfkZUmYH0ToJQZMc32/E3u+9vze0woWhD6FZJJuGq5uKWBEKFyeIScgYGwig=', BUSTA2 = { sale: 'BI5QTKAjRhCWMY5DosUQVg==', iv: 'pFbhPylJEmU/q8t+', ct: 'l9fFWJyrwKY3tGa2uH9nFnGX+Eo/0pB4vsadBOyWsa9RXFs/PynAGpiYwCpxwOYrNW/pQ89NRSQp8um27QeQTNNCNpISaLNuF0KJh0F7FmHAaY8Umjf5ulUWt5QdnVelMTAEwIInO4RTG0X0Xnoj8kkbJ/iFnuawtQd3+RWvJL4RcqFb0dIYQ6Fl7raSxgi8VXeOxwD9JyRs7w==' }; // seconda chiave: serve a cifrare messaggi che legge solo chi organizza
  const S = crypto.subtle, DH = { name: 'ECDH', namedCurve: 'P-256' }, AES = { name: 'AES-GCM', length: 256 }, EC = { name: 'ECDSA', namedCurve: 'P-256' }, FIRMA = { name: 'ECDSA', hash: 'SHA-256' };
  const da = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), a = b => btoa(String.fromCharCode(...new Uint8Array(b))), testo = t => new TextEncoder().encode(t);
  const frase = (room, d) => testo(JSON.stringify(['scala40-fuori', room, d.t, d.fuori.map(f => [f.id, f.n, f.t])]));
  const pulisci = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
  let pubblica, mia = null, legge = null;
  async function apri(codice) { // vero se il codice e' quello giusto
    try {
      const m = await S.importKey('raw', testo(pulisci(codice)), 'PBKDF2', false, ['deriveKey']);
      const busta = async B => S.decrypt({ name: 'AES-GCM', iv: da(B.iv) }, await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: da(B.sale), iterations: 200000 }, m, AES, false, ['decrypt']), da(B.ct));
      const [f, l] = await Promise.all([busta(BUSTA), busta(BUSTA2)]);
      legge = await S.importKey('pkcs8', l, DH, false, ['deriveKey']); mia = await S.importKey('pkcs8', f, EC, false, ['sign']); return true;
    } catch (e) { return false; }
  }
  const forma = d => d && Number.isFinite(d.t) && typeof d.firma === 'string' && Array.isArray(d.fuori) && d.fuori.length < 100 && d.fuori.every(f => f && typeof f.id === 'string' && typeof f.n === 'string' && Number.isFinite(f.t));
  return {
    apri, pulisci, sono: () => !!mia, lascia: () => { mia = legge = null; },
    async sigilla(o) { // chiunque puo' scrivere, solo chi organizza puo' leggere
      const e = await S.generateKey(DH, false, ['deriveKey']), k = await S.deriveKey({ name: 'ECDH', public: await S.importKey('raw', da(LETTERE), DH, false, []) }, e.privateKey, AES, false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
      return [a(await S.exportKey('raw', e.publicKey)), a(iv), a(await S.encrypt({ name: 'AES-GCM', iv }, k, testo(JSON.stringify(o))))].join('.');
    },
    async leggi(t) {
      const [p, iv, ct] = t.split('.').map(da), k = await S.deriveKey({ name: 'ECDH', public: await S.importKey('raw', p, DH, false, []) }, legge, AES, false, ['decrypt']);
      return JSON.parse(new TextDecoder().decode(await S.decrypt({ name: 'AES-GCM', iv }, k, ct)));
    },
    firma: async (room, fuori, t) => { const d = { t, fuori }; return { ...d, firma: a(await S.sign(FIRMA, mia, frase(room, d))) }; },
    vera: async (room, d) => { try { pubblica ||= S.importKey('jwk', { kty: 'EC', crv: 'P-256', ...CHIAVE }, EC, false, ['verify']); return forma(d) && await S.verify(FIRMA, await pubblica, da(d.firma), frase(room, d)); } catch (e) { return false; } }
  };
})();
