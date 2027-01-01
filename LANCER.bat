@echo off
title Overlay PoE2
cd /d "%~dp0"
if not exist "outils\lancer.ps1" (
  echo Extrais tout le zip dans un dossier, puis relance ce fichier.
  pause
  exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -File "outils\lancer.ps1"
if errorlevel 1 pause
