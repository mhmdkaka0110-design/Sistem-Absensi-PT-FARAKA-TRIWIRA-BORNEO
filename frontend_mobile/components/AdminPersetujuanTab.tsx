import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { adminStyles as styles } from '../styles/AdminHomeStyles';

interface AdminPersetujuanTabProps {
    pengajuanList: any[];
    getNamaKaryawan: (item: any) => string;
    getJabatanKaryawan: (item: any) => string;
    resolveMediaUrl: (rawPath: string | null) => string | null;
    onPreviewImage: (title: string, url: string) => void;
    onUbahStatus: (pengajuan: any, statusBaru: 'Disetujui' | 'Ditolak') => void;
    onHapusPengajuan: (pengajuan: any) => void;
}

export default function AdminPersetujuanTab({
    pengajuanList,
    getNamaKaryawan,
    getJabatanKaryawan,
    resolveMediaUrl,
    onPreviewImage,
    onUbahStatus,
    onHapusPengajuan,
}: AdminPersetujuanTabProps) {
    const [filterStatusPengajuan, setFilterStatusPengajuan] = useState<string>('Semua');

    const filtered = pengajuanList.filter((p) =>
        filterStatusPengajuan === 'Semua' ? true : p.status === filterStatusPengajuan
    );

    return (
        <View>
            <Text style={styles.sectionTitle}>Persetujuan Izin, Sakit & Cuti</Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 15 }}>
                {['Semua', 'Menunggu Persetujuan', 'Disetujui', 'Ditolak'].map((st) => {
                    const active = filterStatusPengajuan === st;
                    return (
                        <TouchableOpacity
                            key={st}
                            style={[styles.filterChip, active && styles.filterChipActive]}
                            onPress={() => setFilterStatusPengajuan(st)}
                        >
                            <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                                {st}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {filtered.length === 0 ? (
                <View style={styles.emptyBox}>
                    <Ionicons name="document-text-outline" size={36} color="#94a3b8" />
                    <Text style={styles.emptyText}>Tidak ada data pengajuan untuk filter ini.</Text>
                </View>
            ) : (
                filtered.map((item) => {
                    const buktiUrl = resolveMediaUrl(item.bukti_surat);
                    const isPending = item.status === 'Menunggu Persetujuan';
                    const badgeBg =
                        item.status === 'Disetujui'
                            ? '#d1fae5'
                            : item.status === 'Ditolak'
                            ? '#fee2e2'
                            : '#fef3c7';
                    const badgeColor =
                        item.status === 'Disetujui'
                            ? '#059669'
                            : item.status === 'Ditolak'
                            ? '#dc2626'
                            : '#d97706';

                    return (
                        <View key={item.id} style={styles.activityCard}>
                            <View style={styles.activityTop}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.activityName}>{getNamaKaryawan(item)}</Text>
                                    <Text style={styles.activityMeta}>
                                        {getJabatanKaryawan(item)} • Jenis: {item.jenis_pengajuan}
                                    </Text>
                                </View>
                                <View style={[styles.statusPill, { backgroundColor: badgeBg }]}>
                                    <Text style={[styles.statusPillText, { color: badgeColor }]}>
                                        {item.status}
                                    </Text>
                                </View>
                            </View>

                            <Text style={styles.detailLine}>
                                Periode: {item.tanggal_mulai} s/d {item.tanggal_selesai}
                            </Text>
                            <Text style={styles.keteranganBox}>"{item.keterangan}"</Text>

                            <View style={styles.activityActions}>
                                {buktiUrl && (
                                    <TouchableOpacity
                                        style={styles.photoBtn}
                                        onPress={() =>
                                            onPreviewImage(
                                                `Lampiran ${item.jenis_pengajuan}: ${getNamaKaryawan(item)}`,
                                                buktiUrl
                                            )
                                        }
                                    >
                                        <Ionicons name="attach-outline" size={17} color="#0284c7" />
                                        <Text style={styles.photoBtnText}>Lihat Berkas / Foto</Text>
                                    </TouchableOpacity>
                                )}

                                {isPending && (
                                    <>
                                        <TouchableOpacity
                                            style={styles.approveBtn}
                                            onPress={() => onUbahStatus(item, 'Disetujui')}
                                        >
                                            <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                                            <Text style={styles.actionWhiteText}>Setujui</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            style={styles.rejectBtn}
                                            onPress={() => onUbahStatus(item, 'Ditolak')}
                                        >
                                            <Ionicons name="close-circle-outline" size={16} color="#fff" />
                                            <Text style={styles.actionWhiteText}>Tolak</Text>
                                        </TouchableOpacity>
                                    </>
                                )}

                                <TouchableOpacity
                                    style={styles.deleteMiniBtn}
                                    onPress={() => onHapusPengajuan(item)}
                                >
                                    <Ionicons name="trash-outline" size={16} color="#ef4444" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    );
                })
            )}
        </View>
    );
}