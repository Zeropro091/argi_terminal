# Panduan Pengguna / User Guide

Panduan lengkap penggunaan Agri Terminal untuk petani Indonesia.

Complete user guide for Agri Terminal for Indonesian farmers.

---

## Panduan Pengguna / User Guide

### Table of Contents / Daftar Isi

- [Memulai Aplikasi Web / Starting the Web App](#memulai-aplikasi-web)
- [Memulai Python CLI / Starting Python CLI](#memulai-python-cli)
- [Memilih Lokasi / Selecting Location](#memilih-lokasi)
- [Membaca Data Cuaca / Reading Weather Data](#membaca-data-cuaca)
- [Membaca Data Tanah / Reading Soil Data](#membaca-data-tanah)
- [Menggunakan AI Chat / Using AI Chat](#menggunakan-ai-chat)
- [Analisis Gambar / Image Analysis](#analisis-gambar)
- [Memahami Harga Komoditas / Understanding Commodity Prices](#memahami-harga-komoditas)

---

## Memulai Aplikasi Web / Starting the Web App

### Langkah-langkah / Steps:

1. **Buka browser / Open browser**

   Kunjungi / Visit: `http://localhost:3000`

2. **Masukkan API Key Gemini / Enter Gemini API Key**

   - Klik menu Settings / Gear icon
   - Masukkan API key dari https://makersuite.google.com/app/apikey
   - Klik "Simpan"

3. **Dashboard siap digunakan / Dashboard is ready**

---

## Memulai Python CLI / Starting Python CLI

### Langkah-langkah / Steps:

1. **Install dependensi / Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Set API Key / Configure API Key:**

   Edit file `.env.py`:
   ```bash
   GEMINI_API_KEY=your_api_key_here
   ```

3. **Jalankan aplikasi / Run application:**
   ```bash
   python agri_ai.py
   ```

4. **Menu akan muncul / Menu will appear:**
   ```
   🌱 AGRI AI TERMINAL v1.0
   ==========================

   Ketik 'help' untuk melihat perintah
   ```

---

## Memilih Lokasi / Selecting Location

### Aplikasi Web / Web Application

Ada 4 cara / There are 4 ways:

#### 1. Pilihan Preset / Preset Selection

- Klik dropdown di pojok kiri atas
- Pilih lokasi: Bali Kintamani, Tabanan, Malang, Bandung, atau Demak

#### 2. Pencarian Lokasi / Location Search

- Ketik nama lokasi di kotak pencarian
- Contoh: "Jakarta", "Medan", "Makassar"
- Pilih hasil pencarian

#### 3. Koordinat Manual / Manual Coordinates

- Masukkan latitude dan longitude
- Contoh: `-6.8944, 110.6386`
- Klik "SCAN"

#### 4. GPS / Gunakan Lokasi Saat Ini

- Klik tombol "GPS"
- Izinkan akses lokasi browser

### Python CLI

#### Preset Locations:
```
loc bali      # Bali Kintamani
loc malang    # Malang
loc bandung   # Bandung
loc demak     # Demak
```

#### Custom Locations:
```
coords -6.8944 110.6386 Demak
coords -8.15 115.37
```

#### Lihat Detail Lokasi / View Location Details:
```
myloc
```

---

## Membaca Data Cuaca / Reading Weather Data

### Panel Cuaca / Weather Panel

![Weather Panel]

#### Data yang Ditampilkan / Displayed Data:

| Data | Deskripsi / Description |
|------|------------------------|
| **TEMP** | Suhu saat ini dalam °C / Current temperature |
| **RAIN PROB** | Probabilitas hujan dalam % / Rain probability |
| **HUMIDITY** | Kelembapan relatif dalam % / Relative humidity |
| **WIND** | Kecepatan angin dalam km/h / Wind speed |
| **ELEVATION** | Ketinggian dari permukaan laut dalam meter / Elevation |

#### Graf Suhu 24 Jam / 24-Hour Temperature Graph

- Garis hijau menunjukkan tren suhu / Green line shows temperature trend
- Hover untuk melihat detail tiap jam / Hover for hourly details

---

## Membaca Data Tanah / Reading Soil Data

### Panel Tanah / Soil Panel

#### Data Utama / Main Data:

| Data | Arti / Meaning |
|------|---------------|
| **CLASS** | Jenis tanah / Soil type (Andosol, Latosol, dll) |
| **TEXTURE** | Komposisi tanah / Soil composition (clay%, sand%, silt%) |
| **PH LEVEL** | Tingkat keasaman tanah / Soil acidity |
| **ORGANIC** | Kandungan bahan organik / Organic matter content |

#### Interpretasi pH Tanah / Soil pH Interpretation:

| pH Range | Kategori / Category | Rekomendasi / Recommendation |
|----------|------------------|------------------------------|
| < 5.0 | Sangat Masam / Very Acid | Perlu kapur / Needs liming |
| 5.0 - 5.5 | Masam / Acid | Cocok untuk kopi, kakao |
| 5.5 - 6.5 | Agak Masam Netral / Slightly Acid Neutral | Kebanyakan tanaman |
| 6.5 - 7.5 | Netral / Neutral | Optimal untuk padi |
| > 7.5 | Basa / Alkal | Beberapa tanaman toleran |

#### Interpretasi Tekstur Tanah / Soil Texture:

| Tekstur | Karakteristik / Characteristics |
|---------|-------------------------------|
| **Liat (Clay)** | Menahan air, cocok untuk padi / Water-retaining, good for rice |
| **Berpasir (Sand)** | Cepat drainase, cocok sayur akar / Fast drainage, root crops |
| **Lembung (Loam)** | Seimbang, cocok kebanyakan tanaman / Balanced, most crops |

---

## Menggunakan AI Chat / Using AI Chat

### Pertanyaan yang Bisa Diajukan / Questions You Can Ask:

#### Cuaca dan Iklim / Weather and Climate:
- "Apakah hujan hari ini cukup untuk tanaman padi?"
- "Bagaimana pengaruh cuaca panas untuk hasil panen?"
- "Kapan waktu terbaik untuk tanam jagung?"

#### Tanah dan Pemupukan / Soil and Fertilizer:
- "Tanah saya pH rendah, bagaimana menaikkannya?"
- "Pupuk apa yang cocok untuk tanah sawah?"
- "Bagaimana jika tanah terlalu basah?"

#### Hama dan Penyakit / Pests and Diseases:
- "Bagaimana mengatasi hama wereng?"
- "Daun tanaman saya menguning, penyebabnya apa?"
- "Cara alami mengusir ulat grayak?"

#### Harga Komoditas / Commodity Prices:
- "Kenapa harga kopi naik turun?"
- "Kapan waktu terbaik menjual hasil panen?"
- "Prediksi harga bulan depan?"

---

## Analisis Gambar / Image Analysis

### Deteksi Penyakit Tanaman / Plant Disease Detection

#### Cara Menggunakan / How to Use:

1. Klik panel "AI VISION" atau tab "Vision"
2. Upload gambar tanaman (format: JPG, PNG)
3. AI akan menganalisis:
   - Jenis tanaman
   - Gejala yang terlihat
   - Kemungkinan penyakit
   - Rekomendasi penanganan

#### Contoh Hasil Analisis / Example Analysis Result:

```
🔍 DIAGNOSA PENYAKIT TANAMAN

## 1. IDENTIFIKASI TANAMAN
- Tanaman: Padi (Oryza sativa)
- Fase: Vegetatif

## 2. GEJALA YANG TERLIHAT
- Bercak coklat elips pada daun
- Daun menguning dan mengering
- Penyebaran mulai dari titik tunggal

## 3. DIAGNOSIS
- Penyakit: BLAST (Bacterial Leaf Blight)
- Patogen: Xanthomonas oryzae pv. oryzae
- Tingkat keyakinan: SANGAT YAKIN

## 4. REKOMENDASI PENANGANAN
### Tindakan Darurat:
1. Cabut dan bakar tanaman terinfeksi
2. Semprot bakteriisida: Streptomisin atau Oksitetrasiklin
3. Kurangi pemupukan nitrogen

### Tindakan Pencegahan:
- Gunakan varietas tahan
- Hindari irigasi berlebih
- Sanitasi alat pertanian
```

### Identifikasi Hama / Pest Identification

Upload gambar hama untuk:
- Identifikasi jenis hama
- Menentukan apakah hama berbahaya
- Rekomendasi pengendalian

### Analisis Tanah / Soil Analysis

Upload gambar profil tanah untuk:
- Estimasi tekstur tanah
- Indikasi kesuburan
- Rekomendasi ameliorasi

---

## Memahami Harga Komoditas / Understanding Commodity Prices

### Panel Komoditas / Commodities Panel

#### Komoditas yang Ditampilkan / Displayed Commodities:

| Komoditas | Satuan / Unit |
|-----------|--------------|
| **Rice (Padi)** | Rp/kg |
| **Coffee (Kopi)** | Rp/kg |
| **Cocoa (Kakao)** | Rp/kg |
| **Palm Oil (CPO)** | Rp/kg |

#### Indikator Harga / Price Indicators:

- **▲ (Hijau)**: Harga naik / Price increased
- **▼ (Merah)**: Harga turun / Price decreased
- **Persentase**: Persentase perubahan / Percentage change

#### Timeframe / Periode Waktu:

- **30D**: 30 hari terakhir / Last 30 days
- **90D**: 90 hari terakhir / Last 90 days
- **1Y**: 1 tahun terakhir / Last 1 year

#### Tips Berdasarkan Harga / Price-Based Tips:

- Saat harga tinggi: Pertimbangkan menjual hasil panen
- Saat harga rendah: Waktu yang baik untuk beli benih/pupuk
- Pantau tren untuk memprediksi harga masa depan

---

## Tips Penggunaan / Usage Tips

### Untuk Petani / For Farmers:

1. **Cek Data Sebelum Tanam / Check Data Before Planting**
   - Lihat data cuaca 7 hari ke depan
   - Cek pH tanah dan rekomendasi tanaman
   - Pertimbangkan risiko hama berdasarkan cuaca

2. **Gunakan AI Chat untuk Konsultasi / Use AI Chat for Consultation**
   - Jelaskan masalah secara detail
   - Sertakan foto jika ada gejala visual
   - Tanyakan rekomendasi pemupukan spesifik

3. **Simpan Lokasi Lahan Anda / Save Your Plot Locations**
   - Gunakan fitur "BOOKMARK"
   - Beri nama yang mudah diingat (contoh: "Lahan Pak Budi")
   - Lokasi tersimpan di browser, tidak hilang saat refresh

4. **Monitoring Rutin / Regular Monitoring**
   - Cek cuaca sebelum aktivitas pertanian
   - Pantau indeks vegetasi (NDVI) untuk kesehatan tanaman
   - Ambil foto periodik untuk tracking perkembangan

### Untuk Penyuluh Pertanian / For Agricultural Extension Workers:

1. **Gunakan untuk Edukasi Petani / Use for Farmer Education**
   - Tunjukkan data cuaca real-time untuk edukasi iklim
   - Demonstrasikan analisis AI vision untuk deteksi penyakit

2. **Rekomendasikan Berdasarkan Data / Make Data-Driven Recommendations**
   - Gunakan data tanah untuk rekomendasi varietas
   - Gunakan data cuaca untuk jadwal tanam

---

## Troubleshooting / Pemecahan Masalah

### Masalah Umum / Common Issues

#### 1. Data Tidak Muncul / Data Not Appearing

**Solusi / Solution:**
- Cek koneksi internet
- Pastikan koordinat benar (latitude: -90 sampai 90, longitude: -180 sampai 180)
- Tunggu beberapa detik, API mungkin lambat

#### 2. AI Tidak Merespon / AI Not Responding

**Solusi / Solution:**
- Pastikan API key valid
- Cek limit harian model AI yang digunakan
- Coba ganti ke model lain (misal: flash-lite)

#### 3. Gambar Tidak Bisa Diupload / Image Cannot Be Uploaded

**Solusi / Solution:**
- Pastikan format gambar: JPG, PNG, WEBP
- Ukuran maksimal: 5MB
- Pastikan file tidak korup

#### 4. Error "SoilGrids Offline" / SoilGrids Offline Error

**Solusi / Solution:**
- Ini biasanya karena rate limit terlampaui (60 req/menit)
- Tunggu beberapa menit atau gunakan lokasi lain
- Data yang sudah di-fetch tetap tersedia di cache

---

## Kontak & Dukungan / Contact & Support

### Laporkan Masalah / Bug Reports:

Jika menemukan masalah / If you find issues:
1. Cek console browser (F12) untuk error message
2. Catat langkah-langkah yang menyebabkan error
3. Laporkan dengan detail koordinat dan pesan error

### Saran Fitur / Feature Requests:

Ide untuk pengembangan:
- Integrasi dengan API harga pasar yang lebih banyak
- Data penyakit tanaman spesifik lokasi
- Notifikasi peringatan cuaca ekstrem
- Data historical jangka panjang

---

## Glossarium / Glossary

| Istilah / Term | Arti / Meaning |
|---------------|---------------|
| **NDVI** | Normalized Difference Vegetation Index - Indeks kesehatan vegetasi |
| **SoilGrids** | API data tanah global dari ISRIC |
| **Open-Meteo** | API prakiraan cuaca global |
| **ERA5** | Reanalisis data iklim global |
| **ASTER DEM** | Model elevasi digital dari satelit |
| **Gemini AI** | Model AI dari Google |

---

## Changelog / Riwayat Perubahan

### Versi 2.0
- ✅ Dukungan lokasi custom worldwide
- ✅ Data tanah real-time dari SoilGrids
- ✅ Pencarian lokasi dengan geocoding
- ✅ Integrasi GPS untuk lokasi saat ini
- ✅ Rekomendasi tanaman dinamis berdasarkan data tanah

### Versi 1.0
- 5 lokasi preset Indonesia
- Data cuaca real-time
- Analisis gambar AI
- Chat AI dalam Bahasa Indonesia

---

Terima kasih telah menggunakan Agri Terminal!

Thank you for using Agri Terminal!
