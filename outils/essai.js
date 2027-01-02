// Lance le vrai overlay, sans le jeu ni Internet, avec un faux journal de jeu.
// Ouvre chaque onglet et chaque page, et échoue à la première erreur JavaScript.
// Sous Linux : xvfb-run -a npx electron@38.2.0 --no-sandbox outils/essai.js
// Avec ESSAI_POB=<dossier pob du programme installé>, le vrai moteur Path of Building est essayé aussi.
const { app, BrowserWindow, clipboard } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path');
const LIVE = path.join(__dirname, '..', 'live');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'overlay-essai-'));
const ZONE = 'The Riverbank', PERSO = 'Testeur';
const PAGES = '#appNav [data-ap]:not(.exit)';
const erreurs = new Set(), vus = [];
const pause = ms => new Promise(r => setTimeout(r, ms));
let fini = false;

function finir() {
  if (fini) return; fini = true;
  try { for (const l of fs.readFileSync(path.join(TMP, 'debug.txt'), 'utf8').split('\n')) if (/^\S+ ERREUR /.test(l)) erreurs.add('debug.txt : ' + l); } catch (e) {}
  for (const e of erreurs) console.log('ERREUR : ' + e);
  console.log(`Ouvert : ${vus.join(', ') || 'rien'}`);
  console.log(erreurs.size ? 'Essai raté.' : 'Essai réussi.');
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
  for (const w of BrowserWindow.getAllWindows()) w.removeAllListeners('closed');   // sinon core.js quitte avec le code 0
  sortir(erreurs.size ? 1 : 0);
}
process.on('uncaughtException', e => erreurs.add('core.js : ' + (e && e.stack || e)));
process.on('unhandledRejection', e => erreurs.add('core.js, promesse : ' + (e && e.stack || e)));
const POB = process.env.ESSAI_POB, MAX = POB ? 180 : 90;
setTimeout(() => { erreurs.add(`trop long : plus de ${MAX} secondes`); finir(); }, MAX * 1000);

// Rien ne sort : ni prix, ni marché, ni images.
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
global.fetch = async () => { throw new Error('pas de réseau pendant l\'essai'); };
for (const d of ['userData', 'documents']) { fs.mkdirSync(path.join(TMP, d)); app.setPath(d, path.join(TMP, d)); }
const journal = path.join(TMP, 'Client.txt');
const heure = '2027/01/01 12:00:0';
fs.writeFileSync(journal, [
  `${heure}0 1 a [INFO Client 1] Connected to test.login.pathofexile.com in 10ms.`,
  `${heure}1 2 a [DEBUG Client 1] Generating level 1 area "G1_1" with seed 1`,
  `${heure}2 3 a [INFO Client 1] [SCENE] Set Source [${ZONE}]`,
  `${heure}3 4 a [INFO Client 1] : ${PERSO} (Ranger) is now level 2`, ''].join('\r\n'));
fs.writeFileSync(path.join(TMP, 'userData', 'config.json'), JSON.stringify({ logPath: journal }));

app.on('web-contents-created', (_, wc) => {
  wc.on('console-message', d => { if (d.level === 'error' && !/net::ERR_|Failed to load resource/.test(d.message)) erreurs.add(`${path.basename(d.sourceId || '')}:${d.lineNumber} ${d.message}`); });
  wc.on('preload-error', (_, f, e) => erreurs.add('preload.js : ' + e.stack));
  wc.on('render-process-gone', (_, d) => erreurs.add('fenêtre plantée : ' + d.reason));
  wc.on('did-fail-load', (_, code, texte, url) => erreurs.add(`page non chargée : ${url} ${texte}`));
});

// Si l'overlay se ferme ou redémarre tout seul, l'essai est raté.
const sortir = app.exit.bind(app);
for (const f of ['exit', 'quit', 'relaunch']) app[f] = () => { if (!fini) { erreurs.add(`l'overlay s'est fermé tout seul (app.${f})`); finir(); } };
app.on('will-quit', () => { if (!fini) { erreurs.add('l\'overlay s\'est fermé tout seul'); finir(); } });

if (POB) fs.symlinkSync(path.resolve(POB), path.join(TMP, 'pob'), 'junction');

// Le clavier global n'existe que sous Windows : les touches ne sont pas testées ici.
// On joue seulement des appuis inventés, pour vérifier le choix des raccourcis.
const ecoute = {}, copies = [];
const TOUCHE = { Escape: 1, Ctrl: 29, C: 46, G: 34, D: 32, E: 18, F6: 64, F7: 65, F8: 66, Numpad2: 80, Numpad8: 72, AltRight: 3640, Alt: 56 };
const clavier = { uIOhook: { on(n, f) { ecoute[n] = f; }, start() {}, stop() {}, keyTap(c) { copies.push(c); } }, UiohookKey: TOUCHE };
const appuyer = async (n, ctrlKey = false) => { const e = { keycode: TOUCHE[n], ctrlKey, shiftKey: false, altKey: false }; ecoute.keydown(e); await pause(60); ecoute.keyup(e); await pause(400); };
global.OV_ROOT = TMP; global.OV_BASE = LIVE;
global.OV_REQUIRE = n => n === 'uiohook-napi' ? clavier : require(n);
require(path.join(LIVE, 'core.js'));

const js = (w, code) => w.webContents.executeJavaScript(code, true);
async function attendre(quoi, test) {
  for (let i = 0; i < 40; i++) { try { const r = await test(); if (r) return r; } catch (e) {} await pause(250); }
  erreurs.add('jamais vu : ' + quoi);
}
async function parcourir(w, nom, liste, ouvert) {
  const n = await js(w, `document.querySelectorAll('${liste}').length`);
  if (!n) return erreurs.add(`${nom} : aucun bouton trouvé (${liste})`);
  for (let i = 0; i < n; i++) {
    const t = await js(w, `(() => { const b = document.querySelectorAll('${liste}')[${i}]; if (!b) return ''; b.click(); return b.textContent.trim(); })()`);
    await pause(300);
    if (!t) erreurs.add(`${nom} : bouton ${i + 1} disparu`);
    else if (!await js(w, ouvert)) erreurs.add(`${nom} : « ${t} » s'ouvre vide`);
    else vus.push(t);
  }
}
app.whenReady().then(async () => {
  const pages = await attendre('les fenêtres', () => { const l = BrowserWindow.getAllWindows(); return l.length >= 3 && l.every(w => !w.webContents.isLoading()) && l; });
  if (!pages) return finir();
  const jeu = pages.find(w => w.getBounds().width < 600 && !/peek/.test(w.webContents.getURL())), appli = pages.find(w => w.getBounds().width >= 900);
  if (!jeu || !appli) { erreurs.add('fenêtre du jeu ou de l\'appli introuvable'); return finir(); }

  // Dernier état envoyé à la fenêtre du jeu.
  let P = {}; const envoi = jeu.webContents.send; jeu.webContents.send = function (c, x) { if (c === 'state') P = x; return envoi.apply(this, arguments); };

  // Mode jeu : la zone et le perso viennent du faux journal.
  // L'overlay démarre en mode appli : on attend qu'il y soit avant de changer.
  await attendre('le menu de l\'appli', () => js(appli, `document.querySelectorAll('${PAGES}').length`));
  await js(appli, 'window.ov.appMode(false)');
  await attendre(`la zone « ${ZONE} »`, () => js(jeu, `document.getElementById('zone').textContent === ${JSON.stringify(ZONE)}`));
  await attendre('le niveau du perso', () => js(jeu, `/Perso 2/.test(document.getElementById('badges').textContent)`));

  // Un vrai build, sinon la carte « Nouveau perso » remplit chaque page et cache celles qui sont vides.
  const build = await attendre('le choix du build', () => js(jeu, `(() => { const b = [...document.querySelectorAll('[data-setbuild]')].find(x => x.dataset.setbuild !== 'none'); if (!b) return ''; b.click(); return b.dataset.setbuild; })()`));
  if (await attendre('le build choisi', () => js(jeu, `!document.querySelector('.newchar') && window.BUILD_CUR === ${JSON.stringify(build)}`))) vus.push('build ' + build);

  // Comme en jeu : le premier objet copié est équipé, le deuxième ouvre la comparaison.
  const bottes = (nom, vie) => ['Item Class: Boots', 'Rarity: Rare', nom, 'Rawhide Boots', '--------', 'Evasion Rating: 30', '--------', 'Requires: Level 5', '--------', 'Item Level: 10', '--------', '10% increased Movement Speed', `+${vie} to maximum Life`, '+15% to Fire Resistance'].join('\r\n');
  clipboard.writeText(bottes('Essai Un', 20));
  await js(jeu, `document.querySelector('#tabs [data-t=stuff]').click()`);
  if (await attendre('le premier objet dans l\'onglet Stuff', () => js(jeu, `/Essai Un/.test(document.getElementById('p-stuff').innerText)`))) vus.push('objet équipé');
  clipboard.writeText(bottes('Essai Deux', 45));
  if (await attendre('la comparaison du deuxième objet', () => js(jeu, `/Essai Deux/.test(document.body.innerText)`))) vus.push('comparaison');

  // L'arbre : « Immune to Chaos Damage » vaut 100 %, une immunité au poison non, et rien ne reste sans le nœud. Deux armes à une main : les deux places sont comparées.
  const regles = await js(jeu, `(() => { const N = window.NOEUDS, M = window.MAINS, r = N.read([{ n: 'A', l: ['Maximum Life is 1', 'Immune to Chaos Damage and Bleeding'] }]), p = N.read([{ n: 'B', l: ['Immune to Poison'] }]), d = 'Item Class: Daggers\\nRarity: Rare\\nUn\\nGlass Shank', i = { arme: d, carquois: d };
    return [N.res({ ChaosResist: 20, N: r }, 'chaos') === 100, !!N.isDead(r, 'life'), !N.isDead(r, 'fire'), !N.isDead(p, 'chaos'), N.read([]) === null, M.slots(i, 'Daggers', 1).join() === 'arme,carquois', M.slots(i, 'Bows', 1).join() === 'arme']; })()`).catch(e => String(e));
  if (Array.isArray(regles) && regles.every(Boolean)) vus.push('arbre et deux armes'); else erreurs.add('règles de l\'arbre ou des deux armes : ' + JSON.stringify(regles));

  // La fenêtre cachée a d'anciennes données (sans ces bottes) : elle ne doit pas relancer les calculs à la place de celle du jeu.
  const calculs = () => fs.readFileSync(path.join(TMP, 'debug.txt'), 'utf8').split('calcul demandé').length - 1;
  if (POB) for (let i = 0; i < 60 && !(P.pob && P.pob.ok); i++) await pause(1000);   // sur un PC lent, le moteur démarre tard et le même calcul est redemandé : on compte après
  await pause(6000);
  const avant = calculs();
  await pause(11000);
  if (!avant) erreurs.add('aucun calcul demandé');
  else if (calculs() > avant) erreurs.add(`calculs relancés sans raison : ${calculs() - avant} en 11 secondes`);
  else vus.push('calculs stables');

  // Le moteur calcule, classe les supports, puis compare avec le vrai perso (le classement l'a changé dans le moteur).
  // Ce perso de niveau 2 a trop peu de supports pour vérifier ici que la comparaison passe devant le classement.
  if (POB) {
    for (let i = 0; i < 6 && !(P.pob && P.pob.ok); i++) await pause(5000);
    if (!(P.pob && P.pob.ok && P.pob.base.Life > 0)) erreurs.add('Path of Building : aucun calcul du perso');
    else {
      await js(jeu, `document.querySelector('#tabs [data-t=gemmes]').click()`);
      await pause(7000);
      const t0 = Date.now(); clipboard.writeText(bottes('Essai Trois', 60));
      const C = await attendre('la comparaison par Path of Building', () => P.lastItem && /Essai Trois/.test(P.lastItem.text) && P.lastItem.pob && P.lastItem.pob[0]);
      if (C) {
        for (const k of ['Life', 'CombinedDPS']) if (Math.abs(C.base[k] - P.pob.base[k]) > 0.01) erreurs.add(`Path of Building compare avec un autre perso : ${k} ${C.base[k]} au lieu de ${P.pob.base[k]}`);
        if (Date.now() - t0 > 5000) erreurs.add(`comparaison trop lente : ${Date.now() - t0} ms`);
        vus.push(`Path of Building (comparaison en ${Date.now() - t0} ms)`);
      }
      for (let i = 0; i < 4 && !P.pobSup; i++) await pause(5000);
      if (P.pobSup && P.pobSup.list.length) vus.push('classement des supports'); else erreurs.add('Path of Building : supports jamais classés');
    }
  }

  await parcourir(jeu, 'Jeu', '#tabs b:not([hidden])', `document.querySelector('.pane.on').innerText.trim().length > 20`);
  await js(jeu, `document.getElementById('setBtn').click()`);
  if (await attendre('les réglages', () => js(jeu, `document.getElementById('p-set').classList.contains('on')`))) vus.push('Réglages');
  // Raccourcis : une touche prise ou une lettre seule est refusée, Ctrl+G remplace la touche 2 et l'affichage suit.
  const choisir = async (id, n, ctrl) => { await js(jeu, `document.querySelector('[data-kb=${id}]').click()`); await pause(200); await appuyer(n, ctrl); return js(jeu, `(document.querySelector('#kbSet .ko') || {}).textContent || document.querySelector('[data-kb=${id}]').textContent`); };
  const copie = async (n, ctrl) => { copies.length = 0; await appuyer(n, ctrl); return copies.length; };
  const essais = [/déjà/.test(await choisir('compare', 'Numpad8')), /Ctrl/.test(await choisir('compare', 'E')), /F1/.test(await choisir('move', 'Numpad2')), await copie('Numpad2') === 1,
    await choisir('compare', 'G', true) === 'Ctrl+G', await copie('G', true) === 1, await copie('G') === 0, await copie('Numpad2') === 0, await js(jeu, `document.getElementById('keys').innerText.includes('Ctrl+G')`),
    await choisir('compare', 'Escape') === 'Ctrl+G', await choisir('move', 'F7') === 'F7'];
  await js(jeu, `document.querySelector('[data-kb="#reset"]').click()`); await pause(300);
  essais.push(await js(jeu, `document.querySelector('[data-kb=compare]').textContent === '2 du pavé' && !document.getElementById('keys').innerText.includes('Ctrl')`), await copie('Numpad2') === 1);
  if (essais.every(Boolean)) vus.push('raccourcis'); else erreurs.add('raccourcis : ' + JSON.stringify(essais));
  if (process.env.ESSAI_IMAGE) { await js(jeu, `(() => { const d = document.getElementById('kbSet').parentElement; d.open = true; d.scrollIntoView(); document.querySelector('[data-kb=compare]').click(); })()`); await pause(600); fs.writeFileSync(process.env.ESSAI_IMAGE + '-touches.png', (await jeu.webContents.capturePage()).toPNG()); await appuyer('Escape'); }
  await js(jeu, `document.getElementById('done').click()`);

  // Mode appli : chaque page du menu.
  await js(jeu, 'window.ov.appMode(true)');
  await parcourir(appli, 'Appli', PAGES, `document.getElementById('appMain').innerText.trim().length > 20`);
  // Un code Path of Building copié devient le build suivi : l'onglet Skill tree montre le chemin, et les pages restent sans erreur.
  const { code, arbre } = require(path.join(__dirname, 'essai-pob.js'));
  // Échap annule l'attente : un code copié ensuite n'est pas pris comme build.
  const avantPob = await js(appli, `(() => { document.querySelector('.skt [data-bf=pob], [data-bf=show]').click(); document.querySelector('#bfx [data-bf=pob]').click(); return window.BUILD_CUR; })()`);
  if (await attendre('l\'attente du code PoB', () => js(appli, `/Copie le code du build/.test(document.getElementById('bfx').innerText)`))) {
    await js(appli, `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`); await pause(300);
    clipboard.writeText(code); await pause(1500);
    if (await js(appli, 'window.BUILD_CUR') !== avantPob) erreurs.add('code PoB pris comme build après Échap');
  }
  await js(appli, `window.ov.builds('pob', 'again')`);
  if (await attendre('le build lu dans le code PoB', () => js(appli, `/^g-pob-/.test(window.BUILD_CUR)`))) {
    await js(appli, `document.querySelector('[data-bf=close]').click(); document.querySelector('#appNav [data-ap=sktree]').click()`);
    if (await attendre('les prochains points de l\'arbre', () => js(appli, `(() => { const t = document.querySelector('.skt'), c = t && t.querySelector('canvas'); return !!t && /Prochains points/.test(t.innerText) && t.innerText.includes('0/${arbre.length}') && c.width > 300 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean); })()`))) vus.push('code PoB et arbre');
    if (process.env.ESSAI_IMAGE) { await pause(800); fs.writeFileSync(process.env.ESSAI_IMAGE, (await appli.webContents.capturePage()).toPNG()); }
  }
  await pause(500);
  finir();
}).catch(e => { erreurs.add('essai : ' + e.stack); finir(); });
