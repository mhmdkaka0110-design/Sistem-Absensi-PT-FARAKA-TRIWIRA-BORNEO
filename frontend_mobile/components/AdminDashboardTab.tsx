import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    Linking,
    Platform,
    ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { adminStyles as styles } from '../styles/AdminHomeStyles';
import DatePickerInput from './DatePickerInput';

interface AdminDashboardTabProps {
    navigation: any;
    isDesktopWeb: boolean;
    waktuSekarang: Date;
    todayIso: string;
    jumlahHadir: number;
    jumlahTerlambat: number;
    jumlahIzinSakit: number;
    jumlahAlpa: number;
    karyawanList: any[];
    absensiList: any[];
    pengajuanList: any[];
    getNamaKaryawan: (item: any) => string;
    getJabatanKaryawan: (item: any) => string;
    resolveMediaUrl: (rawPath: string | null) => string | null;
    onRefresh: () => void;
    onPreviewImage: (title: string, url: string) => void;
    onHapusLogAbsensi: (absen: any) => void;
}

interface GpsDetailModalData {
    nama: string;
    jabatan: string;
    tanggal: string;
    tipe: 'Check-In (Masuk)' | 'Check-Out (Pulang)';
    jam: string;
    lokasiRaw: string;
    lat: number | null;
    lng: number | null;
}

type ModePeriode = 'hari_ini' | 'pilih_tanggal' | 'pilih_bulan' | 'semua';
type SubFilterHarian = 'semua' | 'sudah_absen' | 'belum_absen';

const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function AdminDashboardTab({
    navigation,
    isDesktopWeb,
    waktuSekarang,
    todayIso,
    jumlahHadir,
    jumlahTerlambat,
    jumlahIzinSakit,
    jumlahAlpa,
    karyawanList,
    absensiList,
    pengajuanList,
    getNamaKaryawan,
    getJabatanKaryawan,
    resolveMediaUrl,
    onRefresh,
    onPreviewImage,
    onHapusLogAbsensi,
}: AdminDashboardTabProps) {
    const [gpsModalData, setGpsModalData] = useState<GpsDetailModalData | null>(null);
    const [adminId, setAdminId] = useState<string | null>(null);

    const [modePeriode, setModePeriode] = useState<ModePeriode>('hari_ini');
    const [subFilterHarian, setSubFilterHarian] = useState<SubFilterHarian>('semua');
    const [selectedTanggal, setSelectedTanggal] = useState<string>(todayIso);
    const [selectedBulan, setSelectedBulan] = useState<number>(waktuSekarang.getMonth() + 1);
    const [selectedTahun, setSelectedTahun] = useState<number>(waktuSekarang.getFullYear());

    useEffect(() => {
        AsyncStorage.getItem('karyawanId').then((id) => setAdminId(id));
    }, []);

    // Cek status absen Admin hari ini langsung dari database (absensiList)
    const absenAdminHariIni = absensiList.find(
        (a) => String(a.karyawan) === String(adminId) && String(a.tanggal) === todayIso
    );
    const adminSudahCheckIn = !!absenAdminHariIni;
    const adminSudahCheckOut = !!(absenAdminHariIni && absenAdminHariIni.jam_pulang);

    // Cek apakah Admin sedang dalam masa Cuti / Izin / Sakit yang Disetujui hari ini
    const adminPengajuanAktif = pengajuanList.find((p) => {
        const isSameAdmin = String(p.karyawan) === String(adminId);
        const statusNorm = String(p.status || '').trim().toLowerCase();
        const isApproved = statusNorm === 'disetujui' || statusNorm === 'diterima';
        const mulai = String(p.tanggal_mulai || '').slice(0, 10);
        const selesai = String(p.tanggal_selesai || '').slice(0, 10);
        return isSameAdmin && isApproved && mulai <= todayIso && selesai >= todayIso;
    });
    const isAdminSedangCutiIzinSakit = Boolean(adminPengajuanAktif);

    const canAdminCheckIn = !adminSudahCheckIn && !isAdminSedangCutiIzinSakit;
    const canAdminCheckOut = adminSudahCheckIn && !adminSudahCheckOut && !isAdminSedangCutiIzinSakit;

    const formatJam = (date: Date) => {
        const h = String(date.getHours()).padStart(2, '0');
        const m = String(date.getMinutes()).padStart(2, '0');
        const s = String(date.getSeconds()).padStart(2, '0');
        return `${h}.${m}.${s}`;
    };

    const formatTanggalIndo = (date: Date) => {
        const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        return `${hari[date.getDay()]}, ${date.getDate()} ${NAMA_BULAN[date.getMonth()]} ${date.getFullYear()}`;
    };

    const extractCoordinates = (lokasiStr: string | null): { lat: number; lng: number } | null => {
        if (!lokasiStr) return null;
        const match = String(lokasiStr).match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
        if (!match) return null;
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        if (isNaN(lat) || isNaN(lng)) return null;
        return { lat, lng };
    };

    const bukaModalGps = (item: any, tipe: 'masuk' | 'pulang') => {
        const rawLokasi = tipe === 'masuk' ? item.lokasi_masuk : item.lokasi_pulang;
        const jamTercatat = tipe === 'masuk' ? item.jam_masuk : item.jam_pulang;
        const coords = extractCoordinates(rawLokasi);

        setGpsModalData({
            nama: getNamaKaryawan(item),
            jabatan: getJabatanKaryawan(item),
            tanggal: item.tanggal,
            tipe: tipe === 'masuk' ? 'Check-In (Masuk)' : 'Check-Out (Pulang)',
            jam: jamTercatat ? String(jamTercatat).slice(0, 8) : '-',
            lokasiRaw: rawLokasi || 'Lokasi tidak tercatat',
            lat: coords ? coords.lat : null,
            lng: coords ? coords.lng : null,
        });
    };

    const bukaGoogleMaps = (lat: number, lng: number) => {
        const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
        Linking.openURL(url).catch((err) => console.error('Gagal membuka Google Maps:', err));
    };

    const renderKartuAbsensi = (item: any, keyOverride?: string) => {
        const fotoMasukUrl = resolveMediaUrl(item.foto_masuk);
        const fotoPulangUrl = resolveMediaUrl(item.foto_pulang);

        return (
            <View key={keyOverride || item.id} style={styles.activityCard}>
                <View style={styles.activityTop}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.activityName}>{getNamaKaryawan(item)}</Text>
                        <Text style={styles.activityMeta}>
                            {getJabatanKaryawan(item)} • Tanggal: {item.tanggal}
                        </Text>
                    </View>

                    <View
                        style={[
                            styles.statusPill,
                            {
                                backgroundColor:
                                    item.status_masuk === 'Terlambat' ? '#fef3c7' : '#d1fae5',
                            },
                        ]}
                    >
                        <Text
                            style={[
                                styles.statusPillText,
                                {
                                    color:
                                        item.status_masuk === 'Terlambat' ? '#d97706' : '#059669',
                                },
                            ]}
                        >
                            {item.status_masuk || 'Hadir'}
                        </Text>
                    </View>
                </View>

                <View style={styles.activityDetails}>
                    <Text style={styles.detailLine}>
                        Masuk: {item.jam_masuk ? String(item.jam_masuk).slice(0, 5) : '-'} • {item.lokasi_masuk || '-'}
                    </Text>
                    <Text style={styles.detailLine}>
                        Pulang: {item.jam_pulang ? String(item.jam_pulang).slice(0, 5) : '-'} • {item.lokasi_pulang || '-'}
                    </Text>
                </View>

                <View style={styles.activityActions}>
                    {item.lokasi_masuk && (
                        <TouchableOpacity
                            style={styles.gpsBtn}
                            onPress={() => bukaModalGps(item, 'masuk')}
                        >
                            <Ionicons name="location-outline" size={16} color="#7e22ce" />
                            <Text style={styles.gpsBtnText}>GPS Masuk</Text>
                        </TouchableOpacity>
                    )}

                    {item.lokasi_pulang && (
                        <TouchableOpacity
                            style={styles.gpsBtn}
                            onPress={() => bukaModalGps(item, 'pulang')}
                        >
                            <Ionicons name="navigate-outline" size={16} color="#7e22ce" />
                            <Text style={styles.gpsBtnText}>GPS Pulang</Text>
                        </TouchableOpacity>
                    )}

                    {fotoMasukUrl && (
                        <TouchableOpacity
                            style={styles.photoBtn}
                            onPress={() =>
                                onPreviewImage(
                                    `Foto Check-In: ${getNamaKaryawan(item)} (${item.tanggal})`,
                                    fotoMasukUrl
                                )
                            }
                        >
                            <Ionicons name="image-outline" size={16} color="#0284c7" />
                            <Text style={styles.photoBtnText}>Foto Masuk</Text>
                        </TouchableOpacity>
                    )}

                    {fotoPulangUrl && (
                        <TouchableOpacity
                            style={styles.photoBtn}
                            onPress={() =>
                                onPreviewImage(
                                    `Foto Check-Out: ${getNamaKaryawan(item)} (${item.tanggal})`,
                                    fotoPulangUrl
                                )
                            }
                        >
                            <Ionicons name="image-outline" size={16} color="#059669" />
                            <Text style={[styles.photoBtnText, { color: '#059669' }]}>Foto Pulang</Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        style={styles.deleteMiniBtn}
                        onPress={() => onHapusLogAbsensi(item)}
                    >
                        <Ionicons name="trash-outline" size={16} color="#ef4444" />
                        <Text style={styles.deleteMiniText}>Hapus</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    const targetTanggalHarian = modePeriode === 'hari_ini' ? todayIso : selectedTanggal;

    const renderDaftarHarian = () => {
        const absenTanggalIni = absensiList.filter((a) => a.tanggal === targetTanggalHarian);
        const izinTanggalIni = pengajuanList.filter(
            (p) =>
                p.status === 'Disetujui' &&
                p.tanggal_mulai <= targetTanggalHarian &&
                p.tanggal_selesai >= targetTanggalHarian
        );

        const gabunganKaryawan = karyawanList.map((k) => {
            const absen = absenTanggalIni.find((a) => String(a.karyawan) === String(k.id));
            if (absen) {
                return { tipeData: 'absen' as const, karyawan: k, absen };
            }
            const izin = izinTanggalIni.find((p) => String(p.karyawan) === String(k.id));
            if (izin) {
                return { tipeData: 'izin' as const, karyawan: k, izin };
            }
            return { tipeData: 'belum' as const, karyawan: k };
        });

        const sorted = [...gabunganKaryawan].sort((a, b) => {
            const order = { absen: 1, izin: 2, belum: 3 };
            return order[a.tipeData] - order[b.tipeData];
        });

        const sudahCount = sorted.filter((r) => r.tipeData === 'absen').length;
        const belumCount = sorted.filter((r) => r.tipeData === 'belum').length;

        const filtered = sorted.filter((r) => {
            if (subFilterHarian === 'sudah_absen') return rowTipe(r) === 'absen';
            if (subFilterHarian === 'belum_absen') return rowTipe(r) === 'belum';
            return true;
        });

        return (
            <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                    {[
                        { key: 'semua', label: `Semua Karyawan (${sorted.length})` },
                        { key: 'sudah_absen', label: `Sudah Absen (${sudahCount})` },
                        { key: 'belum_absen', label: `Belum Absen (${belumCount})` },
                    ].map((sub) => {
                        const active = subFilterHarian === sub.key;
                        return (
                            <TouchableOpacity
                                key={sub.key}
                                style={[
                                    styles.filterChip,
                                    active && { backgroundColor: '#1e293b', borderColor: '#1e293b' },
                                ]}
                                onPress={() => setSubFilterHarian(sub.key as SubFilterHarian)}
                            >
                                <Text
                                    style={[
                                        styles.filterChipText,
                                        active && { color: '#ffffff' },
                                    ]}
                                >
                                    {sub.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {filtered.length === 0 ? (
                    <View style={styles.emptyBox}>
                        <Ionicons name="people-outline" size={36} color="#94a3b8" />
                        <Text style={styles.emptyText}>Tidak ada karyawan pada kategori ini.</Text>
                    </View>
                ) : (
                    filtered.map((row) => {
                        if (row.tipeData === 'absen') {
                            return renderKartuAbsensi(row.absen, `absen-${row.karyawan.id}-${targetTanggalHarian}`);
                        }
                        if (row.tipeData === 'izin') {
                            return (
                                <View key={`izin-${row.karyawan.id}`} style={styles.activityCard}>
                                    <View style={styles.activityTop}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.activityName}>{row.karyawan.nama_lengkap}</Text>
                                            <Text style={styles.activityMeta}>
                                                {row.karyawan.jabatan || '-'} • NIK: {row.karyawan.nik} • {targetTanggalHarian}
                                            </Text>
                                        </View>
                                        <View style={[styles.statusPill, { backgroundColor: '#e0f2fe' }]}>
                                            <Text style={[styles.statusPillText, { color: '#0284c7' }]}>
                                                {row.izin.jenis_pengajuan}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={styles.activityDetails}>
                                        <Text style={styles.detailLine}>
                                            Status: {row.izin.jenis_pengajuan} ({row.izin.tanggal_mulai} s/d {row.izin.tanggal_selesai})
                                        </Text>
                                    </View>
                                </View>
                            );
                        }
                        return (
                            <View
                                key={`belum-${row.karyawan.id}`}
                                style={[styles.activityCard, { borderLeftWidth: 4, borderLeftColor: '#ef4444' }]}
                            >
                                <View style={styles.activityTop}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.activityName}>{row.karyawan.nama_lengkap}</Text>
                                        <Text style={styles.activityMeta}>
                                            {row.karyawan.jabatan || '-'} • NIK: {row.karyawan.nik} • {targetTanggalHarian}
                                        </Text>
                                    </View>
                                    <View style={[styles.statusPill, { backgroundColor: '#fee2e2' }]}>
                                        <Text style={[styles.statusPillText, { color: '#dc2626' }]}>
                                            Belum Absen
                                        </Text>
                                    </View>
                                </View>
                                <View style={styles.activityDetails}>
                                    <Text style={[styles.detailLine, { color: '#dc2626' }]}>
                                        Masuk: Belum melakukan Check-In pada tanggal {targetTanggalHarian}
                                    </Text>
                                    <Text style={styles.detailLine}>Pulang: -</Text>
                                </View>
                            </View>
                        );
                    })
                )}
            </View>
        );
    };

    const rowTipe = (r: any) => r.tipeData;

    const renderDaftarTerkelompokTanggal = (listData: any[]) => {
        if (listData.length === 0) {
            return (
                <View style={styles.emptyBox}>
                    <Ionicons name="calendar-outline" size={36} color="#94a3b8" />
                    <Text style={styles.emptyText}>Tidak ada catatan absensi pada periode ini.</Text>
                </View>
            );
        }

        const grouped: Record<string, any[]> = {};
        const sortedList = [...listData].sort((a, b) =>
            String(b.tanggal).localeCompare(String(a.tanggal))
        );
        sortedList.forEach((item) => {
            const tgl = item.tanggal || 'Tanpa Tanggal';
            if (!grouped[tgl]) grouped[tgl] = [];
            grouped[tgl].push(item);
        });

        return Object.keys(grouped).map((tgl) => (
            <View key={tgl} style={{ marginBottom: 18 }}>
                <View
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: '#e2e8f0',
                        paddingVertical: 8,
                        paddingHorizontal: 14,
                        borderRadius: 10,
                        marginBottom: 10,
                    }}
                >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="calendar" size={16} color="#334155" />
                        <Text style={{ fontWeight: 'bold', color: '#1e293b', fontSize: 13 }}>
                            Tanggal: {tgl}
                        </Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#475569' }}>
                        {grouped[tgl].length} Catatan
                    </Text>
                </View>

                {grouped[tgl].map((item) => renderKartuAbsensi(item))}
            </View>
        ));
    };

    const bulanPrefix = `${selectedTahun}-${String(selectedBulan).padStart(2, '0')}`;
    const absensiBulanTerpilih = absensiList.filter((a) =>
        String(a.tanggal || '').startsWith(bulanPrefix)
    );

    return (
        <View>
            <View style={styles.clockCard}>
                <Text style={styles.clockText}>{formatJam(waktuSekarang)}</Text>
                <Text style={styles.dateText}>{formatTanggalIndo(waktuSekarang)}</Text>

                <View style={styles.adminBadge}>
                    <Ionicons name="shield-checkmark" size={16} color="#ea580c" />
                    <Text style={styles.adminBadgeText}>
                        {isAdminSedangCutiIzinSakit
                            ? `Admin Sedang ${adminPengajuanAktif.jenis_pengajuan} (Disetujui)`
                            : adminSudahCheckOut
                            ? 'Admin Sudah Selesai Absen Hari Ini'
                            : adminSudahCheckIn
                            ? 'Admin Sudah Check-In Hari Ini'
                            : 'Panel Kendali Administrator'}
                    </Text>
                </View>

                {isAdminSedangCutiIzinSakit && (
                    <View
                        style={{
                            backgroundColor: '#fffbeb',
                            borderWidth: 1,
                            borderColor: '#fde68a',
                            borderRadius: 10,
                            paddingVertical: 10,
                            paddingHorizontal: 12,
                            marginBottom: 14,
                            width: '100%',
                        }}
                    >
                        <Text
                            style={{
                                color: '#92400e',
                                fontSize: 12.5,
                                textAlign: 'center',
                                lineHeight: 18,
                            }}
                        >
                            Anda sedang dalam masa{' '}
                            <Text style={{ fontWeight: '700' }}>
                                {adminPengajuanAktif.jenis_pengajuan}
                            </Text>{' '}
                            ({adminPengajuanAktif.tanggal_mulai} s/d {adminPengajuanAktif.tanggal_selesai})
                            yang telah disetujui. Tombol Check-In dan Check-Out Admin dikunci.
                        </Text>
                    </View>
                )}

                <View style={styles.presensiRow}>
                    <TouchableOpacity
                        style={[
                            styles.presensiBtn,
                            { backgroundColor: canAdminCheckIn ? '#10b981' : '#e2e8f0' },
                        ]}
                        disabled={!canAdminCheckIn}
                        onPress={() => navigation.navigate('Camera', { tipe: 'masuk' })}
                    >
                        <Ionicons
                            name="log-in-outline"
                            size={20}
                            color={canAdminCheckIn ? '#fff' : '#94a3b8'}
                        />
                        <Text
                            style={[
                                styles.presensiBtnText,
                                { color: canAdminCheckIn ? '#fff' : '#94a3b8' },
                            ]}
                        >
                            Check-In Admin
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.presensiBtn,
                            { backgroundColor: canAdminCheckOut ? '#ea580c' : '#e2e8f0' },
                        ]}
                        disabled={!canAdminCheckOut}
                        onPress={() => navigation.navigate('Camera', { tipe: 'pulang' })}
                    >
                        <Ionicons
                            name="log-out-outline"
                            size={20}
                            color={canAdminCheckOut ? '#fff' : '#94a3b8'}
                        />
                        <Text
                            style={[
                                styles.presensiBtnText,
                                { color: canAdminCheckOut ? '#fff' : '#94a3b8' },
                            ]}
                        >
                            Check-Out Admin
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            <Text style={styles.sectionTitle}>Pantauan Kehadiran Hari Ini ({todayIso})</Text>
            <View style={styles.statsGrid}>
                <View style={[styles.statCard, isDesktopWeb && styles.statCardDesktop]}>
                    <Text style={[styles.statNumber, { color: '#ea580c' }]}>{jumlahHadir}</Text>
                    <Text style={styles.statLabel}>Hadir Tepat Waktu</Text>
                </View>
                <View style={[styles.statCard, isDesktopWeb && styles.statCardDesktop]}>
                    <Text style={[styles.statNumber, { color: '#dc2626' }]}>{jumlahTerlambat}</Text>
                    <Text style={styles.statLabel}>Terlambat</Text>
                </View>
                <View style={[styles.statCard, isDesktopWeb && styles.statCardDesktop]}>
                    <Text style={[styles.statNumber, { color: '#d97706' }]}>{jumlahIzinSakit}</Text>
                    <Text style={styles.statLabel}>Izin / Sakit / Cuti</Text>
                </View>
                <View style={[styles.statCard, isDesktopWeb && styles.statCardDesktop]}>
                    <Text style={[styles.statNumber, { color: '#475569' }]}>{jumlahAlpa}</Text>
                    <Text style={styles.statLabel}>Belum Absen / Alpa</Text>
                </View>
            </View>

            <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Monitoring Aktivitas, GPS & Foto Presensi</Text>
                <TouchableOpacity style={styles.smallRefreshBtn} onPress={onRefresh}>
                    <Ionicons name="refresh" size={16} color="#ea580c" />
                    <Text style={styles.smallRefreshText}>Refresh</Text>
                </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {[
                    { key: 'hari_ini', label: `Hari Ini (${todayIso})` },
                    { key: 'pilih_tanggal', label: 'Pilih Tanggal' },
                    { key: 'pilih_bulan', label: 'Pilih Bulan & Tahun' },
                    { key: 'semua', label: `Semua Riwayat (${absensiList.length})` },
                ].map((tab) => {
                    const active = modePeriode === tab.key;
                    return (
                        <TouchableOpacity
                            key={tab.key}
                            style={[styles.filterChip, active && styles.filterChipActive]}
                            onPress={() => setModePeriode(tab.key as ModePeriode)}
                        >
                            <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {modePeriode === 'pilih_tanggal' && (
                <View style={{ backgroundColor: '#fff', padding: 14, borderRadius: 14, marginBottom: 14 }}>
                    <DatePickerInput
                        label="Pilih Tanggal yang Ingin Dipantau:"
                        value={selectedTanggal}
                        onChange={setSelectedTanggal}
                        accentColor="#ea580c"
                    />
                </View>
            )}

            {modePeriode === 'pilih_bulan' && (
                <View style={{ backgroundColor: '#fff', padding: 14, borderRadius: 14, marginBottom: 14 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                        <TouchableOpacity
                            onPress={() => setSelectedTahun(selectedTahun - 1)}
                            style={{ padding: 8, backgroundColor: '#f1f5f9', borderRadius: 8 }}
                        >
                            <Ionicons name="chevron-back" size={18} color="#334155" />
                        </TouchableOpacity>
                        <Text style={{ fontWeight: 'bold', fontSize: 16, color: '#0f172a' }}>
                            Tahun {selectedTahun}
                        </Text>
                        <TouchableOpacity
                            onPress={() => setSelectedTahun(selectedTahun + 1)}
                            style={{ padding: 8, backgroundColor: '#f1f5f9', borderRadius: 8 }}
                        >
                            <Ionicons name="chevron-forward" size={18} color="#334155" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {NAMA_BULAN.map((namaBln, idx) => {
                            const blnNum = idx + 1;
                            const isSelected = selectedBulan === blnNum;
                            return (
                                <TouchableOpacity
                                    key={namaBln}
                                    style={[
                                        styles.filterChip,
                                        isSelected && styles.filterChipActive,
                                    ]}
                                    onPress={() => setSelectedBulan(blnNum)}
                                >
                                    <Text
                                        style={[
                                            styles.filterChipText,
                                            isSelected && styles.filterChipTextActive,
                                        ]}
                                    >
                                        {namaBln}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>
            )}

            {(modePeriode === 'hari_ini' || modePeriode === 'pilih_tanggal') && renderDaftarHarian()}
            {modePeriode === 'pilih_bulan' && renderDaftarTerkelompokTanggal(absensiBulanTerpilih)}
            {modePeriode === 'semua' && renderDaftarTerkelompokTanggal(absensiList)}

            <Modal
                visible={!!gpsModalData}
                transparent
                animationType="fade"
                onRequestClose={() => setGpsModalData(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.gpsModalCard}>
                        <View style={styles.gpsModalHeader}>
                            <Ionicons name="location" size={24} color="#7e22ce" />
                            <Text style={[styles.modalTitle, { marginBottom: 0 }]}>
                                Pelacakan GPS Karyawan
                            </Text>
                        </View>

                        {gpsModalData && (
                            <>
                                <View style={styles.gpsInfoBox}>
                                    <View style={styles.gpsInfoRow}>
                                        <Text style={styles.gpsInfoLabel}>Nama Karyawan</Text>
                                        <Text style={styles.gpsInfoValue}>{gpsModalData.nama}</Text>
                                    </View>
                                    <View style={styles.gpsInfoRow}>
                                        <Text style={styles.gpsInfoLabel}>Jabatan</Text>
                                        <Text style={styles.gpsInfoValue}>{gpsModalData.jabatan}</Text>
                                    </View>
                                    <View style={styles.gpsInfoRow}>
                                        <Text style={styles.gpsInfoLabel}>Jenis & Waktu</Text>
                                        <Text style={styles.gpsInfoValue}>
                                            {gpsModalData.tipe} • {gpsModalData.jam}
                                        </Text>
                                    </View>
                                    <View style={styles.gpsInfoRow}>
                                        <Text style={styles.gpsInfoLabel}>Titik Tercatat</Text>
                                        <Text style={styles.gpsInfoValue}>{gpsModalData.lokasiRaw}</Text>
                                    </View>
                                </View>

                                {gpsModalData.lat !== null && gpsModalData.lng !== null ? (
                                    <>
                                        <View style={styles.mapBoxContainer}>
                                            {Platform.OS === 'web' ? (
                                                React.createElement('iframe', {
                                                    src: `https://www.openstreetmap.org/export/embed.html?bbox=${
                                                        gpsModalData.lng - 0.004
                                                    }%2C${gpsModalData.lat - 0.004}%2C${
                                                        gpsModalData.lng + 0.004
                                                    }%2C${gpsModalData.lat + 0.004}&layer=mapnik&marker=${
                                                        gpsModalData.lat
                                                    }%2C${gpsModalData.lng}`,
                                                    style: {
                                                        width: '100%',
                                                        height: '100%',
                                                        border: 'none',
                                                    },
                                                    loading: 'lazy',
                                                })
                                            ) : (
                                                <View style={styles.mobileMapFallback}>
                                                    <Ionicons name="map" size={44} color="#7e22ce" />
                                                    <Text style={{ fontWeight: 'bold', color: '#1e293b' }}>
                                                        Koordinat GPS Terverifikasi
                                                    </Text>
                                                    <Text style={{ color: '#475569', fontSize: 13 }}>
                                                        Lat: {gpsModalData.lat} | Lng: {gpsModalData.lng}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>

                                        <TouchableOpacity
                                            style={styles.googleMapsBtn}
                                            onPress={() =>
                                                bukaGoogleMaps(gpsModalData.lat!, gpsModalData.lng!)
                                            }
                                        >
                                            <Ionicons name="navigate-circle-outline" size={20} color="#fff" />
                                            <Text style={styles.actionWhiteText}>Buka di Google Maps</Text>
                                        </TouchableOpacity>
                                    </>
                                ) : (
                                    <View style={[styles.mapBoxContainer, { height: 120 }]}>
                                        <View style={styles.mobileMapFallback}>
                                            <Ionicons name="alert-circle-outline" size={32} color="#d97706" />
                                            <Text style={{ color: '#475569', fontSize: 13, textAlign: 'center' }}>
                                                Catatan lama ini belum menyimpan koordinat angka GPS (Latitude/Longitude).
                                            </Text>
                                        </View>
                                    </View>
                                )}
                            </>
                        )}

                        <TouchableOpacity
                            style={styles.closeModalBtn}
                            onPress={() => setGpsModalData(null)}
                        >
                            <Text style={styles.actionWhiteText}>Tutup</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}