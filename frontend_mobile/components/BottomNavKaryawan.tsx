import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

type Props = {
    navigation: any;
    activeTab: 'Home' | 'Riwayat' | 'Informasi' | 'Profil';
};

const extractId = (val: any) => {
    if (val && typeof val === 'object') {
        return String(val.id ?? '');
    }
    return String(val ?? '');
};

export default function BottomNavKaryawan({ navigation, activeTab }: Props) {
    const [unreadRiwayat, setUnreadRiwayat] = useState<number>(0);
    const [unreadInformasi, setUnreadInformasi] = useState<number>(0);

    const syncNotifications = useCallback(async () => {
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            if (!karyawanId) return;

            const timestamp = Date.now();
            const headers = {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true',
            };

            const [resPengajuan, resInformasi] = await Promise.all([
                fetch(`${API_BASE_URL}/api/pengajuan/?_t=${timestamp}`, { headers }),
                fetch(`${API_BASE_URL}/api/informasi/?_t=${timestamp}`, { headers }),
            ]);

            // 1. Cek Notifikasi Pengajuan (Disetujui / Ditolak) untuk tab Riwayat
            if (resPengajuan.ok) {
                const rawPengajuan = await resPengajuan.json();
                const listPengajuan = Array.isArray(rawPengajuan)
                    ? rawPengajuan
                    : Array.isArray(rawPengajuan?.results)
                    ? rawPengajuan.results
                    : [];

                const myProcessedList = listPengajuan.filter((item: any) => {
                    const isMine = extractId(item.karyawan) === String(karyawanId);
                    const statusNorm = String(item.status || '').trim().toLowerCase();
                    const isProcessed =
                        statusNorm === 'disetujui' ||
                        statusNorm === 'diterima' ||
                        statusNorm === 'ditolak';
                    return isMine && isProcessed;
                });

                const currentSigs = myProcessedList.map(
                    (item: any) => `${item.id}:${String(item.status || '').trim().toLowerCase()}`
                );

                const seenKey = `seenPengajuanSigs_${karyawanId}`;

                if (activeTab === 'Riwayat') {
                    await AsyncStorage.setItem(seenKey, JSON.stringify(currentSigs));
                    setUnreadRiwayat(0);
                } else {
                    const storedSeenRaw = await AsyncStorage.getItem(seenKey);
                    const seenSigs: string[] = storedSeenRaw ? JSON.parse(storedSeenRaw) : [];
                    const unseenCount = currentSigs.filter(
                        (sig: string) => !seenSigs.includes(sig)
                    ).length;
                    setUnreadRiwayat(unseenCount);
                }
            }

            // 2. Cek Notifikasi Pengumuman Baru untuk tab Informasi
            if (resInformasi.ok) {
                const rawInfo = await resInformasi.json();
                const listInfo = Array.isArray(rawInfo?.data)
                    ? rawInfo.data
                    : Array.isArray(rawInfo)
                    ? rawInfo
                    : [];

                const currentInfoIds = listInfo.map((item: any) => String(item.id));
                const seenInfoKey = `seenInformasiIds_${karyawanId}`;

                if (activeTab === 'Informasi') {
                    await AsyncStorage.setItem(seenInfoKey, JSON.stringify(currentInfoIds));
                    setUnreadInformasi(0);
                } else {
                    const storedInfoRaw = await AsyncStorage.getItem(seenInfoKey);
                    const seenInfoIds: string[] = storedInfoRaw ? JSON.parse(storedInfoRaw) : [];
                    const unseenInfoCount = currentInfoIds.filter(
                        (id: string) => !seenInfoIds.includes(id)
                    ).length;
                    setUnreadInformasi(unseenInfoCount);
                }
            }
        } catch (error) {
            console.error('Gagal memeriksa notifikasi bottom nav:', error);
        }
    }, [activeTab]);

    useFocusEffect(
        useCallback(() => {
            syncNotifications();
        }, [syncNotifications])
    );

    useEffect(() => {
        syncNotifications();

        const interval = setInterval(() => {
            syncNotifications();
        }, 3000);

        const appStateSub = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') {
                syncNotifications();
            }
        });

        const handleVisibilityChange = () => {
            if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
                syncNotifications();
            }
        };

        if (Platform.OS === 'web' && typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleVisibilityChange);
        }

        return () => {
            clearInterval(interval);
            appStateSub.remove();
            if (Platform.OS === 'web' && typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleVisibilityChange);
            }
        };
    }, [syncNotifications]);

    const menus = [
        { name: 'Home', label: 'Home', iconActive: 'home', iconInactive: 'home-outline', badge: 0 },
        {
            name: 'Riwayat',
            label: 'Riwayat',
            iconActive: 'time',
            iconInactive: 'time-outline',
            badge: unreadRiwayat,
        },
        {
            name: 'Informasi',
            label: 'Informasi',
            iconActive: 'newspaper',
            iconInactive: 'newspaper-outline',
            badge: unreadInformasi,
        },
        { name: 'Profil', label: 'Profil', iconActive: 'person', iconInactive: 'person-outline', badge: 0 },
    ] as const;

    return (
        <View style={styles.bottomNav}>
            {menus.map((item) => {
                const isActive = activeTab === item.name;
                return (
                    <TouchableOpacity
                        key={item.name}
                        style={styles.navItem}
                        onPress={() => navigation.navigate(item.name)}
                    >
                        <View style={styles.iconWrapper}>
                            <Ionicons
                                name={isActive ? item.iconActive : item.iconInactive}
                                size={24}
                                color={isActive ? '#0284c7' : '#9ca3af'}
                            />
                            {item.badge > 0 && (
                                <View style={styles.badgeContainer}>
                                    <Text style={styles.badgeText}>
                                        {item.badge > 9 ? '9+' : item.badge}
                                    </Text>
                                </View>
                            )}
                        </View>
                        <Text style={[styles.navText, isActive && styles.navTextActive]}>
                            {item.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    bottomNav: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        elevation: 10,
    },
    navItem: { alignItems: 'center', flex: 1 },
    iconWrapper: {
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeContainer: {
        position: 'absolute',
        top: -4,
        right: -10,
        backgroundColor: '#ef4444',
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        paddingHorizontal: 4,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: '#ffffff',
    },
    badgeText: {
        color: '#ffffff',
        fontSize: 10,
        fontWeight: 'bold',
        lineHeight: 12,
    },
    navText: { fontSize: 11, marginTop: 4, color: '#9ca3af' },
    navTextActive: { color: '#0284c7', fontWeight: 'bold' },
});