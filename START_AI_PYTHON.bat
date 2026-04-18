@echo off
chcp 65001 >nul
title AGRI AI TERMINAL - Python

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║          🤖 AGRI AI TERMINAL - Python Version                 ║
echo ║       Asisten Pertanian dengan Gemini AI (Python)           ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [!] Python tidak ditemukan!
    echo     Silakan install Python 3.8+ terlebih dahulu.
    echo     Download: https://www.python.org/downloads/
    pause
    exit /b
)

REM Check if GEMINI_API_KEY is set
if not defined GEMINI_API_KEY (
    if exist .env (
        findstr /C:"GEMINI_API_KEY" .env >nul
        if errorlevel 1 (
            echo [!] GEMINI_API_KEY belum diset!
            echo.
            echo Cara setting:
            echo 1. Buka: https://makersuite.google.com/app/apikey
            echo 2. Copy API Key
            echo 3. Buat file .env dengan isi: GEMINI_API_KEY=your_key
            echo.
            pause
            exit /b
        ) else (
            echo [✓] Menggunakan API Key dari file .env
        )
    ) else (
        echo [!] GEMINI_API_KEY belum diset!
        echo.
        echo Cara setting:
        echo 1. Buka: https://makersuite.google.com/app/apikey
        echo 2. Copy API Key
        echo 3. Ketik di terminal: set GEMINI_API_KEY=your_key
        echo.
        pause
        exit /b
    )
)

REM Install dependencies if needed
if not exist "venv\" (
    echo [!] Installing dependencies...
    echo.
    pip install google-generativeai python-dotenv
    echo.
)

REM Run the application
echo [✓] Starting Agri AI Terminal...
echo.
python agri_ai.py

pause
