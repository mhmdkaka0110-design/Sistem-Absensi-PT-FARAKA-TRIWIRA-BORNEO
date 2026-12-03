import React, { useState, useEffect, useCallback } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    RefreshControl,
    AppState,
    Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { homeStyles as styles } from '../styles/HomeStyles';
import BottomNavKaryawan from '../components/BottomNavKaryawan';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

const getLocalIsoDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const extractId = (val: any) => {
    if (val && typeof val === 'object') {
        return String(val.id ?? '');
    }
    return String(val ?? '');
};

export default function HomeScreen({ navigation }: any) {
    const [nama, setNama] = useState('Memuat...');
    const [jabatan, setJabatan] = useState('-');
    const [waktu, setWaktu] = useState('');
    const [tanggal, setTanggal] = useState('');
    const [hasCheckedIn, setHasCheckedIn] = useState(false);
    const [hasCheckedOut, setHasCheckedOut] = useState(false);
    const [pengajuanAktif, setPengajuanAktif] = useState<any>(null);
    const [refreshing, setRefreshing] = useState(false);

    // Sinkronisasi real-time status absensi & pengajuan disetujui hari ini dari Server
    const loadData = useCallback(async () => {
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            const nikStored = await AsyncStorage.getItem('nikKaryawan');
            const nm = await AsyncStorage.getItem('namaKaryawan');
            const jb = await AsyncStorage.getItem('jabatanKaryawan');

            if (!karyawanId) {
                navigation.replace('Login');
                return;
            }

            if (nm) setNama(nm);
            if (jb) setJabatan(jb);

            // Gunakan query timestamp ?_t= agar selalu fresh tanpa memicu error CORS preflight
            const timestamp = Date.now();
            const headers = {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true',
            };

            const [resAbsensi, resPengajuan] = await Promise.all([
                fetch(`${API_BASE_URL}/api/absensi/?_t=${timestamp}`, { headers }),
                fetch(`${API_BASE_URL}/api/pengajuan/?_t=${timestamp}`, { headers }),
            ]);

            const todayIso = getLocalIsoDate(new Date());

            // 1. Cek apakah ada pengajuan Cuti / Izin / Sakit yang Disetujui pada tanggal hari ini
            if (resPengajuan.ok) {
                const rawPengajuan = await resPengajuan.json();
                const listPengajuan = Array.isArray(rawPengajuan)
                    ? rawPengajuan
                    : Array.isArray(rawPengajuan?.results)
                    ? rawPengajuan.results
                    : [];

                const aktifHariIni = listPengajuan.find((item: any) => {
                    const isSameUser =
                        extractId(item.karyawan) === String(karyawanId) ||
                        (item.karyawan_id && String(item.karyawan_id) === String(karyawanId)) ||
                        (nikStored &&
                            item.nik_karyawan &&
                            String(item.nik_karyawan) === String(nikStored));

                    const statusNorm = String(item.status || '').trim().toLowerCase();
                    const isApproved = statusNorm === 'disetujui' || statusNorm === 'diterima';

                    const mulai = String(item.tanggal_mulai || '').slice(0, 10);
                    const selesai = String(item.tanggal_selesai || '').slice(0, 10);
                    const isWithinDate = Boolean(mulai && selesai && mulai <= todayIso && selesai >= todayIso);

                    return isSameUser && isApproved && isWithinDate;
                });

                if (aktifHariIni) {
                    setPengajuanAktif(aktifHariIni);
                    await AsyncStorage.setItem('pengajuanAktifHariIni', JSON.stringify(aktifHariIni));
                } else {
                    setPengajuanAktif(null);
                    await AsyncStorage.removeItem('pengajuanAktifHariIni');
                }
            } else {
                const cachedPengajuan = await AsyncStorage.getItem('pengajuanAktifHariIni');
                if (cachedPengajuan) {
                    const parsed = JSON.parse(cachedPengajuan);
                    const mulai = String(parsed.tanggal_mulai || '').slice(0, 10);
                    const selesai = String(parsed.tanggal_selesai || '').slice(0, 10);
                    if (mulai <= todayIso && selesai >= todayIso) {
                        setPengajuanAktif(parsed);
                    } else {
                        setPengajuanAktif(null);
                    }
                }
            }

            // 2. Sinkronkan status Check-In & Check-Out hari ini
            if (resAbsensi.ok) {
                const rawAbsensi = await resAbsensi.json();
                const list = Array.isArray(rawAbsensi)
                    ? rawAbsensi
                    : Array.isArray(rawAbsensi?.results)
                    ? rawAbsensi.results
                    : [];

                const absenHariIni = list.find(
                    (item: any) =>
                        extractId(item.karyawan) === String(karyawanId) &&
                        String(item.tanggal || '').slice(0, 10) === todayIso
                );

                if (absenHariIni) {
                    const sudahIn = Boolean(absenHariIni.jam_masuk);
                    const sudahOut = Boolean(absenHariIni.jam_pulang);

                    setHasCheckedIn(sudahIn);
                    setHasCheckedOut(sudahOut);

                    await AsyncStorage.setItem('hasCheckedIn', sudahIn ? 'true' : 'false');
                    await AsyncStorage.setItem('hasCheckedOut', sudahOut ? 'true' : 'false');
                } else {
                    setHasCheckedIn(false);
                    setHasCheckedOut(false);
                    await AsyncStorage.setItem('hasCheckedIn', 'false');
                    await AsyncStorage.setItem('hasCheckedOut', 'false');
                }
            } else {
                const checkInStatus = await AsyncStorage.getItem('hasCheckedIn');
                const checkOutStatus = await AsyncStorage.getItem('hasCheckedOut');
                setHasCheckedIn(checkInStatus === 'true');
                setHasCheckedOut(checkOutStatus === 'true');
            }
        } catch (error) {
            console.error('Gagal memuat data:', error);
            const todayIso = getLocalIsoDate(new Date());
            const cachedPengajuan = await AsyncStorage.getItem('pengajuanAktifHariIni');
            if (cachedPengajuan) {
                const parsed = JSON.parse(cachedPengajuan);
                const mulai = String(parsed.tanggal_mulai || '').slice(0, 10);
                const selesai = String(parsed.tanggal_selesai || '').slice(0, 10);
                if (mulai <= todayIso && selesai >= todayIso) {
                    setPengajuanAktif(parsed);
                }
            }
            const checkInStatus = await AsyncStorage.getItem('hasCheckedIn');
            const checkOutStatus = await AsyncStorage.getItem('hasCheckedOut');
            setHasCheckedIn(checkInStatus === 'true');
            setHasCheckedOut(checkOutStatus === 'true');
        }
    }, [navigation]);

    // Sinkronkan saat layar Home dibuka atau kembali dari menu lain
    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    // Silent Auto-Sync Real-Time tiap 3 detik + saat pindah tab browser / buka aplikasi
    useEffect(() => {
        const autoSyncInterval = setInterval(() => {
            loadData();
        }, 3000);

        const appStateSub = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') {
                loadData();
            }
        });

        const handleVisibilityChange = () => {
            if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
                loadData();
            }
        };

        if (Platform.OS === 'web' && typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleVisibilityChange);
        }

        return () => {
            clearInterval(autoSyncInterval);
            appStateSub.remove();
            if (Platform.OS === 'web' && typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleVisibilityChange);
            }
        };
    }, [loadData]);

    // Efek Jam Real-time
    useEffect(() => {
        const updateClock = () => {
            const now = new Date();
            const jam = now.getHours().toString().padStart(2, '0');
            const menit = now.getMinutes().toString().padStart(2, '0');
            const detik = now.getSeconds().toString().padStart(2, '0');
            setWaktu(`${jam}.${menit}.${detik}`);

            const hariArr = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
            const bulanArr = [
                'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
            ];
            const hari = hariArr[now.getDay()];
            const tgl = now.getDate();
            const bulan = bulanArr[now.getMonth()];
            const tahun = now.getFullYear();
            setTanggal(`${hari}, ${tgl} ${bulan} ${tahun}`);
        };

        updateClock();
        const interval = setInterval(updateClock, 1000);
        return () => clearInterval(interval);
    }, []);

    // Fitur Tarik ke Bawah untuk Refresh
    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadData().finally(() => setRefreshing(false));
    }, [loadData]);

    // Navigasi ke Kamera
    const handleAbsen = (tipe: string) => {
        if (pengajuanAktif) return;
        navigation.navigate('Camera', { tipe });
    };

    // Navigasi ke Halaman Profil
    const handleKeProfil = () => {
        navigation.navigate('Profil');
    };

    const isSedangCutiIzinSakit = Boolean(pengajuanAktif);
    const isCheckInDisabled = hasCheckedIn || isSedangCutiIzinSakit;
    const isCheckOutDisabled = !hasCheckedIn || hasCheckedOut || isSedangCutiIzinSakit;

    return (
        <SafeAreaView style={styles.safeArea}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* 1. HEADER BIRU */}
                <View style={styles.headerBackground}>
                    <View style={styles.headerTop}>
                        <View style={styles.avatarContainer}>
                            <Ionicons name="person" size={30} color="#0284c7" />
                        </View>
                        <View style={styles.userInfo}>
                            <Text style={styles.greetingText}>Selamat Datang,</Text>
                            <Text style={styles.namaText}>{nama}</Text>
                            <Text style={styles.jabatanText}>{jabatan}</Text>
                        </View>
                        <TouchableOpacity onPress={handleKeProfil}>
                            <Ionicons name="log-out-outline" size={28} color="#0284c7" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 2. KARTU STATUS ABSENSI */}
                <View style={styles.statusCard}>
                    <Text style={styles.clockText}>{waktu || '00.00.00'}</Text>
                    <Text style={styles.dateText}>{tanggal || 'Memuat tanggal...'}</Text>

                    <View
                        style={[
                            styles.statusBadge,
                            {
                                backgroundColor: isSedangCutiIzinSakit
                                    ? '#fef3c7'
                                    : hasCheckedOut
                                    ? '#e0f2fe'
                                    : hasCheckedIn
                                    ? '#d1fae5'
                                    : '#fee2e2',
                            },
                        ]}
                    >
                        <Ionicons
                            name={
                                isSedangCutiIzinSakit
                                    ? 'information-circle'
                                    : hasCheckedOut
                                    ? 'checkmark-done-circle'
                                    : hasCheckedIn
                                    ? 'checkmark-circle'
                                    : 'close-circle'
                            }
                            size={16}
                            color={
                                isSedangCutiIzinSakit
                                    ? '#d97706'
                                    : hasCheckedOut
                                    ? '#0284c7'
                                    : hasCheckedIn
                                    ? '#059669'
                                    : '#dc2626'
                            }
                        />
                        <Text
                            style={[
                                styles.statusBadgeText,
                                {
                                    color: isSedangCutiIzinSakit
                                        ? '#d97706'
                                        : hasCheckedOut
                                        ? '#0284c7'
                                        : hasCheckedIn
                                        ? '#059669'
                                        : '#dc2626',
                                },
                            ]}
                        >
                            {isSedangCutiIzinSakit
                                ? `Anda Sedang ${pengajuanAktif.jenis_pengajuan} (Disetujui)`
                                : hasCheckedOut
                                ? 'Absensi Hari Ini Selesai'
                                : hasCheckedIn
                                ? 'Sudah Check-In Hari Ini'
                                : 'Belum Check-In'}
                        </Text>
                    </View>

                    {/* Keterangan Otomatis jika Pengajuan Cuti / Izin / Sakit Disetujui */}
                    {isSedangCutiIzinSakit && (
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
                                    {pengajuanAktif.jenis_pengajuan}
                                </Text>{' '}
                                ({pengajuanAktif.tanggal_mulai} s/d {pengajuanAktif.tanggal_selesai})
                                yang telah disetujui. Tombol Check-In dan Check-Out tidak dapat
                                digunakan.
                            </Text>
                        </View>
                    )}

                    <View style={styles.absenRow}>
                        {/* Tombol Check-In */}
                        <TouchableOpacity
                            style={[
                                styles.btnAbsen,
                                isCheckInDisabled ? styles.btnDisabled : styles.btnMasuk,
                            ]}
                            onPress={() => handleAbsen('masuk')}
                            disabled={isCheckInDisabled}
                        >
                            <Ionicons
                                name="enter-outline"
                                size={20}
                                color={isCheckInDisabled ? '#9ca3af' : '#fff'}
                            />
                            <Text
                                style={[
                                    styles.btnAbsenText,
                                    isCheckInDisabled && { color: '#9ca3af' },
                                ]}
                            >
                                Check-In
                            </Text>
                        </TouchableOpacity>

                        {/* Tombol Check-Out */}
                        <TouchableOpacity
                            style={[
                                styles.btnAbsen,
                                isCheckOutDisabled ? styles.btnDisabled : styles.btnPulang,
                            ]}
                            onPress={() => handleAbsen('pulang')}
                            disabled={isCheckOutDisabled}
                        >
                            <Ionicons
                                name="exit-outline"
                                size={20}
                                color={isCheckOutDisabled ? '#9ca3af' : '#fff'}
                            />
                            <Text
                                style={[
                                    styles.btnAbsenText,
                                    isCheckOutDisabled && { color: '#9ca3af' },
                                ]}
                            >
                                Check-Out
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 3. MENU PENGAJUAN */}
                <View style={styles.menuContainer}>
                    <Text style={styles.sectionTitle}>Pengajuan Khusus</Text>
                    <View style={styles.gridRow}>
                        {/* Cuti */}
                        <TouchableOpacity
                            style={styles.gridItem}
                            onPress={() => navigation.navigate('PengajuanCuti')}
                        >
                            <View style={[styles.iconBox, { backgroundColor: '#f3e8ff' }]}>
                                <Ionicons name="calendar-outline" size={28} color="#9333ea" />
                            </View>
                            <Text style={styles.gridLabel}>Cuti</Text>
                        </TouchableOpacity>

                        {/* Sakit */}
                        <TouchableOpacity
                            style={styles.gridItem}
                            onPress={() => navigation.navigate('PengajuanSakit')}
                        >
                            <View style={[styles.iconBox, { backgroundColor: '#fee2e2' }]}>
                                <Ionicons name="medkit-outline" size={28} color="#dc2626" />
                            </View>
                            <Text style={styles.gridLabel}>Sakit</Text>
                        </TouchableOpacity>

                        {/* Izin */}
                        <TouchableOpacity
                            style={styles.gridItem}
                            onPress={() => navigation.navigate('PengajuanIzin')}
                        >
                            <View style={[styles.iconBox, { backgroundColor: '#fef3c7' }]}>
                                <Ionicons name="document-text-outline" size={28} color="#d97706" />
                            </View>
                            <Text style={styles.gridLabel}>Izin</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            {/* 4. BOTTOM NAVIGATION */}
            <BottomNavKaryawan navigation={navigation} activeTab="Home" />
        </SafeAreaView>
    );
}