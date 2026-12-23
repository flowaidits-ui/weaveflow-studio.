# WeaveFlow Starter

Prototype editor node-based untuk workflow AI bergaya Weavy, dengan fokus awal pada Kling Motion Control.

## Menjalankan lokal
1. Install Node.js 20 atau lebih baru.
2. Ekstrak folder ini.
3. Buka terminal di folder proyek, lalu jalankan:
   ```bash
   npm install
   npm run dev
   ```
4. Buka alamat lokal yang ditampilkan Vite.

## Fitur prototype
- Canvas node berbasis React Flow: drag, pan, zoom, connect.
- Node input gambar dan video.
- Node Kling Motion Control dengan pengaturan prompt, versi, Standard/Pro, orientation, dan keep sound.
- Import/export workflow JSON.
- Tampilan responsif untuk layar HP dan desktop.

## Batasan penting
Tombol Run saat ini memvalidasi input dan memberi status, belum memanggil model AI. Untuk menghasilkan video sungguhan, perlu backend server yang mengunggah file secara aman dan memanggil API provider resmi (misalnya fal.ai) dengan API key di server. Jangan menaruh API key di frontend/browser. API provider dan model Kling dapat mengenakan biaya; UI ini tidak membuka akses premium Weavy atau Kling secara gratis.

## Tahap backend berikutnya
Implementasikan endpoint `POST /api/motion-control`:
- multipart fields: `image`, `video`, `prompt`, `version`, `model`, `character_orientation`, `keep_original_sound`
- backend membaca `FAL_KEY` dari environment.
- backend memanggil endpoint resmi model yang tersedia pada akun provider.
- backend mengembalikan URL video hasil atau job ID untuk polling.

Periksa dokumentasi provider terbaru untuk endpoint, nama parameter, durasi, dan versi model yang benar sebelum integrasi. Jangan menganggap `V3.0` tersedia pada endpoint `v2.6`.
