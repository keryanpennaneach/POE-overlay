# Installe l'overlay au premier lancement, cherche une mise à jour, puis le lance.
# En cas de problème (pas d'Internet...), la version déjà installée est lancée.
param([switch]$SansLancer)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$racine  = Split-Path -Parent $PSScriptRoot
$dossier = Join-Path $racine 'Overlay Deadeye-win32-x64'
$exe     = Join-Path $dossier 'Overlay Deadeye.exe'
$live    = Join-Path $racine 'live'
$avant   = Join-Path $racine 'live.avant'
$neuf    = Join-Path $racine '.maj-neuf'
$win     = $env:OS -eq 'Windows_NT'

function Dis($t) { Write-Host $t }
function Efface($p) { if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Recurse -Force } }
function Complet($d) { foreach ($f in 'core.js','preload.js','VERSION.txt','app/index.html','app/renderer.js') { if (-not (Test-Path -LiteralPath (Join-Path $d $f))) { return $false } }; return $true }
function Version { try { return [IO.File]::ReadAllText((Join-Path $live 'VERSION.txt')).Trim() } catch { return 'inconnue' } }

function Installe {
  if (Test-Path -LiteralPath $exe) { return }
  Dis 'Première installation : préparation des fichiers, environ une minute...'
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $tmp = Join-Path $racine '.installation'; Efface $tmp
  foreach ($z in 'programme-1.zip','programme-2.zip') {
    $src = Join-Path (Join-Path $racine 'installation') $z
    if (-not (Test-Path -LiteralPath $src)) { throw "Il manque installation\$z. Télécharge à nouveau l'overlay." }
    [IO.Compression.ZipFile]::ExtractToDirectory($src, (Join-Path $tmp $z))
  }
  # Tout est extrait : on met en place. Le programme principal passe en dernier.
  $pob = Join-Path $racine 'pob'; Efface $pob; Efface $dossier
  Move-Item -LiteralPath (Join-Path $tmp 'programme-2.zip/pob') -Destination $pob
  Move-Item -LiteralPath (Join-Path $tmp 'programme-2.zip/Overlay Deadeye-win32-x64') -Destination $dossier
  Move-Item -LiteralPath (Join-Path $tmp 'programme-1.zip/Overlay Deadeye-win32-x64/Overlay Deadeye.exe') -Destination $exe
  Efface $tmp
  Dis 'Installation terminée.'
}

function MetAJour {
  if ($win -and (Get-Process -Name 'Overlay Deadeye' -ErrorAction SilentlyContinue)) { Dis "L'overlay est déjà ouvert : pas de mise à jour."; return }
  Dis 'Recherche de mise à jour...'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $url = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'depot.txt')).Trim()
  Efface $neuf; New-Item -ItemType Directory -Path $neuf | Out-Null
  $info = Join-Path $neuf 'version.json'; $zip = Join-Path $neuf 'maj.zip'
  try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 10 -Uri "$url/mise-a-jour/version.json" -OutFile $info }
  catch { Dis 'Mise à jour impossible pour le moment (Internet ?).'; return }
  $v = [IO.File]::ReadAllText($info) | ConvertFrom-Json
  if ($v.version -eq (Version)) { Dis 'Tu as déjà la dernière version.'; return }

  # Nouvelle version téléchargée à part, puis vérifiée, avant de toucher à l'ancienne.
  Dis "Nouvelle version : $($v.version)"
  Invoke-WebRequest -UseBasicParsing -TimeoutSec 60 -Uri "$url/mise-a-jour/mise-a-jour.zip" -OutFile $zip
  if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $v.sha256) { throw 'téléchargement incomplet' }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [IO.Compression.ZipFile]::ExtractToDirectory($zip, (Join-Path $neuf 'contenu'))
  $recu = Join-Path $neuf 'contenu/live'
  if (-not (Complet $recu)) { throw 'version incomplète' }

  Efface $avant
  Move-Item -LiteralPath $live -Destination $avant
  try { Move-Item -LiteralPath $recu -Destination $live }
  catch { Efface $live; Move-Item -LiteralPath $avant -Destination $live; throw }
  Copy-Item -LiteralPath (Join-Path $neuf 'contenu/outils/lancer.ps1') -Destination $PSCommandPath -Force
  Copy-Item -LiteralPath (Join-Path $neuf 'contenu/LISEZ-MOI.txt') -Destination $racine -Force
  Dis 'Mise à jour installée.'
}

try {
  # Une mise à jour coupée en plein échange : on remet l'ancienne version.
  if (-not (Complet $live) -and (Complet $avant)) { Efface $live; Move-Item -LiteralPath $avant -Destination $live }
  Installe
} catch {
  Dis "Installation impossible : $($_.Exception.Message)"
  exit 1
}
try { MetAJour } catch { Dis "Mise à jour non installée, tu gardes ta version : $($_.Exception.Message)" }
try { Efface $neuf } catch { }

Dis ''
Dis "Overlay PoE2, version $(Version)"
if ($SansLancer) { exit 0 }
Start-Process -FilePath $exe -WorkingDirectory $racine
Start-Sleep -Seconds 3
