import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loginStyles as styles } from '../styles/LoginStyles';
import { useAlert } from '../components/CustomAlert';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

export default function LoginScreen({ navigation }: any) {
    const [nik, setNik] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { showAlert } = useAlert();

    const handleLogin = async () => {
        if (!nik || !password) {
            showAlert('peringatan', 'Data Belum Lengkap', 'NIK dan Password wajib diisi terlebih dahulu!');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/login/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify({ nik, password }),
            });

            const data = await response.json();

            if (response.status === 200 && data.status === 'sukses') {
                const user = data.data || data.user || data;
                const userId = user.id ?? user.karyawan_id ?? '-';
                const userNama = user.nama_lengkap ?? user.nama ?? 'Pengguna';
                const userJabatan = user.jabatan ?? '-';

                const rawRole = String(user.role ?? user.jabatan ?? '').toLowerCase();
                const isAdmin =
                    rawRole.includes('admin') ||
                    rawRole.includes('hrd') ||
                    user.is_admin === true;

                const finalRole = isAdmin ? 'Admin' : 'Karyawan';

                await AsyncStorage.setItem('karyawanId', String(userId));
                await AsyncStorage.setItem('namaKaryawan', String(userNama));
                await AsyncStorage.setItem('jabatanKaryawan', String(userJabatan));
                await AsyncStorage.setItem('role', finalRole);

                showAlert(
                    'sukses',
                    'Login Berhasil',
                    `Selamat datang, ${userNama} (${finalRole})!`,
                    () => {
                        if (isAdmin) {
                            navigation.replace('AdminHome');
                        } else {
                            navigation.replace('Home');
                        }
                    }
                );
            } else {
                showAlert('error', 'Gagal Login', data.pesan || 'NIK atau Password yang Anda masukkan salah.');
            }
        } catch (error) {
            showAlert('error', 'Koneksi Terputus', 'Gagal terhubung ke server Django. Pastikan Ngrok & server aktif.');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.title}>Login Absensi</Text>
                <Text style={styles.subtitle}>Silakan masuk menggunakan NIK Anda</Text>

                <Text style={styles.label}>NIK</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Masukkan NIK"
                    value={nik}
                    onChangeText={setNik}
                    keyboardType="numeric"
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Masukkan Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={true}
                />

                <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>Masuk</Text>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}