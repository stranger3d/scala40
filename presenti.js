/* Chi c'e': ogni app aperta lascia nome, stanza e ora, cifrati in modo che li legga solo chi organizza (capo.js). La schermata iniziale lo dice a chi gioca. */
const Presenti = (() => {
  const BASE = 'dalcolorato-scala40/presenti/', id8 = () => 'dc' + Math.random().toString(36).slice(2, 14);
  const collega = u => mqtt.connect(u, { clientId: id8(), clean: true, keepalive: 30, reconnectPeriod: 0, connectTimeout: 10000 });
  async function manda(d) { // si collega, lascia il biglietto e chiude: niente collegamenti tenuti aperti
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('scala40-presente:' + d.id))), dove = BASE + [...h].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''), m = await Capo.sigilla(d);
    SERVER().forEach(u => { const c = collega(u), via = () => c.end(true); setTimeout(via, 12000); c.on('error', () => { }); c.on('connect', () => c.publish(dove, m, { retain: true, qos: 1 }, via)); });
  }
  const buono = d => d && /^[a-z0-9]{1,20}$/.test(d.id) && /^[a-z0-9]{1,20}$/.test(d.me) && typeof d.n === 'string' && Number.isFinite(d.t) && /^[A-Z0-9]{0,12}$/.test(d.room);
  function guarda(cambia) { // solo per chi organizza
    const T = new Map(), L = SERVER().map(u => { const c = collega(u); c.on('error', () => { }); c.on('connect', () => c.subscribe(BASE + '+', { qos: 1 }));
      c.on('message', async (t, m) => { if (T.size > 500 || m.length > 2000) return; let d; try { d = await Capo.leggi(m.toString()); } catch (e) { return; } if (!buono(d) || T.get(d.id)?.t >= d.t) return; T.set(d.id, { id: d.id, me: d.me, n: d.n.slice(0, 14), t: Math.min(d.t, Date.now()), room: d.room }); cambia([...T.values()]); });
      return c; });
    return () => L.forEach(c => c.end(true));
  }
  return { manda, guarda };
})();
