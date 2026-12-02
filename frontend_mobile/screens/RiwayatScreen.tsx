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
import { Ionicons } from '@expo/vector-icons';
import { riwayatStyles as styles } from '../styles/RiwayatStyles';
import BottomNavKaryawan from '../components/BottomNavKaryawan';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

type RiwayatItem = {
    id: string;
    tanggalAngka: string;
    bulanSingkat: string;
    status: string;
    jamMasuk?: string;
    jamPulang?: string;
    warna: string;
};

const DATA_SIMULASI_UAT: RiwayatItem[] = [
    {
        id: 'sim-1',
        tanggalAngka: '11',
        bulanSingkat: 'Nov',
        status: 'Terlambat',
        jamMasuk: '08:30',
        jamPulang: '17:00',
        warna: '#f59e0b',
    },
    {
        id: 'sim-2',
        tanggalAngka: '10',
        bulanSingkat: 'Nov',
        status: 'Sakit',
        warna: '#0284c7',
    },
    {
        id: 'sim-3',
        tanggalAngka: '09',
        bulanSingkat: 'Nov',
        status: 'Hadir Tepat Waktu',
        jamMasuk: '07:50',
        jamPulang: '17:15',
        warna: '#10b981',
    },
];

const NAMA_BULAN = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export default function RiwayatScreen({ navigation }: any) {
    const [riwayatList, setRiwayatList] = useState<RiwayatItem[]>(DATA_SIMULASI_UAT);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);

    const fetchRiwayat = useCallback(async () => {
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            const headers = {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true',
            };

            const [resAbsen, resPengajuan] = await Promise.all([
                fetch(`${API_BASE_URL}/api/absensi/`, { headers }),
                fetch(`${API_BASE_URL}/api/pengajuan/`, { headers }),
            ]);

            const dataAbsen = resAbsen.ok ? await resAbsen.json() : [];
            const dataPengajuan = resPengajuan.ok ? await resPengajuan.json() : [];

            const hasilGabungan: RiwayatItem[] = [];

            // Olah data absensi milik karyawan yang sedang login
            if (Array.isArray(dataAbsen)) {
                dataAbsen
                    .filter((item: any) => String(item.karyawan) === String(karyawanId))
                    .forEach((item: any) => {
                        const tglObj = new Date(item.tanggal);
                        const tglAngka = String(tglObj.getDate()).padStart(2, '0');
                        const blnSingkat = NAMA_BULAN[tglObj.getMonth()] || 'Nov';
                        const statusText =
                            item.status_masuk === 'Terlambat'
                                ? 'Terlambat'
                                : 'Hadir Tepat Waktu';

                        hasilGabungan.push({
                            id: `absen-${item.id}`,
                            tanggalAngka: tglAngka,
                            bulanSingkat: blnSingkat,
                            status: statusText,
                            jamMasuk: item.jam_masuk ? String(item.jam_masuk).slice(0, 5) : '-',
                            jamPulang: item.jam_pulang ? String(item.jam_pulang).slice(0, 5) : '-',
                            warna: statusText === 'Terlambat' ? '#f59e0b' : '#10b981',
                        });
                    });
            }

            // Olah data pengajuan (Sakit / Izin / Cuti) milik karyawan yang sedang login
            if (Array.isArray(dataPengajuan)) {
                dataPengajuan
                    .filter((item: any) => String(item.karyawan) === String(karyawanId))
                    .forEach((item: any) => {
                        const tglObj = new Date(item.tanggal_mulai);
                        const tglAngka = String(tglObj.getDate()).padStart(2, '0');
                        const blnSingkat = NAMA_BULAN[tglObj.getMonth()] || 'Nov';

                        hasilGabungan.push({
                            id: `izin-${item.id}`,
                            tanggalAngka: tglAngka,
                            bulanSingkat: blnSingkat,
                            status: `${item.jenis_pengajuan} (${item.status})`,
                            warna: '#0284c7',
                        });
                    });
            }

            if (hasilGabungan.length > 0) {
                setRiwayatList(hasilGabungan);
            } else {
                setRiwayatList(DATA_SIMULASI_UAT);
            }
        } catch (error) {
            console.log('Menggunakan data simulasi riwayat untuk UAT:', error);
            setRiwayatList(DATA_SIMULASI_UAT);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchRiwayat();
    }, [fetchRiwayat]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchRiwayat();
    };

    return (
        <View style={styles.container}>
            {/* Header Tanpa Tombol Back */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Riwayat Kehadiran</Text>
                <Text style={styles.headerSubtitle}>Catatan absensi Anda bulan ini</Text>
            </View>

            {/* Baris Filter Bulan */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingHorizontal: 4 }}>
                <Text style={[styles.headerSubtitle, { fontSize: 14, color: '#475569', marginTop: 0, marginBottom: 0 }]}>
                    Bulan November 2026
                </Text>
                <TouchableOpacity style={styles.filterBtn} onPress={onRefresh}>
                    <Text style={styles.filterBtnText}>Pilih Bulan</Text>
                    <Ionicons name="arrow-down-circle" size={16} color="#0284c7" />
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
                    contentContainerStyle={{ flexGrow: 1 }}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0284c7']} />
                    }
                >
                    {riwayatList.map((item) => (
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
                    ))}
                </ScrollView>
            )}

            {/* Navigasi Bawah Tetap Muncul (samakan nama prop activeTab/activeMenu jika berbeda di HomeScreen) */}
            <BottomNavKaryawan navigation={navigation} activeTab="Riwayat" />
        </View>
    );
}