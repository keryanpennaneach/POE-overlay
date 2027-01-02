// Bibliothèque commune des builds : liste lue dans le dépôt public poe-builds, et envoi du lien d'un guide importé.
// Seuls partent le lien Mobalytics, la classe et l'ascendance : ni perso, ni compte du jeu, ni fichier. Aucune clé ici.
const fs = require('fs');
const LISTE = 'https://raw.githubusercontent.com/keryanpennaneach/poe-builds/main/builds.json', SERVICE = 'https://poe-builds.overlay-poe2.workers.dev/';
const LIEN = /^https:\/\/mobalytics\.gg\/poe-2\/(profile\/[\w-]{1,40}\/)?builds\/[\w-]{3,120}$/, MOT = /^[A-Za-z ]{2,30}$/, AGE = 10 * 60000;
// même forme que celle gardée par le service, pour reconnaître un guide déjà importé
const cle = u => { const m = /\/poe-2\/((?:profile\/[\w-]{1,40}\/)?builds\/[\w-]{3,120})\/?$/i.exec(String(u || '').split(/[?#]/)[0]); return m ? 'https://mobalytics.gg/poe-2/' + m[1].toLowerCase() : ''; };
// le dépôt est public : une ligne qui n'a pas exactement la forme attendue est ignorée
const propre = L => (Array.isArray(L) ? L : []).slice(0, 5000).filter(x => x && typeof x === 'object' && LIEN.test(x.lien) && typeof x.nom === 'string' && /^[\w .]{1,130}$/.test(x.nom) && MOT.test(x.classe) && (!x.ascendance || MOT.test(x.ascendance))).map(x => ({ lien: x.lien, nom: x.nom, classe: x.classe, ascendance: x.ascendance || '', jour: /^\d{4}-\d\d-\d\d$/.test(x.jour) ? x.jour : '' }));
class Biblio {
  // o : { file, cfg(), save(), get(url, options), out(message), dbg(texte) }
  constructor(o) { Object.assign(this, o); this.at = 0; this.L = []; this.busy = null; this.ko = false; try { this.L = propre(JSON.parse(fs.readFileSync(this.file, 'utf8'))); } catch (e) {} }
  view() { return { list: this.L, on: this.cfg().biblio !== false, ko: this.ko }; }
  load() {
    if (this.busy) return this.busy; if (Date.now() - this.at < AGE) return Promise.resolve();
    return this.busy = (async () => {
      try {
        const r = await this.get(LISTE); if (!r.ok) throw new Error('réponse ' + r.status);
        const j = await r.json(); if (!Array.isArray(j)) throw new Error('liste illisible');
        this.L = propre(j); this.ko = false; this.at = Date.now(); try { fs.writeFileSync(this.file, JSON.stringify(this.L)); } catch (e) {}
      } catch (e) { this.ko = true; this.at = Date.now() - AGE + 60000; this.dbg('bibliothèque : ' + e.message); }   // on garde la dernière liste, nouvel essai possible dans une minute
      this.busy = null; this.out(this.view());
    })();
  }
  add(v) {
    const B = { lien: cle(v && v.lien), classe: String(v && v.classe || ''), ascendance: String(v && v.ascendance || '') }, c = this.cfg();
    if (c.biblio === false || !LIEN.test(B.lien) || !MOT.test(B.classe) || B.ascendance && !MOT.test(B.ascendance) || this.L.some(x => x.lien === B.lien)) return;
    c.bibWait = [...(Array.isArray(c.bibWait) ? c.bibWait : []).filter(x => x && x.lien !== B.lien), B].slice(-20); this.save(); return this.flush();
  }
  // sans Internet, l'envoi attend le prochain lancement ou le prochain import
  async flush() {
    if (this.sending) return; this.sending = true;
    try {
      for (const B of [...(this.cfg().bibWait || [])]) {
        if (this.cfg().biblio === false) break;
        const r = await this.get(SERVICE, { method: 'POST', body: JSON.stringify(B), headers: { 'content-type': 'application/json' } });
        if (!r.ok && ![400, 413].includes(r.status)) { this.dbg('bibliothèque : envoi reporté, réponse ' + r.status); break; }
        const c = this.cfg(); c.bibWait = (c.bibWait || []).filter(x => x.lien !== B.lien); this.save(); this.dbg('bibliothèque : ' + (r.ok ? 'build partagé' : 'build refusé'));
      }
    } catch (e) { this.dbg('bibliothèque : envoi reporté, ' + e.message); }
    this.sending = false;
  }
  set(on) { const c = this.cfg(); if (on) delete c.biblio; else { c.biblio = false; delete c.bibWait; } this.save(); this.out(this.view()); }
  start() { this.load(); if (this.cfg().biblio !== false && (this.cfg().bibWait || []).length) this.flush(); }
}
module.exports = { Biblio, cle, propre };
