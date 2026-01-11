@echo off
echo Starting Backend Server...
start "Meet Clone Backend" cmd /k "venv\Scripts\python -m uvicorn backend.main:app --reload"

echo Waiting for backend to start...
timeout /t 3 /nobreak >nul

echo Opening Frontend...
start frontend\index.html

echo Done!
