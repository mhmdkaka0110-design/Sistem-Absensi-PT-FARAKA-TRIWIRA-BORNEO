# Sistem Informasi Presensi Karyawan — PT Faraka Triwira Borneo

Aplikasi presensi karyawan berbasis lokasi (GPS) dan verifikasi swafoto (*selfie*) untuk PT Faraka Triwira Borneo.

## Tautan Aplikasi (Live Deployment)
- **Aplikasi Web (Frontend):** https://absenptfaraka.vercel.app
- **REST API & Admin Server (Backend):** https://kakajong.pythonanywhere.com

## Arsitektur & Teknologi
- **Backend (`/backend_absensi`, `/kelola_absensi`):** Python, Django, Django REST Framework, SQLite
- **Frontend Mobile & Web (`/frontend_mobile`):** React Native, Expo, TypeScript

## Fitur Utama
1. **Autentikasi & Manajemen Sesi** (Karyawan & Admin HR)
2. **Presensi Harian (Check-In & Check-Out)** dengan Kamera Selfie & Validasi Radius GPS
3. **Riwayat Kehadiran & Pengumuman Perusahaan**
4. **Pengajuan Cuti, Izin, dan Sakit** beserta unggah lampiran bukti
5. **Dashboard Monitoring, Manajemen Karyawan & Persetujuan Pengajuan** (Admin HR)
6. **Rekapitulasi & Ekspor Laporan Kehadiran (CSV)**
