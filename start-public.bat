@echo off
chcp 65001 >nul
echo ========================================================
echo   CHIBI CLASH 6v6 - PUBLIC PLAYTEST LAUNCHER (VER 1.9)
echo ========================================================
echo [1/2] Dang khoi chay Node.js HTTP + WebSocket PvP Server (Port 4173)...
start "ChibiClash-Server" cmd /c "node server.mjs"
timeout /t 2 >nul

if exist "%~dp0cloudflared.exe" (
  echo [2/2] Dang mo duong link Public HTTPS + WebSocket...
  "%~dp0cloudflared.exe" tunnel --no-autoupdate --protocol http2 --url http://127.0.0.1:4173
) else (
  echo Dang tai Cloudflare Quick Tunnel (lan dau tien)...
  powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile '%~dp0cloudflared.exe' -UseBasicParsing"
  "%~dp0cloudflared.exe" tunnel --no-autoupdate --protocol http2 --url http://127.0.0.1:4173
)
pause
