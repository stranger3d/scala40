/* Partita a distanza, senza account: ogni telefono si collega a piu' server MQTT pubblici.
   Lo stato viaggia cifrato con una chiave ricavata dal codice della partita e resta memorizzato
   sul server (retain), cosi' chi entra dopo o ricarica lo ritrova. */
const SERVER = () => window.SCALA_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
function Rete(room, on) {
  const URLS = SERVER(), OVUNQUE = 'dalcolorato-scala40/bloccati'; // bloccati in tutte le stanze: elenco firmato, senza nomi
  let key, base, chiusa = false, links = [], ready = false, G = null, P = {}, C = {}, S = {}, X = null, Y = null, hid = 0, heard = [];
  const newer = (a, b) => !b || (a.gid !== b.gid ? a.gid > b.gid : a.rev !== b.rev ? a.rev > b.rev : JSON.stringify(a) > JSON.stringify(b));
  const hash = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  async function seal(o) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(o))));
    let s = ''; for (const b of [...iv, ...ct]) s += String.fromCharCode(b); return btoa(s);
  }
  async function unseal(t) {
    const b = Uint8Array.from(atob(t), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));
  }
  let queue = Promise.resolve(); // spedizioni in ordine
  const send = (topic, o, only) => queue = queue.then(async () => { const m = await seal(o); (only ? [only] : links).forEach(l => { if (l.ok) l.c.publish(base + topic, m, { retain: true, qos: 1 }); }); });
  // Chat: ogni giocatore tiene memorizzati i suoi ultimi messaggi
  const goodChat = d => d && /^[a-z0-9]{1,20}$/.test(d.id) && Number.isFinite(d.t) && Array.isArray(d.msgs);
  const cleanChat = d => ({ id: d.id, t: d.t, name: String(d.name).slice(0, 14), msgs: d.msgs.filter(m => m && Number.isFinite(m.t) && typeof m.x === 'string').slice(-30).map(m => ({ t: m.t, x: m.x.slice(0, 200) })) });
  // Classifica: ogni giocatore tiene memorizzate le partite che conosce, gli altri le uniscono alle proprie
  const goodStoria = d => d && /^[a-z0-9]{1,20}$/.test(d.id) && Number.isFinite(d.t) && Array.isArray(d.L);
  const bloccato = id => Y?.fuori.find(f => f.id === id), fuori = id => X?.fuori.find(f => f.id === id) || bloccato(id); // tolto da chi organizza (la firma e' gia' stata controllata)
  const sparge = only => { const m = JSON.stringify(Y); (only ? [only] : links).forEach(l => { if (l.ok) l.c.publish(OVUNQUE, m, { retain: true, qos: 1 }); }); };
  const live = () => ready && links.some(l => l.ok);
  function open() {
    links.forEach(l => { l.dead = true; l.c.end(true); }); ready = false;
    links = URLS.map(url => {
      const l = { ok: false, g: null, p: {} };
      l.c = mqtt.connect(url, { clientId: 'dc' + Math.random().toString(36).slice(2, 14), clean: true, keepalive: 30, reconnectPeriod: 4000, connectTimeout: 10000 });
      l.c.on('connect', () => l.c.subscribe([base + 'g', base + 'p/+', base + 'c/+', base + 'r/+', base + 's/+', base + 'x', OVUNQUE, ...(on.cassetta ? [on.cassetta] : [])], { qos: 1 }, e => {
        if (e || l.dead) return;
        l.ok = true; l.g = null; l.p = {}; l.m = {}; l.s = {}; l.x = 0; l.y = 0;
        setTimeout(() => { // stato memorizzato arrivato: aggiorna questo server se e' rimasto indietro
          if (l.dead || !l.ok) return;
          if (G && (!l.g || newer(G, l.g))) send('g', G, l);
          Object.values(P).forEach(p => { if (!(l.p[p.id] >= p.t)) send('p/' + p.id, p, l); });
          Object.values(C).forEach(c => { if (!(l.m[c.id] >= c.t)) send('c/' + c.id, c, l); });
          Object.values(S).forEach(s => { if (!(l.s[s.id] >= s.t)) send('s/' + s.id, s, l); });
          if (X && !(l.x >= X.t)) send('x', X, l);
          if (Y && !(l.y >= Y.t)) sparge(l);
          ready = true; on.status();
        }, 1500);
      }));
      l.c.on('close', () => { l.ok = false; if (!l.dead) on.status(); });
      l.c.on('error', () => { });
      l.c.on('message', async (t, m) => {
        if (t === on.cassetta) { if (!l.dead) on.nome(m); return; }
        if (t === OVUNQUE) { let y; try { y = JSON.parse(m.toString()); } catch (e) { return; } if (l.dead || !(await Capo.vera('*', y))) return; l.y = Math.max(l.y || 0, y.t); if (y.t > (Y?.t || 0)) { Y = y; on.fuori?.(); } return; }
        let d; try { d = await unseal(m.toString()); } catch (e) { return; }
        if (l.dead || !d) return; t = t.slice(base.length);
        if (t === 'g') { if (!Motore.valid(d)) return; if (!l.g || newer(d, l.g)) l.g = d; if (newer(d, G)) { G = d; on.game(G); } }
        else if (t === 'x') { if (!(await Capo.vera(room, d))) return; l.x = Math.max(l.x || 0, d.t); if (d.t > (X?.t || 0)) { X = d; on.fuori?.(); } }
        else if (t === 'p/' + d.id && /^[a-z0-9]{1,20}$/.test(d.id) && Number.isFinite(d.t) && Number.isFinite(d.joined)) {
          l.p[d.id] = Math.max(l.p[d.id] || 0, d.t);
          if (d.t > (P[d.id]?.t || 0)) { P[d.id] = { id: d.id, t: d.t, joined: d.joined, gone: !!d.gone, name: String(d.name).slice(0, 14) }; on.players(); }
        } else if (t === 'r/' + d.id && Number.isInteger(d.x) && Number.isFinite(d.t)) { // reazione: passa e non resta memorizzata
          const k = d.id + d.t; if (heard.includes(k)) return; heard = [...heard.slice(-40), k]; if (!fuori(d.id)) on.react(d.id, d.x);
        } else if (t === 'c/' + d.id && goodChat(d)) {
          l.m[d.id] = Math.max(l.m[d.id] || 0, d.t);
          if (d.t > (C[d.id]?.t || 0)) { C[d.id] = cleanChat(d); on.chat(); }
        } else if (t === 's/' + d.id && goodStoria(d)) {
          l.s[d.id] = Math.max(l.s[d.id] || 0, d.t);
          if (d.t > (S[d.id]?.t || 0)) { S[d.id] = { id: d.id, t: d.t, L: d.L.slice(-150) }; on.storia?.(S[d.id].L); }
        }
      });
      return l;
    });
    on.status();
  }
  (async () => {
    key = await crypto.subtle.importKey('raw', await hash('scala40-chiave:' + room), 'AES-GCM', false, ['encrypt', 'decrypt']);
    base = 'dalcolorato-scala40/' + [...await hash('scala40-stanza:' + room)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('') + '/';
    on.cassetta = await on.cassetta; if (chiusa) return; open();
    document.addEventListener('visibilitychange', () => { if (chiusa) return; if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > 15000) open(); });
  })();
  return {
    live, nomeDi: id => P[id]?.name, players: () => Object.values(P).filter(p => !p.gone && !fuori(p.id)).sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1)),
    setPlayer(p) { p = { ...p, t: Math.max(Date.now(), (P[p.id]?.t || 0) + 1) }; P[p.id] = p; send('p/' + p.id, p); on.players(); },
    chat: () => Object.values(C).flatMap(c => c.msgs.filter(m => !(m.t > fuori(c.id)?.t)).map(m => ({ ...m, id: c.id, name: c.name }))).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)),
    say(id, name, x) { const old = C[id], t = Math.max(Date.now(), (old?.t || 0) + 1); C[id] = cleanChat({ id, name, t, msgs: [...(old?.msgs || []), { t, x }] }); send('c/' + id, C[id]); on.chat(); },
    chatData: () => C, seedChat(c) { for (const d of Object.values(c || {})) if (goodChat(d)) C[d.id] = cleanChat(d); },
    react(id, x) { const t = Date.now(); heard.push(id + t); seal({ id, x, t }).then(m => links.forEach(l => { if (l.ok) l.c.publish(base + 'r/' + id, m, { qos: 0 }); })); on.react(id, x); },
    bloccato, bloccati: () => Y?.fuori || [], ovunqueData: () => Y, async seedOvunque(d) { if (await Capo.vera('*', d) && d.t > (Y?.t || 0)) { Y = d; on.fuori?.(); } },
    async setOvunque(L) { Y = await Capo.firma('*', L, Math.max(Date.now(), (Y?.t || 0) + 1)); sparge(); on.fuori?.(); },
    fuori, espulsi: () => X?.fuori || [], fuoriData: () => X, async seedFuori(d) { if (await Capo.vera(room, d) && d.t > (X?.t || 0)) { X = d; on.fuori?.(); } },
    async setFuori(L) { X = await Capo.firma(room, L, Math.max(Date.now(), (X?.t || 0) + 1)); send('x', X); on.fuori?.(); },
    storia(id, L) { S[id] = { id, t: Math.max(Date.now(), (S[id]?.t || 0) + 1), L }; send('s/' + id, S[id]); },
    chiudi() { chiusa = true; links.forEach(l => { l.dead = true; l.c.end(true); }); links = []; },
    setGame(g) { G = g; send('g', g); }, seed(g) { if (g && newer(g, G)) G = g; }
  };
}
