#!/usr/bin/env python3
"""
AGRI AI TERMINAL - Python Version
=================================
Terminal interaktif untuk petani dengan Gemini AI

Requirements:
    pip install google-generativeai python-dotenv

Usage:
    python agri_ai.py
"""

import os
import sys
from typing import Optional, Dict, Any
from pathlib import Path
import google.generativeai as genai
from dotenv import load_dotenv
from PIL import Image
import requests
from datetime import datetime

# Load environment variables
load_dotenv('argi/.env')

# Configure GenAI
genai.configure(api_key=os.environ.get("GEMINI_API_KEY", ""))

# ============================================================================
# CONFIGURATION
# ============================================================================

class AgriConfig:
    """Konfigurasi untuk Agri AI Terminal"""

    # System Instruction untuk AI
    SYSTEM_INSTRUCTION = """You are AGRI GEO-BOT, an expert terminal assistant for Indonesian farmers, agronomists, and geologists.

Your expertise includes:
🌱 Crop Management (padi, jagung, kopi, kakao, kelapa sawit, cabai, bawang)
🌍 Soil Geology (pH, tekstur, nutrisi tanah)
⛏️ Bedrock & Subsurface Analysis
🌦️ Weather & Climate Impact
🐛 Pest & Disease Diagnosis
💰 Market Price Analysis

RESPONSE STYLE:
- Answer in BAHASA INDONESIA (santai & mudah dipahami)
- Use emoji untuk memperjelas ✅🌱💧☀️🐛
- Scientific but practical (fakta + actionable)
- Safe for farming (no dangerous advice)

Current Context Template:
---------------------------
LOCATION: {location}
WEATHER: {weather}
SOIL: pH {ph}, {texture}, Organic Matter: {om}
CROP: {crop}
NDVI: {ndvi}

Always provide practical, actionable advice for Indonesian farmers."""

    # Model Configuration
    MODEL_NAME = "gemma-3-9b-it"  # Default: Gemma 9B (free, lightweight)

    # Available Models (corrected names)
    MODELS = {
        'gemma-4b': 'models/gemma-3-4b-it',       # Lightweight, text only
        'gemma-12b': 'models/gemma-3-12b-it',     # Mid-range, text only
        'gemma-27b': 'models/gemma-3-27b-it',     # Large, vision capable
        'flash-lite': 'models/gemini-2.0-flash-lite',  # Fast, limit high
        'flash': 'models/gemini-2.5-flash',       # Best for vision
        'pro': 'models/gemini-2.5-pro'            # Best quality
    }

    # Default model
    MODEL_NAME = 'models/gemini-2.5-flash'  # Vision capable

    def __init__(self, model: str = 'flash'):
        self.api_key = os.environ.get("GEMINI_API_KEY")
        self.model_name = self.MODELS.get(model, self.MODEL_NAME)

        if not self.api_key:
            print("[ERROR] GEMINI_API_KEY tidak ditemukan di argi/.env!")
            print("\nCara setting API Key:")
            print("1. Buka: https://makersuite.google.com/app/apikey")
            print("2. Copy API Key")
            print("3. Edit file argi/.env dan ganti:")
            print("   GEMINI_API_KEY=\"your_api_key_here\"")
            sys.exit(1)

        # Initialize Model
        try:
            self.model = genai.GenerativeModel(self.model_name)
            print(f"[OK] Gemini API Connected! Model: {self.model_name}")
            print(f"      Request Limit: {self.get_model_limit()}")
        except Exception as e:
            print(f"[ERROR] Error connecting to Gemini API: {e}")
            sys.exit(1)

    def get_model_limit(self) -> str:
        """Get request limit for current model"""
        limits = {
            'models/gemma-3-4b-it': 'Tinggi',
            'models/gemma-3-12b-it': 'Tinggi',
            'models/gemma-3-27b-it': 'Sedang',
            'models/gemini-2.0-flash-lite': 'Tinggi',
            'models/gemini-2.5-flash': 'Sedang',
            'models/gemini-2.5-pro': 'Rendah'
        }
        return limits.get(self.model_name, 'N/A')

    def switch_model(self, model_name: str) -> bool:
        """Switch to a different model"""
        if model_name in self.MODELS:
            self.model_name = self.MODELS[model_name]
            self.model = genai.GenerativeModel(self.model_name)
            self.chat = None
            print(f"[OK] Model diubah ke {model_name} ({self.get_model_limit()})")
            return True
        else:
            print(f"[ERROR] Model '{model_name}' tidak tersedia.")
            print(f"        Pilihan: {', '.join(self.MODELS.keys())}")
            return False

    def show_models(self):
        """Display available models"""
        print("\n[MODEL YANG TERSEDIA]")
        print("-" * 50)
        limits = {
            'models/gemma-3-4b-it': 'Tinggi',
            'models/gemma-3-12b-it': 'Tinggi',
            'models/gemma-3-27b-it': 'Sedang',
            'models/gemini-2.0-flash-lite': 'Tinggi',
            'models/gemini-2.5-flash': 'Sedang',
            'models/gemini-2.5-pro': 'Rendah'
        }
        desc = {
            'gemma-4b': 'Open source, ringan',
            'gemma-12b': 'Open source, menengah',
            'gemma-27b': 'Open source, besar, VISION',
            'flash-lite': 'Cepat, limit tinggi',
            'flash': 'Seimbang, VISION support',
            'pro': 'Terbaik, VISION support'
        }
        for key, model in self.MODELS.items():
            current = " <- AKTIF" if model == self.model_name else ""
            print(f"   {key:12} {desc[key]:30} {limits[model]:12} {current}")

# ============================================================================
# REAL DATA API INTEGRATION
# ============================================================================

class AgriDataAPI:
    """Fetch real agricultural data from external APIs"""

    @staticmethod
    def fetch_weather(lat: float, lon: float) -> Dict[str, Any]:
        """Fetch weather data from Open-Meteo API"""
        try:
            url = f"https://api.open-meteo.com/v1/forecast"
            params = {
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum",
                "timezone": "auto",
                "forecast_days": 7
            }
            response = requests.get(url, params=params, timeout=10)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"[WARNING] Gagal mengambil data cuaca: {e}")
            return None

    @staticmethod
    def fetch_soil(lat: float, lon: float) -> Dict[str, Any]:
        """Fetch soil data from SoilGrids API (ISRIC)"""
        try:
            properties = ['phh2o', 'soc', 'clay', 'sand', 'silt', 'nitrogen', 'bdod', 'cec']
            depths = ['0-5cm', '5-15cm', '15-30cm']

            url = "https://rest.isric.org/soilgrids/v2.0/properties/query"
            params = {
                "lon": lon,
                "lat": lat,
                "property": properties,
                "depth": depths,
                "value": "mean"
            }
            response = requests.get(url, params=params, timeout=15)
            if response.status_code == 503:
                print("[WARNING] SoilGrids API rate limit exceeded. Menggunakan data default.")
                return None
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"[WARNING] Gagal mengambil data tanah: {e}")
            return None

    @staticmethod
    def fetch_elevation(lat: float, lon: float) -> Optional[float]:
        """Fetch elevation from OpenTopoData"""
        try:
            url = f"https://api.opentopodata.org/v1/aster30m?locations={lat},{lon}"
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            data = response.json()
            return data.get('results', [{}])[0].get('elevation')
        except Exception as e:
            print(f"[WARNING] Gagal mengambil data elevasi: {e}")
            return None

    @staticmethod
    def parse_soil_data(soil_data: Dict) -> Dict[str, Any]:
        """Parse SoilGrids response into usable format"""
        if not soil_data:
            return {'ph': 'N/A', 'texture': 'N/A', 'om': 'N/A', 'clay': 0, 'sand': 0, 'silt': 0}

        layers = soil_data.get('properties', {}).get('layers', [])

        def get_value(layer_name: str) -> Optional[float]:
            for layer in layers:
                if layer.get('name') == layer_name:
                    depths = layer.get('depths', [])
                    if depths and len(depths) > 0:
                        values = depths[0].get('values', {})
                        return values.get('mean')
            return None

        ph = get_value('phh2o')
        soc = get_value('soc')  # Soil organic carbon (g/kg)
        clay = get_value('clay') or 0
        sand = get_value('sand') or 0
        silt = get_value('silt') or 0

        # Calculate texture class
        total = clay + sand + silt
        if total > 0:
            clay_pct = (clay / total) * 100
            sand_pct = (sand / total) * 100
            silt_pct = (silt / total) * 100

            if clay_pct > 40:
                texture = "Clay (Liat)"
            elif silt_pct > 40:
                texture = "Silt (Debu)"
            elif sand_pct > 85:
                texture = "Sand (Pasir)"
            elif sand_pct > 70:
                texture = "Loamy Sand (Pasir Berdebu)"
            elif clay_pct >= 27 and clay_pct <= 40:
                texture = "Clay Loam (Liat Berdebu)"
            else:
                texture = "Loam (Lembung)"
        else:
            texture = "Unknown"

        # Organic matter from organic carbon (OM ≈ OC × 1.72)
        om_value = soc * 1.72 if soc else None
        if om_value:
            if om_value > 5:
                om = "Very High"
            elif om_value > 3:
                om = "High"
            elif om_value > 2:
                om = "Medium"
            else:
                om = "Low"
        else:
            om = "N/A"

        return {
            'ph': f"{ph:.1f}" if ph else 'N/A',
            'texture': texture,
            'om': om,
            'ph_value': ph,
            'om_value': om_value,
            'clay': round(clay, 1) if clay else 0,
            'sand': round(sand, 1) if sand else 0,
            'silt': round(silt, 1) if silt else 0
        }

    @staticmethod
    def parse_weather_data(weather_data: Dict) -> Dict[str, Any]:
        """Parse Open-Meteo weather response"""
        if not weather_data:
            return {'temp': 'N/A', 'humidity': 'N/A', 'precip': 'N/A', 'wind': 'N/A', 'desc': 'N/A'}

        current = weather_data.get('current', {})
        daily = weather_data.get('daily', {})

        temp = current.get('temperature_2m')
        humidity = current.get('relative_humidity_2m')
        precip = current.get('precipitation')
        wind = current.get('wind_speed_10m')
        code = current.get('weather_code', 0)

        # Weather code descriptions
        weather_descriptions = {
            0: "Cerah / Clear sky",
            1: "Cerah Berawan / Mainly clear",
            2: "Berawan / Partly cloudy",
            3: "Mendung / Overcast",
            45: "Kabut / Foggy",
            51: "Gerimis / Light drizzle",
            61: "Hujan Ringan / Slight rain",
            63: "Hujan Sedang / Moderate rain",
            65: "Hujan Lebat / Heavy rain",
            80: "Hujan Lokal / Slight rain showers",
            81: "Hujan Lokal Sedang / Moderate rain showers",
            82: "Hujan Lokal Lebat / Violent rain showers",
            95: "Badai Petir / Thunderstorm",
            96: "Badai Petir dengan Hujan Es / Thunderstorm with hail"
        }

        return {
            'temp': f"{temp:.1f}°C" if temp is not None else 'N/A',
            'humidity': f"{humidity}%" if humidity is not None else 'N/A',
            'precip': f"{precip}mm" if precip is not None else '0mm',
            'wind': f"{wind}km/h" if wind is not None else 'N/A',
            'desc': weather_descriptions.get(code, "Unknown"),
            'temp_value': temp,
            'humidity_value': humidity
        }

# ============================================================================
# MAIN APPLICATION
# ============================================================================

class AgriAITerminal:
    """Terminal interaktif untuk petani"""

    def __init__(self):
        self.config = AgriConfig()
        self.chat = None
        self.api = AgriDataAPI()
        self.context = {
            'location': 'Indonesia',
            'weather': 'N/A',
            'soil': {'ph': 'N/A', 'texture': 'N/A', 'om': 'N/A'},
            'crop': 'N/A',
            'ndvi': 'N/A'
        }

        # Location data (presets)
        self.locations = {
            'bali': {
                'name': 'Bali (Kintamani)',
                'lat': -8.1500,
                'lon': 115.3700,
                'soil': 'Andisol (Volcanic), pH 6.0-6.5',
                'crops': 'Kopi Arabika, Jeruk, Sayur'
            },
            'malang': {
                'name': 'Jawa Timur (Malang)',
                'lat': -8.1333,
                'lon': 112.5667,
                'soil': 'Andosol, pH 5.5-6.5',
                'crops': 'Apel, Sayur, Kopi'
            },
            'bandung': {
                'name': 'Jawa Barat (Bandung)',
                'lat': -7.0253,
                'lon': 107.5307,
                'soil': 'Andosol & Latosol, pH 5.5-6.5',
                'crops': 'Teh, Kopi, Sayur'
            },
            'demak': {
                'name': 'Jawa Tengah (Demak)',
                'lat': -6.8944,
                'lon': 110.6386,
                'soil': 'Alluvial, pH 6.0-7.5',
                'crops': 'Padi, Jagung, Kacang Hijau'
            },
            'jakarta': {
                'name': 'Jakarta',
                'lat': -6.2088,
                'lon': 106.8456,
                'soil': 'Urban soil, pH variatif',
                'crops': 'Urban farming'
            }
        }

        # Custom location data
        self.custom_location = None

    def build_system_instruction(self) -> str:
        """Build system instruction with current context"""
        # Build weather info
        if isinstance(self.context['weather'], dict):
            weather = f"{self.context['weather'].get('temp', 'N/A')}, {self.context['weather'].get('desc', 'N/A')}"
        else:
            weather = self.context['weather']

        # Build soil info
        soil = self.context['soil']
        if isinstance(soil, dict):
            ph = soil.get('ph', 'N/A')
            texture = soil.get('texture', 'N/A')
            om = soil.get('om', 'N/A')
        else:
            ph, texture, om = 'N/A', 'N/A', 'N/A'

        return self.config.SYSTEM_INSTRUCTION.format(
            location=self.context['location'],
            weather=weather,
            ph=ph,
            texture=texture,
            om=om,
            crop=self.context['crop'],
            ndvi=self.context['ndvi']
        )

    def initialize_chat(self):
        """Initialize chat session with Gemini"""
        try:
            self.chat = self.config.model.start_chat(
                history=[]
            )
            return True
        except Exception as e:
            print(f"[ERROR] Error initializing chat: {e}")
            return False

    def set_location(self, location_name: str):
        """Set location context from presets"""
        loc = self.locations.get(location_name.lower())
        if loc:
            self.context['location'] = loc['name']
            self.context['soil'] = {
                'ph': '6.0-6.5' if 'volcanic' in loc['soil'].lower() else '5.5-7.0',
                'texture': 'Volcanic' if 'volcanic' in loc['soil'].lower() else 'Alluvial',
                'om': 'Tinggi' if 'high' in loc['soil'].lower() or 'volcanic' in loc['soil'].lower() else 'Sedang'
            }
            self.custom_location = None
            print(f"✅ Lokasi: {loc['name']}")
            print(f"   Tanah: {loc['soil']}")
            print(f"   Tanaman: {loc['crops']}")
        else:
            print(f"⚠️ Lokasi '{location_name}' tidak ditemukan")
            print(f"   Gunakan 'coords <lat> <lon>' untuk lokasi custom")

    def set_custom_location(self, lat: float, lon: float, name: str = None):
        """Set custom location and fetch real data from APIs"""
        print(f"\n🌍 Mengambil data untuk koordinat: {lat:.4f}, {lon:.4f}")
        print("   Menghubungi API...")

        # Fetch real data
        weather_data = self.api.fetch_weather(lat, lon)
        soil_data = self.api.fetch_soil(lat, lon)
        elevation = self.api.fetch_elevation(lat, lon)

        # Parse data
        weather = self.api.parse_weather_data(weather_data)
        soil = self.api.parse_soil_data(soil_data)

        # Build location name
        if name:
            location_name = name
        else:
            location_name = f"Custom Location ({lat:.4f}, {lon:.4f})"
            if elevation:
                location_name += f" - {elevation:.0f}m elevasi"

        # Update context
        self.context['location'] = location_name
        self.context['weather'] = weather
        self.context['soil'] = soil

        self.custom_location = {
            'name': location_name,
            'lat': lat,
            'lon': lon,
            'elevation': elevation,
            'weather': weather,
            'soil': soil
        }

        # Display results
        print(f"\n✅ Lokasi: {location_name}")
        if elevation:
            print(f"   📍 Elevasi: {elevation:.0f} mdpl")

        print(f"\n🌦️ Cuaca Saat Ini:")
        print(f"   Suhu: {weather['temp']}")
        print(f"   Kelembapan: {weather['humidity']}")
        print(f"   Kondisi: {weather['desc']}")

        print(f"\n🌍 Data Tanah:")
        print(f"   pH: {soil['ph']}")
        print(f"   Tekstur: {soil['texture']}")
        print(f"   Bahan Organik: {soil['om']}")
        if soil.get('clay'):
            print(f"   Komposisi: Clay {soil['clay']}%, Sand {soil['sand']}%, Silt {soil['silt']}%")

        # Suggest crops based on soil data
        self._suggest_crops(soil, elevation)

    def _suggest_crops(self, soil: Dict, elevation: Optional[float]):
        """Suggest suitable crops based on soil and elevation data"""
        ph = soil.get('ph_value')
        om = soil.get('om_value')
        texture = soil.get('texture', '')

        suggestions = []

        # Elevation-based suggestions
        if elevation:
            if elevation > 800:
                suggestions.extend(['Kopi Arabika', 'Teh', 'Sayur Dataran Tinggi', 'Apel'])
            elif elevation > 200:
                suggestions.extend(['Kopi Robusta', 'Cengkih', 'Pala', 'Jagung'])
            else:
                suggestions.extend(['Padi', 'Jagung', 'Kedelai', 'Kacang Hijau', 'Kelapa Sawit'])

        # pH-based adjustments
        if ph:
            if ph < 5.0:
                suggestions.append('(Tanah masam - perlu pengapuran)')
            elif ph > 7.5:
                suggestions.append('(Tanah basa - cocok untuk palawija)')

        # Texture-based adjustments
        if 'liat' in texture.lower() or 'clay' in texture.lower():
            suggestions.append('(Tanah liat - cocok untuk padi)')

        if suggestions:
            print(f"\n🌱 Tanaman yang Disarankan:")
            for crop in suggestions[:5]:
                print(f"   • {crop}")

    def get_current_location_info(self) -> str:
        """Get formatted current location information for AI context"""
        if self.custom_location:
            info = f"LOKASI: {self.custom_location['name']}"
            info += f"\nCUACA: {self.custom_location['weather']['temp']}, {self.custom_location['weather']['desc']}"
            info += f"\nTANAH: pH {self.custom_location['soil']['ph']}, {self.custom_location['soil']['texture']}"
            return info
        else:
            return f"LOKASI: {self.context['location']}"

    def ask_ai(self, question: str) -> Optional[str]:
        """Ask AI a question"""
        try:
            print("\n[AGRI GEO-BOT] menganalisis...")
            print("-" * 50)

            # Combine system instruction with question
            full_prompt = f"{self.build_system_instruction()}\n\nUser: {question}"

            response = self.config.model.generate_content(full_prompt)

            return response.text
        except Exception as e:
            print(f"[ERROR] {e}")
            return None

    def analyze_image(self, image_path: str, question: str = None) -> Optional[str]:
        """Analyze an image with AI vision for crop disease detection"""
        img_path = Path(image_path)

        # Check if file exists
        if not img_path.exists():
            print(f"❌ File tidak ditemukan: {image_path}")
            return None

        # Check supported formats
        supported_formats = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'}
        if img_path.suffix.lower() not in supported_formats:
            print(f"❌ Format tidak didukung: {img_path.suffix}")
            print(f"   Format yang didukung: {', '.join(supported_formats)}")
            return None

        try:
            # Load image
            print(f"\n[INFO] Memuat gambar: {img_path.name}")
            img = Image.open(img_path)

            # Default question if none provided
            if not question:
                question = """Analisis gambar tanaman ini untuk:
1. Identifikasi jenis tanaman (jika bisa)
2. Deteksi penyakit atau masalah pada daun/buah/batang
3. Identifikasi gejala yang terlihat (bercak, kuning, layu, dll)
4. Tentukan penyebab kemungkinan (jamur, bakteri, virus, nutrisi, hama)
5. Berikan rekomendasi penanganan yang praktis

Jawab dalam BAHASA INDONESIA dengan emoji yang sesuai."""

            print("[INFO] AGRI GEO-BOT menganalisis gambar...")
            print("-" * 50)

            # Use vision model
            vision_model = genai.GenerativeModel('models/gemini-2.5-flash')

            response = vision_model.generate_content([
                "You are AGRI GEO-BOT, expert agricultural and geological assistant. Jawab dalam BAHASA INDONESIA.\n\n" + question,
                img
            ])

            return response.text

        except Exception as e:
            print(f"[ERROR] Error saat menganalisis gambar: {e}")
            return None

    def detect_pest(self, image_path: str) -> Optional[str]:
        """Detect and identify pests from image"""
        img_path = Path(image_path)

        if not img_path.exists():
            print(f"❌ File tidak ditemukan: {image_path}")
            return None

        try:
            img = Image.open(img_path)

            question = """Analisis gambar hama ini untuk:
1. Identifikasi jenis hama/serangga
2. Tentukan apakah ini HAMA BERBAHAYA atau serangga BERMANFAAT
3. Jika hama: jelaskan kerusakan yang ditimbulkan dan cara kontrol
4. Jika bermanfaat: jelaskan manfaatnya untuk pertanian
5. Berikan rekomendasi pengendalian yang aman dan ramah lingkungan

Jawab dalam BAHASA INDONESIA dengan emoji yang sesuai."""

            print("\n[INFO] AGRI GEO-BOT menganalisis hama...")
            print("-" * 50)

            vision_model = genai.GenerativeModel('models/gemini-2.5-flash')

            response = vision_model.generate_content([
                "You are AGRI GEO-BOT, expert agricultural pest management assistant. Jawab dalam BAHASA INDONESIA.\n\n" + question,
                img
            ])

            return response.text

        except Exception as e:
            print(f"[ERROR] {e}")
            return None

    def analyze_soil(self, image_path: str) -> Optional[str]:
        """Analyze soil profile or sample from image"""
        img_path = Path(image_path)

        if not img_path.exists():
            print(f"❌ File tidak ditemukan: {image_path}")
            return None

        try:
            img = Image.open(img_path)

            question = """Analisis gambar tanah ini untuk:
1. Identifikasi profil tanah (horizon tanah jika terlihat)
2. Estimasi tekstur tanah (liat, lempung, berpasir)
3. Estimasi warna dan indikasi kesuburan
4. Deteksi masalah (erosi, kompaksi, batuan, dll)
5. Rekomendasi ameliorasi dan pemupukan

Jawab dalam BAHASA INDONESIA dengan emoji yang sesuai."""

            print("\n[INFO] AGRI GEO-BOT menganalisis tanah...")
            print("-" * 50)

            vision_model = genai.GenerativeModel('models/gemini-2.5-flash')

            response = vision_model.generate_content([
                "You are AGRI GEO-BOT, expert soil science and geology assistant. Jawab dalam BAHASA INDONESIA.\n\n" + question,
                img
            ])

            return response.text

        except Exception as e:
            print(f"[ERROR] {e}")
            return None

    def show_menu(self):
        """Display main menu"""
        print("\n" + "=" * 60)
        print("🌱 AGRI AI TERMINAL - ASSISTEN PERTANIAN CERDAS")
        print("=" * 60)
        print("\n📍 LOKASI PRESET:")
        for key, loc in self.locations.items():
            print(f"   {key:8} - {loc['name']}")
        print("\n📍 LOKASI CUSTOM (DATA REAL):")
        print("   coords <lat> <lon> [nama]  - Set lokasi custom dengan data API")
        print("   myloc                      - Lihat detail lokasi saat ini")
        print("\n💬 PERINTAH:")
        print("   chat      - Chat dengan AI tentang pertanian")
        print("   advice    - Dapatkan saran perawatan hari ini")
        print("   diagnose  - Diagnosa masalah tanaman (text)")
        print("\n📸 AI VISION (Analisis Gambar):")
        print("   vision <file>      - Deteksi penyakit tanaman dari gambar")
        print("   pest <file>        - Identifikasi hama dari gambar")
        print("   soil-img <file>    - Analisis tanah dari gambar")
        print("\n📊 INFO & ANALISIS:")
        print("   weather   - Analisis dampak cuaca")
        print("   soil      - Analisis data tanah (text)")
        print("   price     - Analisis harga komoditas")
        print("\n⚙️ PENGATURAN:")
        print("   models    - Lihat daftar model AI")
        print("   model     - Ganti model AI")
        print("   loc       - Set lokasi preset")
        print("   help      - Tunjukkan menu ini")
        print("   exit      - Keluar")
        print("\n" + "-" * 60)
        print("\n💡 Contoh Koordinat Custom:")
        print("   coords -6.8944 110.6386 Demak")
        print("   coords -8.1500 115.3700")
        print("   coords 3.5 98.6 Medan")

    def show_welcome(self):
        """Show welcome message"""
        print("\n╔════════════════════════════════════════════════════════════╗")
        print("║            🌱 AGRI AI TERMINAL v1.0                      ║")
        print("║         Asisten Pertanian dengan Gemini AI                 ║")
        print("╚════════════════════════════════════════════════════════════╝")
        print("\nKetik 'help' untuk melihat perintah yang tersedia.")
        print("Ketik pertanyaan langsung untuk mulai chat!\n")

    def run(self):
        """Run the terminal application"""
        self.show_welcome()

        # Set default location
        self.set_location('bali')

        while True:
            try:
                # Get user input
                user_input = input("\n💬 Anda: ").strip()

                if not user_input:
                    continue

                # Handle commands
                if user_input.lower() in ['exit', 'quit', 'keluar', 'q']:
                    print("\n👋 Sampai jumpa! Semoga panen melimpah! 🌾")
                    break

                elif user_input.lower() in ['help', 'menu', 'bantu']:
                    self.show_menu()

                elif user_input.lower() == 'chat':
                    # Normal chat mode
                    response = self.ask_ai(user_input)
                    if response:
                        print(f"\n🌱 AGRI GEO-BOT:\n{response}\n")

                elif user_input.lower() == 'advice':
                    # Get daily advice
                    advice_q = f"Berdasarkan data cuaca dan tanah saat ini di {self.context['location']}, berikan rekomendasi perawatan tanaman untuk hari ini. Apa yang harus dilakukan petani hari ini?"
                    response = self.ask_ai(advice_q)
                    if response:
                        print(f"\n💡 SARAN HARI INI:\n{response}\n")

                elif user_input.lower() == 'diagnose':
                    print("\n🔍 DIAGNOSA MASALAH TANAMAN")
                    print("Contoh: 'Tanaman padi daun menguning layu'")
                    problem = input("Jelaskan masalah: ").strip()
                    if problem:
                        diagnose_q = f"Diagnosa masalah tanaman: {problem}. Lokasi: {self.context['location']}. Analisis kemungkinan penyebab dan solusi."
                        response = self.ask_ai(diagnose_q)
                        if response:
                            print(f"\n🔍 DIAGNOSA:\n{response}\n")

                elif user_input.lower() == 'weather':
                    weather_q = f"Analisis dampak cuaca saat ini di {self.context['location']} untuk pertanian. Apa yang perlu diwaspadai petani?"
                    response = self.ask_ai(weather_q)
                    if response:
                        print(f"\n🌦️ ANALISIS CUACA:\n{response}\n")

                elif user_input.lower() == 'soil':
                    soil_q = f"Berdasarkan data tanah di {self.context['location']} ({self.context['soil']}), berikan analisis kesuburan dan rekomendasi pemupukan."
                    response = self.ask_ai(soil_q)
                    if response:
                        print(f"\n🌍 ANALISIS TANAH:\n{response}\n")

                elif user_input.lower() == 'price':
                    price_q = "Analisis tren harga komoditas pertanian Indonesia saat ini (padi, jagung, kopi, kakao, kelapa sawit). Berikan prediksi dan saran timing jual beli."
                    response = self.ask_ai(price_q)
                    if response:
                        print(f"\n💰 ANALISIS HARGA:\n{response}\n")

                elif user_input.lower() == 'models':
                    self.show_models()

                elif user_input.lower().startswith('model '):
                    # Switch model
                    model_name = user_input[6:].strip()
                    self.switch_model(model_name)

                elif user_input.lower().startswith('loc '):
                    # Set location
                    loc_name = user_input[4:].strip()
                    self.set_location(loc_name)
                    # Reinitialize chat with new context
                    self.chat = None

                elif user_input.lower().startswith('coords '):
                    # Set custom coordinates
                    parts = user_input[7:].strip().split()
                    if len(parts) < 2:
                        print("⚠️ Format: coords <lat> <lon> [nama]")
                        print("   Contoh: coords -6.9 110.6 Demak")
                        print("   Contoh: coords -8.15 115.37")
                    else:
                        try:
                            lat = float(parts[0])
                            lon = float(parts[1])
                            name = ' '.join(parts[2:]) if len(parts) > 2 else None
                            self.set_custom_location(lat, lon, name)
                        except ValueError:
                            print("⚠️ Koordinat tidak valid. Gunakan format: lat lon")
                            print("   Latitude: -90 sampai 90")
                            print("   Longitude: -180 sampai 180")

                elif user_input.lower() == 'myloc':
                    # Show current location details
                    if self.custom_location:
                        print(f"\n📍 LOKASI SAAT INI:")
                        print(f"   Nama: {self.custom_location['name']}")
                        print(f"   Koordinat: {self.custom_location['lat']:.4f}, {self.custom_location['lon']:.4f}")
                        if self.custom_location['elevation']:
                            print(f"   Elevasi: {self.custom_location['elevation']:.0f} mdpl")
                        print(f"\n🌦️ Cuaca:")
                        print(f"   {self.custom_location['weather']['temp']}, {self.custom_location['weather']['desc']}")
                        print(f"   Kelembapan: {self.custom_location['weather']['humidity']}")
                        print(f"\n🌍 Tanah:")
                        print(f"   pH: {self.custom_location['soil']['ph']}")
                        print(f"   Tekstur: {self.custom_location['soil']['texture']}")
                        print(f"   Bahan Organik: {self.custom_location['soil']['om']}")
                    else:
                        print(f"\n📍 Lokasi saat ini: {self.context['location']}")
                        print(f"   Gunakan 'coords <lat> <lon>' untuk lokasi custom dengan data real")

                elif user_input.lower().startswith('vision '):
                    # Vision analysis for crop disease
                    parts = user_input[7:].strip().split(' ', 1)
                    img_file = parts[0]
                    custom_q = parts[1] if len(parts) > 1 else None
                    response = self.analyze_image(img_file, custom_q)
                    if response:
                        print(f"\n📸 HASIL ANALISIS GAMBAR:\n{response}\n")

                elif user_input.lower().startswith('pest '):
                    # Pest detection from image
                    parts = user_input[5:].strip().split(' ', 1)
                    img_file = parts[0]
                    response = self.detect_pest(img_file)
                    if response:
                        print(f"\n🐛 HASIL DETEKSI HAMA:\n{response}\n")

                elif user_input.lower().startswith('soil-img '):
                    # Soil analysis from image
                    img_file = user_input[9:].strip()
                    response = self.analyze_soil(img_file)
                    if response:
                        print(f"\n🌍 HASIL ANALISIS TANAH:\n{response}\n")

                else:
                    # Normal chat - ask the question directly
                    response = self.ask_ai(user_input)
                    if response:
                        print(f"\n🌱 AGRI GEO-BOT:\n{response}\n")

            except KeyboardInterrupt:
                print("\n\n👋 Sampai jumpa! Semoga panen melimpah! 🌾")
                break
            except Exception as e:
                print(f"\n❌ Error: {e}")
                print("Coba lagi atau ketik 'help' untuk bantuan.")


# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

def main():
    """Main entry point"""
    terminal = AgriAITerminal()
    terminal.run()


if __name__ == "__main__":
    main()
