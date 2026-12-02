import React, { useState, useEffect, useCallback } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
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

export default function HomeScreen({ navigation }: any) {
    const [nama, setNama] = useState('Memuat...');
    const [jabatan, setJabatan] = useState('-');
    const [waktu, setWaktu] = useState('');
    const [tanggal, setTanggal] = useState('');
    const [hasCheckedIn, setHasCheckedIn] = useState(false);
    const [hasCheckedOut, setHasCheckedOut] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    // Fungsi memuat profil & menyinkronkan status absensi hari ini langsung dari Database Server
    const loadData = useCallback(async () => {
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            const nm = await AsyncStorage.getItem('namaKaryawan');
            const jb = await AsyncStorage.getItem('jabatanKaryawan');

            if (!karyawanId) {
                navigation.replace('Login');
                return;
            }

            if (nm) setNama(nm);
            if (jb) setJabatan(jb);

            // Ambil data absensi terbaru dari server agar akurat lintas HP/Laptop & setelah Logout-Login
            const response = await fetch(`${API_BASE_URL}/api/absensi/`, {
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
            });

            if (response.ok) {
                const allAbsensi = await response.json();
                const list = Array.isArray(allAbsensi) ? allAbsensi : [];
                const todayIso = getLocalIsoDate(new Date());

                // Cari catatan absen khusus milik user yang sedang login pada tanggal hari ini
                const absenHariIni = list.find(
                    (item: any) =>
                        String(item.karyawan) === String(karyawanId) &&
                        String(item.tanggal) === todayIso
                );

                if (absenHariIni) {
                    const sudahIn = Boolean(absenHariIni.jam_masuk);
                    const sudahOut = Boolean(absenHariIni.jam_pulang);

                    setHasCheckedIn(sudahIn);
                    setHasCheckedOut(sudahOut);

                    await AsyncStorage.setItem('hasCheckedIn', sudahIn ? 'true' : 'false');
                    await AsyncStorage.setItem('hasCheckedOut', sudahOut ? 'true' : 'false');
                } else {
                    // Jika belum ada record hari ini di database, paksa reset tombol ke belum check-in
                    setHasCheckedIn(false);
                    setHasCheckedOut(false);
                    await AsyncStorage.setItem('hasCheckedIn', 'false');
                    await AsyncStorage.setItem('hasCheckedOut', 'false');
                }
            } else {
                // Fallback ke penyimpanan lokal hanya jika server gagal merespons
                const checkInStatus = await AsyncStorage.getItem('hasCheckedIn');
                const checkOutStatus = await AsyncStorage.getItem('hasCheckedOut');
                setHasCheckedIn(checkInStatus === 'true');
                setHasCheckedOut(checkOutStatus === 'true');
            }
        } catch (error) {
            console.error('Gagal memuat data:', error);
            const checkInStatus = await AsyncStorage.getItem('hasCheckedIn');
            const checkOutStatus = await AsyncStorage.getItem('hasCheckedOut');
            setHasCheckedIn(checkInStatus === 'true');
            setHasCheckedOut(checkOutStatus === 'true');
        }
    }, [navigation]);

    // Sinkronkan setiap kali layar Home dibuka, kembali dari Kamera, atau habis Login ulang
    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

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
        navigation.navigate('Camera', { tipe });
    };

    // Navigasi ke Halaman Profil (Logout sudah dipindah ke sana)
    const handleKeProfil = () => {
        navigation.navigate('Profil');
    };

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
                                backgroundColor: hasCheckedOut
                                    ? '#e0f2fe'
                                    : hasCheckedIn
                                    ? '#d1fae5'
                                    : '#fee2e2',
                            },
                        ]}
                    >
                        <Ionicons
                            name={
                                hasCheckedOut
                                    ? 'checkmark-done-circle'
                                    : hasCheckedIn
                                    ? 'checkmark-circle'
                                    : 'close-circle'
                            }
                            size={16}
                            color={
                                hasCheckedOut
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
                                    color: hasCheckedOut
                                        ? '#0284c7'
                                        : hasCheckedIn
                                        ? '#059669'
                                        : '#dc2626',
                                },
                            ]}
                        >
                            {hasCheckedOut
                                ? 'Absensi Hari Ini Selesai'
                                : hasCheckedIn
                                ? 'Sudah Check-In Hari Ini'
                                : 'Belum Check-In'}
                        </Text>
                    </View>

                    <View style={styles.absenRow}>
                        {/* Tombol Check-In (Otomatis abu-abu terkunci jika sudah Check-In) */}
                        <TouchableOpacity
                            style={[styles.btnAbsen, hasCheckedIn ? styles.btnDisabled : styles.btnMasuk]}
                            onPress={() => handleAbsen('masuk')}
                            disabled={hasCheckedIn}
                        >
                            <Ionicons
                                name="enter-outline"
                                size={20}
                                color={hasCheckedIn ? '#9ca3af' : '#fff'}
                            />
                            <Text style={[styles.btnAbsenText, hasCheckedIn && { color: '#9ca3af' }]}>
                                Check-In
                            </Text>
                        </TouchableOpacity>

                        {/* Tombol Check-Out (Aktif hanya setelah Check-In dan sebelum Check-Out) */}
                        <TouchableOpacity
                            style={[
                                styles.btnAbsen,
                                !hasCheckedIn || hasCheckedOut ? styles.btnDisabled : styles.btnPulang,
                            ]}
                            onPress={() => handleAbsen('pulang')}
                            disabled={!hasCheckedIn || hasCheckedOut}
                        >
                            <Ionicons
                                name="exit-outline"
                                size={20}
                                color={!hasCheckedIn || hasCheckedOut ? '#9ca3af' : '#fff'}
                            />
                            <Text
                                style={[
                                    styles.btnAbsenText,
                                    (!hasCheckedIn || hasCheckedOut) && { color: '#9ca3af' },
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