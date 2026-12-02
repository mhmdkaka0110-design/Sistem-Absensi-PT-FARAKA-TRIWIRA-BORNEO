import React, { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adminStyles as styles } from '../styles/AdminHomeStyles';
import { useAlert } from './CustomAlert';

interface AdminInformasiTabProps {
    informasiList: any[];
    apiBaseUrl: string;
    namaAdmin: string;
    onRefreshData: () => void;
    onHapusInformasi: (info: any) => void;
}

export default function AdminInformasiTab({
    informasiList,
    apiBaseUrl,
    namaAdmin,
    onRefreshData,
    onHapusInformasi,
}: AdminInformasiTabProps) {
    const { showAlert } = useAlert();
    const [modalVisible, setModalVisible] = useState(false);
    const [editingInfo, setEditingInfo] = useState<any | null>(null);
    const [formJudul, setFormJudul] = useState('');
    const [formIsi, setFormIsi] = useState('');
    const [saving, setSaving] = useState(false);

    const bukaModalTambah = () => {
        setEditingInfo(null);
        setFormJudul('');
        setFormIsi('');
        setModalVisible(true);
    };

    const bukaModalEdit = (info: any) => {
        setEditingInfo(info);
        setFormJudul(info.judul || '');
        setFormIsi(info.isi || '');
        setModalVisible(true);
    };

    const simpanInformasi = async () => {
        if (!formJudul.trim() || !formIsi.trim()) {
            showAlert('peringatan', 'Data Belum Lengkap', 'Judul dan isi pengumuman wajib diisi!');
            return;
        }

        setSaving(true);
        try {
            const url = editingInfo
                ? `${apiBaseUrl}/api/informasi/${editingInfo.id}/`
                : `${apiBaseUrl}/api/informasi/`;
            const method = editingInfo ? 'PATCH' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify({
                    judul: formJudul.trim(),
                    isi: formIsi.trim(),
                    dibuat_oleh: namaAdmin || 'Admin HRD',
                }),
            });

            const data = await response.json();
            if (response.ok || response.status === 201) {
                setModalVisible(false);
                showAlert(
                    'sukses',
                    editingInfo ? 'Pengumuman Diperbarui' : 'Pengumuman Dipublikasikan',
                    'Informasi berhasil dikirim dan langsung tampil di aplikasi seluruh karyawan.'
                );
                onRefreshData();
            } else {
                showAlert('error', 'Gagal Menyimpan', JSON.stringify(data));
            }
        } catch (error) {
            console.error(error);
            showAlert('error', 'Kesalahan Jaringan', 'Gagal menghubungi server Django.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <View>
            <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>
                    Informasi & Pengumuman Karyawan ({informasiList.length})
                </Text>
                <TouchableOpacity style={styles.addBtn} onPress={bukaModalTambah}>
                    <Ionicons name="megaphone-outline" size={18} color="#fff" />
                    <Text style={styles.actionWhiteText}>Buat Pengumuman</Text>
                </TouchableOpacity>
            </View>

            {informasiList.length === 0 ? (
                <View style={styles.emptyBox}>
                    <Ionicons name="megaphone-outline" size={38} color="#94a3b8" />
                    <Text style={styles.emptyText}>
                        Belum ada pengumuman yang dipublikasikan ke karyawan.
                    </Text>
                </View>
            ) : (
                informasiList.map((info) => (
                    <View key={info.id} style={styles.activityCard}>
                        <View style={styles.activityTop}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.activityName}>{info.judul}</Text>
                                <Text style={styles.activityMeta}>
                                    Diposting: {info.tanggal} • Oleh: {info.dibuat_oleh || 'Admin HRD'}
                                </Text>
                            </View>
                            <View style={[styles.statusPill, { backgroundColor: '#e0f2fe' }]}>
                                <Text style={[styles.statusPillText, { color: '#0284c7' }]}>
                                    Aktif
                                </Text>
                            </View>
                        </View>

                        <Text style={styles.keteranganBox}>{info.isi}</Text>

                        <View style={styles.activityActions}>
                            <TouchableOpacity
                                style={styles.editBtn}
                                onPress={() => bukaModalEdit(info)}
                            >
                                <Ionicons name="create-outline" size={16} color="#ea580c" />
                                <Text style={styles.editBtnText}>Edit Pengumuman</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.deleteMiniBtn}
                                onPress={() => onHapusInformasi(info)}
                            >
                                <Ionicons name="trash-outline" size={16} color="#ef4444" />
                                <Text style={styles.deleteMiniText}>Hapus</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ))
            )}

            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.formModalCard}>
                        <Text style={styles.modalTitle}>
                            {editingInfo ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
                        </Text>

                        <ScrollView style={{ maxHeight: 400 }}>
                            <Text style={styles.inputLabel}>Judul Pengumuman *</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Contoh: Jadwal Kerja Libur Nasional / Briefing Pagi"
                                value={formJudul}
                                onChangeText={setFormJudul}
                            />

                            <Text style={styles.inputLabel}>Isi Pesan / Pengumuman *</Text>
                            <TextInput
                                style={[
                                    styles.modalInput,
                                    { height: 120, textAlignVertical: 'top' },
                                ]}
                                placeholder="Tuliskan detail informasi yang ingin disampaikan ke seluruh karyawan..."
                                multiline
                                numberOfLines={5}
                                value={formIsi}
                                onChangeText={setFormIsi}
                            />
                        </ScrollView>

                        <View style={styles.modalBtnRow}>
                            <TouchableOpacity
                                style={[styles.modalHalfBtn, { backgroundColor: '#e2e8f0' }]}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={{ color: '#334155', fontWeight: 'bold' }}>Batal</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalHalfBtn, { backgroundColor: '#ea580c' }]}
                                onPress={simpanInformasi}
                                disabled={saving}
                            >
                                {saving ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.actionWhiteText}>Publikasikan</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}