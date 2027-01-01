"""Vérifie l'overlay et prépare une version à publier.

  python outils/publier.py --verifier       contrôle le code et la version publiée
  python outils/publier.py 1.13             écrit la version, le zip et version.json
  python outils/publier.py --comparer REF   contrôle une pull request par rapport à REF
"""
import datetime
import hashlib
import json
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
VERSION = RACINE / 'live/VERSION.txt'
ZIP = RACINE / 'mise-a-jour/mise-a-jour.zip'
INFO = RACINE / 'mise-a-jour/version.json'
# Les fichiers que outils/lancer.ps1 exige avant d'installer une version.
EXIGES = ['core.js', 'preload.js', 'VERSION.txt', 'app/index.html', 'app/renderer.js']
PRIVE = {
    'adresse e-mail': r'[\w.+-]+@(?!example\.)[\w-]+\.(?:com|fr|net|org|io|gg)\b',
    'clé ou jeton': r'\b(?:gh[pousr]_\w{20,}|github_pat_\w{20,}|sk-[\w-]{20,}|AKIA[A-Z0-9]{16})',
    'cookie du jeu': r'POESESSID\W{1,4}[0-9a-f]{32}',
    'dossier Windows personnel': r'[A-Za-z]:\\{1,2}Users\\{1,2}(?!Public\b|\.\.\.)[\w.-]+',
}
A_PART = ('live/VERSION.txt', 'mise-a-jour/')


def git(*args):
    return subprocess.run(['git', '-c', 'core.quotePath=false', '-C', str(RACINE), *args], check=True,
                          capture_output=True, encoding='utf-8').stdout


def contenu():
    """Chemin dans le zip -> octets, comme le lanceur les attend."""
    noms = git('ls-files', '-z', '--cached', '--others', '--exclude-standard', 'live').split('\0')
    noms = sorted(n for n in noms if n and (RACINE / n).is_file())
    noms += ['outils/depot.txt', 'outils/lancer.ps1', 'LISEZ-MOI.txt']
    return {n: (RACINE / n).read_bytes() for n in noms}


def contenu_zip():
    with zipfile.ZipFile(ZIP) as z:
        return {n: z.read(n) for n in z.namelist() if not n.endswith('/')}


def numero(version):
    return tuple(int(n) for n in version.split()[0].split('.'))


def erreurs_code():
    err = [f'fichier manquant : live/{f}' for f in EXIGES if not (RACINE / 'live' / f).is_file()]
    page = RACINE / 'live/app/index.html'
    if page.is_file():
        for src in re.findall(r'<script[^>]*\bsrc="([^":]+)"', page.read_text(encoding='utf-8')):
            if not (page.parent / src).is_file():
                err.append(f'index.html charge un fichier absent : {src}')
    if not shutil.which('node'):
        return err + ['Node est introuvable : installe-le pour vérifier la syntaxe']
    for f in sorted((RACINE / 'live').rglob('*.js')):
        r = subprocess.run(['node', '--check', str(f)], capture_output=True, encoding='utf-8')
        if r.returncode:
            err.append(f'syntaxe : {f.relative_to(RACINE)}\n{r.stderr.strip()}')
    return err


def erreurs_publication():
    info = json.loads(INFO.read_text(encoding='utf-8'))
    publie = contenu_zip()
    err = []
    if hashlib.sha256(ZIP.read_bytes()).hexdigest() != info['sha256']:
        err.append('la somme de contrôle de version.json ne correspond pas au zip')
    if not info['version'] == VERSION.read_text(encoding='utf-8').strip() \
            == publie.get('live/VERSION.txt', b'').decode().strip():
        err.append('VERSION.txt, version.json et le zip ne donnent pas la même version')
    return err


def verifier():
    err = erreurs_code() + erreurs_publication()
    if not err and contenu() != contenu_zip():
        print('Info : des changements ne sont pas encore publiés.')
    return err


def erreurs_prive(ref):
    """Données privées dans les lignes ajoutées. Le texte trouvé n'est pas affiché."""
    err, fichier = [], ''
    for ligne in git('diff', '--unified=0', '--no-color', ref, 'HEAD').splitlines():
        if ligne.startswith('+++ '):
            fichier = ligne[6:]
        elif ligne.startswith('+'):
            err += [f'{quoi} dans {fichier}' for quoi, motif in PRIVE.items() if re.search(motif, ligne)]
    return sorted(set(err))


def comparer(ref):
    """Une publication ne contient que la version ; les autres ont une note de patch."""
    change = git('diff', '--name-only', ref, 'HEAD').splitlines()
    version = [f for f in change if f.startswith(A_PART)]
    err = erreurs_prive(ref)
    if not version:
        ajouts = git('diff', '--name-only', '--diff-filter=A', ref, 'HEAD', '--', 'patchs').splitlines()
        if any(re.fullmatch(r'patchs/\d+-.+\.md', f) for f in ajouts):
            return err
        return err + ["il manque la note de patch : patchs/<numéro de l'issue>-<sujet>.md (voir patchs/MODELE.md)"]
    if len(version) != len(change):
        err.append('la version change avec autre chose : publie dans une pull request à part')
    if contenu() != contenu_zip():
        err.append('le zip ne contient pas le code actuel : relance outils/publier.py')
    if numero(VERSION.read_text(encoding='utf-8')) <= numero(git('show', f'{ref}:live/VERSION.txt')):
        err.append('le numéro de version doit être plus grand que celui de main')
    return err


def publier(num):
    if numero(num) <= numero(json.loads(INFO.read_text(encoding='utf-8'))['version']):
        return [f'{num} doit être plus grand que la version déjà publiée']
    err = erreurs_code()
    if err:
        return err
    version = f'{num} du {datetime.date.today():%d/%m/%Y}'
    VERSION.write_bytes(version.encode())
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
        for nom, octets in contenu().items():
            z.writestr(nom, octets, zipfile.ZIP_DEFLATED)
    somme = hashlib.sha256(ZIP.read_bytes()).hexdigest()
    INFO.write_bytes(json.dumps({'version': version, 'sha256': somme}).encode())
    print(f'Version {version} prête.')
    return erreurs_publication()


def main(args):
    if args == ['--verifier']:
        err = verifier()
    elif len(args) == 2 and args[0] == '--comparer':
        err = comparer(args[1])
    elif len(args) == 1 and re.fullmatch(r'\d+(\.\d+)+', args[0]):
        err = publier(args[0])
    else:
        sys.exit(__doc__)
    for e in err:
        print('ERREUR :', e)
    if err:
        sys.exit(1)
    print('Tout est bon.')


if __name__ == '__main__':
    main(sys.argv[1:])
