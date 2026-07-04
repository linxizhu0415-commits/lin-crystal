@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "NODE_EXE=C:\Users\26218\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=node"

echo Starting Lin Crystal DIY local website...
echo.
echo After you see "Ready", open:
echo   http://localhost:3000
echo.
echo Admin:
echo   http://localhost:3000/admin/beads
echo.
start "" "http://localhost:3000"
"%NODE_EXE%" ".\node_modules\next\dist\bin\next" dev -p 3000

echo.
echo Server stopped. Press any key to close this window.
pause >nul
