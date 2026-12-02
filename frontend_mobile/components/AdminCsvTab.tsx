import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Platform, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { adminStyles as styles } from '../styles/AdminHomeStyles';
import { useAlert } from './CustomAlert';
import DatePickerInput from './DatePickerInput';

interface AdminCsvTabProps {
    apiBaseUrl: string;
    todayIso: string;
    onRefreshData: () => void;
}

type ExportMode = 'hari_ini' | 'pilih_tanggal' | 'pilih_bulan' | 'semua';

const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function AdminCsvTab({
    apiBaseUrl,
    todayIso,
    onRefreshData,
}: AdminCsvTabProps) {
    const { showAlert } = useAlert();
    const [importingCsv, setImportingCsv] = useState(false);
    const [exportingCsv, setExportingCsv] = useState(false);
    const [csvHasilLog, setCsvHasilLog] = useState<string | null>(null);

    const now = new Date();
    const [exportMode, setExportMode] = useState<ExportMode>('semua');
    const [exportTanggal, setExportTanggal] = useState<string>(todayIso);
    const [exportBulan, setExportBulan] = useState<number>(now.getMonth() + 1);
    const [exportTahun, setExportTahun] = useState<number>(now.getFullYear());

    const uploadCsvFileToBackend = async (fileObj: any) => {
        setImportingCsv(true);
        setCsvHasilLog(null);
        try {
            const formData = new FormData();
            formData.append('file', fileObj);

            const response = await fetch(`${apiBaseUrl}/api/import-csv/`, {
                method: 'POST',
                headers: {
                    'ngrok-skip-browser-warning': 'true',
                },
                body: formData,
            });

            const data = await response.json();
            if (response.ok && data.status === 'sukses') {
                setCsvHasilLog(data.pesan);
                showAlert('sukses', 'Import CSV Berhasil', data.pesan);
                onRefreshData();
            } else {
                showAlert('error', 'Import Gagal', data.pesan || 'Format CSV tidak sesuai.');
            }
        } catch (error) {
            console.error(error);
            showAlert('error', 'Error Upload', 'Gagal mengirim file CSV ke server.');
        } finally {
            setImportingCsv(false);
        }
    };

    const handlePilihDanImportCsv = async () => {
        if (Platform.OS === 'web') {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.csv,text/csv';
            input.onchange = async (e: any) => {
                const file = e.target.files?.[0];
                if (file) {
                    await uploadCsvFileToBackend(file);
                }
            };
            input.click();
        } else {
            try {
                const result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                });
                if (!result.canceled && result.assets?.length > 0) {
                    const asset = result.assets[0];
                    await uploadCsvFileToBackend({
                        uri: asset.uri,
                        name: asset.fileName || 'import_absensi.csv',
                        type: 'text/csv',
                    });
                }
            } catch {
                showAlert(
                    'info',
                    'Gunakan Browser Web',
                    'Fitur pilih file CSV paling optimal dijalankan melalui browser web Admin.'
                );
            }
        }
    };

    const downloadFileTextWeb = (filename: string, content: string) => {
        if (Platform.OS !== 'web') {
            showAlert(
                'info',
                'Fitur Web',
                'Unduhan file CSV langsung tersedia saat Admin diakses lewat browser web.'
            );
            return;
        }
        const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const downloadTemplateAbsensiCsv = () => {
        const header =
            'Tanggal,Hari,No Karyawan,Nama Karyawan,Jabatan,Status Kehadiran,Jam Masuk,Jam Pulang,Keterlambatan (menit),Catatan\n';
        const rows =
            '2026-11-17,Selasa,1,Melita,Admin,Hadir,07:55,17:05,0,Hadir tepat waktu\n' +
            '2026-11-17,Selasa,2,Kahaturuddin,Carpenter,Terlambat,08:15,17:10,15,Terlambat 15 menit\n' +
            '2026-11-17,Selasa,3,Randy,Rebarman,Sakit,,,0,Surat dokter terlampir\n';
        downloadFileTextWeb('Template_Import_Absensi.csv', '\ufeff' + header + rows);
    };

    const downloadTemplateKaryawanCsv = () => {
        const header = 'No,Nama Karyawan,Jabatan,Status Data\n';
        const rows =
            '101,Melita,Admin,Aktif\n' +
            '102,Kahaturuddin,Carpenter,Aktif\n' +
            '103,Randy,Rebarman,Aktif\n';
        downloadFileTextWeb('Template_Import_Karyawan.csv', '\ufeff' + header + rows);
    };

    const exportRekapCsv = async () => {
        setExportingCsv(true);
        try {
            let queryParams = '';
            let filename = `Rekap_Absensi_Semua_${todayIso}.csv`;

            if (exportMode === 'hari_ini') {
                queryParams = `?mode=hari&tanggal=${todayIso}`;
                filename = `Rekap_Absensi_${todayIso}.csv`;
            } else if (exportMode === 'pilih_tanggal') {
                queryParams = `?mode=hari&tanggal=${exportTanggal}`;
                filename = `Rekap_Absensi_${exportTanggal}.csv`;
            } else if (exportMode === 'pilih_bulan') {
                const blnStr = `${exportTahun}-${String(exportBulan).padStart(2, '0')}`;
                queryParams = `?mode=bulan&bulan=${blnStr}`;
                filename = `Rekap_Absensi_Bulan_${blnStr}.csv`;
            } else {
                queryParams = `?mode=semua`;
                filename = `Rekap_Absensi_Semua_Terbagi_Per_Tanggal.csv`;
            }

            const response = await fetch(`${apiBaseUrl}/api/export-csv/${queryParams}`, {
                headers: { 'ngrok-skip-browser-warning': 'true' },
            });

            if (response.ok) {
                const csvText = await response.text();
                downloadFileTextWeb(filename, csvText);
                showAlert('sukses', 'Export Berhasil', `File ${filename} berhasil diunduh.`);
            } else {
                showAlert('error', 'Gagal Export', 'Gagal mengunduh data dari server.');
            }
        } catch (error) {
            console.error(error);
            showAlert('error', 'Error', 'Terjadi gangguan jaringan saat export CSV.');
        } finally {
            setExportingCsv(false);
        }
    };

    return (
        <View>
            <Text style={styles.sectionTitle}>Import & Export Data Absensi (CSV)</Text>

            {/* KARTU EXPORT REKAP ABSENSI DENGAN PILIHAN PERIODE */}
            <View style={styles.csvCard}>
                <View style={styles.csvIconHeader}>
                    <Ionicons name="file-tray-full" size={28} color="#059669" />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.csvCardTitle}>Export Rekap Absensi ke CSV</Text>
                        <Text style={styles.csvCardDesc}>
                            Pilih rentang waktu data yang ingin diunduh. Untuk pilihan Per Bulan dan Semua Data, isi file CSV otomatis terbagi rapi per tanggal.
                        </Text>
                    </View>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                    {[
                        { key: 'semua', label: 'Semua Data (Per Tanggal)' },
                        { key: 'hari_ini', label: `Hari Ini (${todayIso})` },
                        { key: 'pilih_tanggal', label: 'Pilih Tanggal' },
                        { key: 'pilih_bulan', label: 'Pilih Bulan & Tahun' },
                    ].map((opt) => {
                        const active = exportMode === opt.key;
                        return (
                            <TouchableOpacity
                                key={opt.key}
                                style={[styles.filterChip, active && styles.filterChipActive]}
                                onPress={() => setExportMode(opt.key as ExportMode)}
                            >
                                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                                    {opt.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {exportMode === 'pilih_tanggal' && (
                    <DatePickerInput
                        label="Pilih Tanggal Export:"
                        value={exportTanggal}
                        onChange={setExportTanggal}
                        accentColor="#059669"
                    />
                )}

                {exportMode === 'pilih_bulan' && (
                    <View style={{ marginBottom: 14 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <TouchableOpacity
                                onPress={() => setExportTahun(exportTahun - 1)}
                                style={{ padding: 8, backgroundColor: '#f1f5f9', borderRadius: 8 }}
                            >
                                <Ionicons name="chevron-back" size={18} color="#334155" />
                            </TouchableOpacity>
                            <Text style={{ fontWeight: 'bold', fontSize: 15, color: '#0f172a' }}>
                                Tahun {exportTahun}
                            </Text>
                            <TouchableOpacity
                                onPress={() => setExportTahun(exportTahun + 1)}
                                style={{ padding: 8, backgroundColor: '#f1f5f9', borderRadius: 8 }}
                            >
                                <Ionicons name="chevron-forward" size={18} color="#334155" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {NAMA_BULAN.map((namaBln, idx) => {
                                const blnNum = idx + 1;
                                const isSelected = exportBulan === blnNum;
                                return (
                                    <TouchableOpacity
                                        key={namaBln}
                                        style={[
                                            styles.filterChip,
                                            isSelected && { backgroundColor: '#059669', borderColor: '#059669' },
                                        ]}
                                        onPress={() => setExportBulan(blnNum)}
                                    >
                                        <Text
                                            style={[
                                                styles.filterChipText,
                                                isSelected && { color: '#ffffff' },
                                            ]}
                                        >
                                            {namaBln}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.uploadCsvBtn, { backgroundColor: '#059669' }]}
                    onPress={exportRekapCsv}
                    disabled={exportingCsv}
                >
                    {exportingCsv ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Ionicons name="download-outline" size={20} color="#fff" />
                            <Text style={styles.actionWhiteText}>Download Rekap Absensi (.CSV)</Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>

            {/* KARTU IMPORT DATA CSV */}
            <View style={styles.csvCard}>
                <View style={styles.csvIconHeader}>
                    <Ionicons name="cloud-upload" size={28} color="#ea580c" />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.csvCardTitle}>Import Data Absensi / Karyawan dari CSV</Text>
                        <Text style={styles.csvCardDesc}>
                            Mendukung format kolom contoh simulasi (Tanggal, No Karyawan/NIK, Nama Karyawan, Jabatan, Status Kehadiran, Jam Masuk, Jam Pulang, Catatan).
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={styles.uploadCsvBtn}
                    onPress={handlePilihDanImportCsv}
                    disabled={importingCsv}
                >
                    {importingCsv ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Ionicons name="document-attach-outline" size={20} color="#fff" />
                            <Text style={styles.actionWhiteText}>Pilih File .CSV & Import Sekarang</Text>
                        </>
                    )}
                </TouchableOpacity>

                {csvHasilLog && (
                    <View style={styles.csvResultBox}>
                        <Ionicons name="checkmark-circle" size={20} color="#059669" />
                        <Text style={styles.csvResultText}>{csvHasilLog}</Text>
                    </View>
                )}

                <View style={styles.templateRow}>
                    <TouchableOpacity style={styles.templateBtn} onPress={downloadTemplateAbsensiCsv}>
                        <Ionicons name="download-outline" size={16} color="#ea580c" />
                        <Text style={styles.editBtnText}>Template CSV Absensi</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.templateBtn} onPress={downloadTemplateKaryawanCsv}>
                        <Ionicons name="download-outline" size={16} color="#ea580c" />
                        <Text style={styles.editBtnText}>Template CSV Karyawan</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}