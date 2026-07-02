@echo off
title OS Simulator Startup
echo ====================================================
echo Starting OS Core Simulator Developer Environment
echo ====================================================

echo [1/2] Starting Express Backend on Port 5000...
start cmd /k "title OS-Simulator-Backend && cd backend && npm start"

echo [2/2] Starting React Frontend...
start cmd /k "title OS-Simulator-Frontend && cd frontend && npm run dev"

echo ====================================================
echo Startup scripts launched in separate windows!
echo - Backend: http://localhost:5000/health
echo - Frontend: http://localhost:5173
echo ====================================================
pause
