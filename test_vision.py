#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quick test for AGRI AI Vision - using stable GenerativeAI library
"""
import os
import sys
from pathlib import Path

# Fix Windows encoding
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# Load .env from argi subdirectory
from dotenv import load_dotenv
load_dotenv('argi/.env')

import google.generativeai as genai
from PIL import Image

API_KEY = os.environ.get("GEMINI_API_KEY")
if not API_KEY:
    print("[ERROR] GEMINI_API_KEY not found in argi/.env")
    print("\nHow to set up:")
    print("1. Get free API key: https://makersuite.google.com/app/apikey")
    print("2. Edit argi/.env and add:")
    print("   GEMINI_API_KEY=\"your_actual_key_here\"")
    sys.exit(1)

# Image path
img_path = Path("C:/Users/Putu Ari/Desktop/argi_terminal/data/closeup-unhealthy-corn-ear-displaying-600nw-2671082459.webp")

if not img_path.exists():
    print(f"[ERROR] Image not found: {img_path}")
    sys.exit(1)

print("=" * 60)
print("[AGRI AI VISION] CROP DISEASE DETECTION")
print("=" * 60)
print(f"\n[INFO] Loading image: {img_path.name}")

try:
    # Configure the API
    genai.configure(api_key=API_KEY)

    # Load image
    img = Image.open(img_path)
    print(f"   Size: {img.size[0]}x{img.size[1]} pixels")
    print(f"   Format: {img.format or 'WEBP'}")

    question = """Analisis gambar tanaman jagung ini untuk:
1. Identifikasi masalah/penyakit yang terlihat pada tongkol jagung
2. Jelaskan gejala yang terlihat (bercak, warna, busuk, dll)
3. Tentukan penyebab kemungkinan (jamur, bakteri, virus, nutrisi, hama)
4. Berikan rekomendasi penanganan yang praktis untuk petani Indonesia

Jawab dalam BAHASA INDONESIA dengan emoji yang sesuai."""

    print("\n[INFO] Analyzing with Gemini 2.5 Flash Vision...")
    print("-" * 60)

    # Use gemini-2.5-flash which supports vision
    model = genai.GenerativeModel('models/gemini-2.5-flash')

    response = model.generate_content([
        question,
        img
    ])

    print("\n[RESULT] ANALISIS PENYAKIT TANAMAN:")
    print("=" * 60)
    print(response.text)
    print("=" * 60)

except Exception as e:
    print(f"\n[ERROR] {e}")
    import traceback
    traceback.print_exc()
