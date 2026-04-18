@echo off
chcp 65001 >nul
title AGRI TERMINAL - Local

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║             🌱 AGRI TERMINAL - LOCAL EDITION              ║
echo ║            Sistem Informasi Pertanian Indonesia           ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo Starting server...
echo.

cd /d "%~dp0argi"

REM Check if node_modules exists
if not exist "node_modules\" (
    echo [!] Installing dependencies (first time only)...
    echo.
    call npm install
    echo.
)

echo [✓] Starting Agri Terminal...
echo.
echo ┌────────────────────────────────────────────────────────────┐
echo │  Server akan berjalan di: http://localhost:3000          │
echo │                                                          │
echo │  Tekan Ctrl+C untuk berhenti                             │
echo │  Tutup jendela ini untuk mematikan server                │
echo └────────────────────────────────────────────────────────────┘
echo.

call npm run dev

pause
