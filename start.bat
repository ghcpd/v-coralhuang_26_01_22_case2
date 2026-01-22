@echo off
setlocal enableextensions
set PROJECT_ROOT=%~dp0
cd /d "%PROJECT_ROOT%"

echo [AI Doc Demo] Ensuring dependencies are available...
if not exist node_modules (
  echo [AI Doc Demo] node_modules missing. Installing via npm install...
  call npm install
) else (
  echo [AI Doc Demo] node_modules present. Skipping install.
)

echo [AI Doc Demo] Starting React dev server on http://localhost:3000 ...
start "AI Doc Demo" http://localhost:3000
call npm run dev

echo [AI Doc Demo] Dev server stopped.
endlocal
