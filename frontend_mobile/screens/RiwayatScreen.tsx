import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { riwayatStyles as styles } from '../styles/RiwayatStyles';
import BottomNavKaryawan from '../components/BottomNavKaryawan';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

type RiwayatItem = {
    id: string;
    tanggalSort: string;
    tanggalAngka: string;
    bulanSingkat: string;
    status: string;
    keteranganRentang?: string;
    jamMasuk?: string;
    jamPulang?: string;
    warna: string;
};

const NAMA_BULAN = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const NAMA_BULAN_LENGKAP = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function RiwayatScreen({ navigation }: any) {
    const [riwayatList, setRiwayatList] = useState<RiwayatItem[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);

    const now = new Date();
    const labelBulanTahun = `Bulan ${NAMA_BULAN_LENGKAP[now.getMonth()]} ${now.getFullYear()}`;

    const fetchRiwayat = useCallback(async () => {
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            if (!karyawanId) {
                navigation.replace('Login');
                return;
            }

            const timestamp = Date.now();
            const headers = {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true',
            };

            const [resAbsen, resPengajuan] = await Promise.all([
                fetch(`${API_BASE_URL}/api/absensi/?_t=${timestamp}`, { headers }),
                fetch(`${API_BASE_URL}/api/pengajuan/?_t=${timestamp}`, { headers }),
            ]);

            const dataAbsen = resAbsen.ok ? await resAbsen.json() : [];
            const dataPengajuan = resPengajuan.ok ? await resPengajuan.json() : [];

            const hasilGabungan: RiwayatItem[] = [];

            // 1. Olah data absensi milik karyawan yang sedang login
            if (Array.isArray(dataAbsen)) {
                dataAbsen
                    .filter((item: any) => String(item.karyawan) === String(karyawanId))
                    .forEach((item: any) => {
                        const rawTgl = String(item.tanggal || '').slice(0, 10);
                        const parts = rawTgl.split('-');
                        const tglAngka = parts[2] || '01';
                        const blnIdx = parts[1] ? parseInt(parts[1], 10) - 1 : 0;
                        const blnSingkat = NAMA_BULAN[blnIdx] || 'Des';
                        const statusText =
                            item.status_masuk === 'Terlambat'
                                ? 'Terlambat'
                                : 'Hadir Tepat Waktu';

                        hasilGabungan.push({
                            id: `absen-${item.id}`,
                            tanggalSort: rawTgl,
                            tanggalAngka: tglAngka,
                            bulanSingkat: blnSingkat,
                            status: statusText,
                            jamMasuk: item.jam_masuk ? String(item.jam_masuk).slice(0, 5) : '-',
                            jamPulang: item.jam_pulang ? String(item.jam_pulang).slice(0, 5) : '-',
                            warna: statusText === 'Terlambat' ? '#f59e0b' : '#10b981',
                        });
                    });
            }

            // 2. Olah data pengajuan (Sakit / Izin / Cuti) milik karyawan yang sedang login
            if (Array.isArray(dataPengajuan)) {
                const myPengajuan = dataPengajuan.filter(
                    (item: any) => String(item.karyawan) === String(karyawanId)
                );

                // Tandai seluruh pengajuan yang sudah Disetujui/Ditolak sebagai sudah dilihat
                const processedSigs = myPengajuan
                    .filter((item: any) => {
                        const s = String(item.status || '').trim().toLowerCase();
                        return s === 'disetujui' || s === 'diterima' || s === 'ditolak';
                    })
                    .map((item: any) => `${item.id}:${String(item.status || '').trim().toLowerCase()}`);

                await AsyncStorage.setItem(
                    `seenPengajuanSigs_${karyawanId}`,
                    JSON.stringify(processedSigs)
                );

                myPengajuan.forEach((item: any) => {
                    const rawTgl = String(item.tanggal_mulai || '').slice(0, 10);
                    const parts = rawTgl.split('-');
                    const tglAngka = parts[2] || '01';
                    const blnIdx = parts[1] ? parseInt(parts[1], 10) - 1 : 0;
                    const blnSingkat = NAMA_BULAN[blnIdx] || 'Des';

                    const statusNorm = String(item.status || '').trim().toLowerCase();
                    const warnaStatus =
                        statusNorm === 'disetujui' || statusNorm === 'diterima'
                            ? '#059669'
                            : statusNorm === 'ditolak'
                            ? '#dc2626'
                            : '#0284c7';

                    hasilGabungan.push({
                        id: `izin-${item.id}`,
                        tanggalSort: rawTgl,
                        tanggalAngka: tglAngka,
                        bulanSingkat: blnSingkat,
                        status: `${item.jenis_pengajuan} (${item.status})`,
                        keteranganRentang: `${item.tanggal_mulai} s/d ${item.tanggal_selesai}`,
                        warna: warnaStatus,
                    });
                });
            }

            hasilGabungan.sort((a, b) => b.tanggalSort.localeCompare(a.tanggalSort));
            setRiwayatList(hasilGabungan);
        } catch (error) {
            console.error('Gagal memuat riwayat:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [navigation]);

    useFocusEffect(
        useCallback(() => {
            fetchRiwayat();
        }, [fetchRiwayat])
    );

    useEffect(() => {
        const interval = setInterval(() => {
            fetchRiwayat();
        }, 3000);
        return () => clearInterval(interval);
    }, [fetchRiwayat]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchRiwayat();
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Riwayat Kehadiran</Text>
                <Text style={styles.headerSubtitle}>Catatan absensi & status pengajuan Anda</Text>
            </View>

            {/* Baris Info Bulan */}
            <View
                style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                    paddingHorizontal: 4,
                }}
            >
                <Text
                    style={[
                        styles.headerSubtitle,
                        { fontSize: 14, color: '#475569', marginTop: 0, marginBottom: 0 },
                    ]}
                >
                    {labelBulanTahun}
                </Text>
                <TouchableOpacity style={styles.filterBtn} onPress={onRefresh}>
                    <Text style={styles.filterBtnText}>Segarkan</Text>
                    <Ionicons name="refresh-circle" size={16} color="#0284c7" />
                </TouchableOpacity>
            </View>

            {/* Daftar Kartu Riwayat */}
            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 24 }}>
                    <ActivityIndicator size="large" color="#0284c7" />
                </View>
            ) : (
                <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{ flexGrow: 1, paddingBottom: 95 }}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0284c7']} />
                    }
                >
                    {riwayatList.length === 0 ? (
                        <View style={{ alignItems: 'center', marginTop: 40 }}>
                            <Ionicons name="document-text-outline" size={40} color="#94a3b8" />
                            <Text style={{ color: '#64748b', marginTop: 8 }}>
                                Belum ada riwayat absensi atau pengajuan.
                            </Text>
                        </View>
                    ) : (
                        riwayatList.map((item) => (
                            <View
                                key={item.id}
                                style={[styles.card, { borderLeftColor: item.warna }]}
                            >
                                <View style={styles.dateBox}>
                                    <Text style={styles.dateDay}>{item.tanggalAngka}</Text>
                                    <Text style={styles.dateMonth}>{item.bulanSingkat}</Text>
                                </View>

                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.statusText, { color: item.warna }]}>
                                        {item.status}
                                    </Text>

                                    {item.keteranganRentang && (
                                        <View style={styles.timeRow}>
                                            <Ionicons name="calendar-outline" size={14} color="#64748b" />
                                            <Text style={styles.timeText}>{item.keteranganRentang}</Text>
                                        </View>
                                    )}

                                    {item.jamMasuk && (
                                        <View style={styles.timeRow}>
                                            <Ionicons name="log-in-outline" size={14} color="#64748b" />
                                            <Text style={styles.timeText}>Masuk: {item.jamMasuk}</Text>
                                        </View>
                                    )}

                                    {item.jamPulang && (
                                        <View style={styles.timeRow}>
                                            <Ionicons name="log-out-outline" size={14} color="#64748b" />
                                            <Text style={styles.timeText}>Pulang: {item.jamPulang}</Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        ))
                    )}
                </ScrollView>
            )}

            <BottomNavKaryawan navigation={navigation} activeTab="Riwayat" />
        </View>
    );
}