// Si collega alla pagina aperta nell'app
module.exports = async () => {
  // la WebView parla il protocollo di Chrome ma non accetta Playwright: bastano due comandi
  const t = (await (await fetch('http://localhost:9333/json')).json()).find(x => x.type === 'page'), ws = new WebSocket(t.webSocketDebuggerUrl), errori = [], attese = {}; let n = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(Error('WebView non raggiungibile')); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) attese[m.id](m); else if (m.method === 'Runtime.exceptionThrown') errori.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const manda = (method, params = {}) => new Promise(r => { attese[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  await manda('Runtime.enable');
  const p = {
    evaluate: async (f, a) => { const { result: r } = await manda('Runtime.evaluate', { expression: `(${f})(${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    locator: s => ({ count: () => p.evaluate(s => document.querySelectorAll(s).length, s), isVisible: () => p.evaluate(s => !!document.querySelector(s)?.checkVisibility(), s) }),
  };
  return { p, errori, chiudi: () => ws.close() };
};
