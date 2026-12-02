import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Platform,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { cameraStyles as styles } from '../styles/CameraStyles';
import { useAlert } from '../components/CustomAlert';

const API_BASE_URL = 'https://kakajong.pythonanywhere.com';

const getLocalIsoDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

// Helper upload FormData khusus Android/iOS agar tidak terkena "Unsupported FormDataPart implementation"
function uploadFormDataNative(
    url: string,
    formData: FormData
): Promise<{ ok: boolean; status: number; data: any }> {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', url);
        xhr.setRequestHeader('ngrok-skip-browser-warning', 'true');
        xhr.setRequestHeader('Accept', 'application/json');
        xhr.timeout = 30000;

        xhr.onload = () => {
            let parsedData: any = {};
            try {
                parsedData = xhr.responseText ? JSON.parse(xhr.responseText) : {};
            } catch {
                parsedData = {
                    pesan: `Server mengembalikan respon non-JSON (HTTP ${xhr.status}).`,
                };
            }
            resolve({
                ok: xhr.status >= 200 && xhr.status < 300,
                status: xhr.status,
                data: parsedData,
            });
        };

        xhr.onerror = () => {
            reject(new Error('Gagal terhubung ke server (Network Error).'));
        };

        xhr.ontimeout = () => {
            reject(new Error('Waktu koneksi habis (Timeout). Periksa sinyal internet / server.'));
        };

        xhr.send(formData);
    });
}

export default function CameraScreen({ navigation, route }: any) {
    const initialTipe = route?.params?.tipe === 'pulang' ? 'pulang' : 'masuk';
    const [tipeAktif, setTipeAktif] = useState<'masuk' | 'pulang'>(initialTipe);
    const [checkingStatus, setCheckingStatus] = useState<boolean>(true);

    const [permission, requestPermission] = useCameraPermissions();
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const [lokasiTeks, setLokasiTeks] = useState<string>('Mendeteksi titik GPS...');
    const [loadingGps, setLoadingGps] = useState<boolean>(true);

    const cameraRef = useRef<any>(null);
    const submittingRef = useRef<boolean>(false);
    const alreadySucceededRef = useRef<boolean>(false);

    const { showAlert } = useAlert();

    const kembaliKeBeranda = useCallback(async () => {
        const roleStored =
            (await AsyncStorage.getItem('userRole')) ||
            (await AsyncStorage.getItem('role')) ||
            '';
        const jabatanStored = (await AsyncStorage.getItem('jabatanKaryawan')) || '';
        const isAdmin =
            roleStored.toLowerCase().trim() === 'admin' ||
            jabatanStored.toLowerCase().includes('admin');

        navigation.reset({
            index: 0,
            routes: [{ name: isAdmin ? 'AdminHome' : 'Home' }],
        });
    }, [navigation]);

    const verifikasiStatusAbsensi = useCallback(async () => {
        setCheckingStatus(true);
        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');
            if (!karyawanId) {
                navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                return;
            }

            const response = await fetch(`${API_BASE_URL}/api/absensi/`, {
                headers: {
                    Accept: 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
            });

            if (response.ok) {
                const rawText = await response.text();
                const allAbsensi = rawText ? JSON.parse(rawText) : [];
                const list = Array.isArray(allAbsensi) ? allAbsensi : [];
                const todayIso = getLocalIsoDate(new Date());

                const absenHariIni = list.find(
                    (item: any) =>
                        String(item.karyawan) === String(karyawanId) &&
                        String(item.tanggal) === todayIso
                );

                if (absenHariIni && absenHariIni.jam_masuk && absenHariIni.jam_pulang) {
                    await AsyncStorage.setItem('hasCheckedIn', 'true');
                    await AsyncStorage.setItem('hasCheckedOut', 'true');
                    showAlert(
                        'peringatan',
                        'Absensi Hari Ini Selesai',
                        'Anda sudah melakukan Check-In dan Check-Out hari ini.',
                        () => {
                            kembaliKeBeranda();
                        }
                    );
                    return;
                }

                if (absenHariIni && absenHariIni.jam_masuk && !absenHariIni.jam_pulang) {
                    setTipeAktif('pulang');
                    await AsyncStorage.setItem('hasCheckedIn', 'true');
                    await AsyncStorage.setItem('hasCheckedOut', 'false');
                } else {
                    setTipeAktif('masuk');
                    await AsyncStorage.setItem('hasCheckedIn', 'false');
                    await AsyncStorage.setItem('hasCheckedOut', 'false');
                }
            }
        } catch (err) {
            console.warn('Gagal verifikasi status absensi di kamera:', err);
        } finally {
            setCheckingStatus(false);
        }
    }, [kembaliKeBeranda, navigation, showAlert]);

    const ambilTitikGps = useCallback(async () => {
        setLoadingGps(true);
        setLokasiTeks('Mendeteksi titik GPS...');
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLokasiTeks(
                    Platform.OS === 'web'
                        ? 'Web Browser (Izin GPS Ditolak)'
                        : 'Mobile (Izin GPS Ditolak)'
                );
                setLoadingGps(false);
                return;
            }

            const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            const lat = pos.coords.latitude.toFixed(6);
            const lng = pos.coords.longitude.toFixed(6);
            let labelDaerah = '';

            if (Platform.OS !== 'web') {
                try {
                    const geocode = await Location.reverseGeocodeAsync({
                        latitude: pos.coords.latitude,
                        longitude: pos.coords.longitude,
                    });
                    if (geocode && geocode.length > 0) {
                        const g = geocode[0];
                        const parts = [g.street, g.district || g.subregion, g.city].filter(Boolean);
                        if (parts.length > 0) {
                            labelDaerah = `${parts.slice(0, 2).join(', ')} `;
                        }
                    }
                } catch {
                    // Tetap lanjutkan dengan koordinat angka jika reverseGeocode gagal
                }
            }

            const hasilAkhir = `${labelDaerah}(${lat}, ${lng})`.trim();
            setLokasiTeks(hasilAkhir);
        } catch (error) {
            console.warn('Gagal mengambil koordinat GPS:', error);
            setLokasiTeks(
                Platform.OS === 'web'
                    ? 'Web Browser (GPS Tidak Tersedia)'
                    : 'Mobile (Sinyal GPS Lemah)'
            );
        } finally {
            setLoadingGps(false);
        }
    }, []);

    useEffect(() => {
        verifikasiStatusAbsensi();
        ambilTitikGps();
    }, [verifikasiStatusAbsensi, ambilTitikGps]);

    if (!permission || checkingStatus) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#0284c7" />
                <Text style={[styles.infoText, { marginTop: 12 }]}>
                    Memeriksa status presensi...
                </Text>
            </View>
        );
    }

    if (!permission.granted) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.infoText}>
                    Aplikasi membutuhkan izin kamera untuk melakukan selfie absensi secara langsung.
                </Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
                    <Text style={styles.btnText}>Izinkan Kamera</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const jepretFoto = async () => {
        if (!cameraRef.current) return;

        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.6,
                base64: false,
            });
            if (photo?.uri) {
                setPhotoUri(photo.uri);
            }
        } catch (error) {
            console.error('Gagal mengambil gambar:', error);
            showAlert(
                'error',
                'Kamera Tidak Terdeteksi',
                'Pastikan kamera/webcam perangkat aktif dan izin kamera pada browser/HP sudah diizinkan.'
            );
        }
    };

    const kirimDataAbsen = async () => {
        if (!photoUri || submittingRef.current || alreadySucceededRef.current) {
            return;
        }

        submittingRef.current = true;
        setLoading(true);

        try {
            const karyawanId = await AsyncStorage.getItem('karyawanId');

            if (!karyawanId) {
                showAlert('error', 'Sesi Berakhir', 'Sesi login tidak ditemukan, silakan login ulang.', () => {
                    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                });
                return;
            }

            const formData = new FormData();
            formData.append('karyawan_id', String(karyawanId));
            formData.append('tipe_absen', String(tipeAktif));
            formData.append('tipe', String(tipeAktif));
            formData.append('lokasi', String(lokasiTeks).slice(0, 200));

            let isOk = false;
            let responseData: any = {};

            if (Platform.OS === 'web') {
                const resBlob = await fetch(photoUri);
                const blob = await resBlob.blob();
                formData.append('foto', blob, `absen_${tipeAktif}_${Date.now()}.jpg`);

                const response = await fetch(`${API_BASE_URL}/api/proses-absen/`, {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'ngrok-skip-browser-warning': 'true',
                    },
                    body: formData,
                });

                const rawText = await response.text();
                try {
                    responseData = rawText ? JSON.parse(rawText) : {};
                } catch {
                    console.error('Respon non-JSON dari server:', rawText.slice(0, 300));
                    throw new Error(
                        `Server mengembalikan respon bukan JSON (HTTP ${response.status}). Pastikan sudah menjalankan python manage.py migrate dan server Django/ngrok aktif.`
                    );
                }
                isOk = response.ok;
            } else {
                const normalizedUri =
                    photoUri.startsWith('file://') || photoUri.startsWith('content://')
                        ? photoUri
                        : `file://${photoUri}`;

                formData.append('foto', {
                    uri: normalizedUri,
                    name: `absen_${tipeAktif}_${Date.now()}.jpg`,
                    type: 'image/jpeg',
                } as any);

                const resNative = await uploadFormDataNative(
                    `${API_BASE_URL}/api/proses-absen/`,
                    formData
                );
                isOk = resNative.ok;
                responseData = resNative.data;
            }

            if (isOk && responseData.status === 'sukses') {
                alreadySucceededRef.current = true;
                if (tipeAktif === 'masuk') {
                    await AsyncStorage.setItem('hasCheckedIn', 'true');
                } else {
                    await AsyncStorage.setItem('hasCheckedOut', 'true');
                }
                showAlert(
                    'sukses',
                    'Presensi Tercatat',
                    responseData.pesan || `Absen ${tipeAktif} beserta lokasi GPS berhasil disimpan!`,
                    () => {
                        kembaliKeBeranda();
                    }
                );
            } else if (!alreadySucceededRef.current) {
                showAlert('error', 'Presensi Gagal', responseData.pesan || 'Gagal menyimpan data absensi.');
            }
        } catch (error: any) {
            console.error('Error kirim absen:', error);
            if (!alreadySucceededRef.current) {
                showAlert(
                    'error',
                    'Kesalahan Jaringan',
                    error?.message || 'Terjadi kesalahan jaringan saat mengirim foto.'
                );
            }
        } finally {
            if (!alreadySucceededRef.current) {
                submittingRef.current = false;
                setLoading(false);
            }
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={kembaliKeBeranda} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>
                    Foto Selfie Absen {tipeAktif === 'masuk' ? 'Check-In' : 'Check-Out'}
                </Text>
            </View>

            <View style={styles.gpsBanner}>
                <View style={styles.gpsBannerLeft}>
                    <Ionicons
                        name="location"
                        size={18}
                        color={lokasiTeks.includes('(') ? '#10b981' : '#fbbf24'}
                    />
                    <Text style={styles.gpsBannerText} numberOfLines={1}>
                        {lokasiTeks}
                    </Text>
                </View>

                <TouchableOpacity
                    style={styles.gpsRefreshBtn}
                    onPress={ambilTitikGps}
                    disabled={loadingGps}
                >
                    <Text style={styles.gpsRefreshText}>
                        {loadingGps ? 'Mencari...' : 'Refresh GPS'}
                    </Text>
                </TouchableOpacity>
            </View>

            {photoUri ? (
                <View style={styles.previewContainer}>
                    <Image source={{ uri: photoUri }} style={styles.previewImage} />

                    <View style={styles.previewGpsBox}>
                        <Ionicons name="navigate-circle" size={20} color="#38bdf8" />
                        <Text style={styles.previewGpsText}>Titik Lokasi: {lokasiTeks}</Text>
                    </View>

                    <View style={styles.actionRow}>
                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#64748b' }]}
                            onPress={() => setPhotoUri(null)}
                            disabled={loading}
                        >
                            <Ionicons name="refresh" size={20} color="#fff" />
                            <Text style={styles.btnText}>Foto Ulang</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#059669' }]}
                            onPress={kirimDataAbsen}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <>
                                    <Ionicons name="cloud-upload-outline" size={20} color="#fff" />
                                    <Text style={styles.btnText}>Kirim Absen</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={styles.cameraWrapper}>
                    <CameraView
                        ref={cameraRef}
                        style={styles.camera}
                        facing={Platform.OS === 'web' ? undefined : 'front'}
                        onMountError={(e) => console.warn('Camera mount warning:', e)}
                    />
                    <View style={styles.controls}>
                        <TouchableOpacity style={styles.captureBtn} onPress={jepretFoto}>
                            <Ionicons name="camera" size={32} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
}