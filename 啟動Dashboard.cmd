@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
echo 正在啟動資輔長培訓 Dashboard...
start /b "" "C:\Program Files\nodejs\npm.cmd" run dev -- --port 5173
powershell -NoProfile -Command "$url = 'http://127.0.0.1:5173/signin-with-chatgpt?return_to=/'; for ($i = 0; $i -lt 45; $i++) { try { $response = Invoke-WebRequest -Uri 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 2; if ($response.StatusCode -ge 200) { break } } catch {} Start-Sleep -Seconds 1 }; Start-Process $url"
echo 瀏覽器已開啟。請保持此視窗開啟；關閉視窗會停止本機網站。
pause
