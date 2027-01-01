// Fichiers de build du jeu (.build, ou .zip qui en contient) : lecture, contrôle, rangement dans %APPDATA%.
// L'overlay ne lit jamais le site Mobalytics : il ouvre la page dans le navigateur, et lit le fichier que la personne télécharge.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const MAX = 4 * 1024 * 1024, MAXZIP = 20 * 1024 * 1024;

// zip : seulement les entrées .build, via le répertoire central
function unzip(buf) {
  let e = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) return []; const n = Math.min(500, buf.readUInt16LE(e + 10)), out = []; let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n && p + 46 <= buf.length && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), us = buf.readUInt32LE(p + 24), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), at = buf.readUInt32LE(p + 42), name = buf.toString('utf8', p + 46, p + 46 + nl);
    p += 46 + nl + xl + cl; if (!/\.build$/i.test(name) || us > MAX || out.length >= 30 || at + 30 > buf.length || buf.readUInt32LE(at) !== 0x04034b50) continue;
    const st = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28), d = buf.subarray(st, st + cs);
    try { out.push({ n: path.basename(name.replace(/\\/g, '/')), t: (m === 0 ? d : m === 8 ? zlib.inflateRawSync(d, { maxOutputLength: MAX }) : Buffer.alloc(0)).toString('utf8') }); } catch (x) {}
  }
  return out;
}
const arr = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
function parse(t) {
  let j; try { j = JSON.parse(t.replace(/^\uFEFF/, '')); } catch (e) { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j) || !(Array.isArray(j.passives) || Array.isArray(j.skills) || Array.isArray(j.inventory_slots))) return null;
  const s = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  return { name: s(j.name, 120), author: s(j.author, 60), link: s(j.link, 300), ascendancy: s(j.ascendancy, 40), passives: arr(j.passives, 3000), skills: arr(j.skills, 400), inventory_slots: arr(j.inventory_slots, 400) };
}
const mobaLink = u => { try { const x = new URL(String(u || '').trim().replace(/^(?=(www\.)?mobalytics\.gg)/i, 'https://')); if (x.protocol !== 'https:' || !/^(www\.)?mobalytics\.gg$/i.test(x.hostname) || !/\/poe-2\//.test(x.pathname) || !/\/builds\/[\w-]+/.test(x.pathname)) return ''; return 'https://mobalytics.gg' + x.pathname; } catch (e) { return ''; } };
const slug = u => (/\/builds\/([\w-]+)/.exec(u || '') || [])[1] || '';
// → { id, title, link, author, files: [{ n, b }] } ou null si ce n'est pas un build
function read(file) {
  const st = fs.statSync(file); if (!st.isFile() || st.size > MAXZIP || st.size < 2) return null;
  const buf = fs.readFileSync(file), zip = buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50;
  const files = (zip ? unzip(buf) : [{ n: path.basename(file), t: buf.toString('utf8') }]).map(f => ({ n: f.n.slice(0, 120), b: parse(f.t) })).filter(f => f.b);
  if (!files.length) return null;
  const link = files.map(f => mobaLink(f.b.link)).find(Boolean) || '', title = (zip ? path.basename(file).replace(/( \(\d+\))?\.\w+$/, '') : files[0].b.name || path.basename(file, '.build')).replace(/\s+/g, ' ').slice(0, 100);
  const key = (slug(link) || title).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'build';
  return { id: 'g-' + key, title, link, author: files.map(f => f.b.author).find(Boolean) || '', files };
}
class Store {
  constructor(dir) { this.dir = dir; }
  list() { let L = []; try { L = fs.readdirSync(this.dir).filter(f => /^g-[a-z0-9-]+\.json$/.test(f)); } catch (e) {} return L.map(f => { try { const j = JSON.parse(fs.readFileSync(path.join(this.dir, f), 'utf8')); return j && j.id + '.json' === f && Array.isArray(j.files) ? j : null; } catch (e) { return null; } }).filter(Boolean).sort((a, b) => (a.at || 0) - (b.at || 0)); }
  add(E) {
    // mêmes fichiers un par un (une variante à la fois) : ils s'ajoutent au guide déjà là, une variante du même nom est remplacée
    const old = this.list().find(x => x.id === E.id), F = [...((old && E.files.length === 1 && old.files) || []).filter(f => !E.files.some(g => g.b.name === f.b.name)), ...E.files];
    fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(path.join(this.dir, E.id + '.json'), JSON.stringify({ ...E, files: F, at: Date.now() })); return E.id;
  }
  del(id) { if (/^g-[a-z0-9-]+$/.test(id)) try { fs.unlinkSync(path.join(this.dir, id + '.json')); } catch (e) {} }
}
// dossiers surveillés après l'ouverture d'un guide : seuls les .build et .zip arrivés depuis sont ouverts
function fresh(dirs, since, seen) {
  const out = [];
  for (const d of dirs) { let L = []; try { L = fs.readdirSync(d); } catch (e) { continue; }
    for (const f of L) { if (!/\.(build|zip)$/i.test(f)) continue; const p = path.join(d, f); let s; try { s = fs.statSync(p); } catch (e) { continue; }
      if (Math.max(s.mtimeMs, s.ctimeMs, s.birthtimeMs || 0) < since) continue; const k = p + '|' + s.size + '|' + s.mtimeMs; if (seen[k] === 2) continue;
      if (seen[k] === 1) { seen[k] = 2; out.push(p); } else seen[k] = 1; } }     // taille stable sur deux passages = téléchargement fini
  return out;
}
module.exports = { read, Store, fresh, mobaLink, slug };
