import { StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const homeStyles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#f9fafb' },
    scrollContent: { flexGrow: 1 },
    headerBackground: { backgroundColor: '#0284c7', paddingHorizontal: 20, paddingTop: 40, paddingBottom: 60, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTop: { flexDirection: 'row', alignItems: 'center' },
    avatarContainer: { width: 50, height: 50, backgroundColor: '#fff', borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    userInfo: { flex: 1 },
    greetingText: { fontSize: 14, color: '#e0f2fe' },
    namaText: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 2 },
    jabatanText: { fontSize: 12, color: '#e0f2fe', fontWeight: 'bold' },
    statusCard: { backgroundColor: '#fff', marginHorizontal: 20, marginTop: -40, borderRadius: 20, padding: 20, alignItems: 'center', elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
    clockText: { fontSize: 36, fontWeight: 'bold', color: '#0284c7' },
    dateText: { fontSize: 14, color: '#6b7280', marginBottom: 15 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fee2e2', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, marginBottom: 20 },
    statusBadgeText: { color: '#dc2626', marginLeft: 5, fontWeight: 'bold', fontSize: 12 },
    absenRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%' },
    btnAbsen: { flex: 1, paddingVertical: 15, borderRadius: 15, alignItems: 'center', marginHorizontal: 5, flexDirection: 'row', justifyContent: 'center' },
    btnMasuk: { backgroundColor: '#10b981' },
    btnPulang: { backgroundColor: '#ef4444' },
    btnDisabled: { backgroundColor: '#f3f4f6', borderWidth: 1, borderColor: '#e5e7eb' },
    btnAbsenText: { color: '#fff', fontWeight: 'bold', fontSize: 16, marginLeft: 8 },
    warningBanner: { backgroundColor: '#fef2f2', marginHorizontal: 20, marginTop: 20, padding: 15, borderRadius: 15, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#fca5a5' },
    warningTitle: { color: '#991b1b', fontWeight: 'bold', fontSize: 14 },
    warningDesc: { color: '#b91c1c', fontSize: 12, marginTop: 2 },
    menuContainer: { paddingHorizontal: 20, marginTop: 20 },
    sectionTitle: { fontSize: 14, color: '#6b7280', marginBottom: 15, fontWeight: '500' },
    gridRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start' },
    gridItem: { width: (width - 40) / 4, alignItems: 'center', marginBottom: 20 }, 
    iconBox: { width: 55, height: 55, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    gridLabel: { fontSize: 12, color: '#4b5563', textAlign: 'center', fontWeight: '500' },
    bottomNav: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: '#fff', flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6', elevation: 10 },
    navItem: { alignItems: 'center', flex: 1 },
    navText: { fontSize: 10, marginTop: 4, color: '#9ca3af' }
});