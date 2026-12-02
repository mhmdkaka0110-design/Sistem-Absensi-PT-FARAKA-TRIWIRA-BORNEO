import { StyleSheet } from 'react-native';

export const informasiStyles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: '#f4f6f9' 
    },
    header: {
        backgroundColor: '#0284c7',
        paddingTop: 50,
        paddingBottom: 30,
        paddingHorizontal: 20,
        alignItems: 'center',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        elevation: 5,
    },
    headerTitle: { 
        fontSize: 22, 
        fontWeight: 'bold', 
        color: '#fff', 
        marginBottom: 5 
    },
    headerSubtitle: { 
        fontSize: 14, 
        color: '#e0f2fe' 
    },
    
    // --- KARTU PENGUMUMAN ---
    card: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 10,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    cardTitle: { 
        fontSize: 16, 
        fontWeight: 'bold', 
        color: '#1e293b',
        flex: 1,
        marginRight: 10,
    },
    cardDate: { 
        fontSize: 12, 
        color: '#94a3b8',
        fontWeight: '600'
    },
    cardBody: { 
        fontSize: 14, 
        color: '#475569', 
        marginTop: 10, 
        lineHeight: 20 
    },
});