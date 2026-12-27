/* Chi organizza le partite puo' togliere un giocatore. Senza account, lo si riconosce da un codice segreto che ha solo lui: il codice apre la chiave
   qui sotto (cifrata, quindi puo' stare in pubblico) e con quella ogni espulsione viene firmata. Gli altri telefoni controllano la firma e ignorano le altre. */
const Capo = (() => {
  const CHIAVE = { x: 'esK5HukFQB2PlD1EtR6DrQncf0AaFObkd0LroQxJObI', y: 'wZIBDC_QJptbY3wa8tzlsj6SNTVlHA1nl0efpyPBw5s' }, BUSTA = { sale: 'TPTaySLU27q1+o6Bi9uFRQ==', iv: 'kqa/jN+2TDh3H4Cc', ct: 'tz+UXm51zqC+x9FnVi8wKTVJml3ZkqP3DsDksX01Flouy4pGZqVdeY6BPemkFtwPWKa710fvoIi627IEB1TS9jfCNIjKR/uB1eR3AjJTHkehfTjxcnRosvpuUuMzr19S/vl18/10P4h3mHM1LhdSxPe0BKiSfdKhjsgG7OHoykFG/txoQwUY9D8fPWYfX1BOX1orUcvdUbLoJw==' };
  const S = crypto.subtle, EC = { name: 'ECDSA', namedCurve: 'P-256' }, FIRMA = { name: 'ECDSA', hash: 'SHA-256' };
  const da = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), a = b => btoa(String.fromCharCode(...new Uint8Array(b))), testo = t => new TextEncoder().encode(t);
  const frase = (room, d) => testo(JSON.stringify(['scala40-fuori', room, d.t, d.fuori.map(f => [f.id, f.n, f.t])]));
  const pulisci = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
  let pubblica, mia = null;
  async function apri(codice) { // vero se il codice e' quello giusto
    try {
      const m = await S.importKey('raw', testo(pulisci(codice)), 'PBKDF2', false, ['deriveKey']);
      const k = await S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: da(BUSTA.sale), iterations: 200000 }, m, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      mia = await S.importKey('pkcs8', await S.decrypt({ name: 'AES-GCM', iv: da(BUSTA.iv) }, k, da(BUSTA.ct)), EC, false, ['sign']); return true;
    } catch (e) { return false; }
  }
  const forma = d => d && Number.isFinite(d.t) && typeof d.firma === 'string' && Array.isArray(d.fuori) && d.fuori.length < 100 && d.fuori.every(f => f && typeof f.id === 'string' && typeof f.n === 'string' && Number.isFinite(f.t));
  return {
    apri, pulisci, sono: () => !!mia, lascia: () => { mia = null; },
    firma: async (room, fuori, t) => { const d = { t, fuori }; return { ...d, firma: a(await S.sign(FIRMA, mia, frase(room, d))) }; },
    vera: async (room, d) => { try { pubblica ||= S.importKey('jwk', { kty: 'EC', crv: 'P-256', ...CHIAVE }, EC, false, ['verify']); return forma(d) && await S.verify(FIRMA, await pubblica, da(d.firma), frase(room, d)); } catch (e) { return false; } }
  };
})();
