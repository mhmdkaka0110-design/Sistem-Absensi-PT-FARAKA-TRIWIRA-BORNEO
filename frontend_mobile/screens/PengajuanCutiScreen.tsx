import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Image,
    ActivityIndicator,
    Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { pengajuanStyles as styles } from '../styles/PengajuanStyles';
import { useAlert } from '../components/CustomAlert';
import DatePickerInput from '../components/DatePickerInput';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

export default function PengajuanCutiScreen({ navigation }: any) {
    const { showAlert } = useAlert();

    const todayStr = new Date().toISOString().split('T')[0];
    const [tanggalMulai, setTanggalMulai] = useState(todayStr);
    const [tanggalSelesai, setTanggalSelesai] = useState(todayStr);
    const [keterangan, setKeterangan] = useState('');
    const [lampiran, setLampiran] = useState<any | null>(null);
    const [loading, setLoading] = useState(false);

    const isFormValid =
        tanggalMulai.trim() !== '' &&
        tanggalSelesai.trim() !== '' &&
        keterangan.trim() !== '' &&
        lampiran !== null;

    const handlePilihLampiran = async () => {
        if (Platform.OS === 'web') {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*,.pdf';
            input.onchange = (e: any) => {
                const file = e.target.files?.[0];
                if (file) {
                    setLampiran({
                        uri: URL.createObjectURL(file),
                        name: file.name,
                        type: file.type || 'image/jpeg',
                        webFile: file,
                    });
                }
            };
            input.click();
        } else {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
                showAlert(
                    'peringatan',
                    'Izin Diperlukan',
                    'Izinkan akses galeri untuk mengunggah dokumen pengajuan cuti.'
                );
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.8,
            });

            if (!result.canceled && result.assets?.length > 0) {
                const asset = result.assets[0];
                setLampiran({
                    uri: asset.uri,
                    name: asset.fileName || `formulir_cuti_${Date.now()}.jpg`,
                    type: asset.mimeType || 'image/jpeg',
                });
            }
        }
    };

    const handleKirimPengajuan = async () => {
        if (!lampiran) {
            showAlert(
                'peringatan',
                'Lampiran Wajib Diisi',
                'Anda wajib melampirkan foto formulir atau dokumen pendukung cuti sebelum mengirim.'
            );
            return;
        }

        if (tanggalSelesai < tanggalMulai) {
            showAlert(
                'peringatan',
                'Tanggal Tidak Valid',
                'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.'
            );
            return;
        }

        setLoading(true);
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            if (!karyawanId) {
                showAlert('error', 'Sesi Berakhir', 'Silakan login kembali.');
                navigation.replace('Login');
                return;
            }

            const formData = new FormData();
            formData.append('karyawan', karyawanId);
            formData.append('jenis_pengajuan', 'Cuti');
            formData.append('tanggal_mulai', tanggalMulai);
            formData.append('tanggal_selesai', tanggalSelesai);
            formData.append('keterangan', keterangan.trim());
            formData.append('status', 'Menunggu Persetujuan');

            if (Platform.OS === 'web' && lampiran.webFile) {
                formData.append('bukti_surat', lampiran.webFile);
            } else {
                formData.append('bukti_surat', {
                    uri: lampiran.uri,
                    name: lampiran.name,
                    type: lampiran.type,
                } as any);
            }

            const response = await fetch(`${API_BASE_URL}/api/pengajuan/`, {
                method: 'POST',
                headers: {
                    'ngrok-skip-browser-warning': 'true',
                },
                body: formData,
            });

            if (response.ok || response.status === 201) {
                showAlert(
                    'sukses',
                    'Pengajuan Cuti Terkirim',
                    'Pengajuan cuti beserta lampiran berhasil dikirim dan menunggu persetujuan Admin.',
                    () => navigation.goBack()
                );
            } else {
                showAlert('error', 'Gagal Mengirim', 'Terjadi kesalahan saat menyimpan pengajuan.');
            }
        } catch (error) {
            console.error(error);
            showAlert('error', 'Kesalahan Jaringan', 'Gagal terhubung ke server Django.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            <View style={styles.card}>
                <Text style={styles.title}>Form Pengajuan Cuti</Text>

                <DatePickerInput
                    label="Tanggal Mulai Cuti *"
                    value={tanggalMulai}
                    onChange={(tgl) => {
                        setTanggalMulai(tgl);
                        if (tanggalSelesai < tgl) setTanggalSelesai(tgl);
                    }}
                    accentColor="#d97706"
                />

                <DatePickerInput
                    label="Tanggal Selesai Cuti *"
                    value={tanggalSelesai}
                    onChange={setTanggalSelesai}
                    accentColor="#d97706"
                />

                <Text style={styles.label}>Keperluan / Keterangan Cuti *</Text>
                <TextInput
                    style={styles.textArea}
                    placeholder="Tuliskan keperluan cuti Anda..."
                    multiline
                    numberOfLines={4}
                    value={keterangan}
                    onChangeText={setKeterangan}
                />

                <Text style={styles.label}>
                    Lampiran Formulir / Dokumen Cuti{' '}
                    <Text style={styles.requiredMark}>* (Wajib)</Text>
                </Text>

                <TouchableOpacity
                    style={[
                        styles.uploadBox,
                        styles.uploadBoxCuti,
                        lampiran && styles.uploadBoxSuccess,
                    ]}
                    onPress={handlePilihLampiran}
                >
                    <Ionicons
                        name={lampiran ? 'checkmark-circle' : 'cloud-upload-outline'}
                        size={24}
                        color={lampiran ? '#059669' : '#d97706'}
                    />
                    <Text
                        style={[
                            styles.uploadText,
                            { color: '#d97706' },
                            lampiran && styles.uploadTextSuccess,
                        ]}
                    >
                        {lampiran ? lampiran.name : 'Upload Foto / File Dokumen Cuti'}
                    </Text>
                </TouchableOpacity>

                {lampiran && lampiran.type?.startsWith('image/') && (
                    <View style={styles.previewContainer}>
                        <Image
                            source={{ uri: lampiran.uri }}
                            style={styles.previewImage}
                            resizeMode="cover"
                        />
                        <TouchableOpacity
                            onPress={() => setLampiran(null)}
                            style={styles.removeFileBtn}
                        >
                            <Text style={styles.removeFileText}>Hapus & Ganti File</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {!lampiran && (
                    <Text style={styles.helperErrorText}>
                        * Tombol kirim aktif setelah foto/file dokumen dilampirkan.
                    </Text>
                )}

                <TouchableOpacity
                    style={[
                        styles.submitBtn,
                        styles.submitBtnCuti,
                        !isFormValid && styles.submitBtnDisabled,
                    ]}
                    onPress={handleKirimPengajuan}
                    disabled={!isFormValid || loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text
                            style={[
                                styles.submitText,
                                !isFormValid && styles.submitTextDisabled,
                            ]}
                        >
                            Kirim Pengajuan Cuti
                        </Text>
                    )}
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}