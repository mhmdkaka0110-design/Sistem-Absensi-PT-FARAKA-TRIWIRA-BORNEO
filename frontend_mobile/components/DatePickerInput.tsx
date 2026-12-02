import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { datePickerStyles as styles } from '../styles/DatePickerStyles';

interface DatePickerInputProps {
    label: string;
    value: string; // Format: YYYY-MM-DD
    onChange: (dateStr: string) => void;
    accentColor?: string;
}

const NAMA_BULAN = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export default function DatePickerInput({
    label,
    value,
    onChange,
    accentColor = '#dc2626',
}: DatePickerInputProps) {
    const [modalVisible, setModalVisible] = useState(false);

    const parseDate = (str: string) => {
        const parts = str.split('-');
        if (parts.length === 3) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            const d = parseInt(parts[2], 10);
            if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
                return { year: y, month: m, day: d };
            }
        }
        const now = new Date();
        return {
            year: now.getFullYear(),
            month: now.getMonth(),
            day: now.getDate(),
        };
    };

    const initial = parseDate(value);
    const [viewYear, setViewYear] = useState(initial.year);
    const [viewMonth, setViewMonth] = useState(initial.month);

    const bukaKalender = () => {
        const parsed = parseDate(value);
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
        setModalVisible(true);
    };

    const formatTampilanIndo = (str: string) => {
        if (!str) return 'Pilih Tanggal...';
        const { year, month, day } = parseDate(str);
        return `${String(day).padStart(2, '0')} ${NAMA_BULAN[month]} ${year} (${str})`;
    };

    const pilihTanggal = (day: number) => {
        const mStr = String(viewMonth + 1).padStart(2, '0');
        const dStr = String(day).padStart(2, '0');
        onChange(`${viewYear}-${mStr}-${dStr}`);
        setModalVisible(false);
    };

    const gantiBulan = (delta: number) => {
        let newMonth = viewMonth + delta;
        let newYear = viewYear;
        if (newMonth < 0) {
            newMonth = 11;
            newYear -= 1;
        } else if (newMonth > 11) {
            newMonth = 0;
            newYear += 1;
        }
        setViewMonth(newMonth);
        setViewYear(newYear);
    };

    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    return (
        <View style={styles.container}>
            <Text style={styles.label}>{label}</Text>

            {Platform.OS === 'web' ? (
                <View style={styles.webInputWrapper}>
                    <Ionicons name="calendar-outline" size={20} color={accentColor} />
                    {React.createElement('input', {
                        type: 'date',
                        value: value,
                        onChange: (e: any) => onChange(e.target.value),
                        style: {
                            flex: 1,
                            border: 'none',
                            outline: 'none',
                            backgroundColor: 'transparent',
                            fontSize: '15px',
                            color: '#1e293b',
                            fontFamily: 'inherit',
                            marginLeft: '10px',
                            cursor: 'pointer',
                        },
                    })}
                </View>
            ) : (
                <TouchableOpacity style={styles.mobileTrigger} onPress={bukaKalender}>
                    <Ionicons name="calendar-outline" size={20} color={accentColor} />
                    <Text style={styles.mobileValueText}>{formatTampilanIndo(value)}</Text>
                    <Ionicons name="chevron-down" size={18} color="#64748b" />
                </TouchableOpacity>
            )}

            <Modal
                visible={modalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.overlay}>
                    <View style={styles.calendarCard}>
                        <View style={styles.navRow}>
                            <TouchableOpacity onPress={() => setViewYear(viewYear - 1)} style={styles.navBtn}>
                                <Ionicons name="play-back" size={16} color="#475569" />
                            </TouchableOpacity>
                            <Text style={styles.yearTitle}>{viewYear}</Text>
                            <TouchableOpacity onPress={() => setViewYear(viewYear + 1)} style={styles.navBtn}>
                                <Ionicons name="play-forward" size={16} color="#475569" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.navRowMonth}>
                            <TouchableOpacity onPress={() => gantiBulan(-1)} style={styles.navBtn}>
                                <Ionicons name="chevron-back" size={20} color={accentColor} />
                            </TouchableOpacity>
                            <Text style={[styles.monthTitle, { color: accentColor }]}>
                                {NAMA_BULAN[viewMonth]}
                            </Text>
                            <TouchableOpacity onPress={() => gantiBulan(1)} style={styles.navBtn}>
                                <Ionicons name="chevron-forward" size={20} color={accentColor} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.weekRow}>
                            {HARI_SINGKAT.map((h) => (
                                <Text key={h} style={styles.weekDayText}>
                                    {h}
                                </Text>
                            ))}
                        </View>

                        <View style={styles.daysGrid}>
                            {cells.map((day, idx) => {
                                if (day === null) {
                                    return <View key={`empty-${idx}`} style={styles.dayCell} />;
                                }
                                const cellDateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                const isSelected = cellDateStr === value;

                                return (
                                    <TouchableOpacity
                                        key={`day-${day}`}
                                        style={[
                                            styles.dayCell,
                                            isSelected && { backgroundColor: accentColor, borderRadius: 8 },
                                        ]}
                                        onPress={() => pilihTanggal(day)}
                                    >
                                        <Text
                                            style={[
                                                styles.dayText,
                                                isSelected && { color: '#fff', fontWeight: 'bold' },
                                            ]}
                                        >
                                            {day}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <TouchableOpacity
                            style={styles.closeBtn}
                            onPress={() => setModalVisible(false)}
                        >
                            <Text style={styles.closeBtnText}>Tutup</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}