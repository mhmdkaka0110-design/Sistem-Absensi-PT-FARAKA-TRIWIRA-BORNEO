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

interface AdminKaryawanTabProps {
    karyawanList: any[];
    apiBaseUrl: string;
    onRefreshData: () => void;
    onHapusKaryawan: (karyawan: any) => void;
}

export default function AdminKaryawanTab({
    karyawanList,
    apiBaseUrl,
    onRefreshData,
    onHapusKaryawan,
}: AdminKaryawanTabProps) {
    const { showAlert } = useAlert();
    const [searchKaryawan, setSearchKaryawan] = useState<string>('');

    const [modalKaryawanVisible, setModalKaryawanVisible] = useState(false);
    const [editingKaryawan, setEditingKaryawan] = useState<any | null>(null);
    const [formNik, setFormNik] = useState('');
    const [formNama, setFormNama] = useState('');
    const [formJabatan, setFormJabatan] = useState('');
    const [formDivisi, setFormDivisi] = useState('');
    const [formKontak, setFormKontak] = useState('');
    const [formPassword, setFormPassword] = useState('123456');
    const [formAktif, setFormAktif] = useState(true);
    const [savingKaryawan, setSavingKaryawan] = useState(false);

    const bukaModalTambahKaryawan = () => {
        setEditingKaryawan(null);
        setFormNik('');
        setFormNama('');
        setFormJabatan('');
        setFormDivisi('');
        setFormKontak('');
        setFormPassword('123456');
        setFormAktif(true);
        setModalKaryawanVisible(true);
    };

    const bukaModalEditKaryawan = (karyawan: any) => {
        setEditingKaryawan(karyawan);
        setFormNik(karyawan.nik || '');
        setFormNama(karyawan.nama_lengkap || '');
        setFormJabatan(karyawan.jabatan || '');
        setFormDivisi(karyawan.divisi || '');
        setFormKontak(karyawan.no_kontak || '');
        setFormPassword(karyawan.password || '123456');
        setFormAktif(karyawan.is_active !== false);
        setModalKaryawanVisible(true);
    };

    const simpanKaryawan = async () => {
        if (!formNik.trim() || !formNama.trim() || !formJabatan.trim()) {
            showAlert('peringatan', 'Data Belum Lengkap', 'NIK, Nama Lengkap, dan Jabatan wajib diisi!');
            return;
        }

        setSavingKaryawan(true);
        try {
            const url = editingKaryawan
                ? `${apiBaseUrl}/api/karyawan/${editingKaryawan.id}/`
                : `${apiBaseUrl}/api/karyawan/`;
            const method = editingKaryawan ? 'PATCH' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify({
                    nik: formNik.trim(),
                    nama_lengkap: formNama.trim(),
                    jabatan: formJabatan.trim(),
                    divisi: formDivisi.trim() || null,
                    no_kontak: formKontak.trim() || null,
                    password: formPassword.trim() || '123456',
                    is_active: formAktif,
                }),
            });

            const data = await response.json();
            if (response.ok || response.status === 201) {
                setModalKaryawanVisible(false);
                showAlert(
                    'sukses',
                    editingKaryawan ? 'Data Diperbarui' : 'Karyawan Ditambahkan',
                    `Data ${formNama} berhasil disimpan ke sistem.`
                );
                onRefreshData();
            } else {
                showAlert('error', 'Gagal Menyimpan', JSON.stringify(data));
            }
        } catch (error) {
            console.error(error);
            showAlert('error', 'Kesalahan Jaringan', 'Gagal menghubungi server Django.');
        } finally {
            setSavingKaryawan(false);
        }
    };

    const filteredKaryawan = karyawanList.filter((k) => {
        const q = searchKaryawan.toLowerCase();
        return (
            String(k.nama_lengkap || '').toLowerCase().includes(q) ||
            String(k.nik || '').toLowerCase().includes(q) ||
            String(k.jabatan || '').toLowerCase().includes(q)
        );
    });

    return (
        <View>
            <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Kelola Data Karyawan ({karyawanList.length})</Text>
                <TouchableOpacity style={styles.addBtn} onPress={bukaModalTambahKaryawan}>
                    <Ionicons name="person-add-outline" size={18} color="#fff" />
                    <Text style={styles.actionWhiteText}>Tambah Karyawan</Text>
                </TouchableOpacity>
            </View>

            <TextInput
                style={styles.searchInput}
                placeholder="Cari nama, NIK, atau jabatan karyawan..."
                value={searchKaryawan}
                onChangeText={setSearchKaryawan}
            />

            {filteredKaryawan.map((k) => (
                <View key={k.id} style={styles.activityCard}>
                    <View style={styles.activityTop}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.activityName}>{k.nama_lengkap}</Text>
                            <Text style={styles.activityMeta}>
                                NIK: {k.nik} • {k.jabatan} {k.divisi ? `(${k.divisi})` : ''}
                            </Text>
                            {k.no_kontak && (
                                <Text style={styles.detailLine}>Kontak: {k.no_kontak}</Text>
                            )}
                        </View>

                        <View
                            style={[
                                styles.statusPill,
                                { backgroundColor: k.is_active !== false ? '#d1fae5' : '#fee2e2' },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.statusPillText,
                                    { color: k.is_active !== false ? '#059669' : '#dc2626' },
                                ]}
                            >
                                {k.is_active !== false ? 'Aktif' : 'Nonaktif'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.activityActions}>
                        <TouchableOpacity
                            style={styles.editBtn}
                            onPress={() => bukaModalEditKaryawan(k)}
                        >
                            <Ionicons name="create-outline" size={16} color="#ea580c" />
                            <Text style={styles.editBtnText}>Edit / Reset Sandi</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.deleteMiniBtn}
                            onPress={() => onHapusKaryawan(k)}
                        >
                            <Ionicons name="trash-outline" size={16} color="#ef4444" />
                            <Text style={styles.deleteMiniText}>Hapus</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ))}

            <Modal
                visible={modalKaryawanVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalKaryawanVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.formModalCard}>
                        <Text style={styles.modalTitle}>
                            {editingKaryawan ? 'Edit Data Karyawan' : 'Tambah Karyawan Baru'}
                        </Text>

                        <ScrollView style={{ maxHeight: 420 }}>
                            <Text style={styles.inputLabel}>NIK / ID Karyawan *</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Contoh: 6474005"
                                value={formNik}
                                onChangeText={setFormNik}
                            />

                            <Text style={styles.inputLabel}>Nama Lengkap *</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Masukkan nama lengkap"
                                value={formNama}
                                onChangeText={setFormNama}
                            />

                            <Text style={styles.inputLabel}>Jabatan *</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Contoh: Foreman / Admin / Helper"
                                value={formJabatan}
                                onChangeText={setFormJabatan}
                            />

                            <Text style={styles.inputLabel}>Divisi (Opsional)</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Contoh: Operasional / HRD"
                                value={formDivisi}
                                onChangeText={setFormDivisi}
                            />

                            <Text style={styles.inputLabel}>No. Kontak / WhatsApp (Opsional)</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Contoh: 08123456789"
                                value={formKontak}
                                onChangeText={setFormKontak}
                            />

                            <Text style={styles.inputLabel}>Password Login</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Default: 123456"
                                value={formPassword}
                                onChangeText={setFormPassword}
                            />

                            <TouchableOpacity
                                style={styles.statusToggleRow}
                                onPress={() => setFormAktif(!formAktif)}
                            >
                                <Ionicons
                                    name={formAktif ? 'checkbox' : 'square-outline'}
                                    size={22}
                                    color="#059669"
                                />
                                <Text style={{ fontWeight: '600', color: '#1e293b' }}>
                                    Status Akun Aktif (Bisa Login)
                                </Text>
                            </TouchableOpacity>
                        </ScrollView>

                        <View style={styles.modalBtnRow}>
                            <TouchableOpacity
                                style={[styles.modalHalfBtn, { backgroundColor: '#e2e8f0' }]}
                                onPress={() => setModalKaryawanVisible(false)}
                            >
                                <Text style={{ color: '#334155', fontWeight: 'bold' }}>Batal</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalHalfBtn, { backgroundColor: '#ea580c' }]}
                                onPress={simpanKaryawan}
                                disabled={savingKaryawan}
                            >
                                {savingKaryawan ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.actionWhiteText}>Simpan Data</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}