@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv || exit /b 1
)
.venv\Scripts\python.exe -c "import fastapi,uvicorn,psycopg,sqlalchemy,jwt,argon2,dotenv,email_validator" 2>nul
if errorlevel 1 (
  set PIP_NO_INDEX=0
  .venv\Scripts\python.exe -m pip install -r backend\requirements.txt || exit /b 1
)
pushd frontend
if not exist node_modules\vite (
  call npm.cmd ci --offline=false || exit /b 1
)
call npm.cmd run build || exit /b 1
popd
echo Open http://127.0.0.1:8000 after startup.
.venv\Scripts\python.exe backend\local.py

