import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    Modal,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    Platform,
    Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adminStyles as styles } from '../styles/AdminHomeStyles';

interface ImagePreviewModalProps {
    visible: boolean;
    title: string;
    imageUrl: string | null;
    onClose: () => void;
}

export default function ImagePreviewModal({
    visible,
    title,
    imageUrl,
    onClose,
}: ImagePreviewModalProps) {
    const [displayUri, setDisplayUri] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        let createdObjectUrl: string | null = null;

        const loadProtectedImage = async () => {
            if (!visible || !imageUrl) {
                setDisplayUri(null);
                setErrorMsg(null);
                return;
            }

            setLoading(true);
            setErrorMsg(null);
            setDisplayUri(null);

            try {
                if (Platform.OS === 'web') {
                    // Fetch menggunakan header bypass ngrok lalu ubah ke Blob URL agar <img> bisa merender
                    const response = await fetch(imageUrl, {
                        headers: {
                            'ngrok-skip-browser-warning': 'true',
                        },
                    });

                    if (!response.ok) {
                        throw new Error(`File tidak ditemukan di server (HTTP ${response.status}).`);
                    }

                    const contentType = response.headers.get('content-type') || '';
                    if (contentType.includes('text/html')) {
                        throw new Error('Server mengembalikan halaman HTML, bukan file gambar.');
                    }

                    const blob = await response.blob();
                    createdObjectUrl = URL.createObjectURL(blob);
                    if (active) {
                        setDisplayUri(createdObjectUrl);
                    }
                } else {
                    if (active) {
                        setDisplayUri(imageUrl);
                    }
                }
            } catch (err: any) {
                console.error('Gagal memuat pratinjau gambar:', err);
                if (active) {
                    setErrorMsg(err?.message || 'Gagal memuat foto dari server.');
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadProtectedImage();

        return () => {
            active = false;
            if (createdObjectUrl) {
                URL.revokeObjectURL(createdObjectUrl);
            }
        };
    }, [visible, imageUrl]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.previewModalCard}>
                    <Text style={styles.modalTitle}>{title}</Text>

                    {loading ? (
                        <View style={[styles.fullPreviewImage, { justifyContent: 'center', alignItems: 'center' }]}>
                            <ActivityIndicator size="large" color="#ea580c" />
                            <Text style={{ marginTop: 10, color: '#64748b', fontSize: 13 }}>
                                Mengunduh foto dari server...
                            </Text>
                        </View>
                    ) : errorMsg ? (
                        <View
                            style={[
                                styles.fullPreviewImage,
                                { justifyContent: 'center', alignItems: 'center', padding: 20 },
                            ]}
                        >
                            <Ionicons name="image-outline" size={44} color="#ef4444" />
                            <Text
                                style={{
                                    marginTop: 10,
                                    color: '#dc2626',
                                    fontWeight: 'bold',
                                    textAlign: 'center',
                                }}
                            >
                                Foto Tidak Dapat Ditampilkan
                            </Text>
                            <Text
                                style={{
                                    marginTop: 6,
                                    color: '#64748b',
                                    fontSize: 12,
                                    textAlign: 'center',
                                }}
                            >
                                {errorMsg}
                            </Text>
                            {imageUrl && (
                                <TouchableOpacity
                                    style={[styles.photoBtn, { marginTop: 14 }]}
                                    onPress={() => Linking.openURL(imageUrl)}
                                >
                                    <Ionicons name="open-outline" size={16} color="#0284c7" />
                                    <Text style={styles.photoBtnText}>Buka Link Asli di Browser</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ) : displayUri ? (
                        <Image
                            source={
                                Platform.OS === 'web'
                                    ? { uri: displayUri }
                                    : {
                                          uri: displayUri,
                                          headers: { 'ngrok-skip-browser-warning': 'true' },
                                      }
                            }
                            style={styles.fullPreviewImage}
                            resizeMode="contain"
                            onError={() =>
                                setErrorMsg('Format gambar rusak atau file terhapus dari folder media Django.')
                            }
                        />
                    ) : null}

                    <TouchableOpacity style={styles.closeModalBtn} onPress={onClose}>
                        <Text style={styles.actionWhiteText}>Tutup Pratinjau</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}