/* Solo nell'app: collega il gioco web alle funzioni del telefono. Il gioco resta quello del sito. */
(() => {
  const SITO = 'https://stranger3d.github.io/scala40/', nativo = (m, d = {}) => window.Capacitor?.nativePromise?.('Ponte', m, d)?.catch(() => { });
  // margini della fotocamera, detti dal telefono
  window.bordi = (st, sr, sb, sl) => { const s = document.documentElement.style; Object.entries({ st, sr, sb, sl }).forEach(([k, v]) => s.setProperty('--' + k, Math.ceil(v) + 'px')); dispatchEvent(new Event('resize')); };
  // dentro l'app l'indirizzo e' interno: agli amici va quello del sito, che funziona anche senza app
  const stanza = () => decodeURIComponent(location.hash.slice(1));
  Object.defineProperty(navigator, 'share', { configurable: true, value: async () => nativo('condividi', { testo: `Giochiamo a Scala 40! Apri il link e scrivi il tuo nome: ${SITO}#${stanza()}\nSe hai l'app, scrivi il codice ${stanza()}` }) });
  // Indietro: vero se ha chiuso qualcosa nel gioco
  window.indietro = () => { const f = document.querySelector('#sheet:not([hidden])'), b = f && (f.querySelector('[data-a=close]') || [...f.querySelectorAll('button')].find(x => x.textContent === 'Annulla')); b?.click(); return !!b || f?.dataset.k === 'mazzo'; };
  // con gli amici, se l'app e' in secondo piano, avvisa quando tocca a me
  let era = false;
  new MutationObserver(() => { const tocca = document.title.startsWith('Tocca a te'); if (tocca && !era && stanza()) nativo('avvisa'); era = tocca; }).observe(document.querySelector('title'), { childList: true, characterData: true, subtree: true });
  addEventListener('load', () => {
    nativo('pronta');
    let chiesto; try { chiesto = localStorage['app-avvisi']; } catch (e) { }
    if (stanza() && !chiesto) { try { localStorage['app-avvisi'] = 1; } catch (e) { } nativo('permesso'); }
  });
})();
