# 🌱 AGRI TERMINAL - Panduan Penggunaan Lokal

## Cara Memulai (Cara Mudah)

### Opsi 1: Klik 2x START.bat
1. Buka folder `argi_terminal`
2. Klik 2x file `START.bat`
3. Tunggu beberapa detik
4. Buka browser: http://localhost:3000

### Opsi 2: Manual
```bash
cd argi
npm install  # Hanya pertama kali
npm run dev
```

Lalu buka: http://localhost:3000

---

## Fitur Personalisasi

### 1. Profil Petani
Aplikasi akan mengingat:
- Nama petani
- Nama kebun
- Lokasi favorit
- Tanaman yang dibudidayakan

### 2. Simpan Lokasi
- Masukkan koordinat (lat, lon)
- Klik "SCAN"
- Klik "BOOKMARK" untuk simpan lokasi

### 3. Bahasa Indonesia
Banyak data sudah tersedia dalam Bahasa Indonesia:
- Nama daerah
- Jenis tanaman
- Rekomendasi tanah

---

## Data Yang Tersedia

| Data | Sumber | Update |
|------|--------|--------|
| Cuaca | Open-Meteo | Setiap jam |
| Tanah | SoilGrids | Real-time |
| Ketinggian | OpenTopoData | Real-time |
| Kelembapan Tanah | ERA5 | Setiap jam |
| NDVI | MODIS Estimate | Harian |
| Harga Komoditas | Market Estimate | Harian |

---

## Koordinat Wilayah Indonesia

### Bali
- Kintamani: `-8.1500, 115.3700`
- Tabanan: `-8.4500, 115.0500`

### Jawa Timur
- Malang: `-8.1333, 112.5667`

### Jawa Barat
- Bandung: `-7.0253, 107.5307`

### Jawa Tengah
- Demak: `-6.8944, 110.6386`

### Jakarta
- `-6.2088, 106.8456`

---

## Tips Penggunaan

1. **Simpan Lokasi Favorit**
   - Masukkan koordinat kebun Anda
   - Bookmark untuk akses cepat

2. **Cek Rutin**
   - Cuaca: untuk perencanaan tanam
   - Kelembapan tanah: untuk jadwal irigasi
   - NDVI: untuk kesehatan tanaman
   - Harga: untuk timing panen

3. **Interpretasi NDVI**
   - `> 0.6`: Tanaman sehat, optimal
   - `0.4 - 0.6`: Cukup sehat
   - `0.2 - 0.4`: Butuh perhatian
   - `< 0.2`: Stres atau kosong

---

## Troubleshooting

### Port 3000 sudah dipakai?
```bash
# Cari proses
netstat -ano | findstr :3000

# Matikan proses (ganti PID)
taskkill //F //PID 8000
```

### Data tidak muncul?
- Cek koneksi internet
- Tunggu beberapa detik (API loading)
- Refresh browser (F5)

---

## Catatan

- Aplikasi berjalan **lokal** di komputer Anda
- Data disimpan di browser (localStorage)
- Tidak perlu internet untuk melihat data tersimpan
- Perlu internet untuk update data cuaca/tanah

---

## Dukungan

Untuk pertanyaan atau masalah, hubungi developer.

**Version:** 1.0.0
**Last Updated:** Maret 2026
