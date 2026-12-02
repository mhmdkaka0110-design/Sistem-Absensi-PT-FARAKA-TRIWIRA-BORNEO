import { StyleSheet } from 'react-native';

export const datePickerStyles = StyleSheet.create({
    container: {
        marginBottom: 14,
    },
    label: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#334155',
        marginBottom: 6,
    },
    webInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 48,
    },
    mobileTrigger: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 48,
        gap: 10,
    },
    mobileValueText: {
        flex: 1,
        fontSize: 14,
        color: '#1e293b',
        fontWeight: '500',
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    calendarCard: {
        backgroundColor: '#fff',
        borderRadius: 18,
        padding: 18,
        width: '100%',
        maxWidth: 340,
    },
    navRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    navRowMonth: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    navBtn: {
        padding: 8,
        backgroundColor: '#f1f5f9',
        borderRadius: 8,
    },
    yearTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#475569',
    },
    monthTitle: {
        fontSize: 17,
        fontWeight: 'bold',
    },
    weekRow: {
        flexDirection: 'row',
        marginBottom: 6,
    },
    weekDayText: {
        width: '14.28%',
        textAlign: 'center',
        fontSize: 12,
        fontWeight: 'bold',
        color: '#64748b',
    },
    daysGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    dayCell: {
        width: '14.28%',
        height: 38,
        justifyContent: 'center',
        alignItems: 'center',
    },
    dayText: {
        fontSize: 14,
        color: '#1e293b',
    },
    closeBtn: {
        marginTop: 14,
        backgroundColor: '#e2e8f0',
        paddingVertical: 11,
        borderRadius: 10,
        alignItems: 'center',
    },
    closeBtnText: {
        color: '#334155',
        fontWeight: 'bold',
    },
});