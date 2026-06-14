@echo off
cd /d "%~dp0"
set PORT=8088
echo R-World Engine
echo URL: http://127.0.0.1:%PORT%/
start "" "http://127.0.0.1:%PORT%/"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 -m http.server %PORT% --bind 127.0.0.1
) else (
  python -m http.server %PORT% --bind 127.0.0.1
)
pause
