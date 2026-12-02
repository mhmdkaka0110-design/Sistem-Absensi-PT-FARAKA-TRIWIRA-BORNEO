import csv
import io
from datetime import datetime, time
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Karyawan, Absensi, Pengajuan, Informasi
from .serializers import (
    KaryawanSerializer,
    AbsensiSerializer,
    PengajuanSerializer,
    InformasiSerializer,
)


class KaryawanViewSet(viewsets.ModelViewSet):
    queryset = Karyawan.objects.all().order_by('nama_lengkap')
    serializer_class = KaryawanSerializer


class AbsensiViewSet(viewsets.ModelViewSet):
    queryset = Absensi.objects.select_related('karyawan').all().order_by('-tanggal', '-jam_masuk')
    serializer_class = AbsensiSerializer


class PengajuanViewSet(viewsets.ModelViewSet):
    queryset = Pengajuan.objects.select_related('karyawan').all().order_by('-id')
    serializer_class = PengajuanSerializer


@api_view(['POST'])
def login_api(request):
    nik = (request.data.get('nik') or '').strip()
    password = (request.data.get('password') or '').strip()

    if not nik or not password:
        return Response(
            {'status': 'gagal', 'pesan': 'NIK dan Password wajib diisi.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    karyawan = Karyawan.objects.filter(nik=nik, password=password).first()
    if not karyawan:
        return Response(
            {'status': 'gagal', 'pesan': 'NIK atau Password salah.'},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    if not karyawan.is_active:
        return Response(
            {'status': 'gagal', 'pesan': 'Akun Anda berstatus nonaktif. Hubungi Admin.'},
            status=status.HTTP_403_FORBIDDEN,
        )

    return Response(
        {
            'status': 'sukses',
            'pesan': 'Login berhasil.',
            'data': {
                'id': karyawan.id,
                'nik': karyawan.nik,
                'nama_lengkap': karyawan.nama_lengkap,
                'jabatan': karyawan.jabatan,
                'role': getattr(karyawan, 'role', 'karyawan'),
            },
        },
        status=status.HTTP_200_OK,
    )


@api_view(['POST'])
def registrasi_api(request):
    nik = (request.data.get('nik') or '').strip()
    nama_lengkap = (request.data.get('nama_lengkap') or '').strip()
    jabatan = (request.data.get('jabatan') or 'Karyawan').strip()
    password = (request.data.get('password') or nik).strip()
    role = (request.data.get('role') or 'karyawan').strip()

    if not nik or not nama_lengkap:
        return Response(
            {'status': 'gagal', 'pesan': 'NIK dan Nama Lengkap wajib diisi.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if Karyawan.objects.filter(nik=nik).exists():
        return Response(
            {'status': 'gagal', 'pesan': f'NIK {nik} sudah terdaftar.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    karyawan = Karyawan.objects.create(
        nik=nik,
        nama_lengkap=nama_lengkap,
        jabatan=jabatan,
        password=password,
        role=role,
        is_active=True,
    )

    return Response(
        {
            'status': 'sukses',
            'pesan': 'Registrasi berhasil.',
            'data': KaryawanSerializer(karyawan).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(['POST'])
def ubah_password_api(request):
    karyawan_id = request.data.get('karyawan_id') or request.data.get('id')
    nik = (request.data.get('nik') or '').strip()
    password_lama = (request.data.get('password_lama') or '').strip()
    password_baru = (request.data.get('password_baru') or '').strip()

    if not password_baru:
        return Response(
            {'status': 'gagal', 'pesan': 'Password baru wajib diisi.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    karyawan = None
    if karyawan_id:
        karyawan = Karyawan.objects.filter(id=karyawan_id).first()
    elif nik:
        karyawan = Karyawan.objects.filter(nik=nik).first()

    if not karyawan:
        return Response(
            {'status': 'gagal', 'pesan': 'Data karyawan tidak ditemukan.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    if password_lama and karyawan.password != password_lama:
        return Response(
            {'status': 'gagal', 'pesan': 'Password lama tidak sesuai.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    karyawan.password = password_baru
    karyawan.save()

    return Response(
        {'status': 'sukses', 'pesan': 'Password berhasil diperbarui.'},
        status=status.HTTP_200_OK,
    )


def _cek_pengajuan_disetujui_hari_ini(karyawan, tanggal_hari_ini):
    return Pengajuan.objects.filter(
        karyawan=karyawan,
        status__iexact='Disetujui',
        tanggal_mulai__lte=tanggal_hari_ini,
        tanggal_selesai__gte=tanggal_hari_ini,
    ).first()


def _eksekusi_absen_masuk(karyawan, lokasi_masuk, foto_masuk):
    sekarang = timezone.localtime(timezone.now())
    tanggal_hari_ini = sekarang.date()
    jam_sekarang = sekarang.time()

    pengajuan_aktif = _cek_pengajuan_disetujui_hari_ini(karyawan, tanggal_hari_ini)
    if pengajuan_aktif:
        return Response(
            {
                'status': 'gagal',
                'pesan': (
                    f'Anda sedang dalam masa {pengajuan_aktif.jenis_pengajuan} yang telah disetujui '
                    f'({pengajuan_aktif.tanggal_mulai} s/d {pengajuan_aktif.tanggal_selesai}), '
                    f'sehingga tidak dapat melakukan Check-In.'
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    existing = Absensi.objects.filter(karyawan=karyawan, tanggal=tanggal_hari_ini).first()
    if existing:
        if existing.jam_masuk and not existing.jam_pulang:
            dt_now = datetime.combine(tanggal_hari_ini, jam_sekarang)
            dt_prev = datetime.combine(tanggal_hari_ini, existing.jam_masuk)
            if abs((dt_now - dt_prev).total_seconds()) <= 15:
                return Response(
                    {
                        'status': 'sukses',
                        'pesan': f'Check-In berhasil ({existing.status_masuk}).',
                        'data': AbsensiSerializer(existing).data,
                    },
                    status=status.HTTP_200_OK,
                )

        return Response(
            {'status': 'gagal', 'pesan': 'Anda sudah melakukan Check-In hari ini.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    batas_masuk = time(8, 0, 0)
    status_masuk = 'Terlambat' if jam_sekarang > batas_masuk else 'Hadir'

    absen = Absensi.objects.create(
        karyawan=karyawan,
        tanggal=tanggal_hari_ini,
        jam_masuk=jam_sekarang,
        lokasi_masuk=lokasi_masuk,
        foto_masuk=foto_masuk,
        status_masuk=status_masuk,
    )
    return Response(
        {
            'status': 'sukses',
            'pesan': f'Check-In berhasil ({status_masuk}).',
            'data': AbsensiSerializer(absen).data,
        },
        status=status.HTTP_201_CREATED,
    )


def _eksekusi_absen_pulang(karyawan, lokasi_pulang, foto_pulang):
    sekarang = timezone.localtime(timezone.now())
    tanggal_hari_ini = sekarang.date()
    jam_sekarang = sekarang.time()

    pengajuan_aktif = _cek_pengajuan_disetujui_hari_ini(karyawan, tanggal_hari_ini)
    if pengajuan_aktif:
        return Response(
            {
                'status': 'gagal',
                'pesan': (
                    f'Anda sedang dalam masa {pengajuan_aktif.jenis_pengajuan} yang telah disetujui '
                    f'({pengajuan_aktif.tanggal_mulai} s/d {pengajuan_aktif.tanggal_selesai}), '
                    f'sehingga tidak dapat melakukan Check-Out.'
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    absen = Absensi.objects.filter(karyawan=karyawan, tanggal=tanggal_hari_ini).first()
    if not absen:
        return Response(
            {'status': 'gagal', 'pesan': 'Anda belum melakukan Check-In hari ini.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if absen.jam_pulang:
        dt_now = datetime.combine(tanggal_hari_ini, jam_sekarang)
        dt_prev = datetime.combine(tanggal_hari_ini, absen.jam_pulang)
        if abs((dt_now - dt_prev).total_seconds()) <= 15:
            return Response(
                {
                    'status': 'sukses',
                    'pesan': f'Check-Out berhasil dicatat ({absen.status_pulang or "Pulang"}).',
                    'data': AbsensiSerializer(absen).data,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {'status': 'gagal', 'pesan': 'Anda sudah melakukan Check-Out hari ini.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Jam pulang standar perusahaan: 16:00 WITA
    batas_pulang = time(16, 0, 0)
    if jam_sekarang < batas_pulang:
        dt_sekarang = datetime.combine(tanggal_hari_ini, jam_sekarang)
        dt_batas = datetime.combine(tanggal_hari_ini, batas_pulang)
        selisih_menit = int((dt_batas - dt_sekarang).total_seconds() // 60)
        jam_kurang = selisih_menit // 60
        menit_kurang = selisih_menit % 60
        if jam_kurang > 0:
            ket_selisih = f"{jam_kurang} jam {menit_kurang} menit"
        else:
            ket_selisih = f"{menit_kurang} menit"
        status_pulang = f"Pulang Lebih Awal (Selisih {ket_selisih})"
    else:
        status_pulang = "Pulang Tepat Waktu"

    absen.jam_pulang = jam_sekarang
    absen.lokasi_pulang = lokasi_pulang
    absen.status_pulang = status_pulang
    if foto_pulang:
        absen.foto_pulang = foto_pulang
    absen.save()

    return Response(
        {
            'status': 'sukses',
            'pesan': f'Check-Out berhasil dicatat ({status_pulang}).',
            'data': AbsensiSerializer(absen).data,
        },
        status=status.HTTP_200_OK,
    )


@api_view(['POST'])
def proses_absen(request):
    karyawan_id = request.data.get('karyawan_id') or request.data.get('karyawan')
    raw_tipe = (
        request.data.get('tipe_absen')
        or request.data.get('tipe')
        or request.data.get('jenis')
        or request.data.get('type')
        or 'masuk'
    )
    tipe = str(raw_tipe).lower().strip()

    if not karyawan_id:
        return Response(
            {'status': 'gagal', 'pesan': 'ID Karyawan wajib dikirim.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    karyawan = Karyawan.objects.filter(id=karyawan_id).first()
    if not karyawan:
        return Response(
            {'status': 'gagal', 'pesan': 'Data karyawan tidak ditemukan.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    if tipe in ['pulang', 'check-out', 'checkout', 'out']:
        lokasi_pulang = request.data.get('lokasi_pulang') or request.data.get('lokasi') or ''
        foto_pulang = request.FILES.get('foto_pulang') or request.FILES.get('foto')
        return _eksekusi_absen_pulang(karyawan, lokasi_pulang, foto_pulang)

    if tipe in ['masuk', 'check-in', 'checkin', 'in']:
        lokasi_masuk = request.data.get('lokasi_masuk') or request.data.get('lokasi') or ''
        foto_masuk = request.FILES.get('foto_masuk') or request.FILES.get('foto')
        return _eksekusi_absen_masuk(karyawan, lokasi_masuk, foto_masuk)

    return Response(
        {'status': 'gagal', 'pesan': f'Tipe absensi tidak valid: {tipe}'},
        status=status.HTTP_400_BAD_REQUEST,
    )


@api_view(['POST'])
def absen_masuk_api(request):
    karyawan_id = request.data.get('karyawan_id') or request.data.get('karyawan')
    raw_tipe = (
        request.data.get('tipe_absen')
        or request.data.get('tipe')
        or request.data.get('jenis')
        or request.data.get('type')
        or 'masuk'
    )
    tipe = str(raw_tipe).lower().strip()

    if not karyawan_id:
        return Response(
            {'status': 'gagal', 'pesan': 'ID Karyawan wajib dikirim.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    karyawan = Karyawan.objects.filter(id=karyawan_id).first()
    if not karyawan:
        return Response(
            {'status': 'gagal', 'pesan': 'Data karyawan tidak ditemukan.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    if tipe in ['pulang', 'check-out', 'checkout', 'out']:
        lokasi_pulang = request.data.get('lokasi_pulang') or request.data.get('lokasi') or ''
        foto_pulang = request.FILES.get('foto_pulang') or request.FILES.get('foto')
        return _eksekusi_absen_pulang(karyawan, lokasi_pulang, foto_pulang)

    lokasi_masuk = request.data.get('lokasi_masuk') or request.data.get('lokasi') or ''
    foto_masuk = request.FILES.get('foto_masuk') or request.FILES.get('foto')
    return _eksekusi_absen_masuk(karyawan, lokasi_masuk, foto_masuk)


@api_view(['POST'])
def absen_pulang_api(request):
    karyawan_id = request.data.get('karyawan_id') or request.data.get('karyawan')
    lokasi_pulang = request.data.get('lokasi_pulang') or request.data.get('lokasi') or ''
    foto_pulang = request.FILES.get('foto_pulang') or request.FILES.get('foto')

    if not karyawan_id:
        return Response(
            {'status': 'gagal', 'pesan': 'ID Karyawan wajib dikirim.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    karyawan = Karyawan.objects.filter(id=karyawan_id).first()
    if not karyawan:
        return Response(
            {'status': 'gagal', 'pesan': 'Data karyawan tidak ditemukan.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    return _eksekusi_absen_pulang(karyawan, lokasi_pulang, foto_pulang)


@api_view(['GET', 'POST'])
def informasi_list_create_api(request):
    if request.method == 'GET':
        qs = Informasi.objects.all().order_by('-dibuat_pada')
        serializer = InformasiSerializer(qs, many=True)
        return Response({'status': 'sukses', 'data': serializer.data})

    serializer = InformasiSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(
            {'status': 'sukses', 'pesan': 'Pengumuman berhasil dipublikasikan.', 'data': serializer.data},
            status=status.HTTP_201_CREATED,
        )
    return Response(
        {'status': 'gagal', 'pesan': serializer.errors},
        status=status.HTTP_400_BAD_REQUEST,
    )


@api_view(['GET', 'PATCH', 'DELETE'])
def informasi_detail_api(request, pk):
    info = Informasi.objects.filter(pk=pk).first()
    if not info:
        return Response({'status': 'gagal', 'pesan': 'Informasi tidak ditemukan.'}, status=404)

    if request.method == 'GET':
        return Response({'status': 'sukses', 'data': InformasiSerializer(info).data})

    if request.method == 'PATCH':
        serializer = InformasiSerializer(info, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({'status': 'sukses', 'data': serializer.data})
        return Response({'status': 'gagal', 'pesan': serializer.errors}, status=400)

    info.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
def export_csv_api(request):
    mode = request.GET.get('mode', 'semua')
    tanggal_param = request.GET.get('tanggal', '')
    bulan_param = request.GET.get('bulan', '')

    queryset = Absensi.objects.select_related('karyawan').all().order_by('-tanggal', 'karyawan__nama_lengkap')

    nama_file = "Rekap_Absensi_Semua.csv"
    if mode == 'hari' and tanggal_param:
        queryset = queryset.filter(tanggal=tanggal_param)
        nama_file = f"Rekap_Absensi_Tanggal_{tanggal_param}.csv"
    elif mode == 'bulan' and bulan_param:
        try:
            tahun_str, bln_str = bulan_param.split('-')
            queryset = queryset.filter(tanggal__year=int(tahun_str), tanggal__month=int(bln_str))
            nama_file = f"Rekap_Absensi_Bulan_{bulan_param}.csv"
        except ValueError:
            pass

    response = HttpResponse(content_type='text/csv; charset=utf-8')
    response['Content-Disposition'] = f'attachment; filename="{nama_file}"'
    response.write('\ufeff')

    writer = csv.writer(response)
    nama_hari_indo = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

    if mode in ['semua', 'bulan']:
        tanggal_terakhir = None
        nomor_urut = 1
        for absen in queryset:
            tgl_str = absen.tanggal.strftime('%Y-%m-%d') if absen.tanggal else 'Tanpa Tanggal'
            if tgl_str != tanggal_terakhir:
                if tanggal_terakhir is not None:
                    writer.writerow([])
                hari_str = nama_hari_indo[absen.tanggal.weekday()] if absen.tanggal else '-'
                writer.writerow([f"=== TANGGAL: {tgl_str} ({hari_str}) ==="])
                writer.writerow([
                    'No',
                    'Tanggal',
                    'Hari',
                    'NIK / No Karyawan',
                    'Nama Karyawan',
                    'Jabatan',
                    'Status Kehadiran',
                    'Status Pulang',
                    'Jam Masuk',
                    'Jam Pulang',
                    'Lokasi Masuk',
                    'Lokasi Pulang',
                ])
                tanggal_terakhir = tgl_str
                nomor_urut = 1

            hari_str = nama_hari_indo[absen.tanggal.weekday()] if absen.tanggal else '-'
            writer.writerow([
                nomor_urut,
                tgl_str,
                hari_str,
                absen.karyawan.nik if absen.karyawan else '-',
                absen.karyawan.nama_lengkap if absen.karyawan else '-',
                absen.karyawan.jabatan if absen.karyawan else '-',
                absen.status_masuk or '-',
                absen.status_pulang or '-',
                absen.jam_masuk.strftime('%H:%M:%S') if absen.jam_masuk else '-',
                absen.jam_pulang.strftime('%H:%M:%S') if absen.jam_pulang else '-',
                absen.lokasi_masuk or '-',
                absen.lokasi_pulang or '-',
            ])
            nomor_urut += 1
    else:
        writer.writerow([
            'No',
            'Tanggal',
            'Hari',
            'NIK / No Karyawan',
            'Nama Karyawan',
            'Jabatan',
            'Status Kehadiran',
            'Status Pulang',
            'Jam Masuk',
            'Jam Pulang',
            'Lokasi Masuk',
            'Lokasi Pulang',
        ])
        for idx, absen in enumerate(queryset, start=1):
            tgl_str = absen.tanggal.strftime('%Y-%m-%d') if absen.tanggal else '-'
            hari_str = nama_hari_indo[absen.tanggal.weekday()] if absen.tanggal else '-'
            writer.writerow([
                idx,
                tgl_str,
                hari_str,
                absen.karyawan.nik if absen.karyawan else '-',
                absen.karyawan.nama_lengkap if absen.karyawan else '-',
                absen.karyawan.jabatan if absen.karyawan else '-',
                absen.status_masuk or '-',
                absen.status_pulang or '-',
                absen.jam_masuk.strftime('%H:%M:%S') if absen.jam_masuk else '-',
                absen.jam_pulang.strftime('%H:%M:%S') if absen.jam_pulang else '-',
                absen.lokasi_masuk or '-',
                absen.lokasi_pulang or '-',
            ])

    return response


@api_view(['POST'])
def import_csv_api(request):
    file_csv = request.FILES.get('file')
    if not file_csv:
        return Response({'status': 'gagal', 'pesan': 'File CSV tidak ditemukan.'}, status=400)

    try:
        decoded_file = file_csv.read().decode('utf-8-sig')
        io_string = io.StringIO(decoded_file)
        reader = csv.DictReader(io_string)

        jumlah_berhasil = 0
        for row in reader:
            first_val = next(iter(row.values()), '') or ''
            if first_val.startswith('==='):
                continue

            nama = (row.get('Nama Karyawan') or row.get('nama_lengkap') or '').strip()
            nik = (
                row.get('NIK / No Karyawan')
                or row.get('No Karyawan')
                or row.get('No')
                or row.get('NIK')
                or row.get('nik')
                or ''
            ).strip()
            jabatan = (row.get('Jabatan') or row.get('jabatan') or 'Karyawan').strip()

            if not nama and not nik:
                continue

            karyawan = None
            if nik:
                karyawan = Karyawan.objects.filter(nik=nik).first()
            if not karyawan and nama:
                karyawan = Karyawan.objects.filter(nama_lengkap__iexact=nama).first()

            if not karyawan:
                nik_baru = nik if nik else f"EMP-{int(datetime.now().timestamp())}-{jumlah_berhasil + 1}"
                karyawan = Karyawan.objects.create(
                    nik=nik_baru,
                    nama_lengkap=nama or f"Karyawan {nik_baru}",
                    jabatan=jabatan,
                    password=nik_baru,
                    role='karyawan',
                    is_active=True,
                )

            tanggal_str = (row.get('Tanggal') or row.get('tanggal') or '').strip()
            if tanggal_str:
                status_kehadiran = (
                    row.get('Status Kehadiran') or row.get('status_masuk') or 'Hadir'
                ).strip()
                status_pulang_str = (
                    row.get('Status Pulang') or row.get('status_pulang') or ''
                ).strip()
                jam_masuk_str = (row.get('Jam Masuk') or row.get('jam_masuk') or '').strip()
                jam_pulang_str = (row.get('Jam Pulang') or row.get('jam_pulang') or '').strip()

                absen, _ = Absensi.objects.get_or_create(
                    karyawan=karyawan,
                    tanggal=tanggal_str,
                    defaults={'status_masuk': status_kehadiran},
                )
                absen.status_masuk = status_kehadiran
                if status_pulang_str and status_pulang_str != '-':
                    absen.status_pulang = status_pulang_str
                if jam_masuk_str and jam_masuk_str != '-':
                    absen.jam_masuk = jam_masuk_str
                if jam_pulang_str and jam_pulang_str != '-':
                    absen.jam_pulang = jam_pulang_str
                absen.save()

            jumlah_berhasil += 1

        return Response({
            'status': 'sukses',
            'pesan': f'Berhasil memproses {jumlah_berhasil} baris data dari CSV.',
        })
    except Exception as e:
        return Response({'status': 'gagal', 'pesan': f'Error membaca CSV: {str(e)}'}, status=400)