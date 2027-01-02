{
const { ACTS, LEVEL_TIPS } = window.CAMPAIGN;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().replace(/^the /, '').replace(/[’']/g, "'").trim();
const ZONES = {};
ACTS.forEach(a => { ZONES[norm(a.town)] = { act: a, town: true }; a.zones.forEach((z, i) => { ZONES[norm(z.z)] = { act: a, zone: z, i }; }); });
const ROUTE = {}; let gi = 0;
ACTS.forEach(a => { ROUTE[norm(a.town)] = gi - 0.5; a.zones.forEach(z => { ROUTE[norm(z.z)] = gi++; }); });
const split = t => { const i = t.indexOf(' : '); return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : [t, '']; };
const SHORT = { pts: '+PTS', spirit: 'SPIRIT', res: 'RÉSIS', life: 'VIE', mana: 'MANA', choix: 'CHOIX', asc: 'ASCEND.', charm: 'CHARM' };
const short = r => { const [v] = split(r[1]); return /^[+\d]/.test(v) ? v.replace(/ points de passif/, ' points').replace(/résistance au /, 'rés. ').replace(/résistance à la /, 'rés. ') : SHORT[r[0]]; };
let S0 = {}, tab = 'zone';
const LBL = { done: '✓ fait', auto: '✓ auto', fight: '⚔ boss vu · tué ?', here: '○ à faire', todo: '○ à faire', miss: '⚠ pas fait', missf: '⚠ pas confirmé' };
const rkey = (act, z, j) => `${act.n}|${z.z}|${j}`;
// coche posée ? une ligne regroupée avec une autre garde l'ancienne coche (OLDKEY), sauf si la nouvelle a été décochée
const OLDK = window.OLDKEY || {}, isOn = (D, k) => !!(D[k] !== undefined ? D[k] : D[OLDK[k]]);
// ligne 'b' ou 'i' de court.js : sa coche, et si elle est faite (la coche peut être celle d'une récompense)
const lineKey = (z, c, ci) => (c[3] && c[3].k) || 'gl|' + z.z + '|' + ci;
function lineOn(s, k) { const m = /^(\d)\|(.+)\|(\d+)$/.exec(k), a = m && ACTS.find(x => x.n === +m[1]), zi = a ? a.zones.findIndex(x => x.z === m[2]) : -1; return zi >= 0 ? ['done', 'auto'].includes(rstatus(s, a, zi, a.zones[zi], +m[3])) : isOn(s.done || {}, k); }
const lineOk = (s, z, c, ci) => lineOn(s, lineKey(z, c, ci)) || !!(c[3] && c[3].par && (s.done || {})[lineKey(z, c, ci)] === undefined && lineOn(s, c[3].par));   // par : récompense impossible sans cette ligne
// statut d'une récompense : fait (coché), raté (zone dépassée sans cocher), ici, à venir
const bossKey = b => (String(b || '').replace(/\(.*\)/, '').trim().split(/[ ,]+/).find(w => w.length > 3 && !/^(the|of)$/i.test(w)) || '').toLowerCase();
function bossSeen(s, z) { const k = bossKey(z.b); return !!k && (s.speakers?.[z.z] || []).some(n => n.toLowerCase().includes(k)); }
// points de quête détectés : points pris en plus de ceux donnés par les niveaux
// points de passif : le journal du jeu écrit chaque gain, on le rattache à la récompense de la zone (ou de l'acte)
const APC = new WeakMap();
function autoPts(s) {
  if (APC.has(s)) return APC.get(s);
  const auto = {}, P = [];
  for (const a of ACTS) for (const z of a.zones) (z.r || []).forEach((r, j) => { if (r[0] === 'pts' && /^\+\d/.test(r[1])) P.push({ a, z, k: rkey(a, z, j), v: +r[1].match(/^\+(\d+)/)[1], turn: /rapporte|apporte la|parle à/i.test(r[1]) }); });
  if (s.born) { const wait = [];
    for (const g of s.pts || []) { const gz = norm(g.z) === 'halls of the dead' ? 'trial of the ancestors' : norm(g.z), hit = P.find(p => !auto[p.k] && norm(p.z.z) === gz); if (hit) auto[hit.k] = 1; else wait.push(g); }
    for (const g of wait) { const m = /^G(\d)_/.exec(g.a), n = m ? +m[1] : /^G_Endgame/.test(g.a) ? 6 : 0, L = P.filter(p => !auto[p.k] && (!n || p.a.n <= n)).sort((x, y) => (y.a.n - x.a.n) || (/town/i.test(g.a) ? y.turn - x.turn : 0)); if (L[0]) auto[L[0].k] = 1; }
  } else { let left = Math.max(0, (s.alloc || 0) - ((s.charLevel || 1) - 1)); for (const p of P) if (left >= p.v) { auto[p.k] = 1; left -= p.v; } }
  // ascendances : chaque épreuve donne 2 points, et les nœuds pris sont dans le journal
  const A = (s.passives || []).filter(p => /^Ascendancy/i.test(p)).length; let i = 0;
  for (const a of ACTS) for (const z of a.zones) (z.r || []).forEach((r, j) => { if (r[0] === 'asc') { if (A > i * 2) auto[rkey(a, z, j)] = 1; i++; } });
  APC.set(s, auto); return auto;
}
const SURE = r => r[0] === 'pts' || r[0] === 'asc';   // récompenses que le journal permet de vérifier
// statut d'une récompense : fait (coché), auto (détecté), combat (boss rencontré), raté (zone dépassée), ici, à venir
function rstatus(s, act, zi, z, j) {
  const k = rkey(act, z, j), here = ROUTE[norm(s.zone)] ?? -1, me = ROUTE[norm(z.z)];
  if (isOn(s.done || {}, k)) return 'done';
  { const t = z.r[j][2], i = t ? t.lastIndexOf('|') : -1, y = t && act.zones.find(x => x.z === t.slice(0, i)); if (y && ['done', 'auto'].includes(rstatus(s, act, 0, y, +t.slice(i + 1)))) return 'done'; }   // objet déjà utilisé
  if (SURE(z.r[j]) && autoPts(s)[k]) return 'auto';
  if (here > me) return bossSeen(s, z) ? 'missf' : act.free && here < ROUTE[norm(act.free)] ? 'todo' : 'miss';   // act.free : avant cette zone, l'ordre est libre
  if (here === me) return bossSeen(s, z) ? 'fight' : 'here';
  return 'todo';
}

// ---- feuille de route speedrun ----
let runActN = 1;
const RUNK = (n, i) => `run|${n}|${i}`, runId = (st, i) => st[7] ?? i;   // runId : n° de la coche, gardé si l'étape a changé de place
function runState(s, info) {
  const RUN = window.CAMPAIGN.RUN || {}; if (info?.act) runActN = info.act.n;
  const n = runActN, R = RUN[n]; if (!R) return null;
  const here = norm(s.zone), zs = st => [st[0], ...(st[4] || [])].map(norm);
  let hi = R.s.findIndex(st => zs(st).includes(here));
  if (hi < 0 && ROUTE[here] != null) { hi = -1; R.s.forEach((st, i) => { const r = ROUTE[norm(st[0])]; if (r != null && r <= ROUTE[here]) hi = i; }); hi = hi >= 0 ? hi + 0.5 : -1; }
  return { n, R, hi, zs };
}
function runRewardKeys(n, st) {
  const act = ACTS.find(a => a.n === n), Z = [st[0], ...(st[4] || [])].map(norm), out = [];
  if (act) act.zones.forEach(z => { if (Z.includes(norm(z.z))) (z.r || []).forEach((r, j) => out.push(rkey(act, z, j))); });
  return out;
}
function iciCard(s, info) {
  const S = runState(s, info); if (!S || !info?.zone) return '';
  const { R, hi } = S, i = Math.floor(hi), st = Number.isInteger(hi) ? R.s[hi] : null, nx = R.s[Number.isInteger(hi) ? hi + 1 : Math.ceil(hi)];
  if (!st) return `<div class="ici none"><small>ICI</small><b>Rien de spécial : trouve la sortie${nx ? ' vers ' + esc(nx[0]) : ''}</b></div>`;
  const fought = info.zone.b && bossSeen(s, info.zone), then = st[5] || (nx ? 'Continue vers ' + nx[0] : '');
  return `<div class="ici"><small>ICI</small><b>${esc(st[1])}</b>${st[3] && !fought ? `<p>📍 ${esc(st[3])}</p>` : ''}${st[2] && !fought ? `<p class="sk">À sauter : ${esc(st[2])}</p>` : ''}${then ? `<p class="nx ${fought ? 'now' : ''}">${fought ? '➜ Maintenant : ' : 'Ensuite : '}${esc(then)}</p>` : ''}</div>`;
}
// ---- coup d'œil : la prochaine action en grand, le reste en une ligne chacun ----
const COURTN = {}; for (const k in window.COURT || {}) COURTN[norm(k)] = window.COURT[k];
function glanceRows(s, info) {
  const L = info && info.zone && COURTN[norm(info.zone.z)]; if (!L) return null;
  const z = info.zone, B = (window.BUILDS || {})[window.BUILD_CUR];
  const rows = L.map((x, i) => {
    const gk = lineKey(z, x, i);
    if (x[0] === 'r') {
      const r = z.r[x[1]], st = rstatus(s, info.act, info.i, z, x[1]), asc = r[0] === 'asc';
      const P = new Set(s.passives || []), na = asc && B && B.asc && !B.ascU ? B.asc.find(a => !P.has(a.k)) : null;
      return { t: 'r', k: rkey(info.act, z, x[1]), ok: st === 'done' || st === 'auto', b: asc ? 'Ascendance' : x[3] || short(r), s: asc ? (na ? na.n : '') : x[2] || '' };
    }
    if (x[0] === 'x') return { t: 'x', ok: false, b: x[1], s: '' };
    return { t: x[0], k: gk, ok: lineOk(s, z, x, i), b: x[1], s: x[2] || '' };
  });
  const now = rows.findIndex(r => !r.ok);
  rows.forEach((r, i) => { r.now = i === now; });
  return rows;
}
const GLI = { r: '★', b: '☠', i: '●', x: '➜' };
function glanceCard(s, info) {
  const R = glanceRows(s, info); if (!R) return '';
  return `<div class="gl">${R.map(r => `<div class="glr t-${r.t} ${r.ok ? 'ok' : ''} ${r.now ? 'now' : ''}"${r.k ? ` data-gl="${esc(r.k)}"` : ''}><i>${r.ok ? '✓' : GLI[r.t]}</i><b>${esc(r.b)}</b>${r.s && !r.ok ? `<span>${esc(r.s)}</span>` : ''}</div>`).join('')}</div>`;
}
document.addEventListener('click', e => { const g = e.target.closest('[data-gl]'); if (!g || !S0) return; e.stopPropagation(); const k = g.dataset.gl, on = g.classList.contains('ok'); window.ov.toggleDone(k, on ? 0 : Date.now()); }, true);
// petites pastilles : résistance trop basse, prochain passif, achat du moment
function glancePills(s, info) {
  const B = s.pob && s.pob.base, z = info && info.zone, out = [];
  if (B && z && z.b && !bossSeen(s, z)) { const tip = bossTip(z.b); EL.filter(([, re]) => re.test(tip)).forEach(([k, , n, key]) => { const v = window.NOEUDS.res(B, k), cap = k === 'chaos' ? 30 : 75; if (v < cap - 15) out.push(`<span class="pl bad">⚠ Rés. ${n} <b>${v} %</b> / ${cap}</span>`); }); }
  const N = s.pobNodes, n = N && ((N.guide || [])[0] || (N.dps || [])[0]);
  if (n) out.push(`<span class="pl">Passif : <b>${esc(n.name)}</b>${n.dps > 0.5 ? ` <em>+${n.dps.toFixed(0)} % dégâts</em>` : n.ehp > 0.5 ? ` <em>+${n.ehp.toFixed(0)} % survie</em>` : ''}</span>`);
  return out.length ? `<div class="pls">${out.join('')}</div>` : '';
}
// ---- feuille de route : zones + conseils dans l'ordre, à cocher ----
let rmView = null, rmAll = false; try { rmAll = localStorage.getItem('rmall') === '1'; } catch (e) {}
// étape la plus loin atteinte par ce perso dans chaque acte (en ville ou de retour en arrière, on ne perd pas le fil)
function rmReach(s, info) {
  const key = 'rm|' + (s.charName || ''); let m = {}; try { m = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) {}
  const S = info && info.act ? runState(s, info) : null;
  if (S) { const v = Math.max(m[S.n] ?? -1, S.hi); if (m.a !== S.n || m[S.n] !== v) { m.a = S.n; m[S.n] = v; try { localStorage.setItem(key, JSON.stringify(m)); } catch (e) {} } }
  return m;
}
const courtOf = z => COURTN[norm(z.z)] || [];
function rmZones(act, st) { const Z = [st[0], ...(st[4] || [])].map(norm); return act.zones.map((z, zi) => ({ z, zi })).filter(o => Z.includes(norm(o.z.z))).sort((a, b) => Z.indexOf(norm(a.z.z)) - Z.indexOf(norm(b.z.z))); }
// lignes d'un acte, dans l'ordre : { k, t: 'z' | 'c' | 's', b, d, g, ok, cur, past, due }
function rmRows(s, info, n) {
  const R = (window.CAMPAIGN.RUN || {})[n], act = ACTS.find(a => a.n === n); if (!R || !act) return [];
  const D = s.done || {}, lv = s.charLevel || 1, M = rmReach(s, info), at = M.a || 1, far = n < at ? 1e9 : n > at ? -1 : M[n] ?? -1;
  const S = info && info.zone && info.act.n === n ? runState(s, info) : null, rows = [];
  const fr = act.free ? R.s.findIndex(x => x[0] === act.free) : -1;
  const tips = ((window.TIPS || {})[window.BUILD_CUR] || (window.TIPS || {}).none || []).filter(x => x[1] === n).map(x => ({ i: x[2], l: x[3], t: 'c', k: 'tip|' + x[0], b: x[4], d: x[5] }));
  for (const l in window.CAMPAIGN.SWAPS || {}) { const p = (window.CAMPAIGN.SWAPAT || window.SWAPAT || {})[l]; if (p && p[0] === n) tips.push({ i: p[1], l: +l, t: 's', k: 'sw|' + l, b: window.CAMPAIGN.SWAPS[l][0], d: '' }); }
  tips.sort((a, b) => a.l - b.l);
  R.s.forEach((st, i) => {
    for (const x of tips) if (x.i === i) rows.push({ ...x, ok: !!D[x.k], past: i <= far && lv >= x.l, due: lv >= x.l });
    const Z = rmZones(act, st), todo = [], keys = [], gain = [], names = []; let forget = false; // forget : il y a autre chose qu'un boss obligatoire à faire ici
    for (const { z, zi } of Z) {
      (z.r || []).forEach((r, j) => { const ok = ['done', 'auto'].includes(rstatus(s, act, zi, z, j)); todo.push(ok); keys.push(rkey(act, z, j)); forget = true; const v = r[0] === 'asc' ? 'Ascendance' : short(r); if (/^\+\d|^Asc/.test(v) && !gain.includes(v)) gain.push(v); });
      courtOf(z).forEach((c, ci) => { if (c[0] === 'b' || c[0] === 'i') { if (c[0] === 'i' || n === 4 || n === 6) forget = true; const lk = lineKey(z, c, ci), fin = (c[3] || {}).fin; todo.push(lineOk(s, z, c, ci) || (fin != null && far >= fin)); keys.push(lk); if (!names.includes(c[1])) names.push(c[1]); } else if (c[0] === 'r' && c[3] && !/^\+/.test(c[3])) names.push(c[3]); });
    }
    if (st[6]) { const k = n + '|' + st[6]; todo.push(lineOn(s, k)); keys.push(k); forget = true; }   // étape qui valide la récompense d'une autre zone
    const past = i < far && !(i < fr && far < fr), off = keys.some((k, x) => !todo[x] && D[k] === 0);   // off : une ligne a été décochée exprès
    rows.push({ t: 'z', i, k: RUNK(n, runId(st, i)), b: st[0], d: names.join(' · ') || (Z.length ? '' : st[1]), g: gain.join(' · '), ok: (!!D[RUNK(n, runId(st, i))] && !off) || (todo.length > 0 && todo.every(Boolean)) || (past && !forget), cur: !!S && S.hi === i, past });
  });
  return rows;
}
function roadmap(s, info) {
  const M = rmReach(s, info), at = M.a || 1, n = rmView || at, A = rmRows(s, info, n); if (!A.length) return '';
  const done = A.filter(r => r.ok).length, left = A.filter(r => !r.ok);
  let now = left.find(r => r.cur) || left.find(r => !r.past && (r.t === 'z' || r.due)) || left[0]; if (n !== at) now = null;
  let late = left.filter(r => r.past && r !== now), next = left.filter(r => !late.includes(r)), L;
  if (rmAll) L = A; else { const top = new Set([...late.filter(r => r.g || r.t !== 'z').slice(-4), ...next.slice(0, 6)]); L = left.filter(r => top.has(r)); }
  const hid = A.length - L.length, row = r => `<div class="rmr t-${r.t} ${r.ok ? 'ok' : ''} ${r === now ? 'now' : ''} ${!r.ok && r.past && r !== now ? 'late' : ''}" data-rm="${n}|${esc(r.k)}"><i>${r.ok ? '✓' : ''}</i><div><b>${r.t === 'z' ? '' : `<u>niv. ${r.l}</u>`}${esc(r.b)}</b>${r.d && (!r.ok || rmAll) ? `<span>${esc(r.d)}</span>` : ''}</div>${r.g ? `<em>${esc(r.g)}</em>` : ''}</div>`;
  const acts = ACTS.map(a => { const w = a.n < at ? rmRows(s, info, a.n).filter(r => !r.ok).length : 0; return `<button data-rmact="${a.n}" class="${a.n === n ? 'on' : ''} ${w ? 'w' : ''}"${w ? ` title="${w} à vérifier"` : ''}>${a.n}</button>`; }).join('');
  return `<div class="rm"><div class="rmh"><div class="rma"><small>Acte</small>${acts}</div><small>${done} / ${A.length}</small></div><div class="rmb"><i style="width:${Math.round(done / A.length * 100)}%"></i></div>`
    + (late.length ? `<div class="rml"><span>${late.length} passée${late.length > 1 ? 's' : ''} sans être cochée${late.length > 1 ? 's' : ''}</span><button data-rmpast="${n}">tout cocher</button></div>` : '')
    + (L.length ? L.map(row).join('') : '<p class="cnote">Acte terminé ✓</p>')
    + (hid || rmAll ? `<button class="rmm" data-rmall="1">${rmAll ? '▴ Réduire' : `▾ Tout l'acte (${hid} de plus)`}</button>` : '') + '</div>';
}
// cocher une étape coche aussi ses récompenses et ses actions (carte de gauche, Campagne), et inversement
function rmSet(n, k, on) {
  const v = on ? Date.now() : 0; window.ov.toggleDone(k, v);
  const m = k.match(/^run\|\d+\|(\d+)$/), R = (window.CAMPAIGN.RUN || {})[n], act = ACTS.find(a => a.n === n); const st = m && R && R.s.find((x, i) => runId(x, i) === +m[1]); if (!st || !act) return;
  if (st[6]) window.ov.toggleDone(n + '|' + st[6], v);
  for (const { z } of rmZones(act, st)) { (z.r || []).forEach((r, j) => window.ov.toggleDone(rkey(act, z, j), v)); courtOf(z).forEach((c, ci) => { if (c[0] === 'b' || c[0] === 'i') window.ov.toggleDone(lineKey(z, c, ci), v); }); }
}
document.addEventListener('click', e => {
  const q = x => e.target.closest('[data-' + x + ']'); let b; if (!S0) return;
  const again = () => { appCache.main = null; render(S0); };
  if ((b = q('rmact'))) { e.stopPropagation(); const n = +b.dataset.rmact; rmView = n === (rmReach(S0, ZONES[norm(S0.zone)]).a || 1) ? null : n; return again(); }
  if ((b = q('rmall'))) { e.stopPropagation(); rmAll = !rmAll; try { localStorage.setItem('rmall', rmAll ? '1' : '0'); } catch (err) {} return again(); }
  if ((b = q('rmpast'))) { e.stopPropagation(); const n = +b.dataset.rmpast; rmRows(S0, ZONES[norm(S0.zone)], n).filter(r => !r.ok && r.past && !r.cur).forEach(r => rmSet(n, r.k, true)); return; }
  if ((b = q('rm'))) { e.stopPropagation(); const i = b.dataset.rm.indexOf('|'); rmSet(+b.dataset.rm.slice(0, i), b.dataset.rm.slice(i + 1), !b.classList.contains('ok')); }
}, true);

// ---- build actif : l'overlay charge les données du build du perso en cours ----
// un build importé donne un stuff et un arbre qui dépendent du niveau (data.at)
const buildData = (B, lv) => { const D = { ...B.data, ...(B.data.at ? B.data.at(lv) : {}) }; return { GEMS: D.gems, REC: D.rec, REC_G: D.recG, SWAPS: D.swaps, SWAPAT: D.swapat || null, GUIDE_TREE: D.tree, GEAR: D.gear }; };
const guideSrc = () => ((window.BUILDS || {})[window.BUILD_CUR] || {}).src || 'aucun guide choisi';
function applyBuild(id, lv) {
  const BS = window.BUILDS || {}, key = window.BUILDUI ? window.BUILDUI.resolve(id) : BS[id] ? id : 'none', B = BS[key]; window.OV_LV = lv || 1;
  const tag = key + (B.data.at ? '|' + window.OV_LV : ''); if (window.__bId === tag) return; window.__bId = tag;
  Object.assign(window.CAMPAIGN, buildData(B, window.OV_LV));
  window.BUILD_CUR = key; try { pobGuideSent = false; } catch (e) {} try { appCache.main = null; appCache.nav = null; } catch (e) {}
}
const buildName = () => ((window.BUILDS || {})[window.BUILD_CUR] || {}).name || 'Sans build';
function newCharCard(s) {
  if (s.charAsk && s.charAsk.length) return `<div class="newchar"><small>TU JOUES QUI ?</small><div class="ncb">${s.charAsk.map(n => `<button data-setchar="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>`;
  const N = s.newChar; if (!N) return '';
  const BS = window.BUILDS || {};
  return `<div class="newchar"><small>NOUVEAU PERSO</small><b>${esc(N.name[0] === '~' ? 'Niveau 1' : `${N.name} (${N.cls || '?'})`)}</b><p>Quel build suit ce perso ?</p><div class="ncb">${Object.keys(BS).map(k => `<button data-setbuild="${k}" data-who="${esc(N.name)}">${esc(BS[k].name)}</button>`).join('')}${window.BUILDUI ? window.BUILDUI.btn('＋ Build Mobalytics') : ''}</div><p class="ncn">Le tien n'est pas là ? Ajoute-le depuis son guide Mobalytics. Sans build, la campagne et la comparaison marchent quand même.</p></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-setbuild]'); if (!b) return; e.stopPropagation(); window.ov.setBuild && window.ov.setBuild(b.dataset.who, b.dataset.setbuild); }, true);
// élément dangereux d'un boss (d'après sa fiche) et ta résistance
const EL = [['fire', /feu|brûl|ignite|lave|flamme/i, 'feu', 'FireResist'], ['cold', /froid|glace|gel/i, 'froid', 'ColdResist'], ['light', /foudre|éclair|électr/i, 'foudre', 'LightningResist'], ['chaos', /chaos|poison/i, 'chaos', 'ChaosResist']];
function bossRes(s, tip) {
  const B = s.pob && s.pob.base; if (!B || !tip) return '';
  return EL.filter(([, re]) => re.test(tip)).map(([k, , n, key]) => { const v = window.NOEUDS.res(B, k), cap = k === 'chaos' ? 30 : 75; return v < cap - 15 ? `<div class="bres">⚠ Ta rés. ${n} : ${v} % (vise ${cap} %)${k !== 'chaos' ? ' · échange un anneau si tu peux' : ''}</div>` : ''; }).join('');
}
const ORDER = ['zone', 'acte', 'gemmes', 'stuff', 'stats'];
function showTab(t) {
  tab = t;
  const W = t === 'stuff' ? 'left' : t === 'gemmes' ? 'side' : false;
  window.ov.wide && window.ov.wide(W);
  document.body.classList.toggle('wide', !!W);
  document.body.classList.toggle('t-stuff', t === 'stuff');
  document.querySelectorAll('.tabs b').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + t));
}
const HH = {}, $H = id => ({ set html(h) { const e = $(id); if (HH[id] === h && e.firstChild) return; HH[id] = h; e.innerHTML = h; } });
function render(s) {
  profNow(s); window.OV_STAGE = s.stage || 'camp'; window.OV_LEVEL = s.charLevel || 1;
  const wasApp = !!(S0 && S0.appMode);
  if (!alphaSet && s.alpha) { alphaSet = true; $('opBg').value = s.alpha.bg; $('opTx').value = s.alpha.tx; } applyAlpha(s.alpha); applyZoom(s.zoom);
  const changedZone = s.zone !== S0.zone;
  S0 = s;
  document.body.classList.toggle('move', !!s.moveMode);
  document.body.classList.toggle('alt', !!s.altDown && !s.moveMode);
  $('tabSet').hidden = !s.moveMode; document.querySelectorAll('[data-pkset]').forEach(b => b.classList.toggle('on', b.dataset.pkset === (s.peekFix ? 'fixed' : 'mouse')));
  if (s.moveMode && tab !== 'set') showTab('set');
  if (!s.moveMode && tab === 'set') showTab('zone');
  if (document.activeElement !== $('league')) $('league').value = s.league || '';
  if (document.activeElement !== $('logPath')) $('logPath').value = s.logPath || '';
  const info = ZONES[norm(s.zone)];
  let act = info?.act;
  if (!act && s.areaId) { const m = s.areaId.match(/^G(\d)/); if (m) act = ACTS[+m[1] - 1]; }
  $('zone').textContent = s.zone || 'En attente du jeu…';
  $H('badges').html = [act ? 'Acte ' + act.n : '', s.areaLevel ? 'Zone ' + s.areaLevel : '', s.charLevel ? 'Perso ' + s.charLevel : ''].filter(Boolean).map(x => `<span class="bd">${x}</span>`).join('') +
    (s.logOk ? '' : '<span class="bd warn">Client.txt introuvable (F8)</span>') + (s.badLang ? '<span class="bd warn">⚠ Mets le jeu en anglais</span>' : '') + (swapNow(s.charLevel || 1) ? '<span class="bd warn">⚠ Change de sort</span>' : '') + (s.sync && Date.now() - s.sync.at < 60000 ? (s.sync.kind === 'ok' ? '<span class="bd">✓ Perso mis à jour</span>' : s.sync.kind === 'ask' ? '<span class="bd warn">⚠ Code d\'un autre perso ? (F8)</span>' : '') : '') + (syncOld(s) ? '<span class="bd warn">⚠ Recopie ton code poe.ninja</span>' : gemStale(s).length ? `<span class="bd">Scanne ${gemStale(s).map(esc).join(' et ')} (+1)</span>` : '') + (priceOld(s) ? '<span class="bd warn">⚠ Prix à mettre à jour (F8)</span>' : '');
  { const ph = '<button class="prb" data-bf="show">◆ Changer de build</button>' + syncBtn(s) + priceBtn(s) + syncCard(s); if (ph !== prLast) { $('prSet').innerHTML = ph; prLast = ph; } }
  let h = '';
  const GC = glanceCard(s, info);
  if (GC) h = GC + glancePills(s, info);
  else if (info?.zone) {
    const z = info.zone;
    if (z.b) { const tip = bossTip(z.b); h += bossRes(s, tip) + `<div class="boss"><span class="ic">☠</span><div><b>${esc(z.b)}</b><small>${bossSeen(s, z) ? '⚔ combat commencé · tué ? confirme la récompense' : 'Boss'}</small>${tip ? `<div class="btip">${esc(tip)}</div>` : ''}</div></div>`; }
    (z.r || []).forEach((r, j) => { const [, a] = split(r[1]); const st = rstatus(s, info.act, info.i, z, j);
      h += `<div class="rw c-${r[0]} st-${st}" data-k="${esc(rkey(info.act, z, j))}"><span class="v">${esc(short(r))}</span><span class="a">${esc(a || r[1])}</span><span class="ck">${LBL[st]}</span></div>`; });
    if (z.note) h += `<div class="hint">${esc(z.note)}</div>`;
  } else if (info?.town) h += '<div class="empty">En ville<br>Vends · flasks · marchands</div>';
  else h += `<div class="empty">${s.zone ? 'Zone hors campagne' : 'Entre dans une zone'}</div>`;
  const lv = s.charLevel || 1;
  const tip = [...LEVEL_TIPS].reverse().find(x => x[0] <= lv && x[0] >= lv - 1) || LEVEL_TIPS.find(x => x[0] > lv);
  if (info?.zone) h += comboCard(lv, 'zcombo', info.zone.b ? 'boss' : 'packs');
  if (isTrial(s.zone)) h = ascCard(s) + h;
  h = newCharCard(s) + (window.FILTUI ? window.FILTUI.card() : '') + swapCard(lv, true) + mapCard(s) + (GC ? '' : iciCard(s, info)) + h; if (!GC) h += glancePills(s, info);
  $H('p-zone').html = h;
  $H('tl').html = `<li class="rmli">${roadmap(s, info)}</li>`;
  if (changedZone) setTimeout(() => { const h = document.querySelector('#tl .rmr.now'); if (h) h.scrollIntoView({ block: 'center' }); }, 60);
  // PRIX (poe.ninja) de l'objet copié
  const pli = s.lastItem, pr = pli && pli.price;
  const fmt = v => v >= 1 ? v.toFixed(v >= 10 ? 0 : 1) : v.toFixed(2);
  if (pli && pli.priceCheck && pr && Date.now() - pli.at < 15000) {
    const nm = (pli.text.split(/\r?\n/).filter(l => l && !/^(Item Class|Rarity):/.test(l))[0] || '');
    $('price').hidden = false;
    $('price').innerHTML = pr.kind === 'ok' ? `💰 <b>${esc(nm)}</b> · ${pr.div >= 0.5 ? `<b>${fmt(pr.div)} div</b> · ` : ''}${fmt(pr.chaos)} chaos${pr.stack > 1 ? ` <small>(×${pr.stack} = ${fmt(pr.chaos * pr.stack)} chaos)</small>` : ''} <small>${pr.exch ? 'Currency Exchange' : 'poe.ninja'}</small>${pr.exch && pli.trade && pli.trade.kind === 'exch' ? ` · entre joueurs ${exchTrade(s, pli.trade)}${pli.trade.v ? ` <small>${esc(exchSays(pli.trade))}</small>` : ''}` : ''}`
      : pli.trade || pr.kind === 'none' && pr.rar === 'Rare' ? tradeLine(nm, pli.trade, fmt)
      : pr.kind === 'none' ? `<small>${esc(nm)} : objet ${pr.rar === 'Magic' ? 'magique' : 'normal'}, pas de prix automatique</small>` : `<small>${esc(nm)} : pas de prix sur poe.ninja</small>`;
  } else $('price').hidden = true;
  // LADDER
  const LD = window.CAMPAIGN.LADDER;
  const mine = new Set(window.CAMPAIGN.GEMS.flatMap(x => x.g.map(g => g[1])));
  const sec = (t, rows, mark) => `<div class="lsec"><h4>${t}</h4>${rows.map(([n, v]) => `<div class="lr ${mark && mine.has(n) ? 'mine' : ''}"><span>${esc(n)}</span><div class="lb"><i style="width:${v}%"></i></div><b>${v}%</b></div>`).join('')}</div>`;
  $H('p-ladder').html = `<div class="hint">${esc(LD.src)} · en vert : déjà dans ton guide</div>` + sec('OBJETS LES PLUS PORTÉS', LD.items) + sec('ARMES', LD.weapon) + sec('COMPÉTENCES', LD.skills, 1) + sec('SUPPORTS SUR ICE SHOT', LD.iceshot, 1) + sec('SPIRIT', LD.spirit, 1) + sec('ASCENDANCE', LD.passives) + sec('ONCTIONS (ANOINT)', LD.anoint);
  // GEMMES : liste unique dans l'ordre du guide, avec suivi « taillée »
  const GL = gemList(), GD = gemDone(s, GL);
  const unlocked = GL.filter(g => g.from <= lv);
  const TY = { C: 'COMPÉTENCE', S: 'SUPPORT', E: 'SPIRIT' };
  const GS = window.CAMPAIGN.GEMS, gi2 = GS.findIndex(x => lv >= x.from && lv <= x.to), G = GS[Math.max(0, gi2)];
  let GH = '';
  const ul = s.lastItem;
  if (ul && ul.uncut && Date.now() - ul.at < 60000) GH += uncutCard(s, lv, GL, GD, ul.text);
  const nx = nextGem(GL, GD, lv);
  GH += nx ? `<div class="gnext ${nx.t}"><small>PROCHAINE GEMME À TAILLER</small><b>${esc(nx.n)}</b>${nx.on ? `<span>${onW(nx)} ${esc(nx.on)}</span>` : ''}<i>${TY[nx.t]}</i></div>` : '<div class="gnext C"><small>À JOUR</small><b>Toutes les gemmes de ton niveau sont taillées</b></div>';
  GH += setupCard(s, lv, GL, GD);
  GH += `<div class="gnote">${esc(G.note)}</div>`;
  GH = swapCard(lv) + GH;
  const shown = GL.filter(g => g.from <= lv + 0 && g.to >= lv || (g.from <= lv && !GD[g.k] && gemUseful(g, lv)));
  GH += '<div class="gq">' + shown.map(g => `<div class="gr ${g.t} ${GD[g.k] ? 'gd' : ''} ${g === nx ? 'gn' : ''}" data-g="${esc(g.k)}" data-gv="${GD[g.k] ? 0 : 1}"><span class="o">${GD[g.k] ? '✓' : g.i}</span><div><b>${esc(g.n)}</b>${g.on ? `<small>${onW(g)} ${esc(g.on)}</small>` : ''}</div><span class="ty">${TY[g.t]}</span></div>`).join('') + '</div>';
  const nextG = GS[gi2 + 1];
  if (nextG) GH += `<div class="hint">Au niveau ${nextG.from} : ${esc(nextG.g.filter(x => x[2] !== 'S').map(x => x[1]).join(', '))}</div>`;
  $H('p-gemmes').html = GH;
  // STUFF
  askSim(s);
  renderStuff(s, lv);
  renderStats(s);
  pobSync(s, lv);
  document.body.classList.toggle('appmode', !!s.appMode);
  if (document.body.classList.toggle('maxed', !!s.appMax) !== ($('wMax').title === 'Passer en fenêtré')) { $('wMax').title = s.appMax ? 'Passer en fenêtré' : 'Passer en plein écran'; $('wMax').setAttribute('aria-label', $('wMax').title); }
  if (s.appMode) renderApp(s, lv); else if (wasApp) showTab(tab);
  const K = s.keys || {};
  $('keys').innerHTML = `<span><kbd>0</kbd> appli</span><span><kbd>1</kbd> équiper</span><span><kbd>2</kbd> comparer</span><span><kbd>3</kbd> prix</span><span><kbd>7</kbd> fait</span><span><kbd>5</kbd> onglet</span><span><kbd>6</kbd> masquer</span>`;
  if (changedZone && s.zone && tab !== 'set' && !(cmpJump && Date.now() - cmpJump < 15000)) showTab('zone');
  if (cmpJump && Date.now() - cmpJump < 15000 && s.lastItem && s.lastItem.compare) { if (goCompare()) cmpJump = 0; } else if (cmpJump && Date.now() - cmpJump >= 15000) cmpJump = 0;
}
// ordre de taille : un support passe après la compétence qui le reçoit si elle est nouvelle dans ce palier
// toutes les gemmes du guide dans l'ordre, chaque entrée a sa clé (les doublons comptent à part)
function gemList() {
  const out = []; let i = 0;
  window.CAMPAIGN.GEMS.forEach((st, si) => orderGems(st.g).forEach((g, j) => out.push({ k: `gem|${si}|${g[1]}|${g[3] || ''}`, n: g[1], t: g[2], on: g[3] || '', from: st.from, to: st.to, i: ++i })));
  return out;
}
// une gemme d'un ancien palier remplacée depuis (Lightning Arrow au niveau 29…) n'est plus à tailler
function gemUseful(g, lv) { const w = bandOf(lv).w; if (!w) return true; return g.t !== 'S' ? !!w[g.n] : targets(g.on).some(t => (w[t] || []).includes(g.n)); }
// prochaine gemme à tailler : d'abord celles du palier en cours, puis les plus anciennes encore utiles
function nextGem(GL, GD, lv) { const L = GL.filter(g => g.from <= lv && !GD[g.k] && gemUseful(g, lv)); return L.find(g => g.to >= lv) || L[0]; }
const gemNames = s => new Set(Object.keys(s.gems || {}).map(n => n.trim()));
function gemDone(s, GL) {
  const have = gemNames(s), used = new Set(), D = {};
  for (const g of GL) {
    const m = (s.done || {})[g.k];
    if (m !== undefined) { D[g.k] = !!m; if (m) used.add(g.n); continue; }
    if (have.has(g.n) && !used.has(g.n)) { D[g.k] = true; used.add(g.n); }  // 1re entrée de chaque gemme épinglée
  }
  return D;
}
// niveau de la gemme seule : « 9 (augmented) » compte déjà les + du stuff, que le calcul ajoute lui-même
const gemPlus = t => +((String(t).match(/^\+(\d+) Levels? from (?!Gem)/m) || [])[1] || 0);
const gemLevel = t => +((String(t).match(/^(\d+) Levels? from Gem/m) || String(t).match(/^Level:? (\d+)/m) || String(t).match(/\(Level (\d+)\)/) || [])[1] || 0);
function uncutCard(s, lv, GL, GD, text) {
  const ty = (text.match(/Uncut (Skill|Spirit|Support) Gem/) || [])[1], L = gemLevel(text);
  const T = { Skill: 'C', Spirit: 'E', Support: 'S' }[ty], NM = { C: 'compétence', E: 'spirit', S: 'support' }[T];
  const todo = GL.filter(g => g.t === T && !GD[g.k] && g.from <= lv && gemUseful(g, lv)).sort((a, b) => b.from - a.from), soon = GL.filter(g => g.t === T && !GD[g.k] && g.from > lv);
  let h = `<div class="gun"><small>GEMME DE ${NM.toUpperCase()} NON TAILLÉE${L ? ' · NIV. ' + L : ''}</small>`;
  if (todo[0]) h += `<div class="gpick">Taille : <b>${esc(todo[0].n)}</b>${todo[0].on ? ` <span>pour ${esc(todo[0].on)}</span>` : ''}</div>` + (todo[1] ? `<div class="galt">Si elle n'est pas dans la liste : <b>${esc(todo[1].n)}</b></div>` : '');
  else {
    // tout est taillé : monter une gemme déjà taillée si celle-ci est plus haute
    const up = T !== 'S' && GL.filter(g => g.t === T).map(g => g.n).filter((n, i, a) => a.indexOf(n) === i).map(n => [n, gemLevel((s.gems || {})[n] || '')]).find(([n, l]) => l && L > l);
    h += up ? `<div class="gpick">Re-taille : <b>${esc(up[0])}</b> <span>niv. ${up[1]} → ${L}</span></div>` : soon[0] ? `<div class="gpick">Garde-la pour : <b>${esc(soon[0].n)}</b> <span>(niveau ${soon[0].from})</span></div>` : '<div class="gpick">Rien d\'utile pour le build : <b>garde-la ou vends-la</b></div>';
  }
  return h + '</div>';
}
// Setup équipé vs guide : ce qu'il faut enlever / mettre sur chaque compétence
const fam = n => n.replace(/\s+(I|II|III|IV|V)$/, '');
const targets = on => on.replace(/\(.*?\)/g, '').split('/').map(x => x.trim()).filter(Boolean);
function expected(lv) {
  const bw = bandOf(lv).w; if (bw) return { sk: Object.keys(bw), sup: Object.fromEntries(Object.entries(bw).map(([k, v]) => [k, [...v]])) }; // setup exact du palier
  const sk = [], sup = {};
  for (const st of window.CAMPAIGN.GEMS) { if (st.from > lv) continue; for (const g of orderGems(st.g)) {
    if (g[2] !== 'S') { if (!sk.includes(g[1])) sk.push(g[1]); continue; }
    for (const t of targets(g[3] || '')) { const L = sup[t] = sup[t] || []; const i = L.findIndex(x => fam(x) === fam(g[1])); if (i >= 0) L[i] = g[1]; else L.push(g[1]); }
  } }
  return { sk, sup };
}
// une compétence mise dans une autre gemme (Molten Forge dans Summon Squire) : « dans », un support : « sur »
const onW = g => g.t === 'S' ? 'sur' : 'dans';
const inGem = (lv, n) => (bandOf(lv).in || {})[n] || '';
// ce qui va dans les emplacements d'un sort, et à quelle gemme chaque pièce sert
const slotsOf = (E, lv, key) => {
  if (!key) return []; const K = Object.entries(bandOf(lv).in || {}).filter(([, h]) => h === key).map(([k]) => k), bare = k => k.split(', dans ')[0];
  return [...K.map(k => ({ w: bare(k), on: key, sk: true })), ...[...new Set(K.flatMap(k => E.sup[k] || []))].map(w => { const F = K.filter(k => (E.sup[k] || []).includes(w)); return { w, on: F[0], of: F.map(bare).join(' et ') }; }), ...(E.sup[key] || []).map(w => ({ w, on: key }))];
};
const matchSkill = (name, list) => list.find(t => name === t || name.startsWith(t) || t.startsWith(name));
function setupCard(s, lv, GL, GD) {
  const SU = s.setup || {}, names = [...new Set([...Object.keys(SU), ...[...new Set(GL.filter(g => (g.t === 'C' || g.t === 'E') && GD[g.k] && g.from <= lv).map(g => g.n))]])].filter(n => !(s.hid || []).includes(n) && (SU[n] || !inGem(lv, n)));
  if (!names.length) return '<div class="gsetup"><h4>TON SETUP</h4><div class="hint">Survole un sort + <kbd>1</kbd></div></div>';
  const E = expected(lv), have = n => GL.some(g => g.n === n && GD[g.k]), cut = cutFor(GL, GD);
  let h = '<div class="gsetup"><h4>TON SETUP <small>(niveau ' + lv + ')</small></h4>';
  for (const n of names) {
    const key = matchSkill(n, Object.keys(E.sup)), want = slotsOf(E, lv, key), nS = SU[n] ? (SU[n].sockets || 0) : want.length;
    const inGuide = !!matchSkill(n, E.sk) || !!key;
    const put = want.slice(0, nS), later = want.slice(nS);
    h += `<div class="gs ${inGuide ? 'ok' : 'todo'}"><div class="gsh"><b>${esc(n)}</b><span>${inGuide ? nS + ' emplacement' + (nS > 1 ? 's' : '') : 'plus utile à ce niveau'}</span>${SU[n] || !inGuide ? `<button data-ds="${esc(n)}">✕</button>` : ''}</div>`;
    if (!inGuide) h += '<div class="gl rm">✗ Retire cette compétence (pas dans le guide à ce niveau)</div>';
    else if (!want.length) h += '<div class="gl mu">Pas de support conseillé pour l\'instant</div>';
    h += put.map(x => `<div class="gl ad">＋ <b>${esc(x.w)}</b>${x.sk ? ' <small>compétence</small>' : x.of ? ` <small>pour ${esc(x.of)}</small>` : ''}${cut(x.w, x.on) ? ' <small>(tu l\'as)</small>' : ' <small>(à tailler)</small>'}</div>`).join('');
    if (put.length) h += '<div class="gl mu">Enlève tout autre support de ce sort.</div>';
    if (later.length) h += `<div class="gl ch">Prochain emplacement (Jeweller's Orb) : <b>${esc(later[0].w)}</b></div>`;
    h += '</div>';
  }
  const SP = s.pobSup;
  if (SP && SP.list && SP.list.length) {
    const top = SP.list.filter(x => x.dps > 0.5).slice(0, 3);
    h += `<div class="gs ok"><div class="gsh"><b>Meilleurs supports pour ${esc(SP.skill)}</b><span>calcul PoB</span></div>` + (top.length ? top.map(x => `<div class="gl ad">＋ <b>${esc(x.name)}</b> +${x.dps.toFixed(1)} % dégâts${x.replace ? ` <small>(à la place de ${esc(x.replace)})</small>` : ''}${have(x.name) ? ' <small>· tu l\'as</small>' : ' <small>· à tailler</small>'}</div>`).join('') : '<div class="gl mu">Tes supports actuels sont déjà les meilleurs.</div>') + '</div>';
  }
  const miss = E.sk.filter(k => have(k) && !inGem(lv, k) && !(s.hid || []).includes(k) && !names.some(n => matchSkill(n, [k])));
  if (miss.length) h += `<div class="gl ad">＋ Taillées mais pas montrées : <b>${esc(miss.join(', '))}</b> <small>(équipe-les ou montre-les avec 1)</small></div>`;
  return h + '</div>';
}
const bossTip = b => { const T = window.BOSS_TIPS || {}; const k = Object.keys(T).find(k => b.startsWith(k) || b.includes(k)); return k ? T[k] : ''; };
const mins = ms => ms < 3600000 ? Math.round(ms / 60000) + ' min' : (ms / 3600000).toFixed(1).replace('.0', '') + ' h';
function pace(s) {
  const L = s.lvT || []; if (L.length < 2) return null;
  const d = []; for (let i = Math.max(1, L.length - 4); i < L.length; i++) if (L[i][0] === L[i - 1][0] + 1) d.push(L[i][1] - L[i - 1][1]);
  if (!d.length) return null;
  const avg = d.reduce((a, b) => a + b, 0) / d.length, last = L[L.length - 1][1];
  return { avg, left: Math.max(0, last + avg - Date.now()) };
}
function renderStats(s) {
  const fx = v => v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(0) : v.toFixed(1);
  const val = ex => s.exPerDiv && ex >= s.exPerDiv ? fx(ex / s.exPerDiv) + ' div' : fx(ex) + ' ex';
  const ss = sessOf(s), p = pace(ss), D = Object.values(ss.deaths).filter(d => !s.charName || d.who === s.charName);
  const M = (s.maps || []).filter(m => m.start > Date.now() - 86400000);
  const loot = M.reduce((a, m) => a + m.loot, 0), mt = M.reduce((a, m) => a + Math.max(60000, m.last - m.start), 0);
  const kpi = (v, l, c) => `<div class="kp" style="--k:${c}"><b>${v}</b><small>${l}</small></div>`;
  let h = `<div class="sesh"><span>Session : <b class="sessdur">${hms(Date.now() - sess0())}</b></span><button data-sessreset="1">Remettre à zéro</button></div>` + '<div class="kps">' + kpi(p ? (3600000 / p.avg).toFixed(1) : '—', 'niveaux / h', '#e7c27d') + kpi(D.length, D.length > 1 ? 'morts' : 'mort', '#ff6b6b') + '</div>';
  // graphique : ton niveau dans le temps, une tête de mort à chaque mort
  const L = s.lvT || [];
  if (L.length >= 2) {
    const W = 320, H = 150, t0 = L[0][1], t1 = Math.max(Date.now(), L[L.length - 1][1]), l0 = L[0][0], l1 = L[L.length - 1][0];
    const X = t => 30 + (t - t0) / (t1 - t0 || 1) * (W - 40), Y = l => H - 22 - (l - l0) / (l1 - l0 || 1) * (H - 40);
    const pts = L.map(([l, t]) => `${X(t).toFixed(1)},${Y(l).toFixed(1)}`).join(' ');
    const area = `30,${H - 22} ${pts} ${X(L[L.length - 1][1]).toFixed(1)},${H - 22}`;
    const lvAt = t => { let l = l0; for (const [lv, tt] of L) if (tt <= t) l = lv; return l; };
    const skulls = D.filter(d => d.t >= t0).map(d => `<text x="${X(d.t)}" y="${Y(lvAt(d.t)) - 6}" font-size="13" text-anchor="middle">💀</text>`).join('');
    const dur = mins(t1 - t0);
    h += `<div class="sx"><h4>TA COURBE DE NIVEAU <small>· ${dur} · 💀 = mort</small></h4><svg viewBox="0 0 ${W} ${H}" width="100%"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7c27d" stop-opacity=".35"/><stop offset="1" stop-color="#7fe3ff" stop-opacity="0"/></linearGradient></defs>
      <line x1="30" y1="${H - 22}" x2="${W - 10}" y2="${H - 22}" stroke="rgba(255,255,255,.15)"/>
      <text x="24" y="${Y(l1) + 4}" font-size="10" fill="#8fb3c0" text-anchor="end">${l1}</text><text x="24" y="${Y(l0) + 4}" font-size="10" fill="#8fb3c0" text-anchor="end">${l0}</text>
      <polygon points="${area}" fill="url(#lg)"/><polyline points="${pts}" fill="none" stroke="#e7c27d" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="${X(L[L.length - 1][1])}" cy="${Y(l1)}" r="4" fill="#3dff8a"/>${skulls}
      <text x="${W - 10}" y="${H - 6}" font-size="10" fill="#8fb3c0" text-anchor="end">maintenant</text></svg></div>`;
  } else h += '';
  $H('p-stats').html = h;
  return h;
}
// pénalité de résistance élémentaire : -10 % par acte (acte 2 = -10 … acte 6 = -50), -60 % en maps. Le chaos n'est pas touché.
// Elle suit l'acte le plus avancé que le perso a atteint, pas la zone où il marche : revenir en arrière ne change pas ses résistances.
const actOf = {}; ACTS.forEach(a => { for (const z of [a.town, ...a.zones.map(x => x.z)]) { const k = norm(z); actOf[k] = Math.min(actOf[k] || 99, a.n); } });
function resPen(s) {
  if (Math.max(s.top || 0, s.areaLevel || 1) >= 65) return -60;
  const act = Math.max(1, ...[...(s.zones || []), s.zone || ''].map(z => actOf[norm(z)] || 0));
  return -10 * (Math.min(6, act) - 1);
}
// ---- Path of Building : on décrit ton perso (stuff épinglé, setup de gemmes, quêtes) au moteur de calcul ----
const POBS = { arme: 'Weapon 1', carquois: 'Weapon 2', arme2: 'Weapon 1 Swap', carquois2: 'Weapon 2 Swap', casque: 'Helmet', torse: 'Body Armour', gants: 'Gloves', bottes: 'Boots', amulette: 'Amulet', anneau1: 'Ring 1', anneau2: 'Ring 2', ceinture: 'Belt' };
// sort de packs et sort de boss : choisis par la personne (Gemmes), sinon ceux du guide à ce niveau ; sans guide, le moteur prend le plus fort
function roleOf(s, lv, role) {
  const S = s.setup || {}, names = Object.keys(S), mine = names.find(n => S[n][role === 'boss' ? 'boss' : 'main']); if (mine) return { n: mine };
  const B = bandOf(lv), g = role === 'boss' ? B.mb : Object.keys(B.w || {})[0] || ((B.packs || [])[0] || [])[0]; if (!g) return null;
  const read = matchSkill(g, names); return read ? { n: read } : { n: g, est: true };
}
// niveau du perso quand ce sort a été lu, et sorts de packs / boss à rescanner (jamais lus, ou lus il y a 3 niveaux ou plus)
const readLv = (s, k) => k.lv || ((s.lvT || []).filter(l => l[1] <= k.at).pop() || [])[0] || 0;
function gemStale(s) { const lv = s.charLevel || 1, S = s.setup || {}; return [...new Set(['main', 'boss'].map(r => roleOf(s, lv, r)).filter(r => r && (r.est || (S[r.n] && readLv(s, S[r.n]) && lv - readLv(s, S[r.n]) >= 3))).map(r => r.n))]; }
let pobT = 0, pobGuideSent = false;
// l'allié qui tape : pièce portée d'un emplacement (« sq_arme » = celle du Squire), et ses compétences telles que lues
const itOf = (s, sl) => window.ALLY && /^sq_/.test(sl || '') ? window.ALLY.st(s).items[sl.slice(3)] : (s.items || {})[sl];
const sqOn = s => !!(window.ALLY && window.ALLY.st(s).on);
// niveau de gemme le plus haut utilisable au niveau du perso (niveau requis par niveau de gemme, données PoB2)
const GEMREQ = [0, 3, 6, 10, 14, 18, 22, 26, 31, 36, 41, 46, 52, 58, 64, 66, 72, 78, 84, 90], gemMax = lv => Math.max(1, GEMREQ.filter(x => x <= lv).length);
function pobSync(s, lv) {
  if (!window.ov.pobBuild || Date.now() - pobT < 1500) return; pobT = Date.now();
  const items = {}; for (const [k, t] of Object.entries(s.items || {})) if (POBS[k]) items[POBS[k]] = t;
  const E = expected(lv), skills = [], sk = [], AL = window.ALLY && window.ALLY.st(s), SQ = window.ALLY && window.ALLY.forPob(s, lv, n => { const z = (s.setup || {})[n] || {}, t = (s.gems || {})[n] || '', key = matchSkill(n, Object.keys(E.sup)); return { l: gemLevel(t) || 1, p: gemPlus(t), q: +((/^Quality: \+?(\d+)/m.exec(t) || [])[1] || 0), sup: z.sup || (key ? E.sup[key] : []).slice(0, z.sockets || 0), real: !!z.sup, at: z.at || 0, lv: z.lv || 0 }; }, gemMax),
    names = Object.keys(s.setup || {}).filter(n => !/^Uncut/.test(n) && n !== 'Summon Squire' && !(SQ && AL.sk.includes(n)));
  for (const n of names) {
    if (/^Uncut/.test(n)) continue;
    const key = matchSkill(n, Object.keys(E.sup)), real = s.setup[n].sup, sup = real || (key ? E.sup[key] : []).slice(0, (s.setup[n].sockets || 0));
    const L = gemLevel((s.gems || {})[n] || '') || 1; sk.push({ n, l: L, p: gemPlus((s.gems || {})[n] || ''), sup, real: !!real, at: s.setup[n].at || 0, lv: s.setup[n].lv || 0 });
    skills.push([`${n} ${L}/0  1`, ...sup.map(x => `${x} 1/0  1`)].join('\n'));
  }
  // sort du guide pas encore lu : on le suppose, au niveau du perso, et on le dit
  // le Squire tape : les boutons Packs et Boss désignent ses compétences
  const only = L => ({ ...s, setup: Object.fromEntries(Object.entries(s.setup || {}).filter(([n]) => L.includes(n))) }), sqR = role => { const S = only(AL.hit), B = bandOf(lv), g = role === 'boss' ? B.mb : Object.keys(B.w || {})[0], n = AL.hit.find(x => S.setup[x][role === 'boss' ? 'boss' : 'main']) || (g && matchSkill(g, AL.hit)) || (role === 'boss' ? null : AL.hit[0]); return n ? { n: window.ALLY.name(n) } : null; };
  if (SQ) sk.push(...SQ.sk);
  const on = SQ && AL.on, pk = on ? sqR('main') : roleOf(SQ ? only(names) : s, lv, 'main'), bs = on ? sqR('boss') : roleOf(SQ ? only(names) : s, lv, 'boss');
  for (const r of on ? [] : [pk, bs]) if (r && r.est && !names.includes(r.n)) { const sup = E.sup[r.n] || [], L = gemMax(lv); sk.push({ n: r.n, l: L, sup, est: true }); skills.push([`${r.n} ${L}/0  1`, ...sup.map(x => `${x} 1/0  1`)].join('\n')); names.push(r.n); }
  const prefs = pk ? [pk.n] : [], boss = bs ? bs.n : '', cmp = boss ? [boss] : []; if (SQ && !on) cmp.push(...AL.hit.map(window.ALLY.name));
  const main = on ? pk.n : s.pob && names.includes(s.pob.main) ? s.pob.main : prefs[0] || names[0] || '';
  const resPenalty = resPen(s);
  const mods = [], NAME = { froid: 'Cold', foudre: 'Lightning', feu: 'Fire', chaos: 'Chaos' };
  ACTS.forEach(a => a.zones.forEach(z => (z.r || []).forEach((r, j) => {
    if (!isOn(s.done || {}, rkey(a, z, j))) return; let m;
    if (r[0] === 'res' && (m = r[1].match(/\+(\d+) % résistance (?:au |à la )?(\w+)/)) && NAME[m[2]]) mods.push(`+${m[1]}% to ${NAME[m[2]]} Resistance`);
    else if (r[0] === 'spirit' && (m = r[1].match(/\+(\d+) Spirit/))) mods.push(`+${m[1]} to Spirit`);
    else if (r[0] === 'life' && (m = r[1].match(/\+(\d+) vie max/))) mods.push(`+${m[1]} to maximum Life`);
    else if (r[0] === 'life' && (m = r[1].match(/\+(\d+) % vie max/))) mods.push(`${m[1]}% increased maximum Life`);
    else if (r[0] === 'mana' && (m = r[1].match(/\+(\d+) % mana max/))) mods.push(`${m[1]}% increased maximum Mana`);
  })));
  if (!pobGuideSent && window.ov.pobGuide) { pobGuideSent = true; window.ov.pobGuide(window.CAMPAIGN.GUIDE_TREE || []); }
  const breq = { ally: SQ ? SQ.req : undefined, sqEst: SQ ? SQ.est : undefined, items, skills, sk, prefs, cmp, boss, main: prefs[0] || '', resPenalty, customMods: mods.join('\n') };
  window.ov.pobBuild(breq);
  // supports : seulement quand l'onglet Gemmes est ouvert (calcul plus long)
  const mi = names.indexOf(main);
  if ((tab === 'gemmes' || (s.appMode && appPage === 'gems')) && mi >= 0 && window.ov.pobSupports) {
    const GL = gemList(), GD = gemDone(s, GL);
    const cands = [...new Set(GL.filter(g => g.t === 'S' && g.from <= lv + 10 && window.GEMFIT.fits(g.n, main, E.sup[matchSkill(main, Object.keys(E.sup))]) !== false).map(g => g.n))].slice(0, 12);
    window.ov.pobSupports({ build: { ...breq, main, prefs: undefined }, mainIndex: mi + 1, sockets: (s.setup[main] || { sockets: (E.sup[main] || []).length }).sockets || 0, cands, skill: main });
  }
}
// tiers des stats (copie avancée du jeu : « { Prefix Modifier "x" (Tier: 3) — ... } » puis la ligne de stat)
function modTiers(text) {
  const L = String(text).split(/\r?\n/), out = [];
  for (let i = 0; i < L.length; i++) {
    const h = L[i].match(/^\{ ?(Prefix|Suffix|Implicit|Unique|Corrupted|Desecrated)?\s*Modifier/);
    if (!h) continue;
    const tm = L[i].match(/\(Tier: (\d+)\)/), m = [null, h[1], tm ? tm[1] : null];
    for (let j = i + 1; j < L.length && !/^\{|^-{4,}/.test(L[j]); j++) { const line = L[j].replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\(\w+\)\s*$/, '').trim(); if (line) out.push({ k: (m[1] || '')[0] || '', t: m[2] ? +m[2] : 0, line }); }
  }
  return out;
}
function tierList(text) {
  const T = modTiers(text); if (!T.length) return '';
  return '<div class="mts">' + T.map(x => `<div class="mt"><i class="t${x.t ? Math.min(x.t, 6) : 'u'}">${x.t ? 'T' + x.t : x.k === 'U' ? 'U' : '·'}</i><span>${esc(x.line)}</span></div>`).join('') + '</div>';
}
// prochain point de passif : celui du guide + le plus rentable d'après Path of Building
// Waystone copiée : modificateurs dangereux pour Ice Shot Deadeye (évasion, gel, froid, projectiles)
const MAPDANGER = [
  [3, /cannot be (Frozen|Chilled)|Immune to (Freeze|Chill)|avoid (Freeze|being Frozen|Elemental Ailments)|cannot inflict Freeze/i, 'Gel/froid bloqué : ton build perd son contrôle'],
  [3, /Hits (against you )?cannot be Evaded|cannot Evade|Monsters have \d+% increased Accuracy/i, 'Ton évasion sert beaucoup moins'],
  [3, /maximum Player Resistances|to all maximum Resistances/i, 'Résistances max réduites'],
  [3, /cannot Regenerate|less Recovery|reduced (Life )?Recovery|reduced Flask|Flasks? (have|gain) .*reduced/i, 'Moins de récupération de vie / flasks'],
  [2, /Elemental Resistance|Cold Resistance/i, 'Monstres plus résistants au froid'],
  [2, /Elemental Weakness|Temporal Chains|Enfeeble|Players are Cursed/i, 'Tu es maudit'],
  [2, /additional Projectiles|fire \d+ additional/i, 'Monstres avec plus de projectiles'],
  [2, /extra (Fire|Cold|Lightning|Chaos|Physical) Damage|as Extra .* Damage/i, 'Monstres qui tapent plus fort'],
  [1, /increased (Evasion|Armour|Energy Shield)|Monsters have \d+% increased Life|more Life/i, 'Monstres plus solides (plus long)'],
  [1, /reduced Movement Speed|Players have \d+% less (Area|Cooldown)/i, 'Gêne pour le clear'],
];
function mapCard(s) {
  const li = s.lastItem; if (!li || !/^Item Class: Waystones/m.test(li.text) || Date.now() - li.at > 90000) return '';
  const lines = li.text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !/^\{|^-{4,}|^(Item Class|Rarity|Requires|Item Level|Waystone Tier|Note)/.test(l));
  const hits = [];
  for (const l of lines) for (const [lv, re, msg] of MAPDANGER) if (re.test(l)) { hits.push([lv, msg, l]); break; }
  hits.sort((a, b) => b[0] - a[0]);
  const worst = hits.length ? hits[0][0] : 0;
  const v = worst >= 3 ? ['down', '☠ DANGEREUSE pour ton build'] : worst === 2 ? ['eq', '⚠ Prudence'] : ['up', '✓ OK pour ton build'];
  return `<div id="mapc"><div class="ch2 ${v[0]}"><b>${v[1]}</b></div>` + hits.map(([lv, msg, l]) => `<div class="cr ${lv >= 3 ? 'm' : ''}"><span><b>${esc(msg)}</b><br><small>${esc(l)}</small></span></div>`).join('') + '</div>';
}
// chaînes de recherche du jeu (vendeurs, coffre) : clic = copié, puis Ctrl+V dans la barre de recherche
const SEARCH = [
  ['Bottes vitesse', '"\\d+% increased mov"'],
  ['Résistances', '"(fire|cold|light).*res"'],
  ['Vie', '"maximum life"'],
  ['Évasion', '"evasion"'],
];
// en tête, ce que le build cherche : son arme, sa main secondaire, ses niveaux de sorts
const WSEA = { Bows: 'bow', Quivers: 'quiver', Crossbows: 'crossbow', Spears: 'spear', Flails: 'flail', Quarterstaves: 'quarterstaff', Staves: 'staff', Wands: 'wand', Sceptres: 'sceptre', Claws: 'claw', Daggers: 'dagger', Talismans: 'talisman', Shields: 'shield', Bucklers: 'buckler', Foci: 'focus' };
function searchList(s) {
  const P = profNow(s), w = c => WSEA[c] || (/Sword/.test(c) ? 'sword' : /Axe/.test(c) ? 'axe' : /Mace/.test(c) ? 'mace' : ''), F = window.PROFIL.FR;
  return [SEARCH[0], ...(P.kind === 'a' ? [['Dégâts plats attaques', '"adds.*attacks"']] : P.kind === 's' ? [['Dégâts des sorts', '"spell damage"']] : []), ...(P.proj && P.kind === 'a' ? [['+niveau projectiles', '"level of all proj"']] : P.melee ? [['+niveau mêlée', '"level of all melee"']] : P.kind === 's' ? [['+niveau sorts', '"level of all.*spell"']] : P.kind === 'm' ? [['+niveau sbires', '"level of all minion"']] : []),
    ...[...new Set([P.arme, P.off])].filter(c => c && c !== 'none').map(c => [F[c], '"' + w(c) + '"']), ...SEARCH.slice(1)];
}
function searchBox() { return '<div class="srch" title="Clic = copié, puis Ctrl+V dans la recherche du vendeur ou du coffre"><b>🔍 Recherche vendeur</b><div>' + searchList(S0).map(([n, q]) => `<button data-q="${esc(q)}">${esc(n)}</button>`).join('') + '</div></div>'; }
function nodeCard(s) {
  const N = s.pobNodes; if (!N) return '';
  const f = x => `${x.dps > 0.05 ? `<b class="p">+${x.dps.toFixed(1)} % dégâts</b>` : ''}${x.ehp > 0.05 ? ` <b class="p">+${x.ehp.toFixed(1)} % survie</b>` : ''}`;
  const g = (N.guide || [])[0], d = (N.dps || [])[0], e = (N.ehp || [])[0];
  let h = '<div class="ncard"><small>PROCHAIN POINT DE PASSIF</small>';
  if (g) h += `<div class="nr"><span>Guide :</span><b>${esc(g.name)}</b>${g.dist > 1 ? `<i>${g.dist} pts</i>` : ''} ${f(g)}</div>`;
  if (d && (!g || d.id !== g.id)) h += `<div class="nr"><span>Max dégâts :</span><b>${esc(d.name)}</b><i>${d.dist} pt${d.dist > 1 ? 's' : ''}</i> ${f(d)}</div>`;
  if (e && (!g || e.id !== g.id)) h += `<div class="nr"><span>Max survie :</span><b>${esc(e.name)}</b><i>${e.dist} pt${e.dist > 1 ? 's' : ''}</i> ${f(e)}</div>`;
  return h + '</div>';
}
// prix du marché : la moins chère des annonces actuelles, la même que sur le site
const mktNote = T => `${T.mk.ex ? `soit ${esc(T.mk.ex)} · ` : ''}${T.total >= 1e5 ? 'plus de 100 000' : nf(T.total)} annonce${T.total > 1 ? 's' : ''}${T.loose && !T.hadForge ? ' un peu moins proches' : ''} · ${new Date(T.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
const mktIso = T => T.mk.next ? `annonce isolée, la suivante à ${esc(T.mk.next)}` : '';
// ce que la recherche a comparé, et les lignes que le site ne connaît pas
const mktCmp = T => [T.note, T.miss ? 'sans compter : ' + T.miss.join(', ') : ''].filter(Boolean).map(esc).join(' · ');
const mktErr = (e, at) => { const m = /wait (\d+) second/i.exec(e || ''); return m ? `limite du site atteinte, reprise à ${new Date((at || Date.now()) + m[1] * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : /429/.test(e || '') ? 'trop de recherches : attends un peu' : ''; };
const mktNo = T => T.kind === 'ligne' ? 'le site n\'a pas de filtre pour ' + esc((T.miss || [])[0] || 'cette ligne') + ', prix impossible à comparer' : 'objet absent du site de trade';
// Currency Exchange (poe.ninja) face aux offres des joueurs, pour une unité
const xh = at => at ? new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '', xp = (s, v) => s && s.exPerDiv && v >= 2 * s.exPerDiv ? `${window.BUD.nf(v / s.exPerDiv)} div` : `${window.BUD.nf(v)} ex`;
const exchTrade = (s, T) => T.tr ? `<b class="mkp">${xp(s, T.tr.ex)}</b> <small>l'unité · ${T.tr.first < T.tr.ex * 0.8 ? `une offre isolée à ${xp(s, T.tr.first)} · ` : ''}${nf(T.total)} ${T.how === 'piles' ? 'pile' : 'offre'}${T.total > 1 ? 's' : ''} · ${xh(T.at)}</small>` : '<small>aucune offre de joueur en ce moment</small>';
const exchSays = T => !T.v ? '' : T.v.side === 'egal' ? 'Même prix des deux côtés : le Currency Exchange est le plus rapide.' : T.v.side === 'ce' ? `Acheter : Currency Exchange, les joueurs demandent ${T.v.pct} % de plus.` : `Acheter : aux joueurs, ils demandent ${T.v.pct} % de moins. Vendre : Currency Exchange.`;
function tradeLine(nm, T, fmt) {
  if (!T || T.kind === 'wait') return `🔎 <b>${esc(nm)}</b> <small>recherche d'objets semblables sur le trade…</small>`;
  if (T.kind === 'busy') return `<small>${esc(nm)} : attends quelques secondes entre deux recherches (limite du site)</small>`;
  if (T.kind === 'err') return `<small>${esc(nm)} : ${mktErr(T.err, T.at) || 'trade injoignable (' + esc(T.err) + ')'}</small>`;
  if (T.kind === 'unid') return `<small>${esc(nm)} : identifie l'objet d'abord</small>`;
  if (/^(nostat|ligne)$/.test(T.kind)) return `<small>${esc(nm)} : ${mktNo(T)}</small>`;
  if (!T.n) return `💰 <b>${esc(nm)}</b> · <small>aucun objet semblable en vente → probablement peu de valeur</small>`;
  return `💰 <b>${esc(nm)}</b> · <b>${esc(T.mk.lbl)}</b> <small>(${[mktNote(T), mktIso(T), mktCmp(T)].filter(Boolean).join(' · ')})</small>`;
}
function pobCard(s, li, nw) {
  const P = li.pob; if (!P || !P.length) return '';
  const pct = (a, b) => b ? (a / b - 1) * 100 : 0;
  const ev = P.map(x => { const b = x.base, n = x.new; const dps = dmgOf(x).dps, ehp = pct(n.TotalEHP || 0, b.TotalEHP || 0); return { ...x, dps, ehp, sc: dps + ehp }; }).sort((a, b) => b.sc - a.sc);
  const x = ev[0], b = x.base, n = x.new;
  const v = x.dps >= -0.5 && x.ehp >= -0.5 && (x.dps > 1 || x.ehp > 1) ? ['up', '▲ MIEUX'] : x.dps <= 0.5 && x.ehp <= 0.5 && (x.dps < -1 || x.ehp < -1) ? ['down', '▼ MOINS BIEN'] : Math.abs(x.dps) <= 1 && Math.abs(x.ehp) <= 1 ? ['eq', '≈ ÉQUIVALENT'] : ['mix', mixTxt(x)];
  const sg = (d, u, dec) => (d > 0 ? '+' : '') + d.toFixed(dec || 0) + (u || '');
  const row = (lbl, d, u, extra, dec, inv) => Math.abs(d) < (dec ? 0.05 : 0.5) ? '' : `<div class="cr ${(inv ? -d : d) > 0 ? 'p' : 'm'}"><span>${lbl}</span><b>${sg(d, u, dec)}</b>${extra ? `<small>${extra}</small>` : ''}</div>`;
  const D = k => (n[k] || 0) - (b[k] || 0);
  const tile = (lbl, d, sub) => `<div class="gt ${d > 0.05 ? 'p' : d < -0.05 ? 'm' : ''}"><small>${lbl}</small><b>${d > 0 ? '+' : ''}${d.toFixed(1)} %</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  const CH = [['Life', 'Vie'], ['EnergyShield', 'ES'], ['Evasion', 'Évasion'], ['Armour', 'Armure'], ['FireResist', 'Rés. feu', '%'], ['ColdResist', 'Rés. froid', '%'], ['LightningResist', 'Rés. foudre', '%'], ['ChaosResist', 'Rés. chaos', '%'], ['Dex', 'Dex'], ['Str', 'Force'], ['Int', 'Int'], ['Mana', 'Mana'], ['Spirit', 'Spirit']].filter(deadKey(b));
  const chips = CH.map(([k, l, u]) => { const d = Math.round(D(k)); return d ? `<span class="${d > 0 ? 'p' : 'm'}">${d > 0 ? '+' : ''}${d}${u || ''} ${l}</span>` : ''; }).join('');
  const body = `<div class="gtiles">${tile('Dégâts', x.dps, `${Math.round(b.CombinedDPS || 0)} → ${Math.round(n.CombinedDPS || 0)}`)}${tile('Survie', x.ehp, '')}</div>${chips ? `<div class="gchips">${chips}</div>` : ''}`;
  let r = row('Dégâts (DPS)', x.dps, ' %', `${Math.round(b.CombinedDPS || 0)} → ${Math.round(n.CombinedDPS || 0)}`, 1)
    + row('Survie (PV effectifs)', x.ehp, ' %', '', 1)
    + row('Vie', D('Life'), '', `→ ${Math.round(n.Life || 0)}`) + row('Bouclier (ES)', D('EnergyShield'), '') + row('Évasion', D('Evasion'), '') + row('Armure', D('Armour'), '')
    + row('Rés. feu', D('FireResist'), ' %', `→ ${n.FireResist} %`) + row('Rés. froid', D('ColdResist'), ' %', `→ ${n.ColdResist} %`) + row('Rés. foudre', D('LightningResist'), ' %', `→ ${n.LightningResist} %`) + row('Rés. chaos', D('ChaosResist'), ' %', `→ ${n.ChaosResist} %`)
    + row('Force', D('Str'), '') + row('Dextérité', D('Dex'), '') + row('Intelligence', D('Int'), '') + row('Mana', D('Mana'), '') + row('Spirit', D('Spirit'), '');
  const warn = ['Str', 'Dex', 'Int'].filter(k => (n['Req' + k] || 0) - (n[k] || 0) > Math.max(0, (b['Req' + k] || 0) - (b[k] || 0))).map(k => `il manque ${(n['Req' + k] || 0) - (n[k] || 0)} ${{ Str: 'Force', Dex: 'Dex', Int: 'Int' }[k]}`);
  const SL = { 'Weapon 1': 'arc', 'Weapon 2': 'carquois', 'Helmet': 'casque', 'Body Armour': 'torse', 'Gloves': 'gants', 'Boots': 'bottes', 'Amulet': 'amulette', 'Ring 1': 'anneau 1', 'Ring 2': 'anneau 2', 'Belt': 'ceinture' };
  const SN = { 'Weapon 1': 'arme', 'Weapon 2': 'carquois', 'Weapon 1 Swap': 'arme2', 'Weapon 2 Swap': 'carquois2', 'Helmet': 'casque', 'Body Armour': 'torse', 'Gloves': 'gants', 'Boots': 'bottes', 'Amulet': 'amulette', 'Ring 1': 'anneau1', 'Ring 2': 'anneau2', 'Belt': 'ceinture' };
  nameSlots(s, li.text); SL['Weapon 1'] = SLOTN.arme; SL['Weapon 2'] = SLOTN.carquois; SL['Weapon 1 Swap'] = SLOTN.arme2; SL['Weapon 2 Swap'] = SLOTN.carquois2;
  for (const k in SN) SL['SQ ' + k] = 'Squire, ' + SL[k]; for (const k of Object.keys(SN)) SN['SQ ' + k] = 'sq_' + SN[k];
  const scN = scoreOf(li.text, sqNote(s, SN[x.slot])), scC = scoreOf(itOf(s, SN[x.slot]), sqNote(s, SN[x.slot]));
  const note = scN ? `<span class="gnote ${scN.v > (scC ? scC.v : 0) ? 'p' : 'm'}">${scC ? scC.v + ' → ' : ''}${scN.v}<small>/100</small></span>` : '';
  r = body;
  return `<div class="ch2 ${v[0]}"><b>${v[1]}</b><span>vs ${SL[x.slot] || x.slot}</span></div><div class="cn gname">${esc(nw.name)}${note}</div>${r || '<div class="cr"><span>Aucune stat ne change</span></div>'}${warn.map(w => `<div class="cw">⚠ ${esc(w)}</div>`).join('')}${skillLine(s, x, s.charLevel || 1)}${otherSlots(ev)}${adviceHtml(s, li, x, v[0])}${tierList(li.text)}`;
}
function orderGems(list) {
  const sorted = [...list].sort((a, b) => a[0] - b[0] || (a[2] === 'S') - (b[2] === 'S'));
  const newSkills = new Set(sorted.filter(g => g[2] !== 'S').map(g => g[1]));
  const out = [], placed = new Set(), wait = [];
  const ready = g => g[2] !== 'S' || !g[3] || !newSkills.has(g[3].split(' (')[0]) || placed.has(g[3].split(' (')[0]);
  for (const g of sorted) {
    if (ready(g)) { out.push(g); if (g[2] !== 'S') placed.add(g[1]); }
    else wait.push(g);
    for (let i = 0; i < wait.length; i++) if (ready(wait[i])) { out.push(wait[i]); wait.splice(i--, 1); }
  }
  return out.concat(wait);
}
function renderStuff(s, lv) {
  const { parseItem, SLOTS, TREE_ATTR, BASE, QUEST_RES, sumR } = window.ITEMS;
  const items = {}; for (const [k, t] of Object.entries(window.MAINS.worn(s.items, 1))) items[k] = parseItem(t);
  const gems = Object.values(s.gems || {}).map(parseItem);
  const tree = { S: 0, D: 0, I: 0, '?': 0 };
  TREE_ATTR.forEach(([l, a, v]) => { if (l <= lv) tree[a] += v; });
  const gear = { S: 0, D: 0, I: 0 }; Object.values(items).forEach(it => { for (const k of 'SDI') gear[k] += it.attr[k]; });
  const base = s.baseAttr || { S: BASE.S + tree.S, D: BASE.D + tree.D, I: BASE.I + tree.I };
  const tot = { S: base.S + gear.S, D: base.D + gear.D, I: base.I + gear.I };
  Object.values(items).forEach(it => { for (const k of 'SDI') tot[k] = Math.max(tot[k], it.req[k] || 0); });
  const need = { S: 0, D: 0, I: 0 };
  gems.forEach(it => { for (const k of 'SDI') need[k] = Math.max(need[k], it.req[k] || 0); });
  const here = ROUTE[norm(s.zone)] ?? -1;
  const res = { fire: 0, cold: 0, light: 0, chaos: 0 };
  Object.values(items).forEach(it => { for (const k in res) res[k] += it.res[k]; });
  ACTS.forEach(a => a.zones.forEach(z => (z.r || []).forEach((r, j) => { if (r[0] !== 'res' || !(s.done || {})[rkey(a, z, j)]) return; const m = r[1].match(/\+(\d+) % résistance (?:au |à la )?(\w+)/); if (!m) return; const t = { froid: 'cold', foudre: 'light', feu: 'fire', chaos: 'chaos' }[m[2]]; if (t) res[t] += +m[1]; })));
  const pen = resPen(s); res.fire += pen; res.cold += pen; res.light += pen;
  const fixes = [];
  const score = (id, it) => { const fn = SLOTS.find(x => x[0] === id)[2]; const core = fn(it, lv).filter(c => !c[2]); return [core.filter(c => c[1]).length, core.length]; };
  const cells = SLOTS.map(([id, label, fn]) => {
    const it = items[id];
    if (!it) return `<div class="cell empty"><div class="ch"><b>${label}</b><span class="sc">vide</span></div></div>`;
    const ch = fn(it, lv), core = ch.filter(c => !c[2]), ok = core.filter(c => c[1]).length;
    ch.forEach(c => { if (!c[1] && !c[2]) fixes.push(label + ' : ' + c[0]); });
    const cl = ok === core.length ? 'good' : ok ? 'mid' : 'bad';
    return `<div class="cell ${cl}"><div class="ch"><b>${label}</b><span class="sc">${ok}/${core.length}</span></div><div class="chips">${ch.map(c => `<i class="${c[1] ? 'y' : c[2] ? 'o' : 'n'}">${c[1] ? '✓' : c[2] ? '+' : '✗'} ${esc(c[0])}</i>`).join('')}</div></div>`;
  });
  const ATT = [['S', 'Force', '#ff6b6b'], ['D', 'Dextérité', '#6ee7a8'], ['I', 'Intelligence', '#59a8ff']];
  const RS = [['fire', 'Feu', '#ff7a45'], ['cold', 'Froid', '#7fe3ff'], ['light', 'Foudre', '#ffd24a'], ['chaos', 'Chaos', '#c084fc']];
  let L = '';
  const li = s.lastItem;
  $('cmp').hidden = true;
  if (li && li.compare && Date.now() - li.at < 600000) $H('cmp').html = compareCard(s, lv, items, li, res, base), $('cmp').hidden = false;
  if (li && li.craft && window.CRAFTUI) L += window.CRAFTUI.live(s, true);
  if (li && li.compare && Date.now() - li.at < 600000) { const nw = parseItem(li.text); L += `<div class="pinbar">Nouvel objet copié : <b>${esc(nw.name)}</b> · <kbd>1</kbd> pour remplacer${nw.cls === 'Rings' ? ' · <kbd>4</kbd> anneau 2' : canOff(s, nw.cls) ? ' · <kbd>4</kbd> main secondaire' : ''}${s.wset === 2 && window.MAINS.hand(CLS2SLOT[nw.cls]) ? ' · set 2' : ''}</div>`; }
  else if (li && li.pinned && Date.now() - li.at < 8000) L += `<div class="pinbar">✓ ${li.same ? 'Déjà épinglé' : 'Épinglé'} : <b>${esc(parseItem(li.text).name)}</b>${window.MAINS.hand(li.slot) ? ` · ${window.MAINS.b0(li.slot) === 'arme' ? 'main principale' : 'main secondaire'}${window.MAINS.setOf(li.slot) === 2 ? ', set 2' : ''}` : ''}</div>`;
  L += `<div class="doll">${cells.join('')}</div>`;
  L += '<div class="stats"><div class="col"><h3>Résistances' + (pen ? ` <small class="pen">pénalité ${pen} %</small>` : '') + '</h3>' + RS.map(([k, n, c]) => `<div class="rb"><span>${n}</span><div class="bar2"><i style="width:${Math.min(100, Math.max(0, res[k]) / 75 * 100)}%;background:${c}"></i></div><b style="color:${res[k] >= 75 ? c : '#eaf8fc'}">${res[k]}%</b></div>`).join('') + '</div>';
  L += '<div class="col"><h3>Attributs</h3>' + ATT.map(([k, n, c]) => { const bad = need[k] > tot[k]; return `<div class="ab"><span style="color:${c}">${n}</span><b class="${bad ? 'ko' : ''}">${tot[k]}</b><small>${need[k] ? (bad ? '✗ gemmes ' : '✓ gemmes ') + need[k] : ''}</small></div>`; }).join('') + (tree['?'] && !s.baseAttr ? `<small class="hint">+${tree['?']} au choix (arbre)</small>` : '') + '</div></div>';
  L += searchBox();
  if (fixes.length) L += `<div class="fix"><b>À améliorer</b> ${fixes.slice(0, 6).map(f => `<i>${esc(f)}</i>`).join('')}</div>`;
  $H('p-stuff').html = L;
  $H('pinned').html = SLOTS.filter(([id]) => items[id]).map(([id, label]) => `<div class="row"><span class="hint">${label} : ${esc(items[id].name)}</span><button data-u="${id}">✕</button></div>`).join('') + (gems.length ? `<div class="row"><span class="hint">${gems.length} gemme(s) épinglée(s)</span><button id="cg">Effacer</button></div>` : '');
  $('pinned').querySelectorAll('[data-u]').forEach(b => b.onclick = () => window.ov.unpin(b.dataset.u));
  if ($('cg')) $('cg').onclick = () => window.ov.clearGems();
}
// Comparaison façon Diablo : objet copié vs objet épinglé (= équipé) au même emplacement
const SLOTN = { arme: 'arme', carquois: 'carquois', casque: 'casque', torse: 'torse', gants: 'gants', bottes: 'bottes', amulette: 'amulette', ceinture: 'ceinture', anneau1: 'anneau 1', anneau2: 'anneau 2' };
const SLOTC = { 'Bows': ['arme'], 'Crossbows': ['arme'], 'Quivers': ['carquois'], 'Helmets': ['casque'], 'Body Armours': ['torse'], 'Gloves': ['gants'], 'Boots': ['bottes'], 'Rings': ['anneau1', 'anneau2'], 'Amulets': ['amulette'], 'Belts': ['ceinture'] };
function compareCard(s, lv, items, li, resAll, base) {
  const { parseItem, totals } = window.ITEMS;
  const nw = parseItem(li.text), slots = SLOTC[nw.cls] || [];
  if (isUnid(li.text)) return `<div class="ch2 eq"><b>Identifie-le d'abord</b></div><div class="cn gname">${esc(nw.name)}</div>`;
  if (li.pob && li.pob.length) return pobCard(s, li, nw);
  const gearRes = { fire: 0, cold: 0, light: 0, chaos: 0 }; Object.values(items).forEach(it => { for (const k in gearRes) gearRes[k] += it.res[k]; });
  const qRes = {}; for (const k in gearRes) qRes[k] = resAll[k] - gearRes[k];
  const cur = totals(items, lv, qRes);
  const cap = v => Math.min(75, v);
  const eval1 = slot => {
    const next = { ...items, [slot]: nw }, t = totals(next, lv, qRes);
    const d = { dps: cur.dps ? (t.dps / cur.dps - 1) * 100 : 0, life: t.life - cur.life, es: t.es - cur.es, ev: t.ev - cur.ev, ms: t.ms - cur.ms, res: {}, attr: {} };
    let score = d.dps + d.life / 10 + d.es / 15 + d.ev / 150 + (slot === 'bottes' ? d.ms * 1.5 : 0), warn = [];
    for (const k in t.res) { d.res[k] = t.res[k] - cur.res[k]; const g = cap(t.res[k]) - cap(cur.res[k]); score += g / 2; }
    for (const k of 'SDI') { d.attr[k] = t.attr[k] - cur.attr[k]; const have = base[k] + t.attr[k]; if ((nw.req[k] || 0) > have) warn.push(`il manque ${nw.req[k] - have} ${{ S: 'Force', D: 'Dex', I: 'Int' }[k]}`); }
    if (nw.req.lvl > lv) warn.push(`niveau ${nw.req.lvl} requis`);
    return { slot, t, d, score, warn: [...new Set(warn)] };
  };
  const opts = slots.map(eval1); if (!opts.length) return '';
  const best = opts.sort((a, b) => b.score - a.score)[0], { d, t } = best;
  const had = items[best.slot];
  const v = !had ? ['new', '＋ Emplacement vide'] : best.score > 1.5 ? ['up', '▲ MIEUX'] : best.score < -1.5 ? ['down', '▼ MOINS BIEN'] : ['eq', '≈ ÉQUIVALENT'];
  const sg = (x, u = '', dec = 0) => (x > 0 ? '+' : '') + x.toFixed(dec) + u;
  const row = (lbl, x, u, extra, dec) => Math.abs(x) < (dec ? 0.5 : 1) ? '' : `<div class="cr ${x > 0 ? 'p' : 'm'}"><span>${lbl}</span><b>${sg(x, u, dec || 0)}</b>${extra ? `<small>${extra}</small>` : ''}</div>`;
  const RN = { fire: 'Rés. feu', cold: 'Rés. froid', light: 'Rés. foudre', chaos: 'Rés. chaos' };
  let rows = '';
  if (best.slot === 'arme' || cur.dps) rows += cur.dps || t.dps ? row('Dégâts (estim.)', d.dps, ' %', '', 1) : '';
  rows += row('Vie', d.life, '') + row('Bouclier (ES)', d.es, '') + row('Évasion', d.ev, '') + row('Vitesse', d.ms, ' %');
  for (const k in d.res) rows += row(RN[k], d.res[k], ' %', `→ ${t.res[k]} %${t.res[k] >= 75 ? ' (max)' : ''}`);
  for (const k of 'SDI') rows += row({ S: 'Force', D: 'Dextérité', I: 'Intelligence' }[k], d.attr[k], '');
  if (!rows) rows = '<div class="cr"><span>Aucune stat suivie ne change</span></div>';
  const noW = !items.arme ? '<small class="hint">arme manquante</small>' : '';
  const note = s.pobOn ? '<small class="hint">PoB…</small>' : '<small class="hint">estimation</small>';
  return note + `<div class="ch2 ${v[0]}"><b>${v[1]}</b><span>vs ${SLOTN[best.slot]}${had ? ' équipé' : ''}</span></div><div class="cn">${esc(nw.name)}</div>${rows}${best.warn.map(w => `<div class="cw">⚠ ${esc(w)}</div>`).join('')}${noW}`;
}
document.addEventListener('click', e => { const sg = e.target.closest('[data-stage]'); if (sg) { window.ov.setStage && window.ov.setStage(sg.dataset.stage); diagAsked = 0; return; } if (e.target.closest('[data-mswitch]')) { appJeu = !appJeu; if (S0) renderApp(S0, S0.charLevel || 1); return; } if (e.target.closest('[data-diag]')) { window.ov.diag && window.ov.diag(profNow()); return; } const df = e.target.closest('[data-dfill]'); if (df) { appSel = df.dataset.dfill; appPage = 'stuff'; if (S0) renderApp(S0, S0.charLevel || 1); setTimeout(() => { if (S0) fillFromSlot(appSel, S0); }, 300); return; } if (e.target.closest('[data-tmore]')) { window.ov.tradeMore && window.ov.tradeMore(); return; } const ho = e.target.closest('[data-open]'); if (ho) { try { window.ov.tradeOpen && window.ov.tradeOpen(JSON.parse(ho.dataset.open)); } catch (er) {} ho.textContent = '↗ ouvert'; return; } const q = e.target.closest('[data-q]'); if (q) { window.ov.copyText && window.ov.copyText(q.dataset.q); q.textContent = '✓ copié'; return; } const ms = e.target.closest('[data-ms]'); if (ms) return window.ov.mainSkill && window.ov.mainSkill(ms.dataset.ms, ms.dataset.role || 'main'); const d = e.target.closest('[data-ds]'); if (d) return window.ov.hideSkill(d.dataset.ds, true); const rs = e.target.closest('[data-rs]'); if (rs) return window.ov.hideSkill(rs.dataset.rs, false); if (e.target.closest('[data-offs]')) { offOpen = !offOpen; if (S0) renderApp(S0, S0.charLevel || 1); return; } const g = e.target.closest('[data-g]'); if (g) return window.ov.toggleDone(g.dataset.g, g.dataset.gv === '1' ? Date.now() : 0); const el = e.target.closest('[data-k]'); if (el && window.ov.toggleDone) { const k = el.dataset.k; if (/^\d\|/.test(k)) window.ov.toggleDone(k, isOn(S0.done || {}, k) ? 0 : Date.now()); else window.ov.toggleDone(k); } });

// ---- fiche instantanée (fenêtre bulle à côté de la souris, touche Alt en jeu) ----
const PEEK = /peek=1/.test(location.search);
if (PEEK) document.body.classList.add('peek');
let peekLast = '';
const SLOTN3 = { arme: 'arme', carquois: 'carquois', casque: 'casque', torse: 'torse', gants: 'gants', bottes: 'bottes', amulette: 'amulette', anneau1: 'anneau', anneau2: 'anneau 2', ceinture: 'ceinture' };
const CLS2SLOT = { 'Bows': 'arme', 'Crossbows': 'arme', 'Quivers': 'carquois', 'Helmets': 'casque', 'Body Armours': 'torse', 'Gloves': 'gants', 'Boots': 'bottes', 'Rings': 'anneau1', 'Amulets': 'amulette', 'Belts': 'ceinture' };
for (const c of ['Wands','Sceptres','Staves','Quarterstaves','Spears','Flails','Talismans','Daggers','Claws','One Hand Maces','Two Hand Maces','One Hand Swords','Two Hand Swords','One Hand Axes','Two Hand Axes']) { SLOTC[c] = ['arme']; CLS2SLOT[c] = 'arme'; }
for (const c of ['Foci','Shields','Bucklers']) { SLOTC[c] = ['carquois']; CLS2SLOT[c] = 'carquois'; }
// nom français de l'arme portée, pour les phrases
const WN = { Bows: ['arc', 'ton'], Crossbows: ['arbalète', 'ton'], Wands: ['baguette', 'ta'], Sceptres: ['sceptre', 'ton'], Staves: ['bâton', 'ton'], Quarterstaves: ['bâton', 'ton'], Spears: ['lance', 'ta'], Flails: ['fléau', 'ton'], Talismans: ['talisman', 'ton'], Daggers: ['dague', 'ta'], Claws: ['griffe', 'ta'], Foci: ['focus', 'ton'], Shields: ['bouclier', 'ton'], Bucklers: ['bouclier', 'ton'], Quivers: ['carquois', 'ton'] };
// une arme de ce type peut-elle aller dans la main secondaire ?
const canOff = (s, c) => window.MAINS.isW(c) && window.MAINS.offs('One Hand Swords', ((((s.pob || {}).base) || {}).N || {}).gb).includes(c);
// lignes de stats que l'arbre rend inutiles (noeuds.js) : on ne les montre pas dans une comparaison
const DKEY = { Life: 'life', FireResist: 'fire', ColdResist: 'cold', LightningResist: 'light', ChaosResist: 'chaos', Mana: 'mana', Spirit: 'spirit' }, deadKey = b => ([k]) => !window.NOEUDS.isDead(b && b.N, DKEY[k]);
// plusieurs pièces du même type portées (deux armes, deux sets, deux anneaux) : ce que donne l'objet face à chacune des autres
function otherSlots(ev, btn) {
  const L = ev.slice(1).filter(y => !/^SQ/.test(y.slot)); if (!L.length || /^SQ/.test(ev[0].slot)) return ''; const f = v => `${v > 0 ? '+' : ''}${v.toFixed(0)} %`;
  const nm = y => { const t = (S0.items || {})[SLOTN2[y.slot]]; return t ? `${esc(window.ITEMS.parseItem(t).name)} (${SLOTN[SLOTN2[y.slot]]})` : SLOTN[SLOTN2[y.slot]]; };
  return `<div class="oslots">${L.map(y => `<p>Face à <b>${nm(y)}</b> : ${f(y.dps)} dégâts${y.with ? ` (${esc(y.with)})` : ''}, ${f(y.ehp)} survie${btn ? ` <button class="ghost" data-pk="equip" data-arg="${SLOTN2[y.slot]}">Équiper là</button>` : ''}</p>`).join('')}</div>`;
}
function nameSlots(s, t) {
  for (const k of ['arme2', 'carquois2']) { const c = window.MAINS.clsOf((s.items || {})[k]), w = (WN[c] || (/Mace/.test(c) ? ['masse', 'ta'] : /Sword/.test(c) ? ['épée', 'ton'] : /Axe/.test(c) ? ['hache', 'ta'] : ['arme', 'ton'])); const e = k === 'carquois2' && window.MAINS.isW(c) ? ', main secondaire' : ''; SLOTN[k] = `${w[0]} du set 2${e}`; SLW[k] = `${w[1]} ${w[0]} du set 2${e}`; }
  for (const k of ['arme', 'carquois']) {
    const c = x => ((x || '').match(/^Item Class: (.+)$/m) || [])[1], n = (SLOTC[(c(t) || '').trim()] || [])[0] === k ? t : '', cls = (c((s.items || {})[k]) || c(n) || '').trim();
    const w = WN[cls] || (/Mace/.test(cls) ? ['masse', 'ta'] : /Sword/.test(cls) ? ['épée', 'ton'] : /Axe/.test(cls) ? ['hache', 'ta'] : k === 'arme' ? ['arme', 'ton'] : profNow(s).off === 'Quivers' ? ['carquois', 'ton'] : ['main secondaire', 'ta']);
    const e = k === 'carquois' && window.MAINS.isW(cls) ? ' de la main secondaire' : ''; SLOTN[k] = w[0] + e; SLW[k] = w[1] + ' ' + w[0] + e;
  }
}
const sqNote = (s, sl) => /^sq_/.test(sl || '') ? { ...s, noteCode: 'AmP' } : s;
const isUnid = t => /^Unidentified\b/m.test(t || '');
function pobDelta(li) {
  const P = li.pob; if (!P || !P.length) return null;
  const pct = (a, b) => b ? (a / b - 1) * 100 : 0;
  return P.map(x => ({ slot: x.slot, dps: dmgOf(x).dps, ehp: pct(x.new.TotalEHP || 0, x.base.TotalEHP || 0) })).sort((a, b) => (b.dps + b.ehp) - (a.dps + a.ehp))[0];
}
// ---- conseil de la bulle (règles dans conseil.js) ----
const planAt = { k: '', v: undefined };   // le plan de craft se calcule juste après l'affichage, pour ne pas retarder la bulle
function bubblePlan(s, li, slot, worn) {
  const k = [li.at, s.charLevel, s.build, (s.priceInfo || {}).at, worn || ''].join('|'); if (planAt.k === k) return planAt.v;
  planAt.k = k; planAt.v = undefined;
  setTimeout(() => { if (planAt.k !== k) return; let r = null; try { r = window.CRAFTP ? window.CRAFTP.plan(li.text, cpOpt(s, slot, worn)) : null; } catch (e) { console.error('conseil craft', e); } planAt.v = r; if (S0 && S0.lastItem && S0.lastItem.at === li.at) renderPeek(S0); }, 40);
  return undefined;
}
// niveau où le build demande cet objet par son nom (0 = jamais)
function guideLv(name) {
  if (!name || name.length < 5) return 0; const C = window.CAMPAIGN || {}, B = ((window.BUILDS || {})[window.BUILD_CUR] || {}).data || {}, n = name.toLowerCase();
  for (const L of [B.gear, C.GEAR]) for (const g of Array.isArray(L) ? L : []) if (Array.isArray(g) && String(g[1]).toLowerCase().includes(n)) return +g[0] || 1;
  return 0;
}
function gemAdvice(s, t, name, lv) {
  const GL = gemList(), GD = gemDone(s, GL), ty = (t.match(/Uncut (Skill|Spirit|Support) Gem/) || [])[1]; if (!ty) return { plan: GL.some(g => g.n === name && (g.to >= lv || gemUseful(g, lv))) };
  // mêmes choix que la carte « gemme non taillée » de l'onglet Gemmes
  const T = { Skill: 'C', Spirit: 'E', Support: 'S' }[ty], L = gemLevel(t), G = GL.filter(g => g.t === T), todo = G.filter(g => !GD[g.k] && g.from <= lv && gemUseful(g, lv)).sort((a, b) => b.from - a.from)[0], soon = G.find(g => !GD[g.k] && g.from > lv);
  if (todo) return { cut: todo.n, on: todo.on }; const up = T !== 'S' && [...new Set(G.map(g => g.n))].map(n => [n, gemLevel((s.gems || {})[n] || ''), L]).find(([, l]) => l && L > l);
  return up ? { up } : soon ? { later: [soon.n, soon.from] } : {};
}
function adviceOf(s, li, o) {
  const t = li.text, lv = s.charLevel || 1, T = li.trade, { it, rar, cls, slot, worn, same, empty } = o, unid = isUnid(t), C = { text: t, cls, rar, lv, name: it.name, unid, price: li.price, mk: T && T.kind === 'trade' && T.mk && T.mk.v != null ? T.mk.v : null, tried: !T ? '' : T.kind === 'wait' ? 'wait' : T.kind === 'trade' && !T.total ? 'none' : '', locked: /^(Corrupted|Mirrored|Sanctified)$/m.test(t), guide: rar === 'Unique' ? guideLv(it.name) : 0 };
  if (/Gem/.test(cls)) return window.CONSEIL.advise({ ...C, gem: gemAdvice(s, t, it.name, lv) });
  if (!slot) { let u = 0; if (/Jewel/.test(cls) && window.NOTE) for (const l of t.split(/\r?\n\{[^}]*(?:Prefix|Suffix)[^}]*\}\r?\n/).slice(1)) try { if (window.NOTE.weight(l.split(/\r?\n/)[0].trim(), '', s) >= 5) u++; } catch (e) {} return window.CONSEIL.advise({ ...C, useful: u }); }
  nameSlots(s, t);
  const P = profNow(s), OFFS = ['Quivers', 'Shields', 'Bucklers', 'Foci'], fit = slot === 'arme' ? !P.arme || P.arme === cls || P.off === cls : OFFS.includes(cls) ? !P.off || P.off === cls : true;
  const d = unid || same ? null : pobDelta(li), x = d && li.pob.find(y => y.slot === d.slot), on = d ? SLOTN2[d.slot] : slot, wt = same ? t : slot === 'anneau1' && !d ? worn.find(Boolean) : itOf(s, on);
  const nx = slot === 'arme' ? nextWeapon(lv) : 0, E = window.ECH, B = (window.NOTEDATA || { bases: {} }).bases, b = window.CRAFTP && window.CRAFTP.findBase ? window.CRAFTP.findBase(t) : null, sc = unid ? null : scoreOf(t);
  // valeur de la base face aux meilleures que ce niveau peut porter
  const rel = b && B[b.n] ? (B[b.n][0] == null ? 1 : B[b.n][0] / Math.max(0.01, ...Object.values(B).filter(z => z[5] === B[b.n][5] && !z[3] && !z[4] && z[1] <= Math.max(lv, B[b.n][1])).map(z => z[0] || 0))) : 0;
  const craft = fit && !unid && !C.locked && /^(Normal|Magic|Rare)$/.test(rar);
  if (/^sq_/.test(on) && d && d.dps > 1) { const need = +((/^Requires:?.*?Level (\d+)/m.exec(t) || /^Level: (\d+)/m.exec(t) || [])[1] || 0), ok = need <= lv - 1; return { k: ok ? 'porter' : 'garder', title: ok ? 'Pour ton Squire' : 'À garder', why: `${ok ? '' : `Ton Squire pourra le porter quand tu seras niveau ${need + 1}. `}+${d.dps.toFixed(0)} % de dégâts face à ${SLW[on]}.` }; }
  return window.CONSEIL.advise({ ...C, slot, fit, same, empty, d, diff: x ? E.diff(x.base, x.new) : [], fr: k => E.FR[k] || k, isRes: E.isRes, pobOn: !!s.pobOn, pobDone: !!li.pob, mine: SLW[on] || 'ta pièce', place: SLOTN3[slot], ms: wt ? E.gives(t).ms - E.gives(wt).ms : E.gives(t).ms,
    pk: craft && (same || empty || d || li.pob || !s.pobOn) ? bubblePlan(s, li, on, wt) : craft ? undefined : null, sim: li.sim, soon: nx && nx - lv <= 4 ? nx : 0, sc, scw: worn.filter(Boolean).map(w => scoreOf(w)).filter(Boolean).map(w => w.now), base: rel });
}
function peekCard(s, li) {
  const t = li.text, it = window.ITEMS.parseItem(t), rar = (t.match(/^Rarity: (\w+)/m) || [])[1] || 'Normal', cls = it.cls || '';
  const slot = CLS2SLOT[cls], worn = slot ? (slot === 'anneau1' ? [s.items.anneau1, s.items.anneau2] : window.MAINS.hand(slot) ? window.MAINS.slots(s.items, cls, s.wset, ((((s.pob || {}).base) || {}).N || {}).gb).map(k => s.items[k]) : [s.items[slot]]) : [], same = worn.includes(t) || !!window.ALLY && Object.values(window.ALLY.st(s).items).includes(t), empty = slot && worn.some(x => !x);
  const pr = li.price, fmt = v => v >= 1 ? v.toFixed(v >= 10 ? 0 : 1) : v.toFixed(2);
  let info = [], est = '';
  if (pr && pr.kind === 'ok') est = `${pr.div >= 0.5 ? `<b>${fmt(pr.div)} div</b> · ` : ''}${fmt(pr.chaos)} chaos${pr.stack > 1 ? ` (×${pr.stack} = ${fmt(pr.chaos * pr.stack)})` : ''} <small>poe.ninja</small>`;
  if (pr && pr.exch && pr.kind === 'ok') est = `<b class="mkp">${xp(s, pr.ex)}</b> <small>l'unité${pr.stack > 1 ? ` · ta pile : ${xp(s, pr.ex * pr.stack)}` : ''}${s.priceInfo && s.priceInfo.at ? ` · poe.ninja, ${xh(s.priceInfo.at)}` : ''}</small>`;
  if (slot && !isUnid(t)) { const sc = scoreOf(t), scw = worn.filter(Boolean).map(x => scoreOf(x)).filter(Boolean).map(x => x.v); if (sc) info.push(`Note <b>${sc.v}/100</b>${sc.pot ? ` = ${sc.now} maintenant + ${sc.pot} de potentiel` : ''}${scw.length && !same ? ` · la tienne ${scw.join(' / ')}/100` : ''}`); }
  const av = adviceOf(s, li, { it, rar, cls, slot, worn, same, empty });
  const canS = /^(Rare|Magic|Unique)$/.test(rar) || slot || !est || /Gem/.test(cls) && !/Uncut/.test(t), T = li.trade;
  const XC = pr && pr.exch && !(T && T.kind === 'trade'), se = XC ? (T && T.kind === 'exch' ? exchTrade(s, T) : T && T.kind === 'wait' ? '<small>recherche…</small>' : T && T.kind === 'busy' ? '<small>attends quelques secondes, puis</small> <kbd>3</kbd>' : T && T.kind === 'err' ? `<small>${mktErr(T.err, T.at) || 'site injoignable'}</small>` : T && T.kind === 'nostat' ? '<small>le site de trade ne vend pas cet objet</small>' : '<button data-pk="price" class="pxb">Comparer <kbd>3</kbd></button>') : !canS && !T ? '<small>inutile pour cet objet, l\'estimation suffit</small>' : !T ? '<button data-pk="price" class="pxb">Chercher <kbd>3</kbd></button>' : T.kind === 'wait' ? '<small>recherche…</small>' : T.kind === 'busy' ? '<small>attends quelques secondes, puis</small> <kbd>3</kbd>' : T.kind === 'err' ? `<small>${mktErr(T.err, T.at) || 'site injoignable'}</small>` : T.kind === 'unid' ? '<small>identifie l\'objet d\'abord</small>' : /^(nostat|ligne)$/.test(T.kind) ? `<small>${mktNo(T)}</small>` : !T.total ? '<small>aucune annonce semblable</small>' : !T.n ? T.rawNo ? `<small>${T.total} annonces, mais aucune des ${T.rawNo} moins chères n'a ses stats sans qualité ni sockets</small>` : `<small>${T.total} annonces, sans prix lisible</small>` : `<b class="mkp">${esc(T.mk.lbl)}</b> <small>${mktNote(T)}${T.mk.next ? `<br><i class="iso">${mktIso(T)}</i>` : ''}${mktCmp(T) ? '<br>' + mktCmp(T) : ''}${T.hadForge || T.rune ? `<br>${[T.rune ? 'sans compter qualité ni sockets' : '', T.hadForge ? (T.forge ? 'avec la même ligne de forge' : 'forge comptée dans les stats') : ''].filter(Boolean).join(', ')}` : ''}</small>`;
  const pxs = `<div class="pxs"><div><span>${pr && pr.exch ? 'Currency Exchange' : 'Prix estimé'}</span><p>${est || `<small>${rar === 'Rare' || rar === 'Magic' || rar === 'Normal' ? 'aucun pour un objet ' + { Rare: 'rare', Magic: 'magique', Normal: 'normal' }[rar] : 'inconnu de poe.ninja'}</small>`}</p></div><div><span>${XC ? 'Trade entre joueurs' : 'Prix du marché'}</span><p>${se}</p></div></div>${T && T.kind === 'exch' && T.v ? `<p class="xsay">${esc(exchSays(T))}</p>` : ''}`;
  const wikiName = rar === 'Unique' || rar === 'Currency' || /Gem|Currency|Stackable|Omen|Rune|Essence/.test(cls) || !it.base ? it.name : it.base;
  const btn = (a, l, arg) => `<button data-pk="${a}"${arg ? ` data-arg="${esc(arg)}"` : ''}>${l}</button>`;
  const btns = [slot && !same ? btn('equip', slot === 'anneau1' ? 'Équiper (anneau 1)' : s.wset === 2 && window.MAINS.hand(slot) ? 'Équiper (set 2)' : 'Équiper') : '', slot === 'anneau1' && !same ? btn('equip2', 'Anneau 2') : canOff(s, cls) && !same ? btn('equip2', 'Main secondaire') : '', slot && !same && window.ALLY && window.ALLY.can(s, t) ? btn('squire', 'Donner au Squire') : '', slot && !same ? btn('compare', 'Comparer en détail') : '', slot && /^(Normal|Magic|Rare)$/.test(rar) && !isUnid(t) && !/^Corrupted$/m.test(t) ? btn('craft', li.craft ? 'Craft suivi ✓' : 'Craft en cours <kbd>*</kbd>') : '', canS ? btn('market', li.mkt ? 'Relâche Alt : le marché s\'ouvre' : 'Ouvrir le marché <kbd>4</kbd>') : '', wikiName ? btn('url', 'Wiki', 'https://poe2db.tw/us/' + encodeURIComponent(wikiName.replace(/ /g, '_'))) : '', btn('close', '✕')].join('');
  return `<div class="pk"><header class="${RAR[rar] || ''}"><b>${esc(it.name)}</b>${it.base && it.base !== it.name ? `<span>${esc(it.base)}</span>` : ''}<small>${esc(cls)}</small></header>${window.CONSEIL.html(av)}${info.map(x => `<p>${x}</p>`).join('')}${pxs}<div class="pkb">${btns}</div></div>`;
}
function cmpPopCard(s, li) {
  const { parseItem } = window.ITEMS, items = {}; for (const [k, t] of Object.entries(s.items || {})) items[k] = parseItem(t);
  const it = parseItem(li.text), slot = CLS2SLOT[it.cls];
  const btn = (a, l, c, g) => `<button data-pk="${a}"${g ? ` data-arg="${g}"` : ''} class="${c || ''}">${l}</button>`, bs = li.pob && li.pob.length && window.MAINS.hand(slot) ? SLOTN2[bestSlot(li).slot] : '';
  const done = li.pinned ? '<div class="pkv go">✓ Équipé</div>' : '';
  return `<div class="pk pkc"><header><b>Comparaison</b><small>${esc(it.name)} · ${esc(it.base || it.cls)}</small></header>${done}${appCompare(s, items, li, s.charLevel || 1)}<div class="pkb">${li.pinned ? '' : btn('equip', slot === 'anneau1' ? 'Équiper (anneau 1)' : bs && !/^sq_/.test(bs) && li.pob.length > 1 ? `Équiper à la place de ${SLW[bs]}` : 'Équiper', 'main', /^sq_/.test(bs) ? '' : bs) + (slot === 'anneau1' ? btn('equip2', 'Anneau 2') : canOff(s, it.cls) && bs !== 'carquois' ? btn('equip2', 'Main secondaire') : '') + (window.ALLY && window.ALLY.can(s, li.text) ? btn('squire', 'Donner au Squire') : '')}${btn('close', 'Fermer')}</div></div>`;
}
let peekK = '', peekSent = '';
const peekMeasure = () => { const root = document.getElementById('peekRoot'); if (!root || !peekK || !root.firstChild) return; const h = root.scrollHeight, m = h + '|' + peekK; if (m === peekSent) return; peekSent = m; window.ov.peekSize && window.ov.peekSize(h, peekK); };
function renderPeek(s) {
  S0 = s; let root = document.getElementById('peekRoot');
  if (!root) {
    root = document.createElement('div'); root.id = 'peekRoot'; document.body.appendChild(root); root.addEventListener('mouseover', () => window.ov.peekHover(true)); root.addEventListener('mouseleave', () => window.ov.peekHover(false));
    // glisser par le titre
    let on = false; const end = () => { if (on) { on = false; document.body.classList.remove('drag'); window.ov.peekDrag(false); } };
    root.addEventListener('pointerdown', e => { if (e.button || !e.target.closest('header') || e.target.closest('button')) return; e.preventDefault(); on = true; try { root.setPointerCapture(e.pointerId); } catch (x) {} document.body.classList.add('drag'); window.ov.peekDrag(true); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, end);
  }
  const li = s.lastItem, cmp = !!(li && li.cmpPop && li.compare), card = cmp ? cmpPopCard(s, li) : li && li.peek ? peekCard(s, li) : '';
  const h = card.replace('</header>', () => `<div class="pkm">${(cmp ? s.cmpMoved : s.peekFix) ? `<button data-pk="auto" title="${cmp ? 'Revenir à la place d\'origine' : 'Revenir à côté de la souris'}">Place auto</button>` : ''}<i title="Glisse le titre pour déplacer la bulle">⠿</i></div></header>`);
  peekK = li ? li.at + (cmp ? 'c' : '') : ''; root.style.width = cmp ? '620px' : '380px';
  if (h !== peekLast) { root.innerHTML = h; root.scrollTop = 0; peekLast = h; if (root.firstElementChild && window.ResizeObserver) { peekRO && peekRO.disconnect(); peekRO = new ResizeObserver(peekMeasure); peekRO.observe(root.firstElementChild); } }
  setTimeout(peekMeasure, 0);   // après l'habillage des icônes
}
let peekRO = null;
document.addEventListener('click', e => { const b = e.target.closest('[data-pk]'); if (!b) return; e.stopPropagation(); window.ov.peekAct(b.dataset.pk, b.dataset.arg); }, true);
window.FILTUI && !PEEK && window.FILTUI.onChange(() => { if (S0 && S0.keys) render(S0); });
window.BUILDUI && window.BUILDUI.onNew(() => { window.__bId = null; if (!S0 || !S0.keys) return; applyBuild(S0.build, S0.charLevel); if (!PEEK) render(S0); });
// autre arme (build, palier ou perso changé) : les filtres du marché dans l'appli suivent aussi
let weapSeen = '';
window.ov.onState(st => { window.OV_N = ((st.pob || {}).base || {}).N || null; window.OV_STAGE = st.stage || 'camp'; applyBuild(st.build, st.charLevel); if (!PEEK && window.BUILDUI) window.BUILDUI.state(st); if (PEEK) return renderPeek(st); render(st);
  const P = window.OV_PROF || {}, k = [st.charName, st.build, P.arme, P.off, P.kind, P.el].join('|'); if (weapSeen && k !== weapSeen && META && TV['type_filters.category']) fillFromSlot(appSel, st); weapSeen = k; });
setInterval(() => { if (!S0 || !S0.keys || PEEK) return; if (document.hidden) pobSync(S0, S0.charLevel || 1); else render(S0); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !PEEK && S0 && S0.keys) render(S0); });
// touche 7 : coche la prochaine récompense non faite de la zone actuelle
let cmpJump = 0;
function goCompare() {
  if (S0 && S0.appMode) { appPage = 'stuff'; appJeu = false; eqView = 'mine'; appCache.main = null; appCache.nav = null; renderApp(S0, S0.charLevel || 1); }
  const el = S0 && S0.appMode ? document.querySelector('.cmpcol') : $('cmp');
  if (el && !el.hidden) { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); return true; }
  return false;
}
window.ov.onShowTab && window.ov.onShowTab(t => {
  if (t === 'stuff') { showTab('stuff'); cmpJump = Date.now(); if (goCompare()) cmpJump = 0; return; }
  if (t === '#retour') return showTab(tab);   // retour dans le jeu : la fenêtre reprend la taille de l'onglet ouvert
  if (t === '#craft') {   // là où se trouve « Craft en cours » : page Craft de l'appli, onglet Stuff du jeu
    if (!S0 || !S0.appMode) { showTab('stuff'); setTimeout(() => { const el = document.querySelector('#p-stuff .clive'); if (el) el.scrollIntoView({ block: 'start' }); }, 120); return; }
    appPage = 'craft'; appJeu = false; appCache.main = null; appCache.nav = null; renderApp(S0, S0.charLevel || 1); setTimeout(() => { const el = document.querySelector('#appMain .clivebox'); if (el) el.scrollIntoView({ block: 'start' }); }, 150); return; }
  if (t === '#build') { const b = document.querySelector('#appNav [data-bf=show]'); if (b) b.click(); return; }
  if (t !== '#markzone') return showTab(t);
  const s = S0, here = norm(s.zone);
  const gr = tab !== 'gemmes' && glanceRows(s, ZONES[here]); if (gr) { const n = gr.find(x => x.now), g = n && n.k ? n : gr.find(x => !x.ok && x.k); if (g) window.ov.toggleDone(g.k, Date.now()); return; }
  if (tab === 'gemmes') { const lv = s.charLevel || 1, GL = gemList(), GD = gemDone(s, GL), g = nextGem(GL, GD, lv); if (g) window.ov.toggleDone(g.k, Date.now()); return; }
  for (const a of ACTS) for (const z of a.zones) if (norm(z.z) === here) { const j = (z.r || []).findIndex((r, j) => !(s.done || {})[rkey(a, z, j)]); if (j >= 0) return window.ov.toggleDone(rkey(a, z, j)); }
});
window.ov.onTab(() => { if (tab === 'set') return; showTab(ORDER[(ORDER.indexOf(tab) + 1) % ORDER.length]); });
document.querySelectorAll('.tabs b').forEach(b => b.onclick = () => showTab(b.dataset.t));
$('saveLeague').onclick = () => window.ov.setLeague && window.ov.setLeague($('league').value);
$('saveLog').onclick = () => window.ov.setLog($('logPath').value);
function applyAlpha(a) {
  const bg = a && a.bg != null ? +a.bg : 0.95, tx = a && a.tx != null ? +a.tx : 1;
  const r = document.documentElement.style;
  r.setProperty('--bgA', bg); r.setProperty('--txA', tx); r.setProperty('--cardA', Math.min(1, (bg * 0.9 + 0.05) / tx).toFixed(3));
}
let alphaSet = false;
function applyZoom(z) { z = +z || 1; document.documentElement.style.setProperty('--z', z); if (document.activeElement !== $('opZ')) $('opZ').value = z; $('vZ').textContent = Math.round(z * 100) + ' %'; $('vBg').textContent = Math.round($('opBg').value * 100) + ' %'; $('vTx').textContent = Math.round($('opTx').value * 100) + ' %'; }
$('opZ').oninput = () => { applyZoom($('opZ').value); window.ov.setZoom && window.ov.setZoom(+$('opZ').value); };
document.querySelectorAll('[data-pkset]').forEach(b => b.onclick = () => window.ov.peekSet && window.ov.peekSet(b.dataset.pkset));
$('setBtn').onclick = () => window.ov.moveOn && window.ov.moveOn();
document.querySelectorAll('[data-place]').forEach(b => b.onclick = () => window.ov.place && window.ov.place(b.dataset.place));
document.addEventListener('click', e => { if (e.target.closest('[data-moveon]')) window.ov.moveOn && window.ov.moveOn(); });
const sendAlpha = () => { const a = { bg: +$('opBg').value, tx: +$('opTx').value }; applyAlpha(a); applyZoom(S0.zoom); window.ov.setAlpha && window.ov.setAlpha(a); };
$('opBg').oninput = sendAlpha; $('opTx').oninput = sendAlpha;
$('done').onclick = () => window.ov.moveOff();
$('saveBase').onclick = () => { const v = ['bS', 'bD', 'bI'].map(i => parseInt($(i).value, 10)); window.ov.setBase(v.every(x => x >= 0) ? { S: v[0], D: v[1], I: v[2] } : null); };
document.addEventListener('click', e => { if (e.target.closest('#quit,#wClose,[data-quit]')) window.ov.quit(); else if (e.target.closest('#wMin')) window.ov.hide(); else if (e.target.closest('#wMax') && window.ov.appMax) window.ov.appMax(); });   // appWin
$('hideBtn').onclick = () => window.ov.hide && window.ov.hide();
$('appBtn').onclick = () => window.ov.appMode && window.ov.appMode(true);

// =================== MODE APPLI (fenêtre libre) ===================
let appPage = 'dash', appSel = 'arme', gemBand = -1, eqTab = 'fiche', eqView = 'mine', iconAsked = {};
// budget des recherches au marché : gardé d'une fois sur l'autre ; 10 exalts au premier lancement
let budget = { n: 10, c: 'Exalted Orb' }, budCur = ''; try { const o = localStorage.getItem('budgetMarche'); if (o) { const x = JSON.parse(o); budget = x.b; budCur = x.c || ''; } else budget.n = +localStorage.getItem('budget') || 10; } catch (e) {}
const budBar = () => window.BUD ? `<div class="mkbud">${window.BUD.field('marche', budget, { c: budCur, label: 'Budget max par objet' })}<small>${budget ? 'Respecté dans toutes les recherches au marché.' : 'Sans budget, les plus chères sortent en premier.'}</small></div>` : '';
const onBud = e => { const r = window.BUD && window.BUD.read(e); if (!r || r.id !== 'marche') return; budget = r.b; budCur = r.c; try { localStorage.setItem('budgetMarche', JSON.stringify({ b: budget, c: budCur })); } catch (x) {} document.querySelectorAll('.mkbud').forEach(x => { x.outerHTML = budBar(); }); appCache.main = null; if (S0) renderApp(S0, S0.charLevel || 1); };
document.addEventListener('change', onBud); document.addEventListener('click', onBud);
const APP_PAGES = [['dash', 'Tableau de bord'], ['stuff', 'Équipement'], ['gems', 'Gemmes'], ['tree', 'Ascendance'], ['craft', 'Craft'], ['filt', 'Filtre'], ['camp', 'Campagne']];
const nf = v => v == null ? '—' : Math.abs(v) >= 100 ? Math.round(v).toLocaleString('fr-FR') : (+v).toFixed(1).replace('.0', '');
const RAR = { Normal: 'normal', Magic: 'magic', Rare: 'rare', Unique: 'unique' };
// fiche d'objet façon jeu : en-tête à la couleur de la rareté, propriétés, puis stats avec leur tier
function itemTooltip(text, title) {
  if (!text) return '';
  const L = String(text).split(/\r?\n/).map(l => l.trim());
  const rar = (text.match(/^Rarity: (\w+)/m) || [])[1] || 'Normal';
  const head = L.filter(l => l && !/^(Item Class|Rarity):/.test(l)); const sep = head.findIndex(l => /^-{4,}/.test(l));
  const names = head.slice(0, sep > 0 ? Math.min(sep, 2) : 2);
  const blocks = []; let cur = [];
  L.slice(L.findIndex(l => /^-{4,}/.test(l)) + 1).forEach(l => { if (/^-{4,}/.test(l)) { if (cur.length) blocks.push(cur); cur = []; } else if (l) cur.push(l); });
  if (cur.length) blocks.push(cur);
  const T = modTiers(text), tierOf = {}; T.forEach(x => tierOf[x.line] = x);
  const clean = l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((augmented|implicit|rune|crafted)\)\s*$/i, '').trim();
  const body = blocks.map(bl => {
    const isMods = bl.some(l => /^\{/.test(l));
    const rows = bl.filter(l => !/^\{/.test(l)).map(l => { const c = clean(l); const t = tierOf[c];
      if (isMods || t) return `<div class="tm">${t && t.t ? `<i class="t${Math.min(t.t, 6)}">T${t.t}</i>` : ''}${esc(c)}</div>`;
      const m = c.match(/^([^:]+): (.+)$/); return m ? `<div class="tp"><span>${esc(m[1])} :</span> <b>${esc(m[2])}</b></div>` : `<div class="tp">${esc(c)}</div>`; });
    return rows.length ? `<div class="tb ${isMods ? 'mods' : ''}">${rows.join('')}</div>` : '';
  }).join('');
  return `<div class="tip2 ${RAR[rar] || 'normal'}">${title ? `<div class="tt">${esc(title)}</div>` : ''}<div class="th">${names.map(n => `<div>${esc(n)}</div>`).join('')}</div>${body}</div>`;
}
function pobSummary(s, compact) {
  const b = s.pob && s.pob.base; if (!b) return s.viewing ? '<p class="empty-note">Dégâts et vie : calculés quand tu joueras ce perso.</p>' : '<p class="wait">PoB…</p>';
  const res = [['Feu', b.FireResist, 'fire'], ['Froid', b.ColdResist, 'cold'], ['Foudre', b.LightningResist, 'light'], ['Chaos', b.ChaosResist, 'chaos']], im = c => window.NOEUDS.why(b.N, c);
  return `<div class="vit${compact ? ' c' : ''}"><div class="dps"><b>${nf(b.CombinedDPS)}</b><span>dégâts par seconde${s.pob.main ? ` avec ${esc(s.pob.main)}${(s.pob.sk || []).some(k => k.est && k.n === s.pob.main) ? ' (supposé)' : ''}` : ''}</span></div>
    <div class="pools"><div class="life"><b>${nf(b.Life)}</b><span>vie</span></div><div class="es"><b>${nf(b.EnergyShield)}</b><span>bouclier</span></div><div class="ev"><b>${nf(b.Evasion)}</b><span>évasion</span></div><div class="ehp"><b>${nf(b.TotalEHP)}</b><span>survie</span></div></div>
    <div class="resl">${res.map(([l, v, c]) => `<div class="r ${c}"${im(c) ? ` title="Immunisé grâce à ${esc(im(c))} : cette résistance ne sert plus"` : ''}><span>${l}</span><div><i style="width:${im(c) ? 100 : Math.max(0, Math.min(100, (v || 0) / 75 * 100))}%"></i></div><b class="${im(c) || (v || 0) >= 75 ? 'cap' : (v || 0) < 0 ? 'neg' : ''}">${im(c) ? 'immunisé' : nf(v) + ' %'}</b></div>`).join('')}</div>
    <div class="attrs"><span class="s">${nf(b.Str)}<small>Force</small></span><span class="d">${nf(b.Dex)}<small>Dextérité</small></span><span class="i">${nf(b.Int)}<small>Intelligence</small></span><span class="sp">${nf(b.Spirit)}<small>Spirit</small></span></div></div>`;
}
// Équipement : la poupée de l'inventaire du jeu
const DOLL = [['arme', 'Arme', '1/3', '1/5'], ['casque', 'Casque', '4/6', '1/3'], ['carquois', 'Carquois ou bouclier', '7/9', '1/5'], ['amulette', 'Amulette', '6/7', '3/4'], ['torse', 'Torse', '4/6', '3/6'], ['anneau1', 'Anneau', '3/4', '4/5'], ['anneau2', 'Anneau', '6/7', '4/5'], ['gants', 'Gants', '1/3', '5/7'], ['ceinture', 'Ceinture', '4/6', '6/7'], ['bottes', 'Bottes', '7/9', '5/7']];
// ---- comparaison (mode appli) : porté vs nouveau, note /100, barres de différence ----
const SLOTN2 = { 'Weapon 1': 'arme', 'Weapon 2': 'carquois', 'Weapon 1 Swap': 'arme2', 'Weapon 2 Swap': 'carquois2', 'Helmet': 'casque', 'Body Armour': 'torse', 'Gloves': 'gants', 'Boots': 'bottes', 'Amulet': 'amulette', 'Ring 1': 'anneau1', 'Ring 2': 'anneau2', 'Belt': 'ceinture' };
for (const k of ['Weapon 1', 'Weapon 2', 'Helmet', 'Body Armour', 'Gloves', 'Boots']) SLOTN2['SQ ' + k] = 'sq_' + SLOTN2[k];
// dégâts par seconde affichés sur l'arme (physiques + élémentaires)
function weaponDps(t) {
  const a = +((/^Attacks per Second: ([\d.]+)/m.exec(t || '') || [])[1] || 0); let d = 0;
  for (const m of String(t || '').matchAll(/^(?:Physical|Fire|Cold|Lightning|Elemental|Chaos) Damage: (.+)$/gm)) for (const q of m[1].matchAll(/(\d+)-(\d+)/g)) d += (+q[1] + +q[2]) / 2;
  return d * a;
}
// note /100 : qualité des lignes de l'objet (note.js), la même quel que soit ton niveau
function scoreOf(t, s) { s = s || S0; try { return window.NOTE && t ? window.NOTE.rate(t, { lv: (s && s.charLevel) || 1, s }) : null; } catch (e) { console.error('note', e); return null; } }
const mixTxt = x => x.dps > x.ehp ? 'Plus de dégâts, moins solide' : 'Plus solide, moins de dégâts';
function ring(sc) { const v = sc ? sc.v : null; const c = v == null ? '#3a3a40' : { g: '#3fd68c', m: '#e7c27d', b: '#ff6767' }[sc.col]; return `<div class="ring" style="--v:${v || 0};--n:${sc ? sc.now : 0};--c:${c}"${sc && sc.pot ? ` title="${sc.now} maintenant + ${sc.pot} de potentiel"` : ''}><b>${v == null ? '—' : v}</b><small>/100</small></div>`; }
// ---- lignes perdues / gagnées et conseil ----
const SLW = { arme: 'ton arme', carquois: 'ton carquois', casque: 'ton casque', torse: 'ton torse', gants: 'tes gants', bottes: 'tes bottes', amulette: 'ton amulette', anneau1: 'ton anneau', anneau2: 'ton anneau', ceinture: 'ta ceinture', sq_arme: 'l\'arme du Squire', sq_carquois: 'la main secondaire du Squire', sq_casque: 'le casque du Squire', sq_torse: 'le torse du Squire', sq_gants: 'les gants du Squire', sq_bottes: 'les bottes du Squire' };
// déjà visibles ailleurs dans la fenêtre : stats du perso, ou dégâts de l'arme
const SHOWN = /maximum (Life|Mana|Energy Shield)|Resistances?$|to (Strength|Dexterity|Intelligence|all Attributes|Spirit|Armour|Evasion Rating|Accuracy Rating)|increased (Armour|Evasion Rating|Energy Shield|Physical Damage)|^Adds .* Damage$/i;
const WSTAT = /increased Attack Speed|Critical Hit Chance/i; // sur une arme : déjà dans la ligne « vitesse / critique »
const LFR = [[/^([\d.]+)% increased Attack Speed/i, '$1 % de vitesse d\'attaque', 1], [/^([\d.]+)% increased Critical Hit Chance.*/i, '$1 % de chance de critique', 1], [/^([\d.]+)% increased Critical Damage Bonus.*/i, '$1 % de dégâts critiques', 1], [/^Projectile Attacks have ([\d.]+)% chance to Chain.*/i, '$1 % de chance de rebond (Chain)', 1], [/^Grants ([\d.]+) Life per Enemy Hit/i, '$1 vie par ennemi touché', 1], [/^Gain ([\d.]+) Life per enemy killed/i, '$1 vie par ennemi tué', 1], [/^\+?([\d.]+) to Level of all (.+?) Skills/i, '+$1 niveau aux sorts $2', 0], [/^([\d.]+)% increased Movement Speed/i, '$1 % de vitesse de déplacement', 1], [/^([\d.]+)% increased Rarity of Items found/i, '$1 % de rareté', 1], [/^([\d.]+) Life Regeneration per second/i, '$1 vie par seconde', 1]];
function modLines(t) {
  const M = {}, wp = /^Attacks per Second/m.test(t || ''); for (const x of modTiers(t || '')) { if (/\(rune\)$/.test(x.line)) continue; const l = x.line.replace(/\s*\((implicit|rune|crafted|desecrated|fractured)\)$/i, ''); if (SHOWN.test(l) || (wp && WSTAT.test(l))) continue; const k = l.replace(/[\d.]+/g, '#'); M[k] = M[k] || { l, v: 0 }; M[k].v += +((l.match(/[\d.]+/) || [0])[0]); }
  return M;
}
function lineDiff(nw, cur) {
  const A = modLines(nw), B = modLines(cur), out = [];
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[k], b = B[k], d = (a ? a.v : 0) - (b ? b.v : 0); if (a && b && Math.abs(d) < 0.01) continue; const src = (a && b) ? (a || b).l.replace(/[\d.]+/, +Math.abs(d).toFixed(1)) : (a || b).l, f = LFR.find(x => x[0].test(src)); out.push({ up: a && b ? d > 0 : !!a, t: f ? src.replace(f[0], f[1]).replace('sorts Projectile', 'sorts de projectile') : src, raw: src }); }
  return out.sort((a, b) => b.up - a.up);
}
// arme : dégâts, vitesse, critique et précision, avant et après
function weaponChips(nw, cur) {
  const g = (t, re) => +((re.exec(t || '') || [])[1] || 0), f = (v, d) => v.toFixed(d).replace('.', ','), C = [];
  nw = window.BRUT.raw(nw); cur = window.BRUT.raw(cur); const A = weaponDps(nw), B = weaponDps(cur); if (!A || !B) return '';
  const add = (a, b, d, u) => { if (Math.abs(a - b) >= 0.005) C.push(`<span class="${a > b ? 'p' : 'm'}">${f(b, d)} → ${f(a, d)} ${u}</span>`); };
  add(A, B, 0, 'dégâts/s de l\'arme seule'); add(g(nw, /^Attacks per Second: ([\d.]+)/m), g(cur, /^Attacks per Second: ([\d.]+)/m), 2, 'attaques/s'); add(g(nw, /^Critical Hit Chance: ([\d.]+)/m), g(cur, /^Critical Hit Chance: ([\d.]+)/m), 2, '% critique');
  const ac = t => modTiers(t || '').reduce((a, x) => a + +((/^\+([\d.]+) to Accuracy Rating/.exec(x.line) || [])[1] || 0), 0), d = ac(nw) - ac(cur); if (d) C.push(`<span class="${d > 0 ? 'p' : 'm'}">${d > 0 ? '+' : ''}${d} précision</span>`);
  return C.join('');
}
// forge (comptée) et nombre de sockets (jamais comptées : on compare les objets eux-mêmes)
const FRL = [[/increased Physical Damage$/, 'dégâts physiques'], [/increased Attack Speed$/, 'vitesse d\'attaque'], [/increased Critical Hit Chance$/, 'chance de critique'], [/increased Spell Damage$/, 'dégâts des sorts'], [/to maximum Life$/, 'vie'], [/to maximum Mana$/, 'mana'], [/to Fire Resistance$/, 'rés. feu'], [/to Cold Resistance$/, 'rés. froid'], [/to Lightning Resistance$/, 'rés. foudre'], [/to Chaos Resistance$/, 'rés. chaos'], [/to Dexterity$/, 'Dextérité'], [/to Strength$/, 'Force'], [/to Intelligence$/, 'Intelligence']];
const frl = l => { const f = FRL.find(x => x[0].test(l)); return f ? l.replace(f[0], f[1]).replace('% ', ' % ') : l; };
function extrasHtml(s, x, slot) {
  const E = x.ex; if (!E || !E.nw) return '';
  const dd = (e, k) => e.dps && e[k] && e[k].dps && e.dps.all - e[k].dps.all >= 0.5 ? ` <em>(+${Math.round(e.dps.all - e[k].dps.all)} dégâts/s)</em>` : '', L = [], n = e => e ? Math.max(e.sockets, e.runes.length ? 1 : 0) : 0, a = n(E.nw), b = E.worn ? n(E.cur) : 0, t = k => k ? `${k} socket${k > 1 ? 's' : ''}` : 'aucune';
  if (E.nw.forge.length) L.push(`<b>Forge</b> ${E.nw.forge.map(l => esc(frl(l))).join(', ')}${dd(E.nw, 'noForge')}`);
  const qa = E.nw.q || 0, qb = E.worn && E.cur ? E.cur.q || 0 : 0;
  if (a || b || qa || qb) L.push(`<b>Pas compté</b> ${[a || b ? `sockets : ${t(a)} contre ${t(b)}` : '', qa || qb ? `qualité : ${qa} % contre ${qb} %` : ''].filter(Boolean).join(', ')}. <em>On compare les stats brutes des deux objets.</em>`);
  return L.length ? `<div class="exs">${L.map(y => `<span>${y}</span>`).join('')}</div>` : '';
}
// où sont les lignes libres, et ce qui peut y venir
function freeTxt(f, slot) {
  const P = Math.max(0, 3 - f.P), S = Math.max(0, 3 - f.S), w = { arme: ['dégâts', 'vitesse, critique, +niveau'], carquois: ['dégâts', 'vitesse, critique, +niveau'], gants: ['vie, dégâts', 'résistances, vitesse'], anneau1: ['vie, dégâts', 'résistances'], anneau2: ['vie, dégâts', 'résistances'], bottes: ['vitesse, vie', 'résistances'] }[window.MAINS.b0(slot)] || ['vie, défense', 'résistances'];
  return [P ? `${P} préfixe${P > 1 ? 's' : ''} (${w[0]})` : '', S ? `${S} suffixe${S > 1 ? 's' : ''} (${w[1]})` : ''].filter(Boolean).join(' et ');
}
// prochaine arme prévue par la feuille de route du build
function nextWeapon(lv) { const T = (window.TIPS || {})[window.BUILD_CUR] || (window.TIPS || {}).none || []; return T.filter(x => /^arme\d+$/.test(x[0]) && x[3] > lv).map(x => x[3]).sort((a, b) => a - b)[0] || 0; }
function diffHtml(nw, cur) {
  const D = lineDiff(nw, cur); if (!D.length) return '';
  const multi = D.find(x => /\b(Chain|Fork|Pierce|additional (Arrow|Projectile))/i.test(x.raw));
  return `<ul class="ldiff">${D.slice(0, 5).map(x => `<li class="${x.up ? 'p' : 'm'}"><i>${x.up ? '+' : '−'}</i>${esc(x.t.replace(/^\+/, ''))}</li>`).join('')}</ul>${multi ? `<p class="ln">Calculé sur une seule cible : contre les packs, ${multi.up ? 'le nouveau' : 'le tien'} fait un peu mieux.</p>` : ''}`;
}
let simAsked = '';
// façons de crafter (craftpaths.js) : mêmes prix, même pièce portée partout
const cpOpt = (s, slot, worn) => ({ worn, slot, soon: slot === 'arme' ? (n => n && n - (s.charLevel || 1) <= 4 ? n : 0)(nextWeapon(s.charLevel || 1)) : 0, lv: s.charLevel || 1, prices: s.craftCur, pk: (s.priceInfo || {}).at || 0 });
const potOf = (s, text, worn, slot, n) => { const C = window.CRAFTP, R = C && C.plan(text, cpOpt(s, slot, worn)); return R ? C.potential(text, cpOpt(s, slot, worn), n) : window.CRAFTUI.potential(text, worn, n); };
const pathsHtml = (s, text, slot, worn, mode) => { const C = window.CRAFTP; return C && text && !/^Rarity: (Unique|Gem|Currency)/m.test(text) ? C.html(C.plan(text, cpOpt(s, slot, worn)), mode) : ''; };
// la fenêtre principale prépare les versions complétées, le moteur les calcule
function askSim(s) {
  const li = s.lastItem; if (PEEK || !li || !li.compare || !li.pob || !li.pob.length || li.sim || li.pinned || !window.CRAFTUI || !window.ov.craftSim) return;
  const x = bestSlot(li), slot = SLOTN2[x.slot], worn = itOf(s, slot), k = li.at + '|' + x.slot; if (!worn || simAsked === k) return;
  const P = potOf(s, li.text, worn, slot, 24); simAsked = k; if (P) window.ov.craftSim({ at: li.at, k, slot: x.slot, texts: P.texts });
}
function bestSlot(li) { const pct = (a, b) => b ? (a / b - 1) * 100 : 0; return li.pob.map(x => { const dps = dmgOf(x).dps, ehp = pct(x.new.TotalEHP || 0, x.base.TotalEHP || 0); return { ...x, dps, ehp, sc: dps + ehp }; }).sort((a, c) => c.sc - a.sc)[0]; }
const odds = p => p >= 0.9 ? 'presque toujours' : p >= 0.6 ? `environ ${Math.round(p * 10)} fois sur 10` : p >= 0.42 ? 'environ 1 fois sur 2' : p >= 0.28 ? 'environ 1 fois sur 3' : p >= 0.12 ? 'environ 1 fois sur 5' : 'très rarement';
function adviceHtml(s, li, x, v) {
  const slot = SLOTN2[x.slot], worn = itOf(s, slot), mine = SLW[slot] || 'ta pièce', U = window.CRAFTUI; if (!U || li.pinned) return '';
  const card = (c, t, d) => `<div class="adv2 ${c}"><small>CONSEIL</small><b>${t}</b>${d ? `<p>${d}</p>` : ''}</div>`;
  if (!worn) return /^sq_/.test(slot) ? card('go', 'Donne-le au Squire', 'Il n\'a rien à cet emplacement.') : card('go', 'Équipe-le', 'Cet emplacement est vide.');
  const f = U.freeOf(li.text), w = U.freeOf(worn), P = potOf(s, li.text, worn, slot, 0), S = li.sim, C = s.cur || {};
  const pl = n => `${n} ligne${n > 1 ? 's' : ''} libre${n > 1 ? 's' : ''}`, bn = U.baseDps(li.text), bw = U.baseDps(worn), weak = bn && bw && bn < bw * 0.9 ? Math.round((1 - bn / bw) * 100) : 0;
  const steps = P ? P.steps.map(([n, q]) => (q > 1 ? q + ' × ' : '') + n).join(', puis ') : '', cost = P && P.cost != null ? P.cost : P && P.steps.every(([n]) => C[n] != null) ? P.steps.reduce((a, [n, q]) => a + C[n] * q, 0) : null;
  // arme bientôt remplacée d'après la feuille de route : pas de grosses orbes dessus
  const nx = slot === 'arme' ? nextWeapon(s.charLevel || 1) : 0, soon = nx && nx - (s.charLevel || 1) <= 4 ? nx : 0;
  const keep = soon ? `Ton guide change d'arme au niveau ${soon} : garde tes Exalted Orb pour celle-là.` : '';
  const how = `${steps}${cost != null ? ` (≈ ${nf(cost)} ex)` : ''}`, free = P ? freeTxt(f, slot) : '';
  const est = !P ? '' : !S ? (s.pobOn ? '<div class="pot wait">Calcul de ce qu\'il donnerait une fois complété…</div>' : '') : S.err ? '' : `<div class="pot"><small>ENCORE LIBRE · estimation</small><span>${esc(free)}</span><em>Avec ${esc(steps.replace(/^(?=[A-Z])/, '1 '))} : ${S.dps >= 0 ? '+' : ''}${S.dps.toFixed(0)} % dégâts${bossOf(s, x) ? ' sur les packs' : ''}${Math.abs(S.ehp) >= 0.5 ? `, ${S.ehp >= 0 ? '+' : ''}${S.ehp.toFixed(0)} % survie` : ''} en moyenne${v === 'up' ? '' : `, mieux que ${mine} ${odds(S.p)}`}</em></div>`;
  const own = keep || (w.free && w.rar === 'Rare' ? `Si tu veux crafter, mets plutôt une Exalted Orb sur ${mine} : ${pl(w.free)}.` : '');
  const ms = lineDiff(li.text, worn).find(d => /Movement Speed/i.test(d.raw)), spd = ms ? (ms.up ? 1 : -1) * +ms.raw.match(/[\d.]+/)[0] : 0;
  let a;
  if (slot === 'bottes' && spd >= 10 && v !== 'up' && x.sc > -8) a = card('go', 'Prends-les pour la vitesse', `+${spd} % de déplacement compte plus que le reste sur des bottes.${P ? ` Encore ${pl(f.free)} à remplir.` : ''}`);
  else if (slot === 'bottes' && spd <= -10) a = card('no', 'Garde tes bottes', `Tu perdrais ${-spd} % de vitesse de déplacement.`);
  else if (v === 'up') a = card('go', 'Prends-le', keep || (P ? `Il a encore ${pl(f.free)} : il peut devenir meilleur.` : ''));
  else if (P && S && !S.err && S.p >= 0.6) a = card('craft', v === 'mix' ? 'Intéressant, surtout une fois complété' : 'Garde-le et complète-le avant de l\'équiper', how);
  else if (P && S && !S.err && S.p >= 0.28 && !weak) a = card('mid', 'Pari possible, pas une valeur sûre', `${how}. ${own}`);
  else if (v === 'mix') a = card('mid', x.dps > x.ehp ? 'Prends-le si tu meurs peu' : 'Prends-le si tu meurs souvent', `Sinon garde ${mine}.`);
  else if (P && !S && s.pobOn) a = '';
  else a = card('no', `Garde ${mine}`, `${weak ? `Inutile de crafter le nouveau : sa base fait ${weak} % de dégâts en moins.` : P ? 'Inutile de crafter le nouveau : même complété, il passe rarement devant.' : ''} ${own}`.trim());
  return (a.includes('adv2 no') && weak ? '' : est) + a;
}
// avec quels sorts les dégâts sont calculés : niveau lu, supposé, ou lu il y a longtemps
function skillLine(s, x, lv) {
  const P = s.pob || {}, K = P.sk || [], m = K.find(k => k.n === (x && x.with || P.main)), b = !(x && x.with) && bossOf(s, x) && K.find(k => k.n === P.boss);
  if (!K.length) return '<p class="skw">⚠ Aucun sort lu : en jeu, survole tes sorts et appuie sur <kbd>1</kbd>, sinon les dégâts ne veulent rien dire.</p>';
  if (!m) return '<p class="skw">⚠ Aucun de tes sorts lus ne fait de dégâts : lis ton sort principal (survole-le + <kbd>1</kbd>).</p>';
  const at = k => readLv(s, k), old = k => !k.est && at(k) && lv - at(k) >= 3 ? lv - at(k) : 0, L = [m, b].filter(Boolean), bad = L.filter(k => k.est || old(k));
  const one = k => `<b>${esc(k.n)}</b> niv. ${k.l}${k.p ? ` (+${k.p})` : ''}${k.est ? ' <em>supposé</em>' : old(k) ? ` <em>lu il y a ${old(k)} niveaux</em>` : L.length < 2 ? ` <span>${k.sup.length ? k.sup.map(esc).join(', ') + (k.real ? '' : ' (supports du guide)') : 'sans support'}</span>` : ''}`;
  return `<div class="skl"><div>Calculé avec ${L.map(one).join(' et ')}${L.length > 1 && L.some(k => !k.real && !k.est && k.sup.length) ? ' <span>· supports du guide</span>' : ''}</div>${bad.length ? `<p class="skw">⚠ Pour le vrai chiffre : survole ${bad.map(k => esc(k.n)).join(' et ')} + <kbd>1</kbd>, ou copie ton code</p>` : ''}</div>`;
}
// dégâts d'un objet : moyenne du sort de packs et du sort de boss quand il y en a deux
function bossOf(s, x) { const P = (s && s.pob) || {}; return P.boss && P.boss !== P.main ? (x.skills || []).find(k => k.n === P.boss && k.base > 0) : null; }
function dmgOf(x) { const p = (a, b) => b ? (a / b - 1) * 100 : 0, a = p(x.new.CombinedDPS || 0, x.base.CombinedDPS || 0), k = bossOf(S0, x), b = k ? p(k.new, k.base) : null; return { packs: a, boss: b, dps: b == null ? a : (a + b) / 2 }; }
// la même pièce peut aller à toi ou au Squire : ce que donne l'autre choix, et le bouton pour la lui donner
function sqOther(s, li, ev) {
  const f = v => `${v > 0 ? '+' : ''}${v.toFixed(0)} %`, o = ev.find(y => /^SQ/.test(y.slot) !== /^SQ/.test(ev[0].slot)), q = o && /^SQ/.test(o.slot); if (!o) return '';
  return `<p class="sqo">${q ? 'Sur le Squire' : 'Sur toi'} : ${f(o.dps)} dégâts${q ? '' : `, ${f(o.ehp)} survie`}.${li.pinned ? '' : ' <button class="ghost" data-sqa="wear">Donner au Squire</button>'}</p>`;
}
function appCompare(s, items, li, lv) {
  const { parseItem } = window.ITEMS; const nw = parseItem(li.text); nameSlots(s, li.text);
  const P = li.pob || [];
  const pct = (a, b) => b ? (a / b - 1) * 100 : 0;
  const ev = P.map(x => ({ ...x, dps: dmgOf(x).dps, ehp: pct(x.new.TotalEHP || 0, x.base.TotalEHP || 0) })).map(x => ({ ...x, sc: x.dps + x.ehp })).sort((a, c) => c.sc - a.sc);
  const x = ev[0]; const slot = x ? SLOTN2[x.slot] : (SLOTC[nw.cls] || [])[0];
  const curT = slot && itOf(s, slot), cur = curT ? parseItem(curT) : null;
  const sN = isUnid(li.text) ? null : scoreOf(li.text, sqNote(s, slot)), sC = scoreOf(curT, sqNote(s, slot));
  const rar = t => t ? (t.match(/^Rarity: (\w+)/m) || [])[1] : '';
  const card = (t, it, sc, lbl) => { const ic = it ? iconOf(s, it, rar(t)) : ''; return `<div class="icard ${RAR[rar(t)] || ''}"><small>${lbl}</small>${ic ? `<img src="${esc(ic)}" alt="">` : '<div class="noimg"></div>'}<b>${esc(it ? it.name : 'Vide')}</b><span>${esc(it && it.base && it.base !== it.name ? it.base : '')}</span>${sc ? ring(sc) : `<i class="nosc">${!t ? '' : isUnid(t) ? 'à identifier' : { Unique: 'Unique', Magic: 'Magique', Normal: 'Blanc' }[rar(t)] || ''}</i>`}</div>`; };
  const un = isUnid(li.text);
  let verdict = ['eq', un ? 'Identifie-le d\'abord' : li.pob ? 'Comparaison impossible' : 'Calcul PoB…'], bars = '', chips = '', warn = [];
  if (x) {
    const b = x.base, n = x.new, D = k => (n[k] || 0) - (b[k] || 0);
    verdict = x.dps >= -0.5 && x.ehp >= -0.5 && (x.dps > 1 || x.ehp > 1) ? ['up', '▲ Mieux'] : x.dps <= 0.5 && x.ehp <= 0.5 && (x.dps < -1 || x.ehp < -1) ? ['down', '▼ Moins bien'] : Math.abs(x.dps) <= 1 && Math.abs(x.ehp) <= 1 ? ['eq', '≈ Équivalent'] : ['mix', mixTxt(x)];
    const G = dmgOf(x), top = Math.max(50, Math.abs(G.packs), Math.abs(G.boss || 0), Math.abs(x.ehp));   // même échelle pour toutes les barres
    const bar = (lbl, d) => `<div class="dbar ${d >= 0 ? 'p' : 'm'}"><span>${lbl}</span><div><i style="width:${Math.abs(d) / top * 100}%"></i></div><b>${d > 0 ? '+' : ''}${d.toFixed(1)} %</b></div>`;
    const est = n => ((s.pob || {}).sk || []).some(k => k.est && k.n === n) ? ' ≈' : '';
    if (G.boss != null && Math.sign(G.packs) !== Math.sign(G.boss) && Math.min(Math.abs(G.packs), Math.abs(G.boss)) > 1 && x.ehp > -1) verdict = ['mix', G.packs > 0 ? 'Mieux sur les packs, moins bien sur les boss' : 'Mieux sur les boss, moins bien sur les packs'];
    bars = (G.boss == null ? bar('Dégâts' + (x.with ? ' · ' + esc(x.with) : est(s.pob && s.pob.main)), x.dps) : bar('Packs · ' + esc(s.pob.main) + est(s.pob.main), G.packs) + bar('Boss · ' + esc(s.pob.boss) + est(s.pob.boss), G.boss)) + (/^sq_/.test(slot) ? '' : bar('Survie', x.ehp));
    const C = [['Life', 'Vie'], ['Evasion', 'Évasion'], ['EnergyShield', 'Bouclier'], ['Armour', 'Armure'], ['FireResist', 'Rés. feu', '%'], ['ColdResist', 'Rés. froid', '%'], ['LightningResist', 'Rés. foudre', '%'], ['ChaosResist', 'Rés. chaos', '%'], ['Dex', 'Dextérité'], ['Str', 'Force'], ['Int', 'Intel.'], ['Mana', 'Mana'], ['Spirit', 'Spirit']];
    chips = C.filter(([k]) => !/Resist$/.test(k)).filter(deadKey(b)).map(([k, l, u]) => { const d = Math.round(D(k)); return d ? `<span class="${d > 0 ? 'p' : 'm'}">${d > 0 ? '+' : ''}${d}${u || ''} ${l}</span>` : ''; }).join('');
    const isQ = /^sq_/.test(slot), EC = isQ ? [] : window.ECH.diff(b, n), bad = EC.filter(y => y.bad), rs = EC.filter(y => window.ECH.isRes(y.k));
    if (rs.length) chips = `<p class="ecl">${rs.map(y => `<span class="${y.bad ? 'm' : y.to > y.from ? 'p' : ''}">${esc(window.ECH.say(y))}</span>`).join('')}</p>` + chips;
    warn = bad.filter(y => window.ECH.isAttr(y.k)).map(y => `Il manque ${y.miss} ${window.ECH.FR[y.k]} pour porter cette pièce, le reste de ton stuff ou tes gemmes`);
    const fall = bad.filter(y => !window.ECH.isAttr(y.k)); if (fall.length && verdict[0] === 'up') verdict = ['mix', 'Mieux, mais ' + fall.map(y => `${window.ECH.FR[y.k]} tombe à ${y.to}${window.ECH.isRes(y.k) ? ' %' : ''}`).join(' et ')];
    else if (warn.length && verdict[0] === 'up') verdict = ['mix', 'Mieux, mais il te manque des attributs'];
  }
  const SLL = { arme: SLOTN.arme, carquois: SLOTN.carquois, casque: 'casque', torse: 'torse', gants: 'gants', bottes: 'bottes', amulette: 'amulette', anneau1: 'anneau 1', anneau2: 'anneau 2', ceinture: 'ceinture' };
  return `<div class="cmp3"><div class="verdict ${verdict[0]}"><b>${verdict[1]}</b>${slot ? `<span>remplace ${SLW[slot] || slot}</span>` : ''}</div>
    <div class="vsrow">${card(curT, cur, sC, 'Porté')}<div class="vs">VS</div>${card(li.text, nw, sN, 'Nouveau')}</div>
    ${sN && sC && (verdict[0] === 'up' && sN.v < sC.v - 2 || verdict[0] === 'down' && sN.v > sC.v + 2) ? `<p class="ndiff">${verdict[0] === 'down' && sN.pot && sN.now <= sC.now + 2 ? `Sa note est plus haute grâce à ses places libres : ${sN.pot} points sont du potentiel, à gagner en le craftant.</p>` : verdict[0] === 'up' && sC.pot && sN.now >= sC.now - 2 ? `La note de ta pièce est plus haute grâce à ses places libres (${sC.pot} points de potentiel), mais celle-ci te donne plus tout de suite.</p>` : `${verdict[0] === 'up' ? 'Sa note est plus basse, mais il te donne plus tout de suite' : 'Sa note est plus haute, mais il te donne moins tout de suite'} : la note juge ses lignes, le verdict calcule tes dégâts et ta survie.</p>`}` : ''}
    ${bars ? `<div class="dbars${bossOf(s, x) ? ' two' : ''}">${bars}</div>${skillLine(s, x, lv)}${ev.length > 1 && /^sq_/.test(slot + SLOTN2[ev[1].slot]) ? sqOther(s, li, ev) : ''}${otherSlots(ev, !li.pinned)}` : ''}${(z => z ? `<div class="dchips">${z}</div>` : '')((x && /^(sq_)?(arme|carquois)2?$/.test(slot) && curT ? weaponChips(li.text, curT) : '') + chips)}${x ? extrasHtml(s, x, slot) : ''}${x && curT ? diffHtml(li.text, curT) : ''}${x ? adviceHtml(s, li, x, verdict[0]) : ''}${x && !un ? pathsHtml(s, li.text, slot, curT, 'short') : ''}
    ${warn.map(w => `<p class="cw">⚠ ${esc(w)}</p>`).join('')}
    ${sN ? `<details class="seeit"><summary>Pourquoi ${sN.v}/100 ?</summary>${window.NOTE.why(sN, li.text)}</details>` : ''}<details class="seeit"><summary>Voir le nouvel objet</summary>${itemTooltip(li.text)}</details></div>`;
}
const EQV = s => `<nav class="eqview">${[['mine', 'Mon stuff'], ['diag', 'À améliorer'], ['rec', 'Conseillé'], ...(window.ALLY && window.ALLY.st(s).show ? [['sq', 'Squire']] : [])].map(([k, n]) => `<button data-eqv="${k}" class="${eqView === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`;
function appStuff(s, lv) { if (eqView === 'sq' && window.ALLY && window.ALLY.st(s).show) return EQV(s) + (s.viewing ? '' : budBar() + mkNote(s)) + window.ALLY.page(s, lv, { score: scoreOf, mk: id => mkBtn(s, id, 'smk') }); return EQV(s) + (eqView === 'diag' ? appDiag(s) : appStuffMine(s, lv, eqView === 'rec')); }
// stuff conseillé : même poupée que ton stuff, en grand, avec les stats à prioriser pour l'étape choisie
function recDoll(s, lv) {
  const { parseItem, SLOTS } = window.ITEMS, R = window.CAMPAIGN.REC, cur = s.stage || 'camp', blank = parseItem('Item Class: Rings\nRarity: Rare\nX\nY');
  const cells = DOLL.map(([id, label, gc, gr]) => {
    const k = id === 'anneau2' ? 'anneau1' : id, r = (R[cur] || {})[k] || ['', '', ''], f = (SLOTS.find(x => x[0] === id) || [])[2];
    const t = (s.items || {})[id], it = t ? parseItem(t) : null;
    const want = f ? f(blank, lv) : [], have = it && f ? f(it, lv) : null;
    const stats = want.map((c, i) => `<li class="${c[2] ? 'bn' : ''} ${have ? (have[i][1] ? 'y' : 'n') : ''}"><em>${i + 1}</em><span>${esc(c[0])}</span>${c[2] ? '<small>bonus</small>' : ''}${have ? `<i>${have[i][1] ? '✓' : '✗'}</i>` : ''}</li>`).join('');
    const rar = t ? (t.match(/^Rarity: (\w+)/m) || [])[1] : '', ic = it ? iconOf(s, it, rar) : '';
    return `<div class="rcell" style="grid-column:${gc};grid-row:${gr}"${r[2] ? ` title="${esc(r[2])}"` : ''}><header><small>${label}${r[2] ? ' 💡' : ''}</small><button data-fill="${id}" data-eqv-go="mine" title="Chercher sur le trade">🔍</button></header><b>${esc(r[0] || 'Base au choix')}</b><ol>${stats}</ol>${it ? `<footer class="${RAR[rar] || ''}">${ic ? `<img src="${esc(ic)}" alt="">` : ''}<span>${esc(it.name)}</span></footer>` : '<footer class="none"><span>Rien de porté</span></footer>'}</div>`;
  }).join('');
  return `<div class="recview"><div class="rhead"><h3>Stuff conseillé · ${esc(STG_N[cur])}</h3><span>${esc(window.CAMPAIGN.REC_G[cur])}</span><small>Source : ${esc(guideSrc())} · change l'étape en haut · ✓ / ✗ = ce que ta pièce portée a déjà</small></div><div class="recdoll">${cells}</div></div>`;
}
const canDual = P => !!P.arme && window.MAINS.offs(P.arme, (P.N || {}).gb).some(c => window.MAINS.isW(c));
document.addEventListener('click', e => { const b = e.target.closest('[data-wset]'); if (b) { e.stopPropagation(); window.ov.weapSet && window.ov.weapSet(+b.dataset.wset); } }, true);
function appStuffMine(s, lv, rec) {
  const { parseItem, SLOTS } = window.ITEMS;
  const items = {}; for (const [k, t] of Object.entries(s.items || {})) items[k] = parseItem(t); const items1 = window.MAINS.worn(items, 1);
  const fnOf = id => (SLOTS.find(x => x[0] === window.MAINS.b0(id)) || [])[2];
  const MA = window.MAINS, ws = !rec && s.wset === 2 ? 2 : 1; if (MA.hand(appSel)) appSel = MA.inSet(appSel, ws);
  const P0 = window.PROFIL.forSlot(ws === 2 ? 'arme2' : 'arme', profNow(s), s.items), offL = P0.off && P0.off !== 'none' ? window.PROFIL.FR[P0.off] : 'Main secondaire';
  const cells = DOLL.map(([id0, label0, gc, gr]) => {
    const id = MA.inSet(id0, ws), label = id0 === 'carquois' ? offL : label0, t = (s.items || {})[id], it = items[id];
    const rar = t ? (t.match(/^Rarity: (\w+)/m) || [])[1] : '';
    let grade = '';
    if (it && fnOf(id)) { const core = fnOf(id)(it, lv).filter(c => !c[2]); const ok = core.filter(c => c[1]).length; grade = ok === core.length ? 'g' : ok ? 'm' : 'b'; }
    const ic = it ? iconOf(s, it, rar) : '';
    return `<button class="slot ${it ? RAR[rar] : 'empty'} ${grade} ${appSel === id ? 'sel' : ''} ${ic ? 'img' : ''}" style="grid-column:${gc};grid-row:${gr}" data-sl="${id}" title="${it ? esc(it.name) : label}">${ic ? `<img src="${esc(ic)}" alt="">` : ''}${it ? `<b>${esc(it.name)}</b><small>${esc(it.base || label)}</small>` : `<span>${label}</span>`}</button><button class="fill" style="grid-column:${gc};grid-row:${gr}" data-fill="${id}" title="Chercher mieux sur le trade : remplit le filtre avec les stats à battre">🔍</button>`;
  }).join('');
  const sel = appSel, st = (s.items || {})[sel], sit = items[sel];
  const checks = sit && fnOf(sel) ? `<div class="checks">${fnOf(sel)(sit, lv).map(c => `<span class="${c[1] ? 'y' : c[2] ? 'o' : 'n'}">${c[1] ? '✓' : c[2] ? '+' : '✗'} ${esc(c[0])}</span>`).join('')}</div>` : '';
  const selName = MA.b0(sel) === 'carquois' ? offL : (DOLL.find(d => d[0] === MA.b0(sel)) || [])[1] || '';
  const tabs = `<nav class="eqtabs">${[['fiche', 'Fiche'], ['craft', 'Améliorer']].map(([k, n]) => `<button data-eqt="${k}" class="${eqTab === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`;
  const val = (s.itemVal || {})[sel];
  const valLine = !st ? '' : !val ? `<button class="ghost" data-val="${sel}" title="Prix d'objets semblables sur le trade">💰 Valeur</button>` : val.kind === 'wait' ? '<p class="wait">Recherche d\'objets semblables…</p>' : val.kind === 'trade' ? (val.n ? `<p class="val">Prix du marché <b>${esc(val.mk.lbl)}</b> <span>(${[mktNote(val), mktIso(val)].filter(Boolean).join(' · ')})</span></p>` : '<p class="val">Aucun objet semblable en vente : peu de valeur à la revente.</p>') : `<p class="wait">${val.kind === 'busy' ? 'Attends quelques secondes (limite du site)' : val.kind === 'nostat' ? 'Stats non reconnues par le trade' : esc(mktErr(val.err, val.at)) || 'Trade injoignable'}</p>`;
  let pane = '';
  if (eqTab === 'fiche') pane = st ? `${checks}${(n => n ? `<button class="nbtn ${n.col}" data-whygo="${sel}">Note ${n.v}<small>/100</small> pourquoi ?</button>` : '')(isUnid(st) ? null : scoreOf(st, s))}${itemTooltip(st)}${valLine}<button class="ghost" data-u="${sel}">✕ Retirer</button>` : `<p class="empty-note">Vide · survole ton objet en jeu + 1</p>`;
  else if (eqTab === 'craft') pane = st ? craftAdvice(s, sel, st, lv) + valLine : '<p class="empty-note">Vide</p>';
  else pane = '';
  const detail = rec ? recPane(s, MA.b0(sel), lv) : tabs + pane;
  const li = s.lastItem, cmp = li && li.compare && Date.now() - li.at < 600000 ? compareCard(s, lv, items1, li, { fire: 0, cold: 0, light: 0, chaos: 0 }, { S: 0, D: 0, I: 0 }) : '';
  return `<div class="eq2 ${rec ? 'recmode' : ''}">
    <section class="cur"><h3>${esc(selName)} ${rec ? 'conseillé' : 'porté'}</h3>${detail}</section>
    <section class="dollwrap">${rec ? '' : `<nav class="wsets"><span>Armes</span>${[1, 2].map(n => `<button data-wset="${n}" class="${ws === n ? 'on' : ''}">Set ${n}</button>`).join('')}<small>${ws === 2 ? 'Les armes que tu scannes vont dans le set 2. Reviens au set 1 après.' : canDual(P0) ? '<kbd>1</kbd> main principale, <kbd>4</kbd> main secondaire' : ''}</small></nav>`}<div class="doll2">${cells}</div>${pobSummary(s, true)}</section>
    ${rec ? '' : `<section class="cmpcol"><h3>Comparaison</h3>${li && li.compare && Date.now() - li.at < 600000 ? appCompare(s, items, li, lv) : '<p class="empty-note">En jeu : survole un objet et appuie sur 2</p>'}${searchBox()}</section>
    <section class="ts"><h3>Trade</h3>${budBar()}<div id="tsHost"></div><div id="tsRes">${tsResults(s)}</div></section>`}</div>`;
}
// ---- recherche trade : même formulaire que le site officiel, construit à partir de ses propres listes ----
// profil du build : type d'arme, main secondaire, nature des dégâts (profil.js)
const profNow = s => { s = s || S0; window.OV_N = ((s.pob || {}).base || {}).N || null; const P = window.OV_PROF = window.PROFIL.profil(s, s.charLevel || 1), o = window.ITEMS.SLOTS.find(x => x[0] === 'carquois'); o[1] = P.off && P.off !== 'none' ? window.PROFIL.FR[P.off] : 'Main secondaire'; return P; };
const WCAT = { Bows: 'bow', Crossbows: 'crossbow', Spears: 'spear', Flails: 'flail', Quarterstaves: 'warstaff', Staves: 'staff', Wands: 'wand', Sceptres: 'sceptre', Claws: 'claw', Daggers: 'dagger', Talismans: 'talisman', 'One Hand Swords': 'onesword', 'Two Hand Swords': 'twosword', 'One Hand Axes': 'oneaxe', 'Two Hand Axes': 'twoaxe', 'One Hand Maces': 'onemace', 'Two Hand Maces': 'twomace' }, OCAT = { Quivers: 'quiver', Shields: 'shield', Bucklers: 'buckler', Foci: 'focus' };
const wcat = c => WCAT[c] ? 'weapon.' + WCAT[c] : OCAT[c] ? 'armour.' + OCAT[c] : '';
const SCAT = { get arme() { return wcat(profNow().arme); }, get carquois() { return wcat(profNow().off); }, get arme2() { return wcat(window.PROFIL.forSlot('arme2', profNow(), S0.items).arme); }, get carquois2() { return wcat(window.PROFIL.forSlot('arme2', profNow(), S0.items).off); }, casque: 'armour.helmet', torse: 'armour.chest', gants: 'armour.gloves', bottes: 'armour.boots', amulette: 'accessory.amulet', anneau1: 'accessory.ring', anneau2: 'accessory.ring', ceinture: 'accessory.belt' };
const FR = { 'Type Filters': 'Type', 'Equipment Filters': 'Équipement', 'Requirements': 'Exigences', 'Endgame Filters': 'Endgame', 'Miscellaneous': 'Divers', 'Trade Filters': 'Vente' };
let tfEl = null, META = null, statByText = null, itemByText = null, TV = { open: { type_filters: 1, equipment_filters: 1, req_filters: 1, trade_filters: 1 } };
function buildTf(s) {
  const el = document.createElement('div'); el.className = 'tform2';
  el.innerHTML = '<p class="wait">Chargement des listes du site de trade…</p>';
  el._draw = () => drawTf(el, s);
  return el;
}
function drawTf(el, s) {
  if (!META || META.err) { el.innerHTML = `<p class="wait">${META && META.err ? 'Trade injoignable : ' + esc(META.err) : 'Chargement…'}</p>`; return; }
  const F = META.filters, status = (F.find(g => g.id === 'status_filters') || { filters: [] }).filters[0];
  const groups = F.filter(g => g.id !== 'status_filters');
  const ctl = (g, f) => {
    const key = g.id + '.' + f.id, v = TV[key] || {};
    if (f.option && (f.minMax || f.id === 'price')) return `<div class="tfl wide"><span>${esc(f.text)}</span><select data-k="${key}" data-p="option">${f.option.options.map(o => `<option value="${o.id ?? ''}" ${String(v.option ?? '') === String(o.id ?? '') ? 'selected' : ''}>${esc(o.text)}</option>`).join('')}</select><input data-k="${key}" data-p="min" type="number" placeholder="min" value="${v.min ?? ''}"><input data-k="${key}" data-p="max" type="number" placeholder="max" value="${v.max ?? ''}"></div>`;
    if (f.option) return `<div class="tfl"><span>${esc(f.text)}</span><select data-k="${key}" data-p="option">${f.option.options.map(o => `<option value="${o.id ?? ''}" ${String(v.option ?? (key === 'type_filters.category' ? SCAT[appSel] || '' : '')) === String(o.id ?? '') ? 'selected' : ''}>${esc(o.text)}</option>`).join('')}</select></div>`;
    return `<div class="tfl"><span>${esc(f.text)}</span><input data-k="${key}" data-p="min" type="number" placeholder="min" value="${v.min ?? (key === 'req_filters.lvl' ? '' : '')}"><input data-k="${key}" data-p="max" type="number" placeholder="max" value="${v.max ?? ''}"></div>`;
  };
  const left = groups.map(g => `<div class="tg ${TV.open[g.id] ? 'open' : ''}"><button class="tgh" data-tg="${g.id}">${TV.open[g.id] ? '▾' : '▸'} ${esc(FR[g.title] || g.title)}</button><div class="tgb">${g.filters.map(f => ctl(g, f)).join('')}</div></div>`).join('');
  const SG = TV.sg || (TV.sg = [{ type: 'and', rows: [] }]);
  const right = SG.map((g, gi) => `<div class="sg"><div class="sgh"><select data-sg="${gi}" data-gp="type">${[['and', 'Toutes (ET)'], ['not', 'Aucune (NON)'], ['if', 'Si présentes'], ['count', 'Au moins N'], ['weight', 'Somme pondérée']].map(([v, n]) => `<option value="${v}" ${g.type === v ? 'selected' : ''}>${n}</option>`).join('')}</select>${g.type === 'count' || g.type === 'weight' ? `<input type="number" data-sg="${gi}" data-gp="min" placeholder="min" value="${g.min ?? ''}">` : ''}${gi ? `<button data-sgrm="${gi}">✕</button>` : ''}</div>
      ${g.rows.map((r, ri) => `<div class="sr2"><input list="statDl" data-sg="${gi}" data-sr="${ri}" data-sp="t" value="${esc(r.t || '')}" class="${r.id ? 'ok' : ''}" placeholder="+ ajouter une stat"><input type="number" data-sg="${gi}" data-sr="${ri}" data-sp="min" placeholder="min" value="${r.min ?? ''}"><input type="number" data-sg="${gi}" data-sr="${ri}" data-sp="max" placeholder="max" value="${r.max ?? ''}">${g.type === 'weight' ? `<input type="number" data-sg="${gi}" data-sr="${ri}" data-sp="w" placeholder="poids" value="${r.w ?? ''}">` : ''}<button data-srm="${gi}.${ri}">✕</button></div>`).join('')}
      <input list="statDl" class="addrow" data-sg="${gi}" placeholder="+ Ajouter une stat"></div>`).join('') + '<button class="addsg">+ Groupe de stats</button>';
  el.innerHTML = `<div class="tbar"><input list="itemDl" id="tItem" placeholder="Rechercher un objet…" value="${esc(TV.item || '')}" class="${TV.itemSel ? 'ok' : ''}"><select data-k="status" data-p="option">${status.option.options.map(o => `<option value="${o.id}" ${(TV.status || 'securable') === o.id ? 'selected' : ''}>${esc(o.text)}</option>`).join('')}</select><button class="go">Rechercher</button><button class="auto" title="Cherche tout seul un meilleur objet pour l'emplacement sélectionné, dans ton budget">Suggestion auto</button><button class="clr" title="Effacer les filtres">Effacer</button></div>
    <div class="tcols"><div class="tleft">${left}</div><div class="tright">${resAskHtml(s)}<h4>Stats</h4>${right}</div></div>
    <datalist id="itemDl">${META.items.map(x => `<option value="${esc(x.x || (x.n ? x.n + ' ' + x.t : x.t))}">`).join('')}</datalist>
    <datalist id="statDl">${META.stats.flatMap(g => g.e.map(([id, t]) => `<option value="${esc(t)} [${esc(g.label)}]">`)).join('')}</datalist>`;
}
function tfQuery() {
  const q = { query: { status: { option: TV.status || 'securable' }, stats: [], filters: {} }, sort: { price: 'asc' } };
  for (const [k, v] of Object.entries(TV)) {
    if (!k.includes('.') || !v || typeof v !== 'object') continue; const [g, f] = k.split('.'); const o = {};
    if (v.option != null && v.option !== '') o.option = v.option; if (v.min !== '' && v.min != null) o.min = +v.min; if (v.max !== '' && v.max != null) o.max = +v.max;
    if (!Object.keys(o).length) continue; (q.query.filters[g] = q.query.filters[g] || { filters: {} }).filters[f] = o;
  }
  if (!(q.query.filters.type_filters && q.query.filters.type_filters.filters.category) && SCAT[appSel]) (q.query.filters.type_filters = q.query.filters.type_filters || { filters: {} }).filters.category = { option: SCAT[appSel] };
  // pas d'exigence de niveau automatique ; le budget s'applique tant que la personne n'a pas tapé un prix elle-même
  const pf = (q.query.filters.trade_filters || { filters: {} }).filters.price; if (pf && pf.min != null && pf.max == null && budget && window.BUD) { const n = Object.keys(window.BUD.SITE).find(k => window.BUD.SITE[k] === pf.option), v = n && window.BUD.toEx({ n: pf.min, c: n }, S0 && S0.craftCur); if (v) pf.min = v; }
  if (budget && window.BUD && !(pf && pf.max != null)) { const ex = window.BUD.toEx(budget, S0 && S0.craftCur); (q.query.filters.trade_filters = q.query.filters.trade_filters || { filters: {} }).filters.price = { ...(pf || {}), ...(ex ? { max: Math.round(ex * 100) / 100 } : { max: budget.n, option: window.BUD.SITE[budget.c] }) }; if (ex) delete q.query.filters.trade_filters.filters.price.option; }
  // objet : choisi dans la liste, sinon le texte tapé est rapproché d'un nom ou d'une base du jeu
  let it = TV.itemSel;
  if (!it && TV.item && META) { const w = TV.item.toLowerCase().trim(); it = META.items.find(x => (x.n || x.t).toLowerCase() === w) || META.items.find(x => x.t.toLowerCase() === w) || META.items.find(x => (x.n + ' ' + x.t).toLowerCase().includes(w)); }
  if (it) { if (it.n) q.query.name = it.n; q.query.type = it.t; }
  for (const g of TV.sg || []) { const rows = g.rows.filter(r => r.id); if (!rows.length) continue; const grp = { type: g.type, filters: rows.map(r => { const v = {}; if (r.min !== '' && r.min != null) v.min = +r.min; if (r.max !== '' && r.max != null) v.max = +r.max; if (g.type === 'weight') v.weight = +r.w || 1; return { id: r.id, value: v }; }) }; if ((g.type === 'count' || g.type === 'weight') && g.min !== '' && g.min != null) grp.value = { min: +g.min }; q.query.stats.push(grp); }
  if (!q.query.stats.length) q.query.stats.push({ type: 'and', filters: [] });
  return q;
}
// remplir le filtre avec les stats principales de l'emplacement (valeurs actuelles = minimum à battre)
const FILL = {
  arme: [['eq', 'equipment_filters.pdps']], carquois: [], gants: [['total maximum life', 'life', 'pseudo'], ['total elemental resistance', 'res', 'pseudo'], ['cold damage to attacks', 'flat']],
  casque: [['total maximum life', 'life', 'pseudo'], ['total elemental resistance', 'res', 'pseudo']], torse: [['total maximum life', 'life', 'pseudo'], ['total elemental resistance', 'res', 'pseudo']],
  bottes: [['increased movement speed', 'ms', 'pseudo'], ['total maximum life', 'life', 'pseudo'], ['total elemental resistance', 'res', 'pseudo']],
  amulette: [['level of all projectile skills', 'proj'], ['total maximum life', 'life', 'pseudo'], ['total elemental resistance', 'res', 'pseudo']],
  anneau1: [['total maximum life', 'life', 'pseudo'], ['total elemental resistance', 'res', 'pseudo'], ['cold damage to attacks', 'flat']],
  ceinture: [['total maximum life', 'life', 'pseudo'], ['total elemental resistance', 'res', 'pseudo']],
};
FILL.anneau2 = FILL.anneau1;
function findStat(txt, group) {
  const w = txt.toLowerCase();
  for (const g of META.stats) { if (group && g.id !== group) continue; if (!group && g.id !== 'explicit') continue; for (const [id, t] of g.e) { const n = t.toLowerCase().replace(/^\+/, ''); if (n.includes(w)) return { id, t: `${t} [${g.label}]` }; } }
  return null;
}
const RESK = [['fire', 'Feu', 'FireResist', 'total to fire resistance'], ['cold', 'Froid', 'ColdResist', 'total to cold resistance'], ['light', 'Foudre', 'LightningResist', 'total to lightning resistance'], ['chaos', 'Chaos', 'ChaosResist', 'total to chaos resistance']];
function resAskHtml(s) {
  const A = TV.resAsk; if (!A) return '';
  const b = (s.pob && s.pob.base) || {};
  return `<div class="resask"><b>Quelle résistance viser ?</b><div>${RESK.filter(([k]) => !window.NOEUDS.isDead(b.N, k)).map(([k, n, pk]) => { const v = b[pk]; const gap = v != null ? 75 - (A.after ? A.after[k] + (A.item[k] || 0) : Math.round(v)) : null; return `<button data-resk="${k}" class="${A.picked[k] ? 'on' : ''}">${n}<small>${v != null ? Math.round(v) + ' %' + (gap > 0 ? ' · manque ' + gap : ' · cap') : ''}${A.item[k] ? ' · objet ' + A.item[k] : ''}</small></button>`; }).join('')}</div></div>`;
}
function toggleRes(k) {
  const A = TV.resAsk; if (!A) return; const sg = TV.sg[0]; const R = RESK.find(x => x[0] === k); const f = findStat(R[3], 'pseudo'); if (!f) return;
  if (A.picked[k]) { delete A.picked[k]; sg.rows = sg.rows.filter(r => r.id !== f.id); }
  else { A.picked[k] = 1; sg.rows.push({ ...f, min: A.item[k] ? A.item[k] + 1 : '' }); }
  tfEl._draw();
}
function fillFromSlot(slot, s) {
  if (!META) return;
  const { parseItem } = window.ITEMS; const t = (s.items || {})[slot] && window.BRUT.raw(s.items[slot]), it = t ? parseItem(t) : null;
  const cur = it ? { life: it.life, es: it.es || it.esg || 0, res: it.res.fire + it.res.cold + it.res.light, ms: it.ms, proj: it.projLv, flat: Math.round(it.flat || 0), pdps: it.wdmg && it.aps ? Math.round(it.wdmg * it.aps) : 0 } : {};
  TV = { open: TV.open, resAsk: null, status: TV.status || 'securable', 'type_filters.category': { option: SCAT[slot] || '' }, 'req_filters.lvl': { max: s.charLevel || '' }, ...(TV['trade_filters.price'] ? { 'trade_filters.price': TV['trade_filters.price'] } : {}) };
  const P0 = window.PROFIL.forSlot(slot, profNow(s), s.items), S1 = slot, MA = window.MAINS, W2 = MA.b0(slot) === 'carquois' ? t ? MA.clsOf(t) : P0.off : '', offW = MA.isW(W2);   // une arme dans la main secondaire se cherche comme une arme
  const rows = [], PR = offW ? { ...P0, arme: W2 } : P0, ST = window.PROFIL.STAT; slot = offW ? 'arme' : MA.b0(slot);
  // vitesse des bottes et stats de l'arme portée : comme avant ; le reste suit le build
  const WL = slot === 'arme' ? (t ? [] : window.PROFIL.want(slot, PR)) : window.PROFIL.want(slot, PR), FL = [...(slot === 'bottes' ? [FILL.bottes[0]] : slot === 'arme' && t ? FILL.arme : []), ...WL.slice(0, 3).map(k => { const [g, x] = ST[k][0].split('|'); return [x, k, g]; })];
  for (const [txt, k, grp] of FL) {
    if (txt === 'eq') {
      // arme : rien à gauche, seulement les stats de l'arme actuelle (valeur actuelle = minimum)
      const lines = (t || '').replace(/\r/g, '').split('\n').map(l => l.replace(/\s*\((?:implicit|rune|enchant|crafted|desecrated|fractured)\)$/i, '').trim());
      const seen = new Set();
      for (const l of lines) {
        if (rows.length >= 4 || !/\d/.test(l) || /:/.test(l)) continue;
        const nums = l.match(/\d+(?:\.\d+)?/g); const pat = l.replace(/\d+(?:\.\d+)?/g, '#').toLowerCase().replace(/^\+/, '');
        let hit = null;
        for (const g of META.stats) { if (g.id !== 'explicit') continue; for (const [id, tx] of g.e) { const n = tx.toLowerCase().replace(/^\+/, ''); if (n === pat || n === pat + ' (local)') { hit = { id, t: `${tx} [${g.label}]` }; if (n.endsWith('(local)')) break; } } if (hit) break; }
        if (!hit || seen.has(hit.id)) continue; seen.add(hit.id);
        const v = nums.length > 1 && /^adds/i.test(l) ? Math.round((+nums[0] + +nums[1]) / 2) : +nums[0];
        rows.push({ ...hit, min: v });
      }
      continue;
    }
    if (k === 'res') { TV.resAsk = { item: it ? it.res : { fire: 0, cold: 0, light: 0, chaos: 0 }, picked: {} }; continue; }
    const f = findStat(txt, grp) || findStat(txt), v = cur[k] || ((t || '').replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').split(/\r?\n/).map(l => ST[k] && ST[k][5].exec(l.trim())).filter(Boolean).reduce((a, m) => a + (m[2] && /^a/.test(k) ? (+m[1] + +m[2]) / 2 : +m[1]), 0)); if (f) rows.push({ ...f, min: v ? Math.floor(v) + (k === 'ms' ? 0 : 1) : '' });   // vitesse des bottes : paliers fixes, la même suffit
  }
  const stg = window.OV_STAGE || 'camp', EX = { amulette: [['to spirit', 'spirit']], casque: stg === 'end' ? [['to maximum energy shield', 'es', 'pseudo']] : [], ceinture: stg !== 'camp' ? [['to strength', 'str']] : [] }[slot] || [];
  for (const [txt, k, grp] of EX) { if (rows.length >= 3) break; const f = findStat(txt, grp); if (f && !rows.some(r => r.id === f.id)) rows.push({ ...f, min: it && k === 'spirit' && it.spirit ? it.spirit + 1 : it && k === 'str' && it.attr.S ? it.attr.S + 1 : '' }); }
  const EP = echOf(s, S1); if (EP) { if (TV.resAsk) TV.resAsk.after = EP.after; for (const x of EP.keep) { const [g, tx] = window.ECH.SITE[x.k].split('|'), f = findStat(tx.replace(/^#%? /, ''), g); if (!f || rows.some(r => r.id === f.id)) continue; rows.push({ ...f, min: x.min }); if (TV.resAsk && window.ECH.isRes(x.k)) TV.resAsk.picked[x.k] = 1; } }
  TV.sg = [{ type: 'and', rows }];
  if (tfEl) tfEl._draw();
}
function tfIndex() {
  statByText = {}; for (const g of META.stats) for (const [id, t] of g.e) statByText[`${t} [${g.label}]`] = id;
  itemByText = {}; for (const x of META.items) itemByText[x.x || (x.n ? x.n + ' ' + x.t : x.t)] = x;
}
window.ov.onTradeMeta && window.ov.onTradeMeta(m => { META = m; if (!m.err) tfIndex(); if (tfEl) tfEl._draw(); });
function mountTf(s) {
  const host = $('tsHost'); if (!host) return;
  if (!tfEl) { tfEl = buildTf(s); wireTf(tfEl); if (window.ov.tradeMeta) window.ov.tradeMeta(); }
  host.appendChild(tfEl); if (META && !tfEl.querySelector('.tbar')) tfEl._draw();
}
function wireTf(el) {
  const redraw = () => el._draw();
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'tItem') { TV.item = t.value; TV.itemSel = itemByText[t.value] || null; t.classList.toggle('ok', !!TV.itemSel); return; }
    if (t.dataset.k === 'status') { TV.status = t.value; return; }
    if (t.dataset.k) { const v = TV[t.dataset.k] = TV[t.dataset.k] || {}; v[t.dataset.p] = t.value; if (t.dataset.k === 'req_filters.lvl') TV._lvlSet = 1; return; }
    if (t.dataset.gp) { TV.sg[+t.dataset.sg][t.dataset.gp] = t.value; return redraw(); }
    if (t.classList.contains('addrow')) { const id = statByText[t.value]; if (id) { TV.sg[+t.dataset.sg].rows.push({ t: t.value, id }); redraw(); } return; }
    if (t.dataset.sp) { const r = TV.sg[+t.dataset.sg].rows[+t.dataset.sr]; r[t.dataset.sp] = t.value; if (t.dataset.sp === 't') { r.id = statByText[t.value] || null; t.classList.toggle('ok', !!r.id); } }
  });
  el.addEventListener('click', e => {
    const t = e.target;
    const rk = t.closest('[data-resk]'); if (rk) return toggleRes(rk.dataset.resk);
    const tg = t.closest('[data-tg]'); if (tg) { TV.open[tg.dataset.tg] = !TV.open[tg.dataset.tg]; return redraw(); }
    if (t.classList.contains('addsg')) { TV.sg.push({ type: 'and', rows: [] }); return redraw(); }
    const sgrm = t.closest('[data-sgrm]'); if (sgrm) { TV.sg.splice(+sgrm.dataset.sgrm, 1); return redraw(); }
    const srm = t.closest('[data-srm]'); if (srm) { const [gi, ri] = srm.dataset.srm.split('.').map(Number); TV.sg[gi].rows.splice(ri, 1); return redraw(); }
    if (t.classList.contains('clr')) { TV = { open: TV.open }; return redraw(); }
    if (t.classList.contains('go')) return window.ov.tradeSearch && window.ov.tradeSearch({ query: tfQuery(), slot: appSel });
    if (t.classList.contains('auto')) { return window.ov.tradeUpgrades && window.ov.tradeUpgrades({ slot: appSel, budget, prof: profNow() }); }
  });
}
// prix converti au taux du jour : en exalts, et dans la currency du budget si elle est différente
const exBud = c => { if (c.ex == null) return ''; const b = budget && budget.c, v = b && b !== 'Exalted Orb' && window.BUD.SITE[b] !== (c.price || {}).currency ? window.BUD.fromEx(c.ex, b, S0 && S0.craftCur) : null, L = [(c.price || {}).currency === 'exalted' ? '' : `${nf(c.ex)} ex`, v != null ? `${window.BUD.nf(v)} ${window.BUD.SHORT[b]}` : ''].filter(Boolean); return L.length ? `<small>≈ ${esc(L.join(' · '))}</small>` : ''; };
const noRateTxt = c => c === '*' ? '<p class="empty-note">Les taux de poe.ninja sont introuvables pour l\'instant : c\'est le site de trade qui a comparé les prix à ton budget.</p>' : c ? `<p class="empty-note">Le taux de ${esc(window.BUD.CURS.find(x => x.toLowerCase() === c.toLowerCase()) || c)} est introuvable pour l'instant : seules les annonces vendues dans cette currency sont montrées.</p>` : '';
function offerRow(c, sl) {
  return `<article class="offer ${RAR[c.rarity] || ''}">${c.icon ? `<img src="${esc(c.icon)}" alt="">` : '<div class="noimg"></div>'}<div class="ob"><b>${esc(c.name)}</b><small>${esc(c.base || '')}</small>
    <div class="og">${c.dps > 0.1 ? `<em class="d">+${c.dps.toFixed(1)} % dégâts</em>` : c.dps < -0.1 ? `<em class="neg">${c.dps.toFixed(1)} % dégâts</em>` : ''}${c.ehp > 0.1 ? `<em class="e">+${c.ehp.toFixed(1)} % survie</em>` : c.ehp < -0.1 ? `<em class="neg">${c.ehp.toFixed(1)} % survie</em>` : ''}${c.life ? `<em>${c.life > 0 ? '+' : ''}${Math.round(c.life)} vie</em>` : ''}${(c.ech || []).filter(y => window.ECH.isRes(y.k) || y.bad).map(y => `<em class="${y.bad ? 'neg' : ''}">${esc(window.ECH.say(y))}</em>`).join('')}</div></div>
    <div class="op"><b>${c.price ? esc(c.price.amount + ' ' + c.price.currency) : '?'}</b>${exBud(c)}${c.seller ? `<button class="hdo" data-open="${esc(JSON.stringify({ seller: c.seller, base: c.base, name: c.name, rarity: c.rarity, slot: typeof sl === 'string' ? sl : undefined, price: c.price ? { amount: c.price.amount, currency: c.price.currency } : undefined, wide: c.wide ? 1 : undefined }))}" title="Ouvre cette annonce sur le site officiel : clique ensuite sur « Travel to Hideout »">🏠 Hideout</button>` : ''}${c.whisper ? `<button data-q="${esc(c.whisper)}" title="Copie la demande d'achat : colle-la dans le chat du jeu">✉ Copier</button>` : ''}</div></article>`;
}
function tsResults(s) {
  const T = s.tsearch, A = s.trade || {}, R = (A.res || {})[appSel];
  let h = '';
  if (A.busy) h += `<p class="wait">Suggestion automatique en cours…</p>`;
  if (R && R.list) h += noRateTxt(R.noRate) + `<h4>Suggestion auto${R.budget ? ' · ' + esc(window.BUD.txt(R.budget)) : ''}</h4>` + (R.list.length ? '<div class="offers">' + R.list.map(c => offerRow(c, appSel)).join('') + '</div>' : `<p class="empty-note">Rien de mieux que ta pièce${R.budget ? ' pour ' + esc(window.BUD.txt(R.budget)) : ''}.</p>`);
  if (R && R.err) h += `<p class="wait">Erreur : ${esc(R.err)}</p>`;
  if (T && T.busy) h += '<p class="wait">Recherche en cours…</p>';
  else if (T && T.err) h += `<p class="wait">Erreur : ${esc(T.err)}</p>`;
  else if (T && T.list) { const A1 = T.list.filter(c => !c.wide), A2 = T.list.filter(c => c.wide), sec = L => '<div class="offers">' + L.map(c => offerRow(c)).join('') + '</div>';
    h += noRateTxt(T.noRate) + `<h4>${T.total} en vente${(T.wide || []).length ? ' avec tous tes filtres' : ''}</h4>` + (T.list.length ? (A1.length ? sec(A1) : '') + (A2.length ? `<h4>Recherche élargie : ${esc([...new Set(A2.map(c => c.wide))].join(' ; '))}</h4>` + sec(A2) : '') + (T.more ? `<button class="tmore" data-tmore="1">${T.moreBusy ? 'Chargement…' : '20 résultats de plus'}</button>` : '') : `<p class="empty-note">${T.more ? `Les premières annonces dépassent ton budget une fois converties. <button class="tmore" data-tmore="1">${T.moreBusy ? 'Chargement…' : '20 résultats de plus'}</button>` : 'Aucun résultat, même en élargissant.'}</p>`); }
  return h;
}
// Gemmes : comme le panneau de compétences du jeu — une gemme, ses emplacements de support
function iconOf(s, it, rar) {
  // rares/uniques : la 2e ligne est la base ; magiques/normaux : la base est dans le nom
  const base = rar === 'Rare' || rar === 'Unique' ? it.base : '';
  const I = s.icons || {}, key = (rar === 'Unique' ? it.name : base || it.name || '').toLowerCase();
  if (I[key]) return I[key];
  if (key && !iconAsked[key] && window.ov.wantIcon) { iconAsked[key] = 1; window.ov.wantIcon({ base, unique: rar === 'Unique' ? it.name : '', name: it.name }); }
  return '';
}
// Améliorer un objet : quelle monnaie utiliser, d'après sa rareté, ses emplacements libres et ses stats
const WANT = {
  arme: [['Dégâts physiques %', 'P', /increased Physical Damage/i], ['Dégâts plats', 'P', /^Adds .* Damage$/i], ['Vitesse d\'attaque', 'S', /Attack Speed/i], ['+niveaux projectiles', '?', /Level of all (Projectile|Attack)/i], ['Critique', 'S', /Critical/i]],
  carquois: [['+niveaux projectiles', '?', /Level of all Projectile/i], ['Dégâts plats aux attaques', 'P', /Adds .* to Attacks/i], ['Vitesse d\'attaque', 'S', /Attack Speed/i], ['Critique', 'S', /Critical/i]],
  gants: [['Dégâts plats aux attaques', 'P', /Adds .* to Attacks/i], ['Vie', 'P', /maximum Life/i], ['Résistances', 'S', /Resistance/i], ['Vitesse d\'attaque', 'S', /Attack Speed/i], ['Dextérité', 'S', /Dexterity/i]],
  casque: [['Vie', 'P', /maximum Life/i], ['Évasion', 'P', /Evasion/i], ['Résistances', 'S', /Resistance/i], ['Dextérité', 'S', /Dexterity/i]],
  torse: [['Vie', 'P', /maximum Life/i], ['Évasion', 'P', /Evasion/i], ['Résistances', 'S', /Resistance/i], ['Dextérité', 'S', /Dexterity/i]],
  bottes: [['Vitesse de déplacement', 'P', /Movement Speed/i], ['Vie', 'P', /maximum Life/i], ['Résistances', 'S', /Resistance/i], ['Dextérité', 'S', /Dexterity/i]],
  amulette: [['+niveaux projectiles', '?', /Level of all Projectile/i], ['Vie', 'P', /maximum Life/i], ['Résistances', 'S', /Resistance/i], ['Dextérité', 'S', /Dexterity/i]],
  anneau1: [['Dégâts plats aux attaques', 'P', /Adds .* to Attacks/i], ['Vie', 'P', /maximum Life/i], ['Résistances', 'S', /Resistance/i], ['Vitesse d\'attaque', 'S', /Attack Speed/i]],
  ceinture: [['Vie', 'P', /maximum Life/i], ['Résistances', 'S', /Resistance/i], ['Force/Dex', 'S', /Strength|Dexterity/i]],
};
WANT.anneau2 = WANT.anneau1;
function craftAdvice(s, sel, text, lv) {
  // c'est l'objet qui dit si c'est une arme, pas la main qui la tient
  const MA = window.MAINS, cls = MA.clsOf(text), isW = MA.isW(cls), slot = isW ? 'arme' : MA.b0(sel);
  const rar = (text.match(/^Rarity: (\w+)/m) || [])[1] || 'Normal';
  const ilvl = +((text.match(/^Item Level: (\d+)/m) || [])[1] || 0), q = +((text.match(/^Quality: \+?(\d+)/m) || [])[1] || 0);
  const L = String(text).split(/\r?\n/).map(l => l.trim());
  const affix = []; for (let i = 0; i < L.length; i++) { const h = L[i].match(/^\{ ?(Prefix|Suffix) Modifier/); if (!h) continue; const line = L[i + 1] || ''; const ranges = [...line.matchAll(/(-?[\d.]+)\((-?[\d.]+)-(-?[\d.]+)\)/g)].map(m => { const v = +m[1], a = +m[2], b = +m[3]; return b > a ? (v - a) / (b - a) : 1; }); affix.push({ k: h[1][0], line: line.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, ''), roll: ranges.length ? ranges.reduce((x, y) => x + y, 0) / ranges.length : null }); }
  const adv = affix.length > 0 || rar === 'Normal';
  const nP = affix.filter(a => a.k === 'P').length, nS = affix.filter(a => a.k === 'S').length;
  const stg = window.OV_STAGE || 'camp', EXTRA = { maps: { amulette: [['+niveaux projectiles', '?', /Level of all Projectile/i], ['Spirit', 'S', /to Spirit/i]], casque: [['Évasion', 'P', /Evasion/i]], ceinture: [['Force', 'S', /Strength/i]] }, end: { amulette: [['+niveaux projectiles', '?', /Level of all Projectile/i], ['Spirit', 'S', /to Spirit/i], ['Critique', 'S', /Critical/i]], casque: [['Bouclier (ES)', 'P', /Energy Shield/i]], ceinture: [['Force', 'S', /Strength/i]] } };
  const P0 = window.PROFIL.forSlot(sel, profNow(s), s.items), PR = isW ? { ...P0, arme: cls } : P0, ST = window.PROFIL.STAT, wp = slot === 'arme' && PR.arme && !window.PROFIL.CASTER.test(PR.arme), bow = PR.arme === 'Bows' && PR.kind === 'a';
  const byP = bow ? null : wp ? WANT.arme.filter(w => w[0] !== '+niveaux projectiles') : [...(slot === 'bottes' ? [WANT.bottes[0]] : []), ...window.PROFIL.want(slot, PR).slice(0, 5).map(k => [ST[k][2], ST[k][4], k === 'res' ? /Resistance/i : k === 'life' ? /maximum Life/i : k === 'es' ? /Energy Shield/i : ST[k][5]])];
  const W = [...(bow ? (EXTRA[stg] || {})[slot] || [] : []), ...(byP || WANT[slot] || [])].filter((w, i, a) => a.findIndex(x => x[0] === w[0]) === i), has = W.map(w => [w, affix.some(a => w[2].test(a.line)) || (!adv && w[2].test(text))]);
  const missing = has.filter(x => !x[1]).map(x => x[0]);
  const C = s.cur || {}, cost = n => C[n] != null ? `<em>${nf(C[n])} ex</em>` : '';
  const steps = [];
  const maxA = rar === 'Magic' ? 1 : 3;
  if (rar === 'Normal') { steps.push(['Orb of Alchemy', '→ rare, 4 stats']); steps.push(['Orb of Transmutation', '→ magique, 1 stat']); }
  else if (rar === 'Magic') {
    const n = nP + nS;
    if (n < 2) steps.push(['Orb of Augmentation', '+1 stat']);
    steps.push(['Regal Orb', '→ rare, +1 stat']);
  } else if (rar === 'Rare') {
    const openP = 3 - nP, openS = 3 - nS;
    if (openP + openS > 0) steps.push(['Exalted Orb', `+1 stat · libre ${openP}P/${openS}S${missing.length ? ' · espoir : ' + (missing.filter(m => m[1] === '?' || (m[1] === 'P' ? openP : openS) > 0).map(m => m[0].toLowerCase()).join(', ') || '—') : ''}`]);
    else steps.push(['Chaos Orb', 'change 1 stat au hasard']);
    const bad = affix.filter(a => !W.some(w => w[2].test(a.line)));
    if (bad.length && openP + openS === 0) steps.push(['Orb of Annulment', `−1 stat au hasard · ${bad.length} inutile${bad.length > 1 ? 's' : ''}`]);
    const rolls = affix.filter(a => a.roll != null); const avg = rolls.length ? rolls.reduce((x, y) => x + y.roll, 0) / rolls.length : null;
    if (avg != null && avg < 0.6 && ilvl >= 60) steps.push(['Divine Orb', `relance les valeurs · jets à ${Math.round(avg * 100)} %`]);
  }
  if (rar !== 'Unique' && q < 20) steps.push([slot === 'arme' ? "Blacksmith's Whetstone" : "Armourer's Scrap", `qualité ${q} → 20 %`]);
  if (rar === 'Rare') steps.push(['Vaal Orb', 'corrompt · en dernier']);
  const ways = pathsHtml(s, text, slot, text, 'full');
  const affList = ways ? '' : affix.length ? `<ul class="aff">${affix.map(a => `<li class="${a.k}"><i>${a.k === 'P' ? 'Préfixe' : 'Suffixe'}</i><span>${esc(a.line)}</span>${a.roll != null ? `<b class="${a.roll > 0.8 ? 'hi' : a.roll < 0.4 ? 'lo' : ''}">${Math.round(a.roll * 100)} %</b>` : ''}</li>`).join('')}${Array.from({ length: Math.max(0, maxA - nP) }, () => '<li class="P free"><i>Préfixe</i><span>libre</span></li>').join('')}${Array.from({ length: Math.max(0, maxA - nS) }, () => '<li class="S free"><i>Suffixe</i><span>libre</span></li>').join('')}</ul>` : (rar === 'Normal' ? '' : '');
  return `<div class="craft"><p class="meta">${rar === 'Normal' ? 'Objet normal' : rar === 'Magic' ? 'Objet magique' : rar === 'Rare' ? 'Objet rare' : 'Objet unique'} · ilvl ${ilvl || '?'}${ilvl && ilvl < lv ? ' <span class="warnc">⚠ bas</span>' : ''}</p>
    <h4>Le build veut</h4><div class="checks">${has.map(([w, ok]) => `<span class="${ok ? 'y' : 'n'}">${ok ? '✓' : '✗'} ${esc(w[0])}${w[1] !== '?' ? ` <small>${w[1] === 'P' ? 'préfixe' : 'suffixe'}</small>` : ''}</span>`).join('')}</div>
    ${affList}
    ${ways || `<h4>${rar === 'Unique' ? 'Unique' : 'Monnaies'}</h4>`}<ol class="steps">${(ways ? steps.filter(([n]) => /Divine|Scrap|Whetstone/.test(n)) : steps).map(([n, d]) => `<li><b>${esc(n)}</b>${cost(n)}<p>${esc(d)}</p></li>`).join('') || (ways ? '' : '<li>Rien à faire de rentable sur cet objet.</li>')}</ol></div>`;
}
// pour « Craft en cours » (craft.js) : à quelle pièce portée comparer, et le chemin conseillé
window.CP_SLOT = (s, li) => { const c = ((/^Item Class: (.+)$/m.exec(li.text || '') || [])[1] || '').trim(), x = li.pob && li.pob.length ? bestSlot(li) : null; return x ? SLOTN2[x.slot] : (SLOTC[c] || [])[0]; };
window.CP_OPT = (s, slot) => ({ ...cpOpt(s, slot, (s.items || {})[slot]), res: (s.pob || {}).base });
function buyPanel(s, slot) {
  const T = s.trade || {}, R = (T.res || {})[slot];
  const SL = { arme: 'arme', carquois: 'carquois', casque: 'casque', torse: 'torse', gants: 'gants', bottes: 'bottes', amulette: 'amulette', anneau1: 'anneau', anneau2: 'anneau', ceinture: 'ceinture' };
  let h = `<div class="buy"><label>Budget par objet <input id="budget" type="number" min="1" value="${budget}"> ex</label>
    <div class="buyb"><button data-buy="${slot}" ${T.busy ? 'disabled' : ''}>Chercher un meilleur ${SL[slot]}</button><button data-buy="*" class="alt" ${T.busy ? 'disabled' : ''}>Tout l'équipement</button></div>`;
  if (T.busy) h += `<p class="wait">Recherche sur le trade${T.cur ? ' : ' + SL[T.cur] : ''}… (le site impose une pause entre deux recherches)</p>`;
  if (R && R.err) h += `<p class="wait">Erreur : ${esc(R.err)}</p>`;
  else if (R && R.list) {
    if (!R.list.length) h += `<p class="empty-note">Rien de mieux trouvé pour ${R.budget} ex parmi ${R.total} annonces. Monte le budget ou reviens plus tard.</p>`;
    h += R.list.map((c, i) => `<article class="offer ${RAR[c.rarity] || ''}">${c.icon ? `<img src="${esc(c.icon)}" alt="">` : '<div class="noimg"></div>'}<div class="ob"><b>${esc(c.name)}</b><small>${esc(c.base || '')}</small>
      <div class="og">${c.dps > 0.1 ? `<em class="d">+${c.dps.toFixed(1)} % dégâts</em>` : c.dps < -0.1 ? `<em class="neg">${c.dps.toFixed(1)} % dégâts</em>` : ''}${c.ehp > 0.1 ? `<em class="e">+${c.ehp.toFixed(1)} % survie</em>` : c.ehp < -0.1 ? `<em class="neg">${c.ehp.toFixed(1)} % survie</em>` : ''}${c.life ? `<em>${c.life > 0 ? '+' : ''}${Math.round(c.life)} vie</em>` : ''}${(c.ech || []).filter(y => window.ECH.isRes(y.k) || y.bad).map(y => `<em class="${y.bad ? 'neg' : ''}">${esc(window.ECH.say(y))}</em>`).join('')}</div></div>
      <div class="op"><b>${c.price ? esc(c.price.amount + ' ' + c.price.currency) : '?'}</b>${c.ex != null ? `<small>≈ ${nf(c.ex)} ex</small>` : ''}${c.whisper ? `<button data-q="${esc(c.whisper)}" title="Copie la demande d'achat : colle-la dans le chat du jeu">✉ Copier</button>` : ''}</div></article>`).join('');
    if (R.list.length) h += '<p class="hint2">« Copier le message » copie la demande d\'achat : colle-la dans le chat du jeu (Entrée, Ctrl+V) pour contacter le vendeur.</p>';
  }
  return h + '</div>';
}
let offOpen = false;
// support taillé pour CE sort (le même support peut servir à un autre)
const cutFor = (GL, GD) => (w, n) => GL.some(g => g.n === w && GD[g.k] && targets(g.on).some(t => t === n || !/, dans /.test(t + n) && matchSkill(n, [t])));
function appGems(s, lv) {
  const GL = gemList(), GD = gemDone(s, GL), E = expected(lv), cut = cutFor(GL, GD), HD = s.viewing ? [] : s.hid || [];
  const SU = s.setup || {}, SP = s.pobSup, names = [...new Set([...Object.keys(SU), ...[...new Set(GL.filter(g => (g.t === 'C' || g.t === 'E') && GD[g.k] && g.from <= lv).map(g => g.n))]])];
  const guideOnly = E.sk.filter(k => !inGem(lv, k) && !names.some(n => matchSkill(n, [k]))); names.push(...guideOnly);
  const offs = [], rows = names.filter(n => !HD.includes(n) && (SU[n] || !inGem(lv, n))).map(n => {
    const key = matchSkill(n, Object.keys(E.sup)), want = slotsOf(E, lv, key), real = (SU[n] || {}).sup, isM = s.pob && (s.pob.main === n || s.pob.main === 'Squire : ' + n), isSq = window.ALLY && window.ALLY.st(s).sk.includes(n), nS = SU[n] ? (SU[n].sockets || 0) : want.length;
    const inGuide = !!matchSkill(n, E.sk) || !!key, lvl = gemLevel((s.gems || {})[n] || '') || '?';
    const spirit = GL.some(g => g.n === n && g.t === 'E');
    const sockets = real ? real.map(w => `<div class="sock have"><i></i><span>${esc(w)}<small>✓ lu</small></span></div>`).join('') + Array.from({ length: Math.max(0, nS - real.length) }, () => '<div class="sock free"><i></i><span>libre<small>ou support pas encore lu</small></span></div>').join('') : Array.from({ length: Math.max(nS, 1) }, (_, i) => { const w = want[i]; if (!nS) return ''; return w ? `<div class="sock ${cut(w.w, w.on) ? 'have' : 'cut'}"><i></i><span>${esc(w.w)}<small>${w.sk ? 'compétence · ' : w.of ? `pour ${esc(w.of)} · ` : ''}${cut(w.w, w.on) ? '✓ taillé' : 'à tailler'}</small></span></div>` : '<div class="sock free"><i></i><span>libre<small>rien de conseillé</small></span></div>'; }).join('');
    const next = want[nS] ? `<div class="sock next"><i></i><span>${esc(want[nS].w)}<small>prochain emplacement</small></span></div>` : '';
    const best = SP && SP.skill === n ? (SP.list || []).filter(x => x.dps > 0.5)[0] : null;
    const plus = gemPlus((s.gems || {})[n] || ''), art = `<article class="skill ${inGuide ? '' : 'off'}"><div class="gem ${spirit ? 'sp' : ''}"><i></i><div><b>${esc(n)}</b><small>${guideOnly.includes(n) ? 'pas encore lu' : `niveau ${lvl}${plus ? ` <i class="gp1">+${plus} du stuff</i>` : ''}`}${isSq ? ' · ton Squire' : ''}</small></div>${SU[n] && !spirit ? `<button class="star ${isM ? 'on' : ''}" data-ms="${esc(n)}" title="Mon sort pour les packs">Packs</button><button class="star ${s.pob && (s.pob.boss === n || s.pob.boss === 'Squire : ' + n) ? 'on' : ''}" data-ms="${esc(n)}" data-role="boss" title="Mon sort pour les boss">Boss</button>` : ''}${s.viewing ? '' : `<button class="x" data-ds="${esc(n)}" title="Retirer de la liste">✕</button>`}</div><div class="socks">${sockets}${next}</div>${best ? `<p class="pobtip">Path of Building : <b>${esc(best.name)}</b> ajoute ${best.dps.toFixed(1)} % de dégâts${best.replace ? ` à la place de ${esc(best.replace)}` : ''}.</p>` : ''}</article>`;
    if (inGuide) return art; offs.push(art); return '';
  }).join('') || '<p class="empty-note">En jeu : survole un sort + 1</p>';
  const ul = s.lastItem, unc = ul && ul.uncut && Date.now() - ul.at < 60000 ? uncutCard(s, lv, GL, GD, ul.text) : '';
  const bands = window.CAMPAIGN.GEMS; const cb = bands.findIndex(x => lv >= x.from && lv <= x.to); const bi = gemBand >= 0 ? gemBand : Math.max(0, cb);
  const B = bands[bi], list = GL.filter(g => g.from === B.from);
  const nx = nextGem(GL, GD, lv);
  const TY = { C: 'compétence', S: 'support', E: 'spirit' };
  return `<div class="gp">
    <section class="setup"><h3>Tes compétences</h3>${s.viewing ? '' : '<p class="bnote">En jeu : survole un sort + 1, puis chacun de ses supports + 1. Packs et Boss = les sorts qui servent à calculer tes dégâts.</p>'}${unc}${rows}${offs.length ? `<button class="offs" data-offs="1">${offOpen ? '▾' : '▸'} Plus utiles à ce niveau (${offs.length})</button>${offOpen ? offs.join('') : ''}` : ''}${HD.length ? `<p class="hidl">Retirés : ${HD.map(n => `<button data-rs="${esc(n)}" title="Remettre dans la liste">${esc(n)} ↺</button>`).join('')}</p>` : ''}</section>
    <section class="cut"><h3>Ordre de taille</h3>${nx ? `<div class="nextgem ${nx.t}"><small>À tailler maintenant</small><b>${esc(nx.n)}</b>${nx.on ? `<span>pour ${esc(nx.on)}</span>` : ''}</div>` : ''}
      <nav class="bands">${bands.map((x, i) => `<button data-band="${i}" class="${i === bi ? 'on' : ''}${i === cb ? ' now' : ''}">${x.from}–${x.to > 90 ? 'maps' : x.to}</button>`).join('')}</nav>
      <p class="bnote">${esc(B.note)}</p>${B.boss ? `<div class="bossc"><h4>Combo boss</h4><ol>${B.boss.map(c => `<li><b>${esc(c[0])}</b>${c[1] ? `<span>${esc(c[1])}</span>` : ''}</li>`).join('')}</ol></div>` : ''}
      <ol class="cutlist">${list.map(g => `<li class="${g.t} ${GD[g.k] ? 'done' : ''} ${g === nx ? 'now' : ''}" data-g="${esc(g.k)}" data-gv="${GD[g.k] ? 0 : 1}"><i></i><b>${esc(g.n)}</b><span>${g.on ? onW(g) + ' ' + esc(g.on) : TY[g.t]}</span></li>`).join('')}</ol>
      </section></div>`;
}
function appTree(s) {
  if (window.ASCTREE && window.ASCDATA) { try { return window.ASCTREE.render(s, (window.BUILDS || {})[window.BUILD_CUR]); } catch (e) { console.error('arbre ascendance', e); } }
  const B = (window.BUILDS || {})[window.BUILD_CUR], P = new Set(s.passives || []), n = [...P].filter(p => /^Ascendancy/i.test(p)).length;
  if (!B || !B.asc) return `<p class="empty-note">${n ? `${n} nœuds d'ascendance pris sur ce perso. ` : ''}Pas de plan d'ascendance : aucun build choisi.</p>`;
  const nx = B.asc.findIndex(a => !P.has(a.k)), W = ['Trial of the Sekhemas, acte 2', 'The Trial of Chaos, acte 3', 'Après la campagne, refais un Trial', 'En endgame, dernier Trial'];
  return `<div class="ascp">${B.asc.map((a, i) => { const d = P.has(a.k); return `<section class="${d ? 'done' : i === nx ? 'now' : ''}"><small>${i ? i + 1 + 'e' : '1re'} ascendance${d ? ' · prise' : i === nx ? ' · la prochaine' : ''}</small><h3>${esc(a.n)}</h3><p>${esc(a.why || '')}</p>${a.ch ? `<p class="ch">Choix : ${esc(a.ch)}</p>` : ''}${a.via ? `<p class="via">${esc(a.via[0].toUpperCase() + a.via.slice(1))}</p>` : ''}<footer>${d ? '✓ Fait' : W[i] || ''}</footer></section>`; }).join('')}</div>`;
}
function appCamp(s) {
  return '<div class="camp">' + ACTS.map(a => { const items = []; a.zones.forEach((z, zi) => (z.r || []).forEach((r, j) => items.push({ z, zi, r, j, st: rstatus(s, a, zi, z, j) }))); const ms = items.filter(o => o.st === 'miss' || o.st === 'missf'), miss = ms.filter(o => SURE(o.r)).length, chk = ms.length - miss, done = items.filter(o => o.st === 'done' || o.st === 'auto').length;
    return `<section><h3>Acte ${a.n}<span>${done}/${items.length}${miss ? ` · <em>${miss} oubliée${miss > 1 ? 's' : ''}</em>` : ''}${chk ? ` · <em class="q">${chk} à vérifier</em>` : ''}</span></h3><ul>${items.map(o => `<li class="c-${o.r[0]} st-${o.st} ${SURE(o.r) ? '' : 'chk'}" data-k="${esc(rkey(a, o.z, o.j))}" title="${o.st === 'auto' ? 'Détecté dans le journal du jeu' : SURE(o.r) ? '' : 'Le jeu ne le dit pas : clique pour cocher'}"><i></i><b>${esc(((window.QUEST || {})[o.z.z + '|' + o.j] || [])[2] || short(o.r))}</b><span>${esc(o.z.z)}</span>${(q => q ? `<p>${esc(q[1])}${q[0] ? `<small>Quête : ${esc(q[0])}</small>` : ''}</p>` : '')((window.QUEST || {})[o.z.z + '|' + o.j])}</li>`).join('')}</ul></section>`; }).join('') + '</div>';
}
// ---- Diagnostic dégâts : gain avec un rare correct de ton niveau, pièce par pièce ----
const DSL = { arme: 'Arme', carquois: 'Carquois', gants: 'Gants', anneau1: 'Anneau', amulette: 'Amulette' };
let diagAsked = 0, diagSeen = 0;   // diagSeen : un résultat a été affiché ; s'il disparaît (choix d'arme, étape), on redemande
// « Aller au marché » : recherche officielle déjà remplie (niveau du perso, mieux que la pièce portée)
const frArm = (s, id) => { const P = window.PROFIL.forSlot(id, profNow(s), s.items), a = window.MAINS.b0(id) === 'arme', c = a ? P.arme : P.off, two = window.MAINS.isW(P.off) && P.off === P.arme; return (c && c !== 'none' ? window.PROFIL.FR[c] + (!a && two ? ', main secondaire' : '') : a ? 'Arme' : 'Main secondaire') + (window.MAINS.setOf(id) === 2 ? ' (set 2)' : ''); };
const SQN = { sq_arme: 'Arme du Squire', sq_carquois: 'Main secondaire du Squire', sq_casque: 'Casque du Squire', sq_torse: 'Torse du Squire', sq_gants: 'Gants du Squire', sq_bottes: 'Bottes du Squire' };
const slotName = (s, id) => SQN[id] ? SQN[id] : window.MAINS.hand(id) ? frArm(s, id) : DSL[id] || { casque: 'Casque', torse: 'Torse', bottes: 'Bottes', ceinture: 'Ceinture' }[id] || id;
// type d'arme recherché : celui du build, sinon celui de l'objet porté ; la personne peut le changer, et le choisit quand rien ne le dit
function weapPick(s) {
  const P = profNow(s), F = window.PROFIL.FR, M = s.weap || {}, A = { ...profAuto(s), off: window.PROFIL.profil({ ...s, weap: { arme: M.arme } }, s.charLevel || 1).off }, opt = (L, m, a) => `<option value="">${a ? 'Auto : ' + esc(F[a]) : 'À choisir'}</option>` + L.map(c => `<option value="${c}" ${m === c ? 'selected' : ''}>${esc(F[c])}</option>`).join('');
  const offs = [...(P.arme ? window.MAINS.offs(P.arme, (P.N || {}).gb) : ['Shields', 'Bucklers', 'Foci']), 'none'];
  return `<div class="wpick"><label class="${P.arme ? '' : 'ask'}">${P.arme ? 'Arme du build' : 'Quelle arme pour ce build ?'} <select data-wp="arme">${opt(P.opts, M.arme, A.arme)}</select></label><label class="${P.off ? '' : 'ask'}">${P.off ? 'Main secondaire' : 'Et dans l\'autre main ?'} <select data-wp="off">${opt([...new Set(M.off ? [...offs, M.off] : offs)], M.off, A.off)}</select></label></div>`;
}
// ---- le perso après l'échange (echange.js) ----
const echOf = (s, id) => window.ECH.plan(id, { ...(s.items || {}), ...((s.items || {})[id] ? { [id]: window.BRUT.raw(s.items[id]) } : {}) }, s.pob && s.pob.ok !== false && s.pob.base);
const EAB = { S: 'Force', D: 'Dex', I: 'Int' };
// pièces jamais lues, ou pas identifiées : leurs lignes manquent dans les totaux
const unread = s => DOLL.filter(([id]) => !(id === 'carquois' && ['none', null].includes(profNow(s).off)) && (!(s.items || {})[id] || isUnid(s.items[id]))).map(([id]) => id === 'anneau1' ? 'Anneau 1' : slotName(s, id));
// un bon jet de résistance trouvable à ce niveau (milieu du deuxième meilleur tier)
const resRoll = (k, lv) => { const g = { fire: 'FireResistance', cold: 'ColdResistance', light: 'LightningResistance' }[k], L = Object.values((window.CRAFT || {}).mods || {}).filter(m => m.g === g && m.l <= lv && /^\+\((\d+)-(\d+)\)% to \w+ Resistance$/.test(m.x)).sort((a, b) => b.l - a.l), m = L[1] || L[0], q = m && /\((\d+)-(\d+)\)/.exec(m.x); return q ? Math.round((+q[1] + +q[2]) / 2) : 0; };
function resCard(s) {
  const H = window.ECH, b = s.pob && s.pob.ok !== false && s.pob.base; if (!b || b.FireResist == null) return '';
  const lv = s.charLevel || 1, cur = H.EL.map(k => [k, window.NOEUDS.res(b, k)]).sort((a, c) => a[1] - c[1]), [lo, v] = cur[0], miss = unread(s), NS = window.NOEUDS.say(b.N);
  const line = [...cur, ...(window.NOEUDS.isDead(b.N, 'chaos') ? [['chaos', 100]] : [])].map(([k, x]) => `<span class="${x < 0 ? 'm' : x >= H.CAP ? 'p' : ''}">${H.FR[k]} ${window.NOEUDS.isDead(b.N, k) ? 'immunisé' : x + ' %'}</span>`).join('');
  const warn = miss.length ? `<p class="rmiss">⚠ Pas lu : ${esc(miss.join(', ').toLowerCase())}. Survole ${miss.length > 1 ? 'ces pièces' : 'cette pièce'} et scanne-${miss.length > 1 ? 'les' : 'la'}, sinon les totaux sont faux.</p>` : '', tree = NS.length ? `<p class="rtree">Ton arbre change ce qui est utile : ${NS.map(z => `<b>${esc(z.n)}</b> rend inutile : ${esc(z.L.join(', '))}`).join(' ; ')}. Les notes, les recherches et le craft en tiennent compte.</p>` : '';
  if (v >= H.CAP) return `<section class="rcard"><h3>Résistances</h3><div class="rnow">${line}</div><p>Toutes au maximum : garde ce que donne chaque pièce que tu changes.</p>${tree}${warn}</section>`;
  // la pièce à changer : celle qui n'a rien d'important à perdre, et pas déjà la résistance qui manque
  const roll = resRoll(lo, lv), C = ['gants', 'bottes', 'casque', 'torse', 'ceinture', 'anneau1', 'anneau2', 'amulette'].filter(id => (s.items || {})[id] && !isUnid(s.items[id])).map(id => { const E = echOf(s, id), cost = E.keep.reduce((a, x) => a + (H.isAttr(x.k) || x.k === 'spirit' ? 25 : x.min), 0) + (/^Rarity: Unique/m.test(s.items[id]) ? 60 : 0) + E.life * 0.3 + Math.max(0, E.G[lo]); return { id, E, cost }; }).sort((a, c) => a.cost - c.cost), T = C[0];
  if (!T || !roll) return `<section class="rcard"><h3>Résistances</h3><div class="rnow">${line}</div>${tree}${warn}</section>`;
  const nm = id => id === 'anneau1' ? 'Anneau 1' : slotName(s, id), K = T.E.keep.filter(x => x.k !== lo), to = T.E.after[lo] + Math.max(roll, T.E.G[lo]);
  const res = [`${H.FR[lo]} ${v} → ${Math.min(H.CAP, to)}`, ...K.map(x => `${H.FR[x.k]} ${T.E.before[x.k]} → ${T.E.before[x.k]}`)].join(', ');
  return `<section class="rcard"><h3>Résistances</h3><div class="rnow">${line}</div><p>${H.FR[lo]} est la plus basse. La pièce à changer : <b>${esc(nm(T.id).toLowerCase())}</b>, ${K.length ? `en gardant ${esc(H.keepTxt(K))}` : 'tu n\'y perds aucune résistance ni attribut utile'}.</p><p class="rto">${esc(res)}</p>${mkBtn(s, T.id, 'dfix')}${tree}${warn}</section>`;
}
// sous une pièce : ce que la remplaçante doit donner, sinon ce qui tombe
function keepLine(s, id) {
  const E = (s.items || {})[id] && !isUnid(s.items[id]) ? echOf(s, id) : null; if (!E || !E.keep.length) return ''; const H = window.ECH;
  return `<p class="kpl">À garder : ${E.keep.map(x => `<span title="Sans cette ligne : ${H.FR[x.k]} ${E.before[x.k]} → ${E.after[x.k]}${H.isAttr(x.k) ? ', il en faut ' + E.need[x.k] : ''}">${EAB[x.k] || H.FR[x.k]} ${x.min}${H.isRes(x.k) ? ' %' : ''}${E.after[x.k] < 0 || H.isAttr(x.k) ? ' ⚠' : ''}</span>`).join(', ')}</p>`;
}
const profAuto = s => window.PROFIL.profil({ ...s, weap: {} }, s.charLevel || 1);
function mkBtn(s, id, cls) { const q = window.MAINS.hand(id) ? window.PROFIL.forSlot(id, profNow(s), s.items)[window.MAINS.b0(id) === 'arme' ? 'arme' : 'off'] : 'ok'; if (q === 'none') return ''; if (!q) return `<button class="${cls}" disabled title="Choisis d'abord le type, en haut de la page">À choisir</button>`; const M = s.mk && s.mk.slot === id ? s.mk : null; return `<button class="${cls}" data-upmk="${id}" title="Cherche des annonces vraiment meilleures pour ton perso, dans ton budget">${M && M.kind === 'wait' ? 'Recherche…' : cls === 'smk' ? '🔍 Marché' : '🔍 Chercher au marché'}</button>`; }
function mkNote(s) {
  const M = s.mk; if (!M || M.kind === 'wait' || Date.now() - M.at > (M.kind === 'list' ? 1800000 : 120000)) return ''; const n = M.slot === 'anneau1' ? 'Anneau 1' : M.slot === 'anneau2' ? 'Anneau 2' : slotName(s, M.slot);
  if (M.kind === 'list') return mkList(s, M, n);
  return `<p class="mknote ${M.kind}">${M.kind === 'ok' ? `<b>${n}</b> : marché ouvert dans ton navigateur. Niveau ${M.lv} maximum${M.txt && !/^avec/.test(M.txt) ? '' : ', mieux que ta pièce'}${M.txt ? ', ' + esc(M.txt) : ''}${M.n != null ? `, ${M.n >= 10000 ? 'plus de 10 000' : nf(M.n)} annonces` : ''}.${(M.keep || []).length ? ` Gardé de ta pièce : ${esc(window.ECH.keepTxt(M.keep))}.` : ''}${(M.drop || []).length ? ` ⚠ À vérifier toi-même, le site limite les filtres : ${esc(window.ECH.keepTxt(M.drop))}.` : ''}` : M.kind === 'none' && (M.keep || []).length ? `<b>${n}</b> : rien de mieux qui garde ${esc(window.ECH.keepTxt(M.keep))} au niveau ${M.lv}. Change plutôt une autre pièce.` : M.kind === 'none' ? `<b>${n}</b> : rien de mieux en vente que tu puisses porter au niveau ${M.lv}.` : `<b>${n}</b> : ${esc(M.err)}.`}</p>`;
}
// résultat d'une recherche : ce qu'elle demande et pourquoi, puis les annonces meilleures que la pièce portée
function mkList(s, M, n) {
  const H = window.ECH, B = M.b ? ' pour ' + esc(window.BUD.txt(M.b)) + ' maximum' : '', g = w => [w.dps >= 0.5 ? `+${w.dps.toFixed(0) === '0' ? '1' : w.dps.toFixed(0)} % dégâts` : '', w.ehp >= 0.5 ? `+${w.ehp.toFixed(0) === '0' ? '1' : w.ehp.toFixed(0)} % survie` : ''].filter(Boolean).join(', ');
  const why = `Je cherche${B}, niveau ${M.lv} au plus : ${M.mode === 'arme' ? `plus de dégâts par seconde que les ${M.have} de ${SLW[M.slot] || 'ton arme'}, sans qualité ni sockets` : M.used.map(w => `<b>${esc(w.name)}</b>${g(w) ? ` (${g(w)})` : ''}`).join(', ')}${M.keep.length ? `, en gardant ${esc(H.keepTxt(M.keep))}` : ''}. ${M.mode === 'arme' ? 'Chaque arme est ensuite essayée sur ' + (/^sq_/.test(M.slot) ? 'ton Squire.' : 'ton perso.') : 'Ce sont les lignes qui rapportent le plus à ton perso sur cette pièce.'}${M.plus ? ` Peu de résultats, alors j'ai aussi cherché : ${esc(M.plus)}.` : ''}`;
  const open = `<button class="ghost" data-mkurl="1" title="Ouvre cette recherche sur le site officiel, dans ton navigateur">Voir la recherche sur le site</button>`;
  const T = M.top, no = !M.total ? 'Aucune annonce ne dépasse ta pièce sur ces lignes.' : !M.calc ? 'Le calcul n\'a pas répondu, réessaie.' : `J'ai essayé les ${M.seen} annonces les plus prometteuses sur ${M.total >= 10000 ? 'plus de 10 000' : nf(M.total)} : aucune n'améliore ${/^sq_/.test(M.slot) ? 'ton Squire' : 'ton perso'}.${T && T.ech.length ? ` La meilleure ferait tomber : ${esc(T.ech.map(H.say).join(', '))}.` : T ? ` La meilleure donne ${T.dps >= 0 ? '+' : ''}${T.dps.toFixed(0)} % dégâts et ${T.ehp >= 0 ? '+' : ''}${T.ehp.toFixed(0)} % survie.` : ''}`;
  return `<section class="mknote mkl"><h3>${n} : ${M.list.length ? `${M.list.length} annonce${M.list.length > 1 ? 's' : ''} mieux que ta pièce` : 'rien de mieux' + (M.b ? ' dans ton budget' : '')}</h3><p class="mkw">${why}</p>${noRateTxt(M.noRate)}${M.list.length ? `<div class="offers">${M.list.map(c => offerRow(c, M.slot)).join('')}</div>` : `<p class="mkw">${no}${M.b && M.total ? ' Monte le budget ou garde ta pièce.' : ''}</p>`}<div class="mkf">${open}</div></section>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-mkurl]') && S0 && S0.mk && S0.mk.url) window.ov.tradeOpen && window.ov.tradeOpen({ mk: S0.mk.slot }); });
function diagCard(s) {
  const PR = profNow(s);
  const ally = PR.sq || PR.kind === 'm';
  if (ally && !((s.pob || {}).ally > 0)) return `<section class="diag"><h3>Où gagner des dégâts</h3><p class="empty-note">${s.pob ? 'Le moteur ne trouve pas encore de dégâts pour ton allié. Survole sa compétence en jeu et appuie sur 1, puis choisis-la avec le bouton Packs de la page Gemmes. Certains alliés ne sont pas calculables : dans ce cas, aucun chiffre n\'est affiché.' : 'Calcul en cours…'}</p></section>`;
  if (!ally && (!PR.kind || !PR.arme || (!PR.main && !(((window.BUILDS || {})[window.BUILD_CUR] || {}).data || {}).diag))) return '';
  const D = s.diag; if (D) diagSeen = 1;
  const lv0 = s.charLevel || 1, key0 = lv0 + '|' + window.NOEUDS.sig(PR.N) + PR.arme + PR.off + PR.kind + PR.el + (ally ? JSON.stringify([s.pob.main, (s.squire || {}).sk, PR.sq]) : '') + '|' + Object.entries({ ...s.items, ...(PR.sq ? window.ALLY.st(s).items : {}) }).map(([k, t]) => k + String(t).length + String(t).slice(0, 60)).sort().join('|');
  if (s.pobOn && (diagAsked !== key0 || !D && diagSeen) && !(D && D.busy)) { const wait = diagAsked && D ? 3000 : 50; diagAsked = key0; diagSeen = 0; setTimeout(() => window.ov.diag && window.ov.diag(PR), wait); }
  const head = `<h3>Où gagner des dégâts</h3><p class="dnote">Comparé à un bon objet que ${PR.sq ? 'toi ou ton Squire pouvez' : 'tu peux'} porter au niveau ${lv0}.${ally ? ` Calculé sur les dégâts de ton allié (${esc((s.pob || {}).main || '')}), pas sur les tiens.` : ''}</p>`;
  if (!D) return `<section class="diag">${head}<button class="dgo" data-diag="1">Analyser mes dégâts</button></section>`;
  if (D.busy) return `<section class="diag">${head}<p class="wait">Calcul PoB en cours…</p></section>`;
  if (D.err) return `<section class="diag">${head}<p class="miss">${esc(D.err)}</p><button class="dgo" data-diag="1">Réessayer</button></section>`;
  const L = (D.list || []).filter(x => x.dps >= 1);   // sans gain : la pièce portée est déjà meilleure
  const row = (x, i) => { const lvl = x.dps >= 40 ? 'hi' : x.dps >= 15 ? 'mid' : 'lo'; return `<li class="${lvl}"><div class="dl1"><b>${i + 1}. ${esc(slotName(s, x.slot))}</b><em>${x.dps > 0 ? '+' : ''}${x.dps.toFixed(0)} % dégâts</em></div><div class="dbar2"><i style="width:${Math.max(2, Math.min(100, x.dps))}%"></i></div><small>Exemple : ${esc(x.base)} avec ${esc(x.mods.join(' · '))}</small>${keepLine(s, x.slot)}${x.dps >= 8 ? mkBtn(s, x.slot, 'dfix') : ''}</li>`; };
  const top = L[0];
  const verdict = !top ? 'Ton stuff est bon pour ton niveau.' : top.dps >= 40 ? `La pièce la plus en retard : <b>${esc(slotName(s, top.slot).toLowerCase().replace('squire', 'Squire'))}</b>. C'est là que tu gagneras le plus (+${top.dps.toFixed(0)} %).` : top.dps >= 15 ? `Ton stuff est correct. Le meilleur gain possible : ${esc(slotName(s, top.slot).toLowerCase().replace('squire', 'Squire'))} (+${top.dps.toFixed(0)} %).` : 'Ton stuff est bon pour ton niveau. Si tu manques de dégâts, regarde plutôt tes gemmes.';
  return `<section class="diag">${head}<p class="dverd">${verdict}</p><ol class="dlist">${L.map(row).join('')}</ol>
    <button class="dgo" data-diag="1">Recalculer (niveau ${D.lv})</button></section>`;
}
// « À faire » du perso en jeu
function todoList(s, lv) {
  const GL = gemList(), GD = gemDone(s, GL), nx = nextGem(GL, GD, lv);
  const N = s.pobNodes, g = N && (N.guide || [])[0], best = s.pobSup && (s.pobSup.list || []).filter(x => x.dps > 0.5)[0];
  const todo = [];
  if (g) todo.push(['Prochain point', g.name, g.dps > 0.05 ? `+${g.dps.toFixed(1)} % dégâts` : g.ehp > 0.05 ? `+${g.ehp.toFixed(1)} % survie` : '']);
  if (nx) todo.push(['Gemme à tailler', nx.n, nx.on ? 'pour ' + nx.on : '']);
  if (best) todo.push(['Support conseillé', best.name, `+${best.dps.toFixed(1)} % dégâts`]);
  let miss = 0, chk = 0; ACTS.forEach(a => a.zones.forEach((z, zi) => (z.r || []).forEach((r, j) => { const st = rstatus(s, a, zi, z, j); if (st === 'miss' || st === 'missf') SURE(r) ? miss++ : chk++; })));
  if (miss) todo.push(['Points oubliés', `${miss} récompense${miss > 1 ? 's' : ''}`, 'voir Campagne']);
  if (chk) todo.push(['Bonus à vérifier', `${chk} dans la campagne`, 'voir Campagne']);
  return todo;
}
// ================= TABLEAU DE BORD =================
// Tableau de bord : carrousel des persos, chiffres, graphiques, et vue d'un autre perso (lecture seule)
// Tout vient du journal du jeu (niveaux, morts, temps, maps) et de ce que l'overlay a noté (stuff, calculs PoB).
const CLSB = { Deadeye: 'Ranger', Pathfinder: 'Ranger', Amazon: 'Huntress', 'Spirit Walker': 'Huntress', Ritualist: 'Huntress', Titan: 'Warrior', Warbringer: 'Warrior', 'Smith of Kitava': 'Warrior', 'Master at Arms': 'Duelist', Knight: 'Duelist', Tactician: 'Mercenary', Witchhunter: 'Mercenary', 'Gemling Legionnaire': 'Mercenary', Oracle: 'Druid', Shaman: 'Druid', Infernalist: 'Witch', 'Blood Mage': 'Witch', Lich: 'Witch', 'Abyssal Lich': 'Witch', Stormweaver: 'Sorceress', Chronomancer: 'Sorceress', 'Disciple of Varashta': 'Sorceress', Assassin: 'Shadow', Infiltrator: 'Shadow', 'Martial Artist': 'Monk', Invoker: 'Monk', 'Acolyte of Chayula': 'Monk' };
const GLY = {
  Ranger: ['#5fbf7f', 'M16 6C36 12 36 52 16 58M16 6L24 32L16 58M10 32H52M44 25L53 32L44 39'],
  Huntress: ['#d9a441', 'M10 54L44 20M38 14L56 8L50 26ZM18 40L24 46'],
  Warrior: ['#d0694a', 'M12 54L36 30M28 14L50 36L42 44L20 22ZM44 12L52 20'],
  Duelist: ['#c9ccd6', 'M50 10L24 36M50 10L46 24L28 40M18 30L34 46M24 40L12 52M10 10L28 28M36 36L52 52'],
  Mercenary: ['#b98a5a', 'M8 32H52M44 25L53 32L44 39M34 10C48 18 48 46 34 54M34 10L22 32L34 54'],
  Druid: ['#8fb84e', 'M32 56V30M32 40C14 40 10 24 12 10C26 10 34 20 32 40M32 34C48 34 54 22 52 12C40 12 32 20 32 34'],
  Witch: ['#a77be0', 'M16 34C10 14 54 14 48 34C48 42 42 42 42 50H22C22 42 16 42 16 34M25 30V34M39 30V34M29 50V56M35 50V56'],
  Sorceress: ['#5aa9e6', 'M36 6L16 36H30L26 58L48 26H34Z'],
  Shadow: ['#8f93a8', 'M14 10L34 44M14 10L22 38L30 48M26 50L40 40M36 48L44 58M50 10L42 28'],
  Monk: ['#e0c24f', 'M10 54L54 10M8 46L18 56M46 8L56 18M32 20A12 12 0 1 1 20 32'],
};
const glyph = c => { const g = GLY[CLSB[c] || c]; return g ? `<svg class="gly" viewBox="0 0 64 64"><path d="${g[1]}"/></svg>` : '<svg class="gly" viewBox="0 0 64 64"><path d="M32 12A10 10 0 1 1 31.9 12M14 56C14 36 50 36 50 56"/></svg>'; };
const cCol = c => (GLY[CLSB[c] || c] || ['#e7c27d'])[0];
const dur = ms => { const h = ms / 3600000; return h >= 10 ? Math.round(h) + ' h' : h >= 1 ? h.toFixed(1).replace('.', ',') + ' h' : Math.round(ms / 60000) + ' min'; };
const ago = t => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86400000); return d <= 0 ? "aujourd'hui" : d === 1 ? 'hier' : d < 30 ? `il y a ${d} jours` : d < 365 ? `il y a ${Math.round(d / 30)} mois` : `il y a ${Math.round(d / 365)} an${d >= 545 ? 's' : ''}`; };
const day = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

// ---- perso regardé (null = celui en jeu) ----
let viewName = null, viewAct = null;
const VIEWP = ['dash', 'stuff', 'gems', 'tree'];
function viewed(s) {
  const L = s.chars || [], a = L.find(c => c.active), an = a ? a.name : null;
  if (an !== viewAct) { viewAct = an; viewName = null; }     // tu changes de perso en jeu : on revient sur lui
  const v = viewName && L.find(c => c.name === viewName); return v && !v.active ? v : null;
}
// même forme que l'état normal, avec les données du perso regardé : rien n'est écrit dans le perso en jeu
const viewState = (s, c) => ({ ...s, charName: c.name, charClass: c.cls, charLevel: c.lv, build: c.build || 'none', items: c.items, gems: c.gems, setup: c.setup, weap: c.weap || {}, done: c.done, stage: c.stage, squire: c.squire || {}, passives: c.passives, alloc: c.passives.filter(p => !/^Ascendancy/i.test(p)).length, speakers: c.sp || {}, pts: c.pts, born: c.born, zone: c.zone, pob: c.pob, wref: c.wref || {}, pobNodes: null, pobSup: null, diag: null, lastItem: null, newChar: null, charAsk: null, itemVal: {}, viewing: true });
function withBuild(id, f, lv, stage) {
  const BS = window.BUILDS || {}, k = window.BUILDUI ? window.BUILDUI.resolve(id) : BS[id] ? id : 'none', C = window.CAMPAIGN, keep = {}, cur = window.BUILD_CUR, lv0 = window.OV_LV, st0 = window.OV_STAGE;
  const N = buildData(BS[k], lv || 1); window.OV_LV = lv || 1; if (stage) window.OV_STAGE = stage;
  for (const x in N) { keep[x] = C[x]; C[x] = N[x]; } window.BUILD_CUR = k;
  try { return f(); } finally { Object.assign(C, keep); window.BUILD_CUR = cur; window.OV_LV = lv0; window.OV_STAGE = st0; profNow(S0); }
}
const viewBar = (s, c) => appPage === 'dash' ? '' : `<div class="vbar"><span>Tu regardes <b>${esc(c.name)}</b></span><button data-vback="1">Revenir à ${esc(s.charName || 'mon perso en jeu')}</button></div>`;
// en lecture seule : seuls la navigation et les onglets répondent
document.addEventListener('click', e => {
  const sc = e.target.closest('[data-setchar]'); if (sc) { e.stopPropagation(); viewName = null; return window.ov.setChar && window.ov.setChar(sc.dataset.setchar); }
  if (e.target.closest('[data-vback]')) { e.stopPropagation(); viewName = null; return renderApp(S0, S0.charLevel || 1); }
  const ro = e.target.closest('#appMain.ro'); if (!ro || appPage === 'dash') return;
  if (e.target.closest('.ts,[data-fill],[data-u],[data-val],[data-g],[data-diag],[data-dfill],[data-k],.checks,.setupedit,[data-eqt="craft"]') || !e.target.closest('[data-eqv],[data-sl],[data-band],[data-eqt],summary')) { e.stopPropagation(); e.preventDefault(); }
}, true);

// ---- carrousel ----
function pos(i, k, n) { let d = i - k; if (n > 2) { if (d > n / 2) d -= n; if (d < -n / 2) d += n; } return d; }
function cardCss(d) { const a = Math.abs(d), s = Math.sign(d); return a > 3 ? 'opacity:0;pointer-events:none;transform:translateX(-50%) scale(.5)' : `transform:translateX(calc(-50% + ${s * (a ? 60 + a * 190 : 0)}px)) translateZ(${-a * 90}px) rotateY(${-s * Math.min(38, a * 30)}deg);z-index:${10 - a};opacity:${[1, .72, .4, .18][a]}`; }
function charCards(L, k) {
  return L.map((c, i) => { const d = pos(i, k, L.length);
    return `<button class="ccard ${d ? '' : 'sel'} ${c.active ? 'act' : ''}" data-cc="${esc(c.name)}" style="--cc:${cCol(c.cls)};${cardCss(d)}">${glyph(c.cls)}<em>${c.active ? '● En jeu' : ago(c.last)}</em><span class="clv">${c.lv}<small>niveau</small></span><b>${esc(c.name)}</b><i>${esc(c.cls || 'Classe connue au niveau 2')}</i></button>`; }).join('');
}
const shown = s => { const V = viewed(s), L = s.chars || []; return V || L.find(c => c.active) || L[0] || null; };
function appDash(s, lv) {
  s = S0; const L = s.chars || [], c = shown(s);
  if (!c) return '<p class="empty-note">Aucun perso trouvé dans le journal du jeu. Lance le jeu et gagne un niveau.</p>';
  const k = L.indexOf(c);
  return `<div class="dboard"><div class="caro"><button class="cnav" data-cstep="-1" title="Perso précédent (←)">‹</button><div class="cstage">${charCards(L, k)}</div><button class="cnav r" data-cstep="1" title="Perso suivant (→)">›</button></div><div id="dashBody">${dashBody(s, c)}</div></div>`;
}
function turn(name) {
  const L = S0.chars || [], a = L.find(c => c.active), c = L.find(x => x.name === name); if (!c) return;
  viewName = a === c ? null : name;
  // on fait glisser les cartes déjà à l'écran, puis on change le contenu dessous
  const k = L.indexOf(c); document.querySelectorAll('.ccard').forEach(el => { const i = L.findIndex(x => x.name === el.dataset.cc), d = pos(i, k, L.length); el.style.cssText = `--cc:${cCol(L[i].cls)};${cardCss(d)}`; el.classList.toggle('sel', !d); });
  const b = $('dashBody'); if (b) { b.innerHTML = dashBody(S0, c); b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); }
  appCache.main = newCharCard(S0) + appDash(S0);
}
const step = n => { const L = (S0 && S0.chars) || [], c = shown(S0); if (L.length < 2 || !c) return; turn(L[(L.indexOf(c) + n + L.length) % L.length].name); };
document.addEventListener('click', e => { const a = e.target.closest('[data-cstep]'); if (a) return step(+a.dataset.cstep); const c = e.target.closest('[data-cc]'); if (c) turn(c.dataset.cc); });
document.addEventListener('keydown', e => { if (!S0 || !S0.appMode || appPage !== 'dash' || appJeu || /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName)) return; if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });

// ---- contenu ----
function dashBody(s, c) {
  const P = c.active && s.pob && s.pob.base ? s.pob : c.pob, b = P && P.base, D = c.deaths || [], h = c.ms / 3600000;
  const kpi = (l, v, sub, cls) => `<div class="kpi ${cls || ''}"><small>${l}</small><b>${v}</b><span>${sub || ''}</span></div>`;
  const no = 'après lecture du stuff';
  const K = [kpi('Niveau', c.lv, c.lvT.length ? `atteint ${day(c.lvT[c.lvT.length - 1][1])}` : ''), kpi('Temps de jeu', dur(c.ms), `depuis le ${day(c.first)}`), kpi('Morts', D.length, D.length && h ? `une toutes les ${dur(c.ms / D.length)}` : ''), kpi('Maps', c.maps, c.maps ? '' : 'pas encore en maps'),
    kpi('Dégâts / s', b ? nf(b.CombinedDPS) : '—', b ? esc(P.main || '') : no, b ? '' : 'nd'), kpi('Vie', b ? nf(b.Life) : '—', b ? (b.EnergyShield ? `+ ${nf(b.EnergyShield)} bouclier` : '') : no, b ? '' : 'nd'), kpi('Survie', b ? nf(b.TotalEHP) : '—', b ? 'coups encaissés (PoB)' : no, b ? '' : 'nd')].join('');
  const todo = c.active ? todoList(s, c.lv) : [];
  const act = `<section class="todo"><h3>À faire</h3><ul>${todo.map(([k, v, d]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b><em>${esc(d)}</em></li>`).join('') || '<li class="empty-note">Rien pour l\'instant.</li>'}</ul></section>`;
  return `<div class="kpis">${K}</div><div class="dg"><section class="dgear"><h3>Stuff${c.active ? '' : ' au dernier passage'}</h3>${miniDoll(s, c)}${b ? resBars(b) : ''}</section>
    <div class="dcol">${c.active ? act : ''}<section><h3>Niveau selon le temps de jeu</h3>${lvChart(c)}</section>${histCharts(c)}</div>
    <div class="dcol"><section><h3>Temps passé</h3>${actChart(c)}</section><section><h3>Où tu meurs le plus</h3>${deathChart(D)}</section></div></div>
    ${c.active || c.fresh ? '' : `<p class="isme"><button data-setchar="${esc(c.name)}">Je joue ${esc(c.name)} en ce moment</button></p>`}`;
}
function miniDoll(s, c) {
  const I = c.items || {}; if (!Object.keys(I).length) return `<p class="empty-note">${c.active ? 'Pas encore de stuff : en jeu, survole chaque pièce et appuie sur 1.' : 'Aucun stuff enregistré. Joue ce perso et appuie sur 1 sur chaque pièce.'}</p>`;
  const { parseItem } = window.ITEMS;
  return `<div class="doll2 mini">${DOLL.map(([id, label, gc, gr]) => { const t = I[id], it = t ? parseItem(t) : null, rar = t ? (t.match(/^Rarity: (\w+)/m) || [])[1] : '', ic = it ? iconOf(s, it, rar) : '', lab = id === 'arme' ? 'Arme' : id === 'carquois' ? 'Main gauche' : label;
    return `<div class="slot ${it ? RAR[rar] || '' : 'empty'} ${ic ? 'img' : ''}" style="grid-column:${gc};grid-row:${gr}" ${it ? `data-tip="${esc(it.name)}|${esc(it.base && it.base !== it.name ? it.base : lab)}"` : ''}>${ic ? `<img src="${esc(ic)}" alt="">` : it ? `<b>${esc(it.name)}</b>` : `<span>${lab}</span>`}</div>`; }).join('')}</div>`;
}
const resBars = b => `<div class="resl">${[['Feu', b.FireResist, 'fire'], ['Froid', b.ColdResist, 'cold'], ['Foudre', b.LightningResist, 'light'], ['Chaos', b.ChaosResist, 'chaos']].map(([l, v, k]) => { const im = window.NOEUDS.isDead(b.N, k); return `<div class="r ${k}"><span>${l}</span><div><i style="width:${im ? 100 : Math.max(0, Math.min(100, (v || 0) / 75 * 100))}%"></i></div><b class="${im || (v || 0) >= 75 ? 'cap' : (v || 0) < 0 ? 'neg' : ''}">${im ? 'immunisé' : nf(v || 0) + ' %'}</b></div>`; }).join('')}</div>`;

// ---- graphiques (une seule couleur, points rouges = morts) ----
const nice = (m, n) => { const r = m / n, p = Math.pow(10, Math.floor(Math.log10(r || 1))); return [1, 2, 5, 10].map(x => x * p).find(x => x >= r) || p; };
function plot(pts, o) {
  const W = 560, H = o.h || 190, l = 40, r = 14, t = 12, b = 24, x1 = Math.max(o.x1 || 0, pts[pts.length - 1][0]) || 1, x0 = o.x0 || 0, ys = pts.map(p => p[1]), sy = nice(Math.max(...ys) || 1, 4), y1 = Math.ceil((Math.max(...ys) || 1) / sy) * sy;
  const X = v => +(l + (v - x0) / (x1 - x0 || 1) * (W - l - r)).toFixed(1), Y = v => +(H - b - v / y1 * (H - t - b)).toFixed(1);
  let g = ''; for (let v = 0; v <= y1 + 1e-9; v += sy) g += `<line class="gr" x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 7}" y="${Y(v) + 4}" text-anchor="end">${o.fy ? o.fy(v) : v}</text>`;
  const sx = o.sx || nice(x1 - x0, 5); for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) g += `<text x="${X(v)}" y="${H - 7}" text-anchor="middle">${o.fx(v)}</text>`;
  const d = pts.map((p, i) => i && o.stair ? `H${X(p[0])}V${Y(p[1])}` : `${i ? 'L' : 'M'}${X(p[0])} ${Y(p[1])}`).join('');
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" data-pts='${esc(JSON.stringify(pts.map(p => [X(p[0]), Y(p[1]), p[2]])))}'>${g}<path class="ar" d="${d}V${Y(0)}H${X(pts[0][0])}Z"/><path class="ln" d="${d}"/>${(o.marks || []).map(m => `<circle class="dm" cx="${X(m[0])}" cy="${Y(m[1])}" r="4" data-tip="${esc(m[2])}"/>`).join('')}<line class="cx" y1="${t}" y2="${H - b}"/><circle class="cd" r="4.5"/></svg>`;
}
function lvChart(c) {
  const T = (c.lvT || []).filter(x => x[2] != null); if (T.length < 2) return '<p class="empty-note">La courbe démarre au niveau 3.</p>';
  const h = m => +(m / 3600000).toFixed(2), pts = [[0, 1, 'Niveau 1|début'], ...T.map(x => [h(x[2]), x[0], `Niveau ${x[0]}|${dur(x[2])} de jeu · ${day(x[1])}`])], end = h(c.ms); if (end > pts[pts.length - 1][0]) pts.push([end, c.lv, `Niveau ${c.lv}|${dur(c.ms)} de jeu`]);
  const M = (c.deaths || []).filter(d => d.ms != null).map(d => [h(d.ms), d.lv, `Mort au niveau ${d.lv}|${d.zone}${d.by ? ' · ' + d.by : ''}`]);
  return plot(pts, { stair: true, marks: M, fx: v => (+v.toFixed(1) + '').replace('.', ',') + ' h' }) + (M.length ? '<p class="leg"><i></i>une mort</p>' : '');
}
function hbars(R, f) { const m = Math.max(...R.map(r => r[1])) || 1; return `<div class="hb">${R.map(([l, v, t]) => `<div data-tip="${esc(l)}|${esc(t || f(v))}"><span>${esc(l)}</span><div><i style="width:${Math.max(1.5, v / m * 100)}%"></i></div><b>${f(v)}</b></div>`).join('')}</div>`; }
function actChart(c) {
  const A = c.actMs || {}, R = [1, 2, 3, 4, 5, 6].filter(n => A[n]).map(n => [`Acte ${n}`, A[n]]); if (A[9]) R.push(['Maps', A[9], `${dur(A[9])} en maps et au refuge`]); if (A[0] > 600000) R.push(['Autres', A[0], `${dur(A[0])} ailleurs (épreuves, zones spéciales)`]);
  return R.length ? hbars(R, dur) : '<p class="empty-note">Pas encore de temps de jeu.</p>';
}
function deathChart(D) {
  const N = {}; for (const d of D) { const k = d.zone || 'Zone inconnue'; (N[k] = N[k] || []).push(d); }
  const R = Object.entries(N).sort((a, b) => b[1].length - a[1].length).slice(0, 6).map(([z, L]) => [z, L.length, `${L.length} mort${L.length > 1 ? 's' : ''} · dernière le ${day(L[L.length - 1].t)}`]);
  return R.length ? hbars(R, v => v) : '<p class="empty-note">Aucune mort. Bien joué.</p>';
}
function histCharts(c) {
  const H = Object.entries(c.hist || {}).map(([l, v]) => [+l, v]).sort((a, b) => a[0] - b[0]);
  if (H.length < 2) return c.active ? '<section><h3>Dégâts et vie par niveau</h3><p class="empty-note">Se remplit tout seul à chaque niveau gagné.</p></section>' : '';
  const g = (i, n) => `<div><h3>${n} par niveau</h3>${plot(H.map(([l, v]) => [l, v[i], `${nf(v[i])}|niveau ${l}`]), { h: 150, x0: H[0][0], sx: Math.max(1, Math.round((H[H.length - 1][0] - H[0][0]) / 5)), fx: v => v, fy: v => v >= 1000 ? +(v / 1000).toFixed(1) + ' k' : v })}</div>`;
  return `<section class="h2c">${g(0, 'Dégâts')}${g(1, 'Vie')}</section>`;
}
// bulle au survol
const tipEl = () => { let t = $('dtip'); if (!t) { t = document.createElement('div'); t.id = 'dtip'; document.body.appendChild(t); } return t; };
document.addEventListener('mousemove', e => {
  if (!e.target.closest) return; const m = e.target.closest('.dboard [data-tip]'), p = !m && e.target.closest('.plot'); let txt = m && m.dataset.tip;
  document.querySelectorAll('.plot.on').forEach(x => x !== p && x.classList.remove('on'));
  if (p) { const q = JSON.parse(p.dataset.pts), r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * p.viewBox.baseVal.width; let n = q[0]; if (p.querySelector('.ln').getAttribute('d').includes('H')) { for (const a of q) if (a[0] <= x) n = a; } else for (const a of q) if (Math.abs(a[0] - x) < Math.abs(n[0] - x)) n = a;
    txt = n[2]; p.classList.add('on'); const l = p.querySelector('.cx'), c = p.querySelector('.cd'); l.setAttribute('x1', n[0]); l.setAttribute('x2', n[0]); c.setAttribute('cx', n[0]); c.setAttribute('cy', n[1]); }
  const t = $('dtip'); if (!txt) { if (t) t.style.display = 'none'; return; }
  const T = tipEl(), [a, b] = txt.split('|'); T.innerHTML = `<b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}`; T.style.display = 'block'; T.style.left = Math.min(innerWidth - T.offsetWidth - 8, e.clientX + 14) + 'px'; T.style.top = Math.max(8, e.clientY - T.offsetHeight - 10) + 'px';
});

// ---- Équipement > À améliorer : dégâts à gagner, puis note de chaque pièce, la plus faible en premier ----
let whyOpen = '';
document.addEventListener('click', e => {
  const a = e.target.closest('[data-why]'), g = e.target.closest('[data-whygo]'); if (!a && !g) return; e.stopPropagation(); e.preventDefault();
  if (g) { whyOpen = g.dataset.whygo; eqView = 'diag'; } else whyOpen = whyOpen === a.dataset.why ? '' : a.dataset.why;
  appCache.main = null; if (S0) renderApp(S0, S0.charLevel || 1); const b = g && document.querySelector('.whbox'); if (b) b.scrollIntoView({ block: 'center' });
}, true);
function appDiag(s) {
  const I = s.items || {}; if (!Object.keys(I).length) return '<p class="empty-note">Pas de stuff enregistré.</p>';
  const R = [...DOLL, ...['arme2', 'carquois2'].filter(k => I[k]).map(k => [k])].map(([id, l]) => [id, l, I[id]]).map(([id, l, t]) => { const sc = isUnid(t) ? null : scoreOf(t, s); return { id, l: window.MAINS.hand(id) ? (c => c ? c + (window.MAINS.b0(id) === 'carquois' && window.MAINS.isW(window.MAINS.clsOf(t)) ? ', main secondaire' : '') + (window.MAINS.setOf(id) === 2 ? ' (set 2)' : '') : frArm(s, id))(window.PROFIL.FR[window.MAINS.clsOf(t)]) : id === 'anneau1' ? 'Anneau 1' : id === 'anneau2' ? 'Anneau 2' : l, t, sc, v: t ? (sc ? sc.v : null) : -1, o: t ? (sc ? sc.now : 999) : -1 }; }).sort((a, b) => a.o - b.o);
  { const i = R.findIndex(r => r.id === 'carquois'); if (i >= 0 && !R[i].t && profNow(s).off === 'none') R.splice(i, 1); }   // arme à deux mains : rien à remplir
  const { parseItem } = window.ITEMS;
  const row = r => { const it = r.t ? parseItem(r.t) : null, c = r.v == null ? 'na' : r.v < 0 ? 'b' : r.sc.col, open = r.t && whyOpen === r.id; return `<div class="srw"><button class="srow ${c}${open ? ' open' : ''}" ${r.t ? `data-why="${r.id}" title="Pourquoi cette note ?"` : `data-eqv="mine" data-sl="${r.id}"`}><span>${esc(r.l)}</span><b>${esc(it ? it.name : 'Vide')}</b>${window.NOTE.bar(r.sc)}<em>${r.v == null ? (isUnid(r.t) ? 'à identifier' : /^Rarity: Unique/m.test(r.t) ? 'Unique' : /^Rarity: Magic/m.test(r.t) ? 'Magique' : /^Rarity: Normal/m.test(r.t) ? 'Blanc' : '—') : r.v < 0 ? 'à remplir' : r.v + '/100'}</em></button>${s.viewing ? '' : mkBtn(s, r.id, 'smk')}</div>${s.viewing ? '' : keepLine(s, r.id)}${open ? `<div class="whbox">${window.NOTE.why(r.sc, r.t)}<button class="ghost" data-eqv="mine" data-sl="${r.id}">Voir la fiche</button></div>` : ''}`; };
  const dg = s.viewing ? '' : diagCard(s);
  return `${s.viewing ? '' : budBar() + mkNote(s) + weapPick(s)}<div class="impr"><div class="icol">${s.viewing ? '' : resCard(s)}${dg || `<section class="diag"><h3>Où gagner des dégâts</h3><p class="empty-note">${s.viewing ? 'Calculé seulement pour le perso en jeu.' : (window.BUILD_CUR || 'none') === 'none' ? 'Choisis un build pour ce perso : le calcul en dépend.' : 'Choisis l\'arme du build en haut, et ton sort principal avec le bouton Packs de la page Gemmes.'}</p></section>`}</div><section><h3>Note de tes pièces</h3><p class="dnote">100 = l'objet parfait du jeu. En hachuré, le potentiel : ce que ses places libres valent si tu le craftes. Le trait = le maximum à ton niveau (${s.charLevel || 1}). <b>Clique sur une pièce pour voir pourquoi.</b></p>${R.map(row).join('')}</section></div>`;
}
// ================= FIN TABLEAU DE BORD =================
let craftForce = false, appJeu = false;
const craftRedraw = () => { craftForce = true; if (S0) renderApp(S0, S0.charLevel || 1); };
document.addEventListener('change', e => { if (appPage === 'craft' && window.CRAFTUI && e.target.closest('.craft')) window.CRAFTUI.onInput(e, craftRedraw); });
document.addEventListener('click', e => { if (appPage === 'craft' && window.CRAFTUI && e.target.closest('.craft') && S0) window.CRAFTUI.onClick(e, S0, craftRedraw); });
const STAGES = [['camp', 'Campagne'], ['maps', 'Mapping'], ['end', 'Endgame']];
const STAGE_INFO = {
  camp: 'Guide Fubgun (leveling 1.0). Arc : % dégâts physiques, puis dégâts élémentaires plats, puis vitesse d\'attaque (Warden Bow niv. 11, Recurve Bow 6 mods niv. 16). Dégâts plats sur gants et anneaux. Bottes vitesse obligatoires. Vie + résistances avant l\'évasion. Ascendance : Point Blank → Endless Munitions → Gathering Winds. Filtre : Campagne.',
  maps: 'Guide Fubgun (endgame). Arc au plus gros DPS (bases Obliterator / Warmonger). Carquois : dégâts plats / d\'arc, vitesse d\'attaque. Casque vie / évasion / rés. Torse au max d\'évasion (Beastial Skin). Amulette : niveaux de projectiles, 30 Spirit. Rés. 75 % + chaos 30-50 %. Maps vers le niveau 60-65. Filtre : Endgame.',
  end: 'Guide Fubgun (endgame). Casque ES pur (Subterfuge Mask), torse évasion, ceinture vie / Force puis Headhunter, amulette projectiles puis critique. ~100 % de rareté pour farmer. Elemental Armament reste au niveau II. Filtre : Endgame.',
};
function stageSel(s) { const st = s.stage || 'camp'; return `<div class="stagesel" title="Étape du build : change les stats prioritaires, la note, le diagnostic et le craft">${STAGES.map(([k, n]) => `<button data-stage="${k}" class="${st === k ? 'on' : ''}">${n}</button>`).join('')}</div>`; }

// alerte de changement de sort + combo du palier
function swapNow(lv) {
  const SW = window.CAMPAIGN.SWAPS || {};
  for (const k of Object.keys(SW)) { const n = +k; if (lv >= n - 1 && lv <= n + 3) { if (!((S0 && S0.done) || {})['sw|' + n]) return [n, SW[k]]; } }
  return null;
}
let swOpen = false;
document.addEventListener('click', e => { if (!e.target.closest('[data-swopen]')) return; e.stopPropagation(); swOpen = !swOpen; render(S0); }, true);
function swapCard(lv, mini) {
  const w = swapNow(lv); if (!w) return '';
  const [n, [t, st]] = w, soon = lv < n;
  return `<div class="swapw"><div class="swh"><span>⚠</span><b>${soon ? 'Au niveau ' + n : 'Niveau ' + n} : ${esc(t)}</b></div>${mini && !swOpen ? '' : `<ol>${st.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`}${mini ? `<button data-swopen="1" class="sw2">${swOpen ? 'Réduire' : 'Voir les étapes'}</button>` : ''}<button data-swapok="${n}">C'est fait</button></div>`;
}
function bandOf(lv) { const GS = window.CAMPAIGN.GEMS; return GS.find(x => lv >= x.from && lv <= x.to) || GS[0]; }
function comboList(L, col) { return L.map((c, i) => `<div><i style="color:${col}">${i + 1}</i><b>${esc(c[0])}</b>${c[1] ? `<span>${esc(c[1])}</span>` : ''}</div>`).join(''); }
function comboCard(lv, cls, only) {
  const B = bandOf(lv); if (!B.boss) return '';
  const rng = `niv. ${B.from}–${B.to > 90 ? 'maps' : B.to}`;
  const pk = only !== 'boss' && B.packs ? `<div class="cb pk"><small>PACKS · ${rng}</small>${comboList(B.packs, '#5fd4ff')}</div>` : '';
  const bo = only !== 'packs' ? `<div class="cb bo"><small>BOSS · ${rng}</small>${comboList(B.boss, '#ff6b6b')}</div>` : '';
  const sp = only ? '' : B.spirit && B.spirit.length ? `<div class="cb sp"><small>ESPRIT · toujours actif</small><div class="spl">${B.spirit.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>` : '';
  return `<div class="gboss2 ${cls || ''}">${pk}${bo}${sp}</div>`;
}
// XP par heure : XP gagnée entre tes montées de niveau (pauses de plus d'1 h ignorées)
function xpRate(s) {
  const L = s.lvT || [], X = window.CAMPAIGN.XP; if (L.length < 2 || !X) return null;
  let xp = 0, ms = 0;
  for (let i = Math.max(1, L.length - 8); i < L.length; i++) { const [a, ta] = L[i - 1], [b, tb] = L[i]; const d = tb - ta; if (b > a && d > 0 && d < 3600000) { xp += X[b - 1] - X[a - 1]; ms += d; } }
  if (!ms) return null;
  const rate = xp / ms * 3600000, [lv, t] = L[L.length - 1], need = (X[lv] || 0) - X[lv - 1];
  return { rate, next: Math.max(0, need / rate * 3600000 - (Date.now() - t)) };
}
const big = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + ' M' : n >= 1e3 ? Math.round(n / 1e3) + ' k' : Math.round(n) + '';
// début de session : remis à maintenant par le bouton Reset
function sess0() { let t = 0; try { t = +localStorage.getItem('sess0') || 0; } catch (e) {} if (!t) { t = Date.now(); const L = (S0 && S0.lvT) || []; for (let i = L.length - 1; i >= 0 && Date.now() - L[i][1] < 6 * 3600000; i--) { if (i > 0 && L[i][1] - L[i - 1][1] > 3600000) { t = L[i][1]; break; } t = L[i][1]; } try { localStorage.setItem('sess0', t); } catch (e) {} } return t; }
function sessOf(s) { const t0 = sess0(), A = []; for (const x of s.lvT || []) if (!A.length || x[0] !== A[A.length - 1][0]) A.push(x); const i = A.findIndex(x => x[1] >= t0), L = i < 0 ? [] : (i > 0 && A[i][1] - A[i - 1][1] < 3600000 ? A.slice(i - 1) : A.slice(i)); return { ...s, lvT: L, lvGain: A.filter(x => x[1] >= t0).length, deaths: Object.fromEntries(Object.entries(s.deaths || {}).filter(([, d]) => d.t >= t0)) }; }
const hms = ms => { const m = Math.floor(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
setInterval(() => { const e = document.querySelector('.sessdur'); if (e) e.textContent = hms(Date.now() - sess0()); }, 20000);
document.addEventListener('click', e => { const b = e.target.closest('[data-sessreset]'); if (!b) return; e.stopPropagation(); try { localStorage.setItem('sess0', Date.now()); } catch (err) {} if (S0) { appCache.main = null; render(S0); } }, true);
function sessionStats(s0) {
  const s = sessOf(s0), L = s.lvT;
  const x = xpRate(s), p = pace(s), D = Object.values(s.deaths).filter(d => !s.charName || d.who === s.charName);
  const head = `<div class="sesh"><span>En cours depuis <b class="sessdur">${hms(Date.now() - sess0())}</b> · ${s.lvGain ? s.lvGain + (s.lvGain > 1 ? ' niveaux gagnés' : ' niveau gagné') : 'pas encore de niveau gagné'}</span><button data-sessreset="1">Remettre à zéro</button></div>`;
  const M = (s.maps || []).filter(m => m.start > Date.now() - 86400000), loot = M.reduce((a, m) => a + m.loot, 0), mt = M.reduce((a, m) => a + Math.max(60000, m.last - m.start), 0);
  const div = s.exPerDiv && mt ? (loot / mt * 3600000 / s.exPerDiv) : null;
  const k = (v, l, c) => `<div class="sk" style="--k:${c}"><b>${v}</b><small>${l}</small></div>`;
  return head + `<div class="sks">${k(x ? big(x.rate) : '—', 'XP / heure', '#e7c27d')}${k(x ? (x.next > 60000 ? mins(x.next) : 'bientôt') : '—', 'prochain niveau dans', '#3dff8a')}${k(p ? (3600000 / p.avg).toFixed(1) : '—', 'niveaux / heure', '#b69cff')}${k(D.length, 'morts', '#ff6b6b')}</div>`;
}
document.addEventListener('click', e => { const v = e.target.closest('[data-eqv]'); if (v) { eqView = v.dataset.eqv; appCache.main = null; return S0 && renderApp(S0, S0.charLevel || 1); } const g = e.target.closest('[data-eqv-go]'); if (g) { eqView = g.dataset.eqvGo; appCache.main = null; } }, true);
document.addEventListener('click', e => { const b = e.target.closest('[data-swapok]'); if (!b) return; e.stopPropagation(); window.ov.toggleDone('sw|' + b.dataset.swapok, Date.now()); }, true);

const STG_N = { camp: 'Campagne', maps: 'Mapping', end: 'Endgame' };
function recCard(s, sel) {
  const R = window.CAMPAIGN.REC, k = sel === 'anneau2' ? 'anneau1' : sel, cur = s.stage || 'camp';
  const row = st => { const r = (R[st] || {})[k]; if (!r) return ''; return `<div class="rec ${st === cur ? 'now' : ''}"><small>${STG_N[st]}${st === cur ? ' · ton étape' : ''}</small>${r[0] ? `<b>${esc(r[0])}</b>` : ''}<p>${esc(r[1])}</p>${r[2] ? `<i>${esc(r[2])}</i>` : ''}</div>`; };
  return `<div class="recs">${row(cur)}${['camp', 'maps', 'end'].filter(x => x !== cur).map(row).join('')}<p class="cnote">${esc(window.CAMPAIGN.REC_G[cur])} · Source : ${esc(guideSrc())}.</p><button class="ghost" data-fill="${esc(sel)}">🔍 Chercher cette pièce sur le trade</button></div>`;
}

// fiche "conseillé" de la pièce choisie : base + stats à prioriser, ✓ / ✗ selon ta pièce portée
function recPane(s, sel, lv) {
  const { parseItem, SLOTS } = window.ITEMS, R = window.CAMPAIGN.REC, cur = s.stage || 'camp', k = sel === 'anneau2' ? 'anneau1' : sel;
  const r = (R[cur] || {})[k] || ['', '', ''], f = (SLOTS.find(x => x[0] === sel) || [])[2], t = (s.items || {})[sel], it = t ? parseItem(t) : null;
  const want = f ? f(parseItem('Item Class: Rings\nRarity: Rare\nX\nY'), lv) : [], have = it && f ? f(it, lv) : null;
  const li = want.map((c, i) => `<li class="${c[2] ? 'bn' : ''} ${have ? (have[i][1] ? 'y' : 'n') : ''}"><em>${i + 1}</em><span>${esc(c[0])}</span>${c[2] ? '<small>bonus</small>' : ''}${have ? `<i>${have[i][1] ? '✓' : '✗'}</i>` : ''}</li>`).join('');
  const other = ['camp', 'maps', 'end'].filter(x => x !== cur).map(st => { const o = (R[st] || {})[k]; return o ? `<div class="rother"><small>${STG_N[st]}</small>${o[0] ? `<b>${esc(o[0])}</b> · ` : ''}${esc(o[1])}</div>` : ''; }).join('');
  return `<div class="rpane"><small class="rst">${STG_N[cur]}</small><b class="rbase">${esc(r[0] || 'Base au choix')}</b><ol class="rlist">${li}</ol>${r[2] ? `<p class="rtip">💡 ${esc(r[2])}</p>` : ''}${it ? `<div class="rwhy"><p class="rworn">Porté : <b>${esc(it.name)}</b>${(n => n ? `<em class="nbtn ${n.col}">${n.v}<small>/100</small></em>` : '')(isUnid(t) ? null : scoreOf(t, s))}</p>${window.NOTE.why(isUnid(t) ? null : scoreOf(t, s), t)}</div>` : '<p class="rworn">Rien de porté ici</p>'}<button class="ghost" data-fill="${esc(sel)}" data-eqv-go="mine">🔍 Chercher cette pièce sur le trade</button>${other}<p class="cnote">${esc(window.CAMPAIGN.REC_G[cur])}</p></div>`;
}

// carte Ascendance : nœuds dans l'ordre du build, choix à faire, ✓ quand le journal du jeu dit qu'il est pris
function ascCard(s, cls) {
  const B = (window.BUILDS || {})[window.BUILD_CUR]; if (!B || !B.asc) return '';
  const P = new Set(s.passives || []), left = B.asc.some(a => !P.has(a.k)), nx = B.ascU ? (left ? -2 : -1) : B.asc.findIndex(a => !P.has(a.k));
  const rows = B.asc.map((a, i) => `<li class="${P.has(a.k) ? 'done' : i === nx ? 'now' : ''}"><em>${P.has(a.k) ? '✓' : B.ascU ? '·' : i + 1}</em><div><b>${esc(a.n)}</b>${a.ch && !P.has(a.k) ? `<p class="ch">Choix : ${esc(a.ch)}</p>` : ''}${i === nx ? `<p>${esc(a.why)}</p>` : ''}</div></li>`).join('');
  return `<div class="ascc ${cls || ''}"><small>ASCENDANCE${nx === -1 ? ' · tout est pris' : B.ascU ? ' · ordre pas donné' : ''}</small><ol>${rows}</ol></div>`;
}
const isTrial = z => /trial|sekhema|chaos|ascendan/i.test(z || '') && !/ancestors/i.test(z);   // Trial of the Ancestors (acte 4) ne donne pas d'ascendance
let jMore = false; try { jMore = localStorage.getItem('jmore') === '1'; } catch (e) {}
document.addEventListener('click', e => { if (!e.target.closest('[data-jmore]')) return; jMore = !jMore; try { localStorage.setItem('jmore', jMore ? '1' : '0'); } catch (err) {} if (S0) renderApp(S0, S0.charLevel || 1); });
function noBuildCard(s) {
  const BS = window.BUILDS || {}; if (window.BUILD_CUR !== 'none' || s.newChar) return '';
  return `<div class="nob"><p>Aucun build choisi pour ${esc(s.charName || 'ce perso')}.</p><div class="ncb">${Object.keys(BS).filter(k => k !== 'none').map(k => `<button data-setbuild="${k}" data-who="${esc(s.charName || '')}">${esc(BS[k].name)}</button>`).join('')}${window.BUILDUI ? window.BUILDUI.btn('＋ Build Mobalytics') : ''}</div></div>`;
}
function appJeuPage(s) {
  const z = HH['p-zone'] || '', info = ZONES[norm(s.zone)], S = runState(s, info), lv = s.charLevel || 1;
  const more = jMore ? `<section class="jc"><h3>Combos</h3>${comboCard(lv, 'big') || noBuildCard(s)}${isTrial(s.zone) ? '' : ascCard(s, 'big')}</section><section class="js"><h3>Ta session</h3>${sessionStats(s)}</section>` : '';
  return `<div class="jeu2"><section class="jz"><h3>${esc(s.zone || 'En attente du jeu…')}</h3><div class="gamecopy">${z}</div></section><section class="ja"><h3>Feuille de route${S ? `<small>niv. ${lv} · vise ${esc(S.R.lv)}</small>` : ''}</h3>${roadmap(s, info)}</section><button class="jmore" data-jmore="1">${jMore ? '▴ Masquer' : '▾ Combos et session'}</button>${more}</div>`;
}
function renderApp(s, lv) {
  const P = { dash: appDash, stuff: appStuff, gems: appGems, tree: appTree, camp: appCamp, filt: s2 => window.FILTUI ? window.FILTUI.page(s2) : '', jeu: () => '<div class="jeuhost"><p class="cnote">Les onglets du mode jeu (Zone, Acte, Gemmes, Stuff, Stats), comme en jeu.</p></div>', craft: s2 => window.CRAFTUI ? window.CRAFTUI.render(s2) : '<p class="wait">Craft indisponible</p>', stats: s2 => `<div class="prog full">${renderStats(s2)}</div>` }[appPage] || appDash;
  // on ne réécrit l'écran que si son contenu a changé : sinon les clics en cours sont perdus
  const V = appJeu ? null : viewed(s), vs = V && VIEWP.includes(appPage) ? viewState(s, V) : null;
  const nav = `<div class="brand"><b>${esc(s.charName || 'Aucun perso')}</b><span>${esc(buildName())} · niveau ${lv}</span></div>` + APP_PAGES.map(([id, n]) => `<button data-ap="${id}" class="${appPage === id && !appJeu ? "on" : ""}">${n}${id === 'filt' && window.FILTUI && window.FILTUI.dot() ? '<i class="fldot"></i>' : ''}</button>`).join('') + `<button data-sync="go" class="setb syb" title="Ouvre ta page poe.ninja : clique sur Copy PoB code, l\'overlay lit le reste">${s.sync && s.sync.kind === 'busy' ? 'Lecture du code…' : syncOld(s) ? `⚠ Mon perso sur poe.ninja (code du niv. ${s.syncLv})` : '⟳ Mon perso sur poe.ninja'}</button>` + '<button data-bf="show" class="setb" title="Choisir un build, ou en ajouter un depuis Mobalytics">◆ Changer de build</button>' + '<button data-moveon="1" class="setb" title="Déplacer l\'overlay, taille, transparence">⚙ Réglages <kbd>F8</kbd></button><button data-ap="#exit" class="exit" title="Échap ou 0">← Jeu</button><button data-quit="1" class="quit" title="Ferme l\'overlay">✕ Quitter</button>';
  if (nav !== appCache.nav) { $('appNav').innerHTML = nav; appCache.nav = nav; }
  const top = `<h2>${appJeu ? 'En jeu' : (APP_PAGES.find(x => x[0] === appPage) || [])[1] || ''}</h2><span>${esc(s.zone || '')}</span>${stageSel(s)}<button class="mswitch ${appJeu ? 'j' : ''}" data-mswitch="1" title="Bascule entre les pages de l'appli et les onglets du jeu"><span>Appli</span><span>Jeu</span><i></i></button>${priceBtn(s)}<span class="${s.pobOn ? 'on' : ''}">${s.pobOn ? '● PoB' : '○ PoB'}</span>`;
  if (top !== appCache.top) { $('appTop').innerHTML = top; appCache.top = top; }
  if (document.activeElement && document.activeElement.matches('.mkbud [data-budn]')) return;   // montant en cours de frappe
  if (appPage === 'stuff' && tfEl && tfEl.contains(document.activeElement) && $('tsRes')) { const r = tsResults(s); if (r !== appCache.res) { $('tsRes').innerHTML = r; appCache.res = r; } return; }
  if (appPage === 'craft' && $('appMain').contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),select') && !craftForce) return;
  craftForce = false;
  if (appPage === 'filt' && document.activeElement && document.activeElement.matches('.flt input')) return;   // couleur ou montant en cours de choix
  const html = newCharCard(s) + syncCard(s) + (window.FILTUI && (appPage !== 'filt' || appJeu) ? window.FILTUI.card() : '') + (appJeu ? appJeuPage(s) : vs ? viewBar(s, V) + withBuild(V.build, () => { profNow(vs); return P(vs, V.lv || 1); }, V.lv, V.stage) : P(s, lv));
  if (html === appCache.main && $('appMain').firstChild) return;
  appCache.main = html; appCache.res = null;
  $('appMain').innerHTML = html;
  if (appPage === 'stuff') mountTf(s);
  $('appMain').classList.toggle('ro', !!vs);
}
const appCache = {};
// ---- prix poe.ninja : heure, bouton, rappel s'ils ont plus d'une heure ----
const priceOld = s => { const p = s.priceInfo; return !!p && !p.busy && (p.at ? Date.now() - p.at > 3600000 : p.err); };
// ---- mettre à jour tout le perso avec un code Path of Building copié ----
let prLast = '';
// rappel : deux niveaux ou plus depuis le dernier code lu
const syncOld = s => !!s.syncLv && (s.charLevel || 0) - s.syncLv >= 2;
const syncBtn = s => `<button class="prb" data-sync="go" ${s.sync && s.sync.kind === 'busy' ? 'disabled' : ''} title="Ouvre ta page poe.ninja : clique sur Copy PoB code, l\'overlay lit le reste">${s.sync && s.sync.kind === 'busy' ? 'Lecture du code…' : '⟳ Mon perso sur poe.ninja'}</button>`;
function syncCard(s) {
  const y = s.sync; if (!y || y.kind === 'busy') return ''; const X = '<button data-sync="close">Fermer</button>';
  const box = (c, t, d, b) => `<div class="syn ${c}"><b>${t}</b>${d ? `<p>${d}</p>` : ''}<div>${b}</div></div>`;
  if (y.kind === 'ok') return box('go', 'Perso mis à jour', `${y.items} pièces, ${y.skills} sorts, ${y.sup} supports, ${y.pass} passifs.${y.me > y.lv ? ` Le code date du niveau ${y.lv}, tu es ${y.me} : refais-en un si ton stuff a changé.` : ''}`, (s.syncUndo ? '<button data-sync="undo">Annuler</button>' : '') + X);
  if (y.kind === 'ask') return box('warn', 'Ce code ne ressemble pas à ton perso', `Code : ${esc(y.cls)} niveau ${y.lv}. Toi : ${esc(y.me.cls || '?')} niveau ${y.me.lv || '?'}.${y.why.length === 1 && y.why[0] === 'passifs' ? ' Les passifs sont différents.' : ''}`, '<button data-sync="close">Ignorer</button><button data-sync="yes">Remplacer quand même</button>');
  if (y.kind === 'undone') return box('', 'Ancien perso remis', '', X);
  if (y.kind === 'err') return box('warn', 'Rien n\'a changé', esc(y.err), X);
  const R = gemStale(s), scan = R.length ? `<br>Pas encore dans le classement de la ligue ? Survole ${R.map(esc).join(' et ')} + <kbd>1</kbd> en jeu, c'est suffisant.` : '<br>Le site ne montre que les persos du classement de la ligue.';
  const again = y.used ? '<button data-sync="again">Relire le code déjà copié</button>' : '';
  if (y.saved) return box('go', 'Ta page poe.ninja est retenue', 'Clique sur « <b>Copy PoB code</b> » : l\'overlay fait le reste.', X);
  if (y.opened && !y.known) return box('', 'Une seule fois : montre ta page à l\'overlay', `Sur poe.ninja, ouvre la page de ton perso et copie son adresse. L'overlay la retient et l'ouvrira tout seul.${scan}`, X);
  return box(y.planner ? 'warn' : '', y.planner ? 'Ce n\'est pas le bon bouton' : 'Clique sur « Copy PoB code »', `${y.planner ? 'L\'export Build Planner ne contient ni ton stuff ni tes niveaux de gemmes. Prends « <b>Copy PoB code</b> ».<br>' : ''}L'overlay lit le code dès que tu l'as copié.${scan}`, again + X);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sync]'); if (b && window.ov.syncChar) window.ov.syncChar(b.dataset.sync); });
function priceBtn(s) {
  const p = s.priceInfo; if (!p) return ''; const old = priceOld(s), h = p.at ? new Date(p.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '', wait = Math.ceil((p.next - Date.now()) / 60000);
  const t = p.busy ? 'Mise à jour des prix…' : old ? (p.at ? `⚠ Prix de ${h} : mettre à jour` : '⚠ Prix absents : réessayer') : p.at ? `↻ Prix de ${h}` : 'Prix…';
  return `<button class="prb ${old ? 'old' : ''}" data-prices="1" ${p.busy || wait > 0 ? 'disabled' : ''} title="${wait > 0 && !p.busy ? `poe.ninja : réessaie dans ${wait} min` : 'Actualiser les prix poe.ninja (automatique toutes les 30 min)'}">${t}</button>`;
}
document.addEventListener('click', e => { const m = e.target.closest('[data-upmk]'); if (m) window.ov.upgradeMarket && window.ov.upgradeMarket(m.dataset.upmk, { ...profNow(), budget }); });
document.addEventListener('change', e => { const w = e.target.closest('[data-wp]'); if (w) window.ov.setWeap && window.ov.setWeap(w.dataset.wp, w.value); });
document.addEventListener('click', e => { if (e.target.closest('[data-prices]')) window.ov.refreshPrices && window.ov.refreshPrices(); });
document.addEventListener('click', e => {
  const fl = e.target.closest('[data-fill]'); if (fl) { e.stopPropagation(); appSel = fl.dataset.fill; if (S0) { renderApp(S0, S0.charLevel || 1); fillFromSlot(appSel, S0); const ts = document.querySelector('.ts'); ts && ts.scrollIntoView({ block: 'start' }); } return; }
  const t2 = e.target.closest('[data-eqt]'); if (t2) { eqTab = t2.dataset.eqt; return S0 && renderApp(S0, S0.charLevel || 1); }
  const bv = e.target.closest('[data-val]'); if (bv) return window.ov.itemValue && window.ov.itemValue(bv.dataset.val);
  const by = e.target.closest('[data-buy]'); if (by) { return window.ov.tradeUpgrades && window.ov.tradeUpgrades({ slot: by.dataset.buy, budget, prof: profNow() }); }
});
document.addEventListener('click', e => { const sl = e.target.closest('[data-sl]'); if (sl) { appSel = sl.dataset.sl; if (tfEl && META && !TV['type_filters.category']) tfEl._draw(); return S0 && renderApp(S0, S0.charLevel || 1); } const bd = e.target.closest('[data-band]'); if (bd) { gemBand = +bd.dataset.band; return S0 && renderApp(S0, S0.charLevel || 1); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-ap]'); if (!b) return; if (b.dataset.ap === '#exit') return window.ov.appMode && window.ov.appMode(false); appPage = b.dataset.ap; appJeu = false; gemBand = -1; if (S0) renderApp(S0, S0.charLevel || 1); if (appPage === 'gems' && S0) { pobT = 0; pobSync(S0, S0.charLevel || 1); } });
}
