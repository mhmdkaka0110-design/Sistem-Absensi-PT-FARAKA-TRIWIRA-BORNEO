import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { profilStyles as styles } from '../styles/ProfilStyles';
import BottomNavKaryawan from '../components/BottomNavKaryawan';

export default function ProfilScreen({ navigation }: any) {
    const [idKaryawan, setIdKaryawan] = useState('-');
    const [nama, setNama] = useState('Memuat...');
    const [jabatan, setJabatan] = useState('-');

    useEffect(() => {
        const loadProfil = async () => {
            const id = await AsyncStorage.getItem('karyawanId');
            const nm = await AsyncStorage.getItem('namaKaryawan');
            const jb = await AsyncStorage.getItem('jabatanKaryawan');
            if (id) setIdKaryawan(id);
            if (nm) setNama(nm);
            if (jb) setJabatan(jb);
        };
        loadProfil();
    }, []);

    const handleLogout = async () => {
        await AsyncStorage.clear();
        navigation.replace('Login');
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#f4f6f9' }}>
            <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                {/* HEADER BIRU TANPA TOMBOL BACK */}
                <View style={[styles.header, { backgroundColor: '#0284c7', paddingTop: 50, alignItems: 'center' }]}>
                    <View style={styles.avatarCircle}>
                        <Ionicons name="person" size={45} color="#0284c7" />
                    </View>
                    <Text style={styles.namaText}>{nama}</Text>
                    <Text style={styles.jabatanText}>{jabatan}</Text>
                </View>

                {/* KARTU DATA DIRI */}
                <View style={styles.card}>
                    <View style={styles.infoRow}>
                        <Ionicons name="id-card-outline" size={22} color="#0284c7" />
                        <View style={styles.infoTextBox}>
                            <Text style={styles.infoLabel}>ID Karyawan</Text>
                            <Text style={styles.infoValue}>{idKaryawan}</Text>
                        </View>
                    </View>

                    <View style={styles.infoRow}>
                        <Ionicons name="person-outline" size={22} color="#0284c7" />
                        <View style={styles.infoTextBox}>
                            <Text style={styles.infoLabel}>Nama Lengkap</Text>
                            <Text style={styles.infoValue}>{nama}</Text>
                        </View>
                    </View>

                    <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                        <Ionicons name="briefcase-outline" size={22} color="#0284c7" />
                        <View style={styles.infoTextBox}>
                            <Text style={styles.infoLabel}>Jabatan</Text>
                            <Text style={styles.infoValue}>{jabatan}</Text>
                        </View>
                    </View>
                </View>

                <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                    <Ionicons name="log-out-outline" size={20} color="#dc2626" />
                    <Text style={styles.logoutText}>Keluar</Text>
                </TouchableOpacity>

                <Text style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12, marginTop: 15 }}>
                    Aplikasi Absensi v1.0
                </Text>
            </ScrollView>

            {/* NAVIGASI BAWAH */}
            <BottomNavKaryawan navigation={navigation} activeTab="Profil" />
        </View>
    );
}