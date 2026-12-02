import { StyleSheet, Platform } from 'react-native';

export const webDateInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    fontSize: '14px',
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
};

export const pengajuanStyles = StyleSheet.create({
    rootContainer: {
        flex: 1,
        minHeight: 0,
        backgroundColor: '#f1f5f9',
    },
    flexOne: {
        flex: 1,
        minHeight: 0,
    },
    header: {
        backgroundColor: '#0284c7',
        paddingTop: Platform.OS === 'ios' ? 52 : 18,
        paddingBottom: 16,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 3,
    },
    backBtn: {
        marginRight: 12,
        padding: 4,
    },
    headerTitle: {
        color: '#ffffff',
        fontSize: 18,
        fontWeight: '700',
    },
    scrollView: {
        flex: 1,
        minHeight: 0,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 96,
        alignItems: 'center',
    },
    card: {
        width: '100%',
        maxWidth: 540,
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 20,
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    badgeRow: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    badge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
    },
    badgeSakit: {
        backgroundColor: '#fee2e2',
    },
    badgeCuti: {
        backgroundColor: '#ede9fe',
    },
    badgeIzin: {
        backgroundColor: '#fef3c7',
    },
    badgeText: {
        fontSize: 13,
        fontWeight: '700',
    },
    badgeTextSakit: {
        color: '#dc2626',
    },
    badgeTextCuti: {
        color: '#7c3aed',
    },
    badgeTextIzin: {
        color: '#d97706',
    },
    fieldGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#334155',
        marginBottom: 6,
    },
    requiredMark: {
        color: '#dc2626',
    },
    input: {
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 11,
        fontSize: 14,
        color: '#0f172a',
    },
    textArea: {
        minHeight: 96,
        paddingTop: 10,
    },
    uploadBox: {
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: '#38bdf8',
        backgroundColor: '#f0f9ff',
        borderRadius: 12,
        paddingVertical: 22,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    uploadTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0284c7',
        marginTop: 8,
    },
    uploadSub: {
        fontSize: 12,
        color: '#64748b',
        marginTop: 2,
    },
    previewWrapper: {
        alignItems: 'center',
    },
    fileBadge: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#ecfdf5',
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: '#10b981',
        borderRadius: 10,
        paddingVertical: 10,
        paddingHorizontal: 12,
        marginBottom: 10,
        gap: 6,
    },
    fileNameText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#065f46',
        maxWidth: '85%',
    },
    previewImage: {
        width: '100%',
        height: 180,
        borderRadius: 10,
        backgroundColor: '#e2e8f0',
    },
    removeFileBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingVertical: 6,
        paddingHorizontal: 12,
        gap: 4,
    },
    removeFileText: {
        color: '#dc2626',
        fontSize: 13,
        fontWeight: '600',
    },
    submitBtn: {
        marginTop: 8,
        backgroundColor: '#0284c7',
        borderRadius: 12,
        paddingVertical: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: '#0284c7',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
        elevation: 3,
    },
    submitBtnDisabled: {
        opacity: 0.7,
    },
    submitBtnText: {
        color: '#ffffff',
        fontSize: 15,
        fontWeight: '700',
    },
});