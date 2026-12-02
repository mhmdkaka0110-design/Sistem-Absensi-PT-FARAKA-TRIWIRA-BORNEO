import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { informasiStyles as styles } from '../styles/InformasiStyles';
import BottomNavKaryawan from '../components/BottomNavKaryawan';

export default function InformasiScreen({ navigation }: any) {
    const [infoList, setInfoList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        ambilInformasi();
    }, []);

    const ambilInformasi = async () => {
        setLoading(true);
        try {
            // Sesuaikan IP laptop Kaka yang aktif
            const response = await fetch('https://kakajong.pythonanywhere.com/api/informasi/', {
    headers: { 'ngrok-skip-browser-warning': 'true' }
});
            const data = await response.json();
            if (data.status === 'sukses') {
                setInfoList(data.data);
            }
        } catch (error) {
            // Data simulasi sementara sebelum API Informasi Django disambungkan
            setInfoList([
                {
                    id: 1,
                    judul: 'Pengumuman Libur Nasional',
                    tanggal: '13 Nov 2026',
                    isi: 'Diberitahukan kepada seluruh karyawan bahwa hari libur nasional tetap mengikuti kalender resmi perusahaan.',
                },
                {
                    id: 2,
                    judul: 'Batas Waktu Check-In',
                    tanggal: '01 Nov 2026',
                    isi: 'Absensi masuk maksimal pukul 08:00 WITA. Keterlambatan akan tercatat otomatis oleh sistem.',
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: any) => (
        <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#0284c7' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={[styles.cardTitle, { color: '#0284c7' }]}>{item.judul}</Text>
                <Text style={styles.cardDate}>{item.tanggal}</Text>
            </View>
            <Text style={styles.cardBody}>{item.isi}</Text>
        </View>
    );

    return (
        <View style={{ flex: 1, backgroundColor: '#f4f6f9' }}>
            <View style={[styles.header, { backgroundColor: '#0284c7', paddingTop: 50 }]}>
                <Text style={styles.headerTitle}>📢 Informasi & Pengumuman</Text>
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