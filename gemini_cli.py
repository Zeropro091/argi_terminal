import os
import sys
from PIL import Image
from google import genai

# ============================================================================
# GEMINI AI CLI - Chat & Vision Mode
# ============================================================================

# 1. Inisialisasi Client
# Pastikan Anda sudah mengatur API Key di terminal Anda, contoh:
# Windows: set GEMINI_API_KEY=api_key_anda
# Mac/Linux: export GEMINI_API_KEY="api_key_anda"
try:
    client = genai.Client()
except Exception as e:
    print("❌ Error: Pastikan environment variable GEMINI_API_KEY sudah disetel.")
    print("Atau masukkan API key langsung di kode: genai.Client(api_key='KEY_ANDA')")
    sys.exit(1)

# Daftar model yang tersedia
MODELS = {
    "1": ("gemini-2.5-flash", "Flash - Cepat, VISION support"),
    "2": ("gemini-2.5-pro", "Pro - Terbaik, VISION support"),
    "3": ("gemma-3-27b-it", "Gemma 27B - Besar, VISION support"),
    "4": ("gemma-3-12b-it", "Gemma 12B - Menengah"),
    "5": ("gemma-3-4b-it", "Gemma 4B - Ringan, cepat"),
}

def pilih_model():
    print("\n--- Pilih Model AI ---")
    for key, (name, desc) in MODELS.items():
        print(f"{key}. {name} - {desc}")

    pilihan = input("Masukkan angka pilihan Anda (default 1): ").strip()
    return MODELS.get(pilihan, MODELS["1"])[0]

def chat_mode():
    model_id = pilih_model()
    print(f"\n🟢 Memulai Chat Mode dengan model: [{model_id}]")
    print("Ketik 'keluar' untuk kembali ke menu utama.")
    print("-" * 50)

    try:
        chat_session = client.chats.create(model=model_id)
    except Exception as e:
        print(f"❌ Gagal memuat model: {e}")
        return

    while True:
        user_input = input("\n[Anda]: ").strip()

        if user_input.lower() in ['keluar', 'exit', 'quit', 'q']:
            print("Kembali ke Menu Utama...")
            break
        if not user_input:
            continue

        try:
            print("[AI sedang mengetik...]")
            response = chat_session.send_message(user_input)
            print(f"[AI]: {response.text}")
        except Exception as e:
            print(f"❌ Error saat merespon: {e}")

def vision_mode():
    model_id = pilih_model()
    print(f"\n📸 Memulai Vision Mode dengan model: [{model_id}]")
    print("Ketik 'keluar' pada isian path gambar untuk kembali ke menu utama.")
    print("-" * 50)

    while True:
        image_path = input("\n[Path Gambar]: ").strip()

        if image_path.lower() in ['keluar', 'exit', 'quit', 'q']:
            print("Kembali ke Menu Utama...")
            break
        if not image_path:
            continue

        # Cek apakah file ada
        if not os.path.exists(image_path):
            print(f"❌ File tidak ditemukan: {image_path}")
            continue

        # Cek apakah file adalah gambar
        try:
            img = Image.open(image_path)
            print(f"✅ Gambar dimuat: {img.format} {img.size}")
        except Exception as e:
            print(f"❌ Error membuka gambar: {e}")
            continue

        question = input("[Pertanyaan]: ").strip()
        if not question:
            question = "Analisis gambar ini dan jelaskan apa yang kamu lihat."

        try:
            print("[AI sedang menganalisis...]")
            response = client.models.generate_content(
                model=model_id,
                contents=[question, img]
            )
            print(f"\n[AI]: {response.text}\n")
        except Exception as e:
            print(f"❌ Error saat menganalisis: {e}")

def agri_mode():
    """Mode khusus untuk pertanian dengan system prompt"""
    model_id = "gemini-2.5-flash"  # Fixed model untuk agri mode
    print(f"\n🌱 Memulai Agri Mode dengan model: [{model_id}]")
    print("Assistant pertanian Indonesia.")
    print("Ketik 'keluar' untuk kembali ke menu utama.")
    print("-" * 50)

    system_prompt = """Kamu adalah AGRI GEO-BOT, asisten AI untuk petani Indonesia.

Bahasa: Jawab dalam Bahasa Indonesia yang santai dan mudah dipahami.

Keahlian:
🌱 Tanaman: padi, jagung, kedelai, kopi, kakao, kelapa sawit, cabai, bawang, dll
🌍 Tanah: pH, tekstur, nutrisi, geologi tanah
⛏️ Batuan & Subsurface: analisis profil tanah dan batuan
🌦️ Cuaca: dampak iklim tropis Indonesia
🐛 Hama & Penyakit: diagnosa dan solusi
💰 Harga: analisis komoditas pertanian

Jawab dengan:
1. Santai dan ramah seperti tetangga
2. Praktis dan actionable
3. Gunakan emoji untuk memperjelas ✅🌱💧☀️🐛"""

    try:
        chat_session = client.chats.create(
            model=model_id,
            config=genai.types.GenerateContentConfig(
                system_instruction=system_prompt
            )
        )
    except Exception as e:
        print(f"❌ Gagal memuat model: {e}")
        # Fallback tanpa system instruction
        try:
            chat_session = client.chats.create(model=model_id)
        except:
            return

    while True:
        user_input = input("\n[Anda]: ").strip()

        if user_input.lower() in ['keluar', 'exit', 'quit', 'q']:
            print("Kembali ke Menu Utama...")
            break
        if not user_input:
            continue

        try:
            print("[AI sedang mengetis...]")
            response = chat_session.send_message(user_input)
            print(f"[AI]: {response.text}")
        except Exception as e:
            print(f"❌ Error saat merespon: {e}")

def main():
    print("""
╔════════════════════════════════════════════════════════╗
║         🌱 GEMINI AI CLI - AGRI TERMINAL               ║
╠════════════════════════════════════════════════════════╣
║  Chat dengan AI Google Gemini + Vision Analysis        ║
╚════════════════════════════════════════════════════════╝
    """)

    while True:
        print("\n─── MENU UTAMA ───")
        print("1. Chat Mode")
        print("2. Vision Mode (Analisis Gambar)")
        print("3. Agri Mode (Assistant Pertanian)")
        print("4. Keluar")

        pilihan = input("\nPilih menu (1-4): ").strip()

        if pilihan == "1":
            chat_mode()
        elif pilihan == "2":
            vision_mode()
        elif pilihan == "3":
            agri_mode()
        elif pilihan in ["4", "keluar", "exit", "q"]:
            print("👋 Sampai jumpa!")
            break
        else:
            print("❌ Pilihan tidak valid. Coba lagi.")

if __name__ == "__main__":
    main()
