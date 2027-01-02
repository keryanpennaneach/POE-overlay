# Joue une installation neuve, puis une mise a jour, avec le vrai lanceur (Windows, sans ouvrir l'overlay).
# La version 99.0 est fabriquee par publier.py et servie depuis ce PC, jamais publiee.
$ErrorActionPreference = 'Stop'
$depot = Split-Path -Parent $PSScriptRoot
$tmp = Join-Path ([IO.Path]::GetTempPath()) ("essai-maj-" + [guid]::NewGuid())
$joueur = Join-Path $tmp 'joueur'; $serveur = Join-Path $tmp 'serveur'
New-Item -ItemType Directory -Path $joueur, $serveur | Out-Null
foreach ($d in $joueur, $serveur) {
  foreach ($n in 'live','outils','mise-a-jour','LISEZ-MOI.txt') { Copy-Item -LiteralPath (Join-Path $depot $n) -Destination $d -Recurse }
}
Copy-Item -LiteralPath (Join-Path $depot 'installation') -Destination $joueur -Recurse
git -C $serveur init -q
# publier.py lit l'historique pour ecrire la page Nouveautes : il lui faut un commit.
git -C $serveur -c core.autocrlf=false add live outils mise-a-jour LISEZ-MOI.txt
git -C $serveur -c user.name=essai -c user.email=essai@example.com commit -q -m essai
if ($LASTEXITCODE) { throw 'git commit a echoue' }
python (Join-Path $serveur 'outils/publier.py') 99.0
if ($LASTEXITCODE) { throw 'publier.py a echoue' }
[IO.File]::WriteAllText((Join-Path $joueur 'outils/depot.txt'), 'http://127.0.0.1:8765')
# Une trace de la nouvelle version, absente de l'ancienne.
Remove-Item -LiteralPath (Join-Path $joueur 'live/app/note.js')
$web = Start-Process python -ArgumentList '-m','http.server','8765','--bind','127.0.0.1','--directory',$serveur -PassThru -WindowStyle Hidden
try {
  Start-Sleep -Seconds 2
  powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $joueur 'outils/lancer.ps1') -SansLancer
  if ($LASTEXITCODE) { throw 'lancer.ps1 a echoue' }
} finally { Stop-Process -Id $web.Id -Force }
$version = [IO.File]::ReadAllText((Join-Path $joueur 'live/VERSION.txt'))
if (-not $version.StartsWith('99.0 ')) { throw "mise a jour non installee, version : $version" }
foreach ($f in 'live/app/note.js','live.avant/core.js','pob/luajit.exe','Overlay Deadeye-win32-x64/Overlay Deadeye.exe') {
  if (-not (Test-Path -LiteralPath (Join-Path $joueur $f))) { throw "il manque $f" }
}
Write-Host "Installation et mise a jour reussies : $version"
