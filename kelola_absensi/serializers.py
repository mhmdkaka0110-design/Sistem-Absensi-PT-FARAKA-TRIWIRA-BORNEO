from rest_framework import serializers
from .models import Karyawan, Absensi, Pengajuan, Informasi


class KaryawanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Karyawan
        fields = [
            'id',
            'nik',
            'nama_lengkap',
            'jabatan',
            'password',
            'role',
            'is_active',
            'dibuat_pada',
        ]


class AbsensiSerializer(serializers.ModelSerializer):
    nama_karyawan = serializers.CharField(source='karyawan.nama_lengkap', read_only=True)
    jabatan_karyawan = serializers.CharField(source='karyawan.jabatan', read_only=True)
    nik_karyawan = serializers.CharField(source='karyawan.nik', read_only=True)

    class Meta:
        model = Absensi
        fields = [
            'id',
            'karyawan',
            'nik_karyawan',
            'nama_karyawan',
            'jabatan_karyawan',
            'tanggal',
            'jam_masuk',
            'jam_pulang',
            'lokasi_masuk',
            'lokasi_pulang',
            'foto_masuk',
            'foto_pulang',
            'status_masuk',
            'status_pulang',
        ]


class PengajuanSerializer(serializers.ModelSerializer):
    nama_karyawan = serializers.CharField(source='karyawan.nama_lengkap', read_only=True)
    jabatan_karyawan = serializers.CharField(source='karyawan.jabatan', read_only=True)
    nik_karyawan = serializers.CharField(source='karyawan.nik', read_only=True)

    class Meta:
        model = Pengajuan
        fields = [
            'id',
            'karyawan',
            'nik_karyawan',
            'nama_karyawan',
            'jabatan_karyawan',
            'jenis_pengajuan',
            'tanggal_mulai',
            'tanggal_selesai',
            'keterangan',
            'bukti_surat',
            'status',
            'dibuat_pada',
        ]


class InformasiSerializer(serializers.ModelSerializer):
    class Meta:
        model = Informasi
        fields = [
            'id',
            'judul',
            'isi',
            'dibuat_oleh',
            'dibuat_pada',
        ]