import React, { createContext, useContext, useState, ReactNode } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type AlertType = 'sukses' | 'error' | 'peringatan' | 'info';

type AlertOptions = {
    type: AlertType;
    title: string;
    message: string;
    isConfirm?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
};

type AlertContextType = {
    showAlert: (
        type: AlertType,
        title: string,
        message: string,
        onConfirm?: () => void
    ) => void;
    showConfirm: (
        title: string,
        message: string,
        onConfirm: () => void,
        confirmText?: string,
        cancelText?: string
    ) => void;
};

const AlertContext = createContext<AlertContextType>({
    showAlert: () => {},
    showConfirm: () => {},
});

export const useAlert = () => useContext(AlertContext);

export function AlertProvider({ children }: { children: ReactNode }) {
    const [visible, setVisible] = useState(false);
    const [config, setConfig] = useState<AlertOptions>({
        type: 'info',
        title: '',
        message: '',
        isConfirm: false,
    });

    const showAlert = (
        type: AlertType,
        title: string,
        message: string,
        onConfirm?: () => void
    ) => {
        setConfig({
            type,
            title,
            message,
            isConfirm: false,
            confirmText: 'OK',
            onConfirm,
        });
        setVisible(true);
    };

    const showConfirm = (
        title: string,
        message: string,
        onConfirm: () => void,
        confirmText = 'Ya, Lanjutkan',
        cancelText = 'Batal'
    ) => {
        setConfig({
            type: 'peringatan',
            title,
            message,
            isConfirm: true,
            confirmText,
            cancelText,
            onConfirm,
        });
        setVisible(true);
    };

    const handleConfirm = () => {
        setVisible(false);
        if (config.onConfirm) {
            config.onConfirm();
        }
    };

    const handleCancel = () => {
        setVisible(false);
    };

    const getTheme = () => {
        switch (config.type) {
            case 'sukses':
                return {
                    icon: 'checkmark-circle' as const,
                    color: '#10b981',
                    bgLight: '#d1fae5',
                };
            case 'error':
                return {
                    icon: 'close-circle' as const,
                    color: '#ef4444',
                    bgLight: '#fee2e2',
                };
            case 'peringatan':
                return {
                    icon: 'warning' as const,
                    color: '#f59e0b',
                    bgLight: '#fef3c7',
                };
            default:
                return {
                    icon: 'information-circle' as const,
                    color: '#0284c7',
                    bgLight: '#e0f2fe',
                };
        }
    };

    const theme = getTheme();

    return (
        <AlertContext.Provider value={{ showAlert, showConfirm }}>
            {children}

            <Modal
                transparent
                visible={visible}
                animationType="fade"
                onRequestClose={handleCancel}
            >
                <View style={styles.overlay}>
                    <View style={styles.card}>
                        {/* Lingkaran Ikon Status */}
                        <View style={[styles.iconCircle, { backgroundColor: theme.bgLight }]}>
                            <Ionicons name={theme.icon} size={38} color={theme.color} />
                        </View>

                        {/* Judul & Pesan */}
                        <Text style={styles.title}>{config.title}</Text>
                        <Text style={styles.message}>{config.message}</Text>

                        {/* Tombol Aksi */}
                        {config.isConfirm ? (
                            <View style={styles.confirmRow}>
                                <TouchableOpacity
                                    style={[styles.btn, styles.cancelBtn]}
                                    onPress={handleCancel}
                                >
                                    <Text style={styles.cancelText}>
                                        {config.cancelText || 'Batal'}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.btn, { backgroundColor: '#ef4444' }]}
                                    onPress={handleConfirm}
                                >
                                    <Text style={styles.confirmText}>
                                        {config.confirmText || 'Ya'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <TouchableOpacity
                                style={[styles.singleBtn, { backgroundColor: theme.color }]}
                                onPress={handleConfirm}
                            >
                                <Text style={styles.confirmText}>
                                    {config.confirmText || 'OK'}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </Modal>
        </AlertContext.Provider>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    card: {
        backgroundColor: '#ffffff',
        width: '100%',
        maxWidth: 360,
        borderRadius: 22,
        paddingVertical: 26,
        paddingHorizontal: 22,
        alignItems: 'center',
        elevation: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
    },
    iconCircle: {
        width: 68,
        height: 68,
        borderRadius: 34,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 19,
        fontWeight: 'bold',
        color: '#0f172a',
        textAlign: 'center',
        marginBottom: 8,
    },
    message: {
        fontSize: 14,
        color: '#475569',
        textAlign: 'center',
        lineHeight: 21,
        marginBottom: 24,
    },
    singleBtn: {
        width: '100%',
        paddingVertical: 13,
        borderRadius: 12,
        alignItems: 'center',
    },
    confirmRow: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    btn: {
        flex: 1,
        paddingVertical: 13,
        borderRadius: 12,
        alignItems: 'center',
    },
    cancelBtn: {
        backgroundColor: '#f1f5f9',
    },
    cancelText: {
        color: '#475569',
        fontSize: 15,
        fontWeight: 'bold',
    },
    confirmText: {
        color: '#ffffff',
        fontSize: 15,
        fontWeight: 'bold',
    },
});