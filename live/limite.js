// Limites du site de trade : lit celles que le site annonce à chaque réponse, ralentit avant de les atteindre,
// et ne demande plus rien pendant un blocage. Gardé sur disque : un redémarrage de l'overlay n'oublie rien.
const fs = require('fs');
const DEF = [[5, 10, 60], [15, 60, 300], [30, 300, 1800]];   // limites connues d'une recherche, avant la première réponse
const parse = s => String(s || '').split(',').map(x => x.split(':').map(Number)).filter(x => x.length === 3 && x.every(n => n >= 0));
const room = (max, per) => max - Math.max(1, Math.ceil(max * (per > 1800 ? 0.05 : 0.2)));   // on s'arrête avant : 4 sur 5, 24 sur 30, 285 sur 300 pour la limite de 6 h
module.exports = function (file, now = Date.now, sleep = ms => new Promise(r => setTimeout(r, ms))) {
  let S = { stop: 0, k: {} }; try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); S = { stop: +j.stop || 0, k: j.k || {} }; } catch (e) {}
  const keep = () => { try { fs.writeFileSync(file, JSON.stringify(S)); } catch (e) {} };
  const kind = u => /\/search\//.test(u) ? 'search' : /\/fetch\//.test(u) ? 'fetch' : /\/exchange\//.test(u) ? 'exchange' : 'data';
  const K = u => { const k = kind(u); return S.k[k] = S.k[k] || { rules: k === 'search' || k === 'exchange' ? DEF : [], hits: [], seen: [], at: 0 }; };
  // attente nécessaire (ms) pour rester sous chaque limite
  function wait(o) {
    const t = now(); let w = 0;
    o.rules.forEach(([max, per], i) => {
      const P = per * 1000, H = o.hits.filter(h => h > t - P), lim = room(max, per), Q = Math.min(P, 600000), srv = o.at > t - Q ? o.seen[i] || 0 : 0;
      if (H.length >= lim) w = Math.max(w, H[H.length - lim] + P - t);
      // le site en compte plus que nous (autre programme, navigateur) : on attend la fin de la période (10 min au plus, puis on redemande)
      else if (srv + H.filter(h => h > o.at).length >= lim) w = Math.max(w, o.at + Q - t);
    });
    return w;
  }
  const err = ms => Object.assign(new Error('trade 429 wait ' + Math.ceil(ms / 1000) + ' seconds'), { until: now() + ms });
  let line = Promise.resolve();
  const before = u => (line = line.catch(() => {}).then(async () => {
    for (let n = 0; n < 5; n++) { if (now() < S.stop) throw err(S.stop - now()); const o = K(u), w = wait(o); if (w <= 0) { const t = now(); o.hits = o.hits.filter(h => h > t - 1000 * Math.max(300, ...o.rules.map(r => r[1]))).concat(t); keep(); return; } if (w > 12000) throw err(w); await sleep(w + 50); }
    throw err(10000);
  }));
  function after(u, status, head, body) {
    const o = K(u), g = n => { try { return head.get(n); } catch (e) { return null; } }, R = [], H = [];
    for (const r of String(g('x-rate-limit-rules') || '').split(',').map(x => x.trim()).filter(Boolean)) { const a = parse(g('x-rate-limit-' + r)), b = parse(g('x-rate-limit-' + r + '-state')); a.forEach((x, i) => { R.push(x); H.push((b[i] || [0])[0]); if (b[i] && b[i][2] > 0) S.stop = Math.max(S.stop, now() + b[i][2] * 1000); }); }
    if (R.length) { o.rules = R; o.seen = H; o.at = now(); }
    if (status === 429) S.stop = Math.max(S.stop, now() + 1000 * (+(/wait (\d+) second/i.exec(body || '') || [])[1] || +g('retry-after') || 60));
    keep();
  }
  return { before, after, get stop() { return S.stop; } };
};
