from django.contrib import admin
from .models import Karyawan, Absensi, Pengajuan, Informasi


@admin.register(Karyawan)
class KaryawanAdmin(admin.ModelAdmin):
    list_display = ('nik', 'nama_lengkap', 'jabatan', 'role', 'is_active')
    list_filter = ('role', 'jabatan', 'is_active')
    search_fields = ('nik', 'nama_lengkap', 'jabatan')
    ordering = ('nama_lengkap',)


@admin.register(Absensi)
class AbsensiAdmin(admin.ModelAdmin):
    list_display = ('karyawan', 'tanggal', 'jam_masuk', 'jam_pulang', 'status_masuk')
    list_filter = ('tanggal', 'status_masuk')
    search_fields = ('karyawan__nama_lengkap', 'karyawan__nik')
    ordering = ('-tanggal', '-jam_masuk')


@admin.register(Pengajuan)
class PengajuanAdmin(admin.ModelAdmin):
    list_display = ('karyawan', 'jenis_pengajuan', 'tanggal_mulai', 'tanggal_selesai', 'status')
    list_filter = ('jenis_pengajuan', 'status', 'tanggal_mulai')
    search_fields = ('karyawan__nama_lengkap', 'karyawan__nik', 'keterangan')
    ordering = ('-id',)


@admin.register(Informasi)
class InformasiAdmin(admin.ModelAdmin):
    list_display = ('judul', 'dibuat_oleh', 'dibuat_pada')
    search_fields = ('judul', 'isi', 'dibuat_oleh')
    ordering = ('-dibuat_pada',)