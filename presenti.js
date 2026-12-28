/* Chi c'e': ogni app aperta lascia nome, stanza e ora, cifrati in modo che li legga solo chi organizza (capo.js). La schermata iniziale lo dice a chi gioca. */
const Presenti = (() => {
  const BASE = 'dalcolorato-scala40/presenti/', NOMI = 'dalcolorato-scala40/nomi/', id8 = () => 'dc' + Math.random().toString(36).slice(2, 14);
  const collega = u => mqtt.connect(u, { clientId: id8(), clean: true, keepalive: 30, reconnectPeriod: 0, connectTimeout: 10000 });
  /* Nome cambiato da chi organizza: un biglietto firmato in una cassetta che dipende dal codice del telefono, cifrato con lo stesso */
  const sha = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), esa = h => [...h].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
  const cassetta = async id => NOMI + esa(await sha('scala40-nome:' + id)), serratura = async id => crypto.subtle.importKey('raw', await sha('scala40-nome-chiave:' + id), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function nomina(id, n) { // vero se almeno un server l'ha ricevuto
    const t = Date.now(), iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await serratura(id), new TextEncoder().encode(JSON.stringify(await Capo.firma('@nome', [{ id, n, t }], t))))), m = btoa(String.fromCharCode(...iv, ...ct)), dove = await cassetta(id);
    return new Promise(si => SERVER().forEach(u => { const c = collega(u); setTimeout(() => { c.end(true); si(false); }, 12000); c.on('error', () => { }); c.on('connect', () => c.publish(dove, m, { retain: true, qos: 1 }, e => { if (!e) si(true); c.end(true); })); }));
  }
  async function leggiNome(id, m) { // null se non e' firmato da chi organizza
    try {
      const b = Uint8Array.from(atob(m.toString()), c => c.charCodeAt(0)), d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await serratura(id), b.slice(12)))), f = d.fuori[0], n = f.n.trim().slice(0, 14);
      return await Capo.vera('@nome', d) && f.id === id && n ? { n, t: d.t } : null;
    } catch (e) { return null; }
  }
  async function manda(d, nome) { // si collega, lascia il biglietto e chiude: niente collegamenti tenuti aperti
    const dove = BASE + esa(await sha('scala40-presente:' + d.id)), m = await Capo.sigilla(d), mia = await cassetta(d.id);
    SERVER().forEach(u => { const c = collega(u), via = () => c.end(true); setTimeout(via, 12000); c.on('error', () => { }); c.on('message', async (t, x) => { const f = t === mia && await leggiNome(d.id, x); if (f) nome(f); });
      c.on('connect', () => { c.subscribe(mia, { qos: 1 }); c.publish(dove, m, { retain: true, qos: 1 }, () => setTimeout(via, 2000)); }); });
  }
  const buono = d => d && /^[a-z0-9]{1,20}$/.test(d.id) && /^[a-z0-9]{1,20}$/.test(d.me) && typeof d.n === 'string' && Number.isFinite(d.t) && /^[A-Z0-9]{0,12}$/.test(d.room);
  function guarda(cambia) { // solo per chi organizza
    const T = new Map(), L = SERVER().map(u => { const c = collega(u); c.on('error', () => { }); c.on('connect', () => c.subscribe(BASE + '+', { qos: 1 }));
      c.on('message', async (t, m) => { if (T.size > 500 || m.length > 2000) return; let d; try { d = await Capo.leggi(m.toString()); } catch (e) { return; } if (!buono(d) || T.get(d.id)?.t >= d.t) return; T.set(d.id, { id: d.id, me: d.me, n: d.n.slice(0, 14), t: Math.min(d.t, Date.now()), room: d.room }); cambia([...T.values()]); });
      return c; });
    return () => L.forEach(c => c.end(true));
  }
  return { manda, guarda, nomina, leggiNome, cassetta };
})();
