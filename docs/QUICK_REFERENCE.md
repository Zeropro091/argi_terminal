# Agri Terminal - Quick Reference

## Python CLI Commands

```
=== LOCATION ===
loc bali              # Set preset location
coords -6.9 110.6     # Custom coordinates
myloc                # Show location details

=== AI CHAT ===
chat                 # Start AI chat
advice               # Get daily advice
diagnose             # Diagnose plant problems
weather              # Weather analysis
soil                 # Soil analysis
price                # Commodity price analysis

=== VISION ===
vision photo.jpg              # Plant disease
pest insect.jpg               # Pest identification
soil-img soil.jpg             # Soil analysis

=== SETTINGS ===
models               # List AI models
model flash          # Switch model
help                 # Show this menu
exit                 # Quit
```

## Web Application

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl + K` | Focus search box |
| `F5` | Refresh data |

### Location Quick Select

```
Presets:
├── Bali (Kintamani)    → Kopi Arabika, Jeruk
├── Bali (Tabanan)     → Padi, Kakao
├── Malang              → Apel, Sayur
├── Bandung             → Teh, Kopi
└── Demak               → Padi, Jagung
```

### Coordinate Examples

```
Jakarta:  -6.2088, 106.8456
Surabaya: -7.2575, 112.7521
Medan:    3.5950, 98.6722
Makassar: -5.1477, 119.4328
Denpasar: -8.6705, 115.2126
```

## Soil pH Quick Reference

```
pH 4.0 - 5.0  → Sangat Masam  → Kapur needed
pH 5.0 - 5.5  → Masam         → Kopi, Kakao
pH 5.5 - 6.5  → Netral        → Most crops
pH 6.5 - 7.5  → Netral        → Padi optimal
pH 7.5+       → Basa          → Specific crops only
```

## Elevation Crop Suitability

```
< 200m      → Lowland crops (Padi, Jagung, Kedelai)
200 - 800m  → Mid-elevation (Kopi Robusta, Cengkih)
> 800m      → Highland (Kopi Arabika, Teh, Sayur)
```

## NDVI Scale

```
0.7 - 1.0    → Optimal vegetation
0.5 - 0.7    → Healthy crops
0.3 - 0.5    → Moderate stress
0.1 - 0.3    → Sparse/Drought stress
< 0.1        → Barren/No vegetation
```

## AI Models Comparison

| Model | Speed | Quality | Vision | Limit |
|-------|-------|--------|--------|-------|
| gemma-4b | ⚡⚡⚡ | Good | ❌ | High |
| gemma-12b | ⚡⚡ | Better | ❌ | High |
| gemma-27b | ⚡ | Good | ✅ | Medium |
| flash-lite | ⚡⚡⚡ | Fast | ❌ | High |
| flash | ⚡⚡ | Better | ✅ | Medium |
| pro | ⚡ | Best | ✅ | Low |

## Common Questions (AI Chat)

### Weather & Planting
```
Q: "Kapan tanam padi?"
A: Best: Nov-Jan (musim hujan)

Q: "Hujan terus, kapan tanam?"
A: Tunggu drainase baik, 3-5 hari setelah hujan berhenti

Q: "Suhu 35°C, tanaman layu?"
A: Siram pagi/sore, mulsa untuk mengurangi penguapan
```

### Soil Issues
```
Q: "pH 4.5, tanah masam?"
A: Beri kapur 2-4 ton/ha, 2-3 minggu sebelum tanam

Q: "Tanah liat padat?"
A: Tambah bahan organik, hindari traktor saat basah

Q: "Tanah berpasir, kurang air?"
A: Tambah kompos, tanam penutup nutrisi, irigasi frekuensi tinggi
```

### Pests & Diseases
```
Q: "Daun bercak coklat?"
A: Blast disease → Cabut & bakar, semprot bakteriisida

Q: "Ada ulat pada batang?"
A: Stem borer → Tangkap manual, beri insektisida sistemik

Q: "Daun menguning keriting?"
A: Kekurangan nutrisi / Virus → Tes soil, koreksi pemupukan
```

## Commodity Price Tips

```
💰 WHEN TO SELL:
- Saat harga naik (▲ hijau)
- Menjelang panen (stok meningkat = harga turun)
- Sebelum libur besar (permintaan tinggi)

💰 WHEN TO BUY:
- Saat harga turun (▼ merah)
- Awal musim tanam (stok tinggi)
- Akhir musim panen (petani jual, harga turun)
```

## API Rate Limits

```
SoilGrids:     60 req/min   → Wait if 503 error
OpenTopoData:   100 req/day  → Use sparingly
Nominatim:      1 req/sec    → Already proxied
Gemini Flash:   30 req/15min → Lower if hit limit
```

## Emergency Commands

```
Ctrl+C (Python CLI)     → Exit application
F5 (Web App)             → Refresh all data
Clear browser cache      → Reset saved locations
```

## File Upload Limits

```
Image formats: JPG, PNG, WEBP, GIF, BMP
Max size: 5MB
Preferred: Clear, well-lit photos
```

## Color Codes (UI)

```
🟢 Green  → Real data / Success / Suitable
🟡 Amber  → Warning / Caution
🔴 Red    → Danger / Unsuitable / Error
🔵 Blue   → Information
⚪ White  → Neutral / No data
```
