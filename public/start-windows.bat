@echo off
rem Avaa Narration Studio - run locally (no build, no server deps)
cd /d "%~dp0"
echo.
echo   آوا — استودیوی نریشن
echo   اجرای محلی روی http://localhost:8787
echo.
start "" http://localhost:8787/index.html
python -m http.server 8787 2>nul || py -m http.server 8787 2>nul || node scripts\serve.js 8787
