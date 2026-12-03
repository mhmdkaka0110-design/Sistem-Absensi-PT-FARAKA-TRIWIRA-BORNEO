import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { informasiStyles as styles } from '../styles/InformasiStyles';
import BottomNavKaryawan from '../components/BottomNavKaryawan';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

export default function InformasiScreen({ navigation }: any) {
    const [infoList, setInfoList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const ambilInformasi = useCallback(async () => {
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            const timestamp = Date.now();
            const response = await fetch(`${API_BASE_URL}/api/informasi/?_t=${timestamp}`, {
                headers: { 'ngrok-skip-browser-warning': 'true' },
            });
            const data = await response.json();
            if (data.status === 'sukses' && Array.isArray(data.data)) {
                setInfoList(data.data);

                // Tandai seluruh pengumuman sebagai sudah dibaca begitu halaman Informasi dibuka
                if (karyawanId) {
                    const allIds = data.data.map((item: any) => String(item.id));
                    await AsyncStorage.setItem(
                        `seenInformasiIds_${karyawanId}`,
                        JSON.stringify(allIds)
                    );
                }
            }
        } catch (error) {
            console.error('Gagal mengambil informasi:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            ambilInformasi();
        }, [ambilInformasi])
    );

    useEffect(() => {
        const interval = setInterval(() => {
            ambilInformasi();
        }, 3000);
        return () => clearInterval(interval);
    }, [ambilInformasi]);

    const onRefresh = () => {
        setRefreshing(true);
        ambilInformasi();
    };

    const renderItem = ({ item }: any) => {
        const tanggalTampil =
            item.tanggal || (item.dibuat_pada ? String(item.dibuat_pada).slice(0, 10) : '');

        return (
            <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#0284c7' }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={[styles.cardTitle, { color: '#0284c7', flex: 1 }]}>{item.judul}</Text>
                    <Text style={styles.cardDate}>{tanggalTampil}</Text>
                </View>
                <Text style={styles.cardBody}>{item.isi}</Text>
            </View>
        );
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#f4f6f9' }}>
            <View style={[styles.header, { backgroundColor: '#0284c7', paddingTop: 50 }]}>
                <Text style={styles.headerTitle}>Informasi & Pengumuman</Text>
                <Text style={styles.headerSubtitle}>Pemberitahuan resmi dari Admin / HRD</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#0284c7" style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={infoList}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderItem}
                    contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0284c7']} />
                    }
                    ListEmptyComponent={
                        <Text style={{ textAlign: 'center', color: '#94a3b8', marginTop: 40 }}>
                            Belum ada pengumuman terbaru.
                        </Text>
                    }
                />
            )}

            <BottomNavKaryawan navigation={navigation} activeTab="Informasi" />
        </View>
    );
}