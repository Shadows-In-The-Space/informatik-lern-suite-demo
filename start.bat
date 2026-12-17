@echo off
setlocal EnableExtensions

rem Offline-Starter fuer die Informatik Lern-Suite (Windows, nur lokal auf 127.0.0.1:8760, no-cache)
set "PORT=8760"
set "URL=http://127.0.0.1:%PORT%/index.html"

pushd "%~dp0" || (
  echo [FEHLER] Konnte nicht in das Suite-Verzeichnis wechseln.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   Informatik Lern-Suite (13 Lern-Apps · 112 Quests · Offline)
echo ============================================================
echo   Startet lokalen Webserver (no-cache) NUR auf 127.0.0.1:%PORT%
echo   Ordner: "%CD%"
echo   Beenden mit Strg+C in diesem Fenster.
echo.

set "PY_CODE=import http.server, socketserver, sys; H=type('H',(http.server.SimpleHTTPRequestHandler,),{'end_headers':lambda s:(s.send_header('Cache-Control','no-store, no-cache, must-revalidate, max-age=0'),super(H,s).end_headers())}); socketserver.TCPServer.allow_reuse_address=True; httpd=socketserver.TCPServer(('127.0.0.1',int(sys.argv[1])),H); print(f'Serving HTTP (no-cache) on http://127.0.0.1:{sys.argv[1]}/',flush=True); httpd.serve_forever()"

where py >nul 2>nul
if %ERRORLEVEL% EQU 0 (
  start "" /b cmd /c "timeout /t 1 /nobreak >nul & start "" "%URL%""
  py -3 -c "%PY_CODE%" %PORT%
  goto :cleanup
)

where python >nul 2>nul
if %ERRORLEVEL% EQU 0 (
  start "" /b cmd /c "timeout /t 1 /nobreak >nul & start "" "%URL%""
  python -c "%PY_CODE%" %PORT%
  goto :cleanup
)

echo [FEHLER] Python 3 wurde auf diesem PC nicht gefunden.
echo Bitte installiere Python 3 oder starte einen lokalen HTTP-Server in "%CD%".
echo Hinweis: Direktes Doppelklicken auf index.html (file://) blockiert moderne ES-Module im Browser.
pause

:cleanup
popd
endlocal
