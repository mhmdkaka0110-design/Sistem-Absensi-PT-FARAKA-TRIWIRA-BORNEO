from django.db import models
from django.utils import timezone


class Karyawan(models.Model):
    ROLE_CHOICES = [
        ('admin', 'Admin'),
        ('karyawan', 'Karyawan'),
    ]

    nik = models.CharField(max_length=50, unique=True)
    nama_lengkap = models.CharField(max_length=150)
    jabatan = models.CharField(max_length=100, default='Karyawan')
    password = models.CharField(max_length=128)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='karyawan')
    is_active = models.BooleanField(default=True)
    dibuat_pada = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.nik} - {self.nama_lengkap}"


class Absensi(models.Model):
    karyawan = models.ForeignKey(
        Karyawan,
        on_delete=models.CASCADE,
        related_name='riwayat_absensi',
    )
    tanggal = models.DateField()
    jam_masuk = models.TimeField(null=True, blank=True)
    jam_pulang = models.TimeField(null=True, blank=True)
    lokasi_masuk = models.TextField(null=True, blank=True)
    lokasi_pulang = models.TextField(null=True, blank=True)
    foto_masuk = models.ImageField(upload_to='absensi/masuk/', null=True, blank=True)
    foto_pulang = models.ImageField(upload_to='absensi/pulang/', null=True, blank=True)
    status_masuk = models.CharField(max_length=50, default='Hadir')
    status_pulang = models.CharField(max_length=100, blank=True, default='')

    class Meta:
        unique_together = ('karyawan', 'tanggal')
        ordering = ['-tanggal', '-jam_masuk']

    def __str__(self):
        return f"{self.karyawan.nama_lengkap} - {self.tanggal}"


class Pengajuan(models.Model):
    karyawan = models.ForeignKey(
        Karyawan,
        on_delete=models.CASCADE,
        related_name='daftar_pengajuan',
    )
    jenis_pengajuan = models.CharField(max_length=50)
    tanggal_mulai = models.DateField()
    tanggal_selesai = models.DateField()
    keterangan = models.TextField()
    bukti_surat = models.FileField(upload_to='pengajuan/bukti/', null=True, blank=True)
    status = models.CharField(max_length=50, default='Menunggu Persetujuan')
    dibuat_pada = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.karyawan.nama_lengkap} - {self.jenis_pengajuan} ({self.status})"


class Informasi(models.Model):
    judul = models.CharField(max_length=200)
    isi = models.TextField()
    dibuat_oleh = models.CharField(max_length=150, default='Admin HRD')
    dibuat_pada = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return self.judul