// Personnages du compte, reconstruits à partir du journal du jeu (Client.txt).
// Le journal ne dit pas quel perso on choisit : on le sait à coup sûr à un niveau gagné ou à une mort,
// sinon on le déduit de la zone d'arrivée (chaque perso réapparaît là où il s'est arrêté). En cas de doute : sure = false.
const fs = require('fs'), path = require('path');
const IDLE = 5 * 60000;      // un trou de plus de 5 min dans le journal ne compte pas comme du temps de jeu
const ACT = a => { const m = /^G(\d)_/.exec(a || ''); return m ? +m[1] : /^(Map|Hideout|G_Endgame|Abyss_Depths)/.test(a || '') ? 9 : 0; };
const kind = a => /^Hideout/.test(a || '') ? 'H' : ACT(a) === 9 ? 'E' : a || '';
const isAtlas = p => /^Atlas/i.test(p), isAsc = p => /^Ascendancy/i.test(p);

class LogChars {
  constructor(manual) { this.chars = {}; this.seen = {}; this.manual = manual || null; this.t = 0; this.open(0); }
  open(ts) { this.close(); this.s = { start: ts, owner: null, sure: false, areas: [], ev: [], area: null, zone: null, lastT: 0, ms: 0 }; }
  close() { const s = this.s; if (s && s.owner && (s.sure || s.clear)) this.flush(); }
  get(name, cls) { return this.chars[name] = this.chars[name] || { name, cls: cls || '', lv: 1, lvT: [], deaths: [], passives: [], sp: {}, zones: {}, actMs: {}, ms: 0, maps: 0, pts: [], area: '', zone: '', areaLevel: 0, first: this.t, last: this.t }; }
  // range dans le perso de la session ce qui s'est passé avant qu'on le reconnaisse
  flush() {
    const s = this.s, c = this.chars[s.owner]; if (!c) return;
    for (const e of s.ev) {
      if (e.k === 'pas' || e.k === 'unp') (c.pAt = c.pAt || {})[e.v] = e.t;      // dernière prise ou dernier retrait
      if (e.k === 'pas') { if (!c.passives.includes(e.v)) c.passives.push(e.v); }
      else if (e.k === 'unp') c.passives = c.passives.filter(x => x !== e.v);
      else if (e.k === 'pt') c.pts.push({ z: e.z, a: e.a, n: e.v });
      else if (e.k === 'sp') { const a = c.sp[e.z] = c.sp[e.z] || []; if (!a.includes(e.v) && a.length < 30) a.push(e.v); }
      else if (e.k === 'area') { c.area = e.v; c.areaLevel = e.l; if (!/^Hideout/i.test(e.v)) c.top = Math.max(c.top || 0, e.l || 0); if (/^Map/.test(e.v) && !(c.mapK === e.v + e.seed)) { c.maps++; c.mapK = e.v + e.seed; } }
      else if (e.k === 'zone') { c.zone = e.v; c.zones[e.v] = 1; }
      else if (e.k === 'ms') { c.ms += e.v; const a = ACT(e.a); c.actMs[a] = (c.actMs[a] || 0) + e.v; c.last = Math.max(c.last, e.t); }
    }
    s.ev = [];
  }
  own(name, sure) { const s = this.s; if (s.sure && !sure) return; s.owner = name; s.sure = sure; if (sure) this.flush(); }
  // persos possibles pour la session en cours
  guess() {
    const s = this.s; if (s.sure || !s.areas.length) return;
    const A = s.areas[0];
    if (A.id === 'G1_1' && A.l === 1 && s.areas.every(a => a.l <= 3)) { s.cand = []; s.fresh = true; return; }
    const top = Math.max(...s.areas.map(a => a.l <= 80 && !/^Hideout|town/i.test(a.id) ? a.l : 0));
    const L = Object.values(this.chars).filter(c => c.lv + 14 >= top).map(c => {
      let p = 0; if (c.area === A.id) p += 4; else if (kind(c.area) === kind(A.id)) p += 3; else if (ACT(c.area) && ACT(c.area) === ACT(A.id)) p += 2;
      if (kind(A.id) === 'H' && ACT(c.area) === 9) p += 1;
      for (const a of s.areas.slice(1)) if (!/^Hideout|town/i.test(a.id)) p += Math.abs(a.l - c.lv) <= 6 ? 1 : a.l > c.lv + 8 ? -2 : 0;
      return { n: c.name, p, t: c.last };
    }).sort((a, b) => b.p - a.p || b.t - a.t);
    s.cand = L.map(x => x.n);
    const ok = L[0] && L[0].p >= 2 && (!L[1] || L[0].p > L[1].p);
    s.owner = ok ? L[0].n : null; s.clear = ok && (!L[1] || L[0].p >= L[1].p + 2);
  }
  ev(e) { const s = this.s; s.ev.push(e); if (s.ev.length > 20000) s.ev.shift(); if (s.sure) this.flush(); }
  setManual(name) { this.manual = { start: this.s.start, name }; if (this.chars[name]) this.own(name, true); }
  line(l) {
    const tm = /^(\d{4})\/(\d\d)\/(\d\d) (\d\d:\d\d:\d\d)/.exec(l); if (!tm) return;
    const t = Date.parse(`${tm[1]}-${tm[2]}-${tm[3]}T${tm[4]}`); this.t = t; const s0 = this.s; let m;
    if (/Connected to \S*login\S* in|LOG FILE OPENING/.test(l)) { this.open(t); if (this.manual && this.manual.start === t && this.chars[this.manual.name]) this.own(this.manual.name, true); return; }
    if (s0.area) { const d = t - s0.lastT; if (d > 0) this.ev({ k: 'ms', v: Math.min(d, IDLE), a: s0.area, t }); }
    s0.lastT = t;
    if (!/INFO Client|DEBUG Client/.test(l)) return;
    if ((m = /Generating level (\d+) area "([^"]+)"(?: with seed (\d+))?/.exec(l))) { s0.area = m[2]; s0.areas.push({ id: m[2], l: +m[1] }); this.ev({ k: 'area', v: m[2], l: +m[1], seed: m[3] || '' }); this.guess(); }
    else if ((m = /\[SCENE\] Set Source \[(.+?)\]/.exec(l))) { if (!/^\((null|unknown)\)$|^Act \d+$/i.test(m[1])) { s0.zone = m[1]; this.ev({ k: 'zone', v: m[1] }); } }
    else if ((m = /\] : You have entered (.+?)\.\s*$/.exec(l))) { s0.zone = m[1]; this.ev({ k: 'zone', v: m[1] }); }
    else if ((m = /\] : (\S+) \(([^)]+)\) is now level (\d+)/.exec(l))) {
      const [, n, cls, L] = m, lv = +L, c0 = this.chars[n];
      // un autre joueur du groupe monte aussi de niveau dans le journal : on n'accepte que tes persos
      const mine = (this.mine && this.mine.has(n)) || !!c0 || (lv === 2 && s0.fresh && !s0.sure);
      if (!mine || (s0.sure && s0.owner !== n && !(lv === 2 && s0.fresh))) return;
      if (c0 && lv <= c0.lv && !(lv === 2 && s0.fresh)) { this.own(n, true); return; }
      const c = lv === 2 && c0 ? (delete this.chars[n], this.get(n, cls)) : this.get(n, cls);
      this.own(n, true); c.cls = cls; c.lv = lv; c.lvT.push([lv, t, c.ms]); c.last = t;
    }
    else if ((m = /\] : (\S+) has been slain\.\s*$/.exec(l))) {
      const c = this.chars[m[1]]; if (!c || (s0.sure && s0.owner !== m[1])) return;
      this.own(m[1], true); c.deaths.push({ t, zone: s0.zone || '', lvl: (s0.areas[s0.areas.length - 1] || {}).l || 0, by: s0.spk && t - s0.spk.t < 120000 && s0.spk.z === s0.zone ? s0.spk.n : '', lv: c.lv, ms: c.ms });
    }
    else if ((m = /Successfully allocated passive skill id: ([^,\s]+)/.exec(l))) { if (!isAtlas(m[1])) this.ev({ k: 'pas', v: m[1], t }); }
    else if ((m = /Successfully (?:unallocated|deallocated|refunded) passive skill id: ([^,\s]+)/i.exec(l))) this.ev({ k: 'unp', v: m[1], t });
    else if ((m = /\] : You have received (\d+) Passive Skill Points?\./.exec(l))) this.ev({ k: 'pt', v: +m[1], z: s0.zone || '', a: s0.area || '' });
    else if ((m = /\[INFO Client \d+\] ([A-Z][^:#@\[\]]{2,60}): \S/.exec(l)) && s0.zone && !/hash$|^Connecting|^Joined|^Got |^Enumerated/.test(m[1])) { s0.spk = { n: m[1], z: s0.zone, t }; this.ev({ k: 'sp', z: s0.zone, v: m[1] }); }
  }
  // texte complet : on repère d'abord tes persos. Un perso à toi naît dans une session qui commence à la Riverbank.
  // Un nom qui monte de niveau dans la même session qu'un de tes persos est un autre joueur du groupe.
  // En deux temps, par paquets de lignes : scan() sur tout le texte, scanned(), puis line() sur chaque ligne.
  scan(L) {
    const Z = this.z = this.z || { n: {}, born: new Set(), S: [], c: null };
    for (const l of L) {
      if (/Connected to \S*login\S* in|LOG FILE OPENING/.test(l)) Z.S.push(Z.c = { n: new Set() });
      else if (Z.c && /Generating level 1 area "G1_1"/.test(l) && !Z.c.a) Z.c.f = Z.c.a = 1;
      else if (Z.c && /Generating level/.test(l)) Z.c.a = 1;
      else { const m = /\] : (\S+) \([^)]+\) is now level (\d+)/.exec(l); if (m && Z.c) { Z.n[m[1]] = (Z.n[m[1]] || 0) + 1; if (+m[2] === 2 && Z.c.f && !Z.c.n.size) Z.born.add(m[1]); Z.c.n.add(m[1]); } }
    }
  }
  scanned() {
    const { n, born, S } = this.z || { n: {}, born: new Set(), S: [] }; delete this.z;
    const other = new Set(); for (const x of S) if ([...x.n].some(y => born.has(y))) for (const y of x.n) if (!born.has(y)) other.add(y);
    this.mine = new Set([...born, ...Object.keys(n).filter(x => n[x] >= 3 && !other.has(x))]);
  }
  get cur() { const s = this.s; return { name: s.owner || null, sure: s.sure, fresh: !!s.fresh && !s.sure, cand: s.cand || [], c: s.owner ? this.chars[s.owner] : null }; }
  // ce perso + ce qui s'est passé dans une session pas encore confirmée
  view(name) { const c = this.chars[name], s = this.s; if (!c || s.sure || s.owner !== name || !s.ev.length) return c; const keep = this.chars, ev = s.ev, cp = JSON.parse(JSON.stringify(c)); this.chars = { ...keep, [name]: cp }; this.flush(); s.ev = ev; this.chars = keep; return cp; }
}
// Points pris : le code Path of Building (F.list) complété par le journal. F.base = points du journal quand le code a été lu.
// Un code peut dater d'avant les derniers points : ce que le journal a vu après lui (F.at) l'emporte, dans les deux sens.
// nœuds d'ascendance qui ne coûtent pas de point (Sanguimancy, options de Path Seeker...), marqués f dans ascdata.js
let FREE = null;
function free(p) {
  if (!FREE) try { const t = fs.readFileSync(path.join(__dirname, 'app', 'ascdata.js'), 'utf8'), i = t.indexOf('{', t.indexOf('window.ASCDATA')); FREE = new Set(Object.values(JSON.parse(t.slice(i, t.lastIndexOf('}') + 1))).flatMap(a => a.nodes.filter(n => n.f).map(n => n.k))); } catch (e) { FREE = new Set(); }
  return FREE.has(p);
}
const ascId = p => (/^Ascendancy([A-Za-z]+\d+b?)(?=[A-Z])/.exec(p) || [])[1] || '', ASC_MAX = 8;
function taken(F, log, at) {
  if (!F) return log;
  const L = new Set(log), b = new Set(F.base), f = new Set(F.list), after = p => !!F.at && !!at && at[p] > F.at;
  const out = [...F.list.filter(p => L.has(p) || !b.has(p) && !after(p)), ...log.filter(p => !f.has(p) && (!b.has(p) || after(p)))];
  // ascendance : tant que tout tient dans les 8 points, un point du journal absent du code n'a pas été rendu, le code est en retard
  const has = new Set(out), late = log.filter(p => isAsc(p) && !has.has(p)), A = [...out.filter(isAsc), ...late];
  return late.length && A.filter(p => !free(p)).length <= ASC_MAX && new Set(A.map(ascId)).size === 1 ? [...out, ...late] : out;
}
// heure à partir de laquelle le journal est forcément plus récent que le code : le niveau suivant, sinon maintenant
const codeAt = (lvT, lv, now) => ((lvT || []).find(x => lv && x[0] > lv) || [0, now])[1];
module.exports = { LogChars, ACT, isAsc, taken, codeAt };
