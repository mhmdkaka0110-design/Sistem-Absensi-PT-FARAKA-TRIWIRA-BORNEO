import { StyleSheet } from 'react-native';

export const profilStyles = StyleSheet.create({
    // --- AREA HEADER BIRU ---
    header: {
        backgroundColor: '#0284c7',
        paddingTop: 50,
        paddingBottom: 50,
        alignItems: 'center',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        elevation: 5,
    },
    avatarCircle: {
        width: 80,
        height: 80,
        backgroundColor: '#e0f2fe',
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        elevation: 3,
    },
    namaText: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 5,
    },
    jabatanText: {
        fontSize: 14,
        color: '#e0f2fe',
        fontWeight: '500',
    },

    // --- KARTU DATA DIRI ---
    card: {
        backgroundColor: '#fff',
        marginHorizontal: 20,
        marginTop: -25, // Efek menumpuk (overlap) ke atas header biru
        borderRadius: 15,
        padding: 20,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
    },
    infoRow: {
        flexDirection: 'row', // Membuat ikon dan teks berjejer ke samping
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    infoTextBox: {
        marginLeft: 15,
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        color: '#64748b',
        marginBottom: 3,
    },
    infoValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1e293b',
    },

    // --- TOMBOL LOGOUT ---
    logoutBtn: {
        backgroundColor: '#fee2e2',
        marginHorizontal: 20,
        marginTop: 30,
        paddingVertical: 15,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#fca5a5',
    },
    logoutText: {
        color: '#dc2626',
        fontWeight: 'bold',
        fontSize: 16,
        marginLeft: 8,
    },
});