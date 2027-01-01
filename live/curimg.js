// Images des currencies : téléchargées une fois depuis le serveur d'images du jeu, puis gardées sur le PC.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { pathToFileURL } = require('url');
const OK = /^https:\/\/web\.poecdn\.com\/gen\/image\/[\w-]+\/[0-9a-f]+\/[\w.-]+\.png$/;
module.exports = function ({ ipcMain, dir, get, dbg }) {
  const Q = [], wait = new Map(), failAt = new Map(); let busy = 0, told = false, got = 0;
  const fileOf = u => path.join(dir, crypto.createHash('sha1').update(u).digest('hex').slice(0, 16) + '.png');
  const tell = (to, u, f) => { try { if (!to.isDestroyed()) to.send('cur-img', u, f ? pathToFileURL(f).href : ''); } catch (e) {} };
  async function next() {
    if (busy >= 4 || !Q.length) return; busy++; const u = Q.shift(), f = fileOf(u); let ok = false;
    try {
      const r = await get(u); if (!r.ok) throw new Error('réponse ' + r.status);
      const b = Buffer.from(await r.arrayBuffer()); if (b.length > 2e6 || b.readUInt32BE(0) !== 0x89504e47) throw new Error('pas une image PNG');
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f + '.tmp', b); fs.renameSync(f + '.tmp', f); ok = true; told = false; got++;
    } catch (e) { failAt.set(u, Date.now()); if (!told) { told = true; dbg('image de currency : ' + e.message); } }
    const W = wait.get(u) || []; wait.delete(u); for (const to of W) tell(to, u, ok ? f : ''); busy--; if (!busy && !Q.length && got) { dbg('images de currency : ' + got + ' téléchargées'); got = 0; } next();
  }
  ipcMain.on('cur-img', (e, list) => {
    for (const u of Array.isArray(list) ? list.slice(0, 200) : []) {
      if (typeof u !== 'string' || !OK.test(u)) continue; const f = fileOf(u);
      if (fs.existsSync(f)) { tell(e.sender, u, f); continue; }
      if (Date.now() - (failAt.get(u) || 0) < 120000) { tell(e.sender, u, ''); continue; }   // pas plus d'un essai toutes les 2 min
      if (wait.has(u)) { const W = wait.get(u); if (!W.includes(e.sender)) W.push(e.sender); continue; }
      wait.set(u, [e.sender]); Q.push(u); next();
    }
  });
};
