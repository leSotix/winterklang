@echo off
chcp 65001 >nul
title Winterklang
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js fehlt. Bitte von https://nodejs.org installieren. & pause & exit /b 1)
start "" http://localhost:8123
node tools\server.mjs
pause
