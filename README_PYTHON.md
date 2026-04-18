# 🌱 Agri AI Terminal - Python Version

Terminal interaktif untuk petani Indonesia dengan Gemini AI.

## Fitur

- 💬 Chat tentang pertanian (hama, penyakit, tanam, dll)
- 📍 5 lokasi pertanian di Indonesia
- 💡 Saran perawatan harian berdasarkan data
- 🔍 Diagnosa masalah tanaman
- 🌦️ Analisis dampak cuaca
- 🌍 Analisis data tanah
- 💰 Analisis harga komoditas

## Cara Install

### 1. Install Python
Download di: https://www.python.org/downloads/
Pilih versi 3.8 atau lebih baru.

### 2. Install Dependencies
```bash
pip install google-generativeai python-dotenv
```

Atau install dari requirements.txt:
```bash
pip install -r requirements.txt
```

## Cara Pakai

### Opsi 1: Klik 2x START_AI_PYTHON.bat
1. Klik 2x file `START_AI_PYTHON.bat`
2. Ikuti instruksi untuk set API Key

### Opsi 2: Manual
1. Set API Key:
   - Windows: `set GEMINI_API_KEY=your_key`
   - Linux/Mac: `export GEMINI_API_KEY=your_key`

2. Jalankan:
   ```bash
   python agri_ai.py
   ```

## Dapatkan API Key Gemini

1. Buka: https://makersuite.google.com/app/apikey
2. Login dengan Google Account
3. Click "Create API Key"
4. Copy API Key

## Perintah yang Tersedia

| Perintah | Deskripsi |
|----------|-----------|
| `chat` | Chat langsung dengan AI |
| `advice` | Saran perawatan hari ini |
| `diagnose` | Diagnosa masalah tanaman |
| `weather` | Analisis dampak cuaca |
| `soil` | Analisis data tanah |
| `price` | Analisis harga komoditas |
| `loc [nama]` | Ganti lokasi (bali, malang, bandung, demak, jakarta) |
| `help` | Tampilkan menu |
| `exit` | Keluar |

## Lokasi yang Tersedia

- `bali` - Bali (Kintamani) - Kopi, Jeruk
- `malang` - Jawa Timur (Malang) - Apel, Sayur
- `bandung` - Jawa Barat (Bandung) - Teh, Kopi
- `demak` - Jawa Tengah (Demak) - Padi, Jagung
- `jakarta` - Jakarta - Urban farming

## Contoh Penggunaan

```
💬 Anda: Bagaimana cara menanam padi yang baik?

🌱 AGRI GEO-BOT:
Untuk menanam padi yang baik, berikut panduannya...

💬 Anda: loc bali

✅ Lokasi: Bali (Kintamani)
   Tanah: Andisol (Volcanic), pH 6.0-6.5
   Tanaman: Kopi Arabika, Jeruk, Sayur

💬 Anda: advice

💡 SARAN HARI INI:
Berdasarkan data cuaca dan tanah...
```

## Troubleshooting

### "Module not found error"
```bash
pip install google-generativeai python-dotenv
```

### "GEMINI_API_KEY not found"
1. Pastikan API Key sudah diset
2. Cek file .env sudah ada dan benar

### "Connection error"
1. Cek koneksi internet
2. Pastikan API Key valid

## Catatan

- Menggunakan Gemini 2.5 Flash-Lite (Free Tier)
- Limit: 1,000 requests per hari
- Bahasa: Indonesia
- Data tersimpan lokal di komputer
