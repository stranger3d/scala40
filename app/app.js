/* Solo nelle app: collega le pagine del gioco e di "Crea mazzo" alle funzioni del telefono. Le pagine restano quelle del sito. */
(() => {
  const CREA = !document.querySelector('#defs');
  const SITO = 'https://stranger3d.github.io/scala40/', nativo = (m, d = {}) => window.Capacitor?.nativePromise?.('Ponte', m, d)?.catch(() => { });
  // margini della fotocamera, detti dal telefono
  window.bordi = (st, sr, sb, sl) => { const s = document.documentElement.style; Object.entries({ st, sr, sb, sl }).forEach(([k, v]) => s.setProperty('--' + k, Math.ceil(v) + 'px')); dispatchEvent(new Event('resize')); };
  // dentro l'app l'indirizzo e' interno: agli amici va quello del sito, che funziona anche senza app
  const stanza = () => decodeURIComponent(location.hash.slice(1));
  Object.defineProperty(navigator, 'share', { configurable: true, value: async () => nativo('condividi', { testo: `Giochiamo a Scala 40! Apri il link e scrivi il tuo nome: ${SITO}#${stanza()}\nSe hai l'app, scrivi il codice ${stanza()}` }) });
  // il mazzo che arriva da "Crea mazzo" (o un'immagine condivisa) si apre nell'anteprima del gioco
  window.arrivato = async () => { const r = !CREA && await nativo('ricevuto'); if (r?.dati) window.importaMazzo?.(await (await fetch(`data:${r.tipo};base64,${r.dati}`)).blob()); };
  // Indietro: vero se ha chiuso qualcosa nel gioco
  if (!CREA) window.indietro = () => { const f = document.querySelector('#sheet:not([hidden])'), b = f && (f.querySelector('[data-a=close]') || [...f.querySelectorAll('button')].find(x => x.textContent === 'Annulla')); b?.click(); return !!b || f?.dataset.k === 'mazzo'; };
  // con gli amici, se l'app e' in secondo piano, avvisa quando tocca a me
  let era = false;
  new MutationObserver(() => { const tocca = document.title.startsWith('Tocca a te'); if (tocca && !era && stanza()) nativo('avvisa'); era = tocca; }).observe(document.querySelector('title'), { childList: true, characterData: true, subtree: true });
  // aggiornamenti: si scaricano da soli e si applicano quando nessuno sta giocando, altrimenti alla prossima apertura
  let ultimo = 0, attesa;
  const dire = t => { const e = document.querySelector('#toast'); e.textContent = t; e.classList.add('s'); setTimeout(() => e.classList.remove('s'), 3500); };
  const libera = () => CREA ? !!document.querySelector('.tavola') && document.querySelector('#sheet').hidden : !stanza() && !document.querySelector('.game,#sheet:not([hidden]),#avvio') && document.activeElement?.tagName !== 'INPUT' && !document.hidden;
  async function controlla() {
    if (attesa || Date.now() - ultimo < 6e5) return; ultimo = Date.now();
    const r = await nativo('aggiorna');
    if (r?.stato === 'apk') dire('C\'è una nuova app da installare');
    if (r?.stato === 'pronta') attesa = setInterval(() => { if (!libera()) return; clearInterval(attesa); try { sessionStorage.nuova = 1; } catch (e) { } nativo('applica'); }, 1000);
    if (r?.stato === 'no') ultimo = Date.now() - 54e4; // niente rete: si riprova tra un minuto
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) controlla(); });
  addEventListener('load', async () => {
    for (let i = 0; i < 60 && !document.querySelector('#app')?.children.length; i++) await new Promise(r => setTimeout(r, 100));
    if (!document.querySelector('#app')?.children.length) return nativo('guasta'); // una versione scaricata che non si disegna
    nativo('pronta'); arrivato(); controlla();
    try { if (sessionStorage.nuova) { delete sessionStorage.nuova; dire(CREA ? 'L\'app si è aggiornata' : 'Il gioco si è aggiornato'); } } catch (e) { }
    let chiesto; try { chiesto = localStorage['app-avvisi']; } catch (e) { }
    if (stanza() && !chiesto) { try { localStorage['app-avvisi'] = 1; } catch (e) { } nativo('permesso'); }
  });
})();
