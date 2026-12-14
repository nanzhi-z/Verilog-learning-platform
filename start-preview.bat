@echo off
rem Learn Verilog - preview the built site (serves dist/) and open the browser.
rem Double-click to run; closing this window stops the server.
rem
rem Keep this file ASCII-only: on a GBK (cp936) system cmd.exe misparses UTF-8
rem Chinese text inside .bat files and can swallow the commands that follow.
cd /d "%~dp0"

rem --- locate npm ---
rem npm is not always on PATH (e.g. Node.js shipped inside an IDE), so probe the
rem usual install locations instead of failing with "npm is not recognized".
set "NPM="
for /f "delims=" %%P in ('where npm.cmd 2^>nul') do if not defined NPM set "NPM=%%P"
if not defined NPM if exist "%ProgramFiles%\nodejs\npm.cmd" set "NPM=%ProgramFiles%\nodejs\npm.cmd"
if not defined NPM if exist "%APPDATA%\npm\npm.cmd" set "NPM=%APPDATA%\npm\npm.cmd"
if not defined NPM if exist "%LOCALAPPDATA%\Volta\bin\npm.cmd" set "NPM=%LOCALAPPDATA%\Volta\bin\npm.cmd"
if not defined NPM for /d %%D in ("%USERPROFILE%\.trae-cn\binaries\node\versions\*") do if exist "%%D\npm.cmd" set "NPM=%%D\npm.cmd"
if not defined NPM goto nonpm

rem Node.js helpers spawned by npm look up node.exe on PATH, so expose the
rem directory npm itself lives in.
for %%I in ("%NPM%") do set "PATH=%%~dpI;%PATH%"

rem Build first when dist/ is missing.
if exist "%~dp0dist\index.html" goto serve

echo [Learn Verilog] dist/ not found, building first...
call "%NPM%" run build
if errorlevel 1 goto buildfail

:serve
rem Wait until the server really answers (HTTP 200) before opening the browser.
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0wait-and-open.ps1" -Url "http://localhost:4173/"

echo [Learn Verilog] preview server starting at http://localhost:4173/
echo.
call "%NPM%" run preview -- --strictPort
pause
exit /b 0

:buildfail
echo [Learn Verilog] build failed. Fix the errors above, then run this script again.
pause
exit /b 1

:nonpm
echo [Learn Verilog] npm not found.
echo.
echo Install Node.js LTS from https://nodejs.org, or add your Node.js folder
echo to PATH, then run this script again.
pause
exit /b 1
