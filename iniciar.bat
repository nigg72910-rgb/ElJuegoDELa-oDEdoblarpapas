@echo off
cd /d "%~dp0"
call npm install --omit=dev
if errorlevel 1 (pause & exit /b 1)
start "" http://localhost:3000
call npm start
pause
