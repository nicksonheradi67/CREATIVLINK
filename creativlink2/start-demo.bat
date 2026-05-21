@echo off
setlocal
cd /d "%~dp0server"
start "" /b "C:\Program Files\nodejs\node.exe" src\server.js
timeout /t 2 /nobreak >nul
start "" "http://localhost:3001/"
endlocal
