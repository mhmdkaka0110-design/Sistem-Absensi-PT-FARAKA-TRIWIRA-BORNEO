import { StyleSheet } from 'react-native';

export const riwayatStyles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f6f9' },
    header: { backgroundColor: '#0284c7', padding: 25, paddingTop: 55, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 5 },
    headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
    headerSubtitle: { color: '#e0f2fe', fontSize: 14, marginTop: 5 },
    filterContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginTop: 20, marginBottom: 10 },
    filterTitle: { fontSize: 16, fontWeight: 'bold', color: '#334155' },
    filterBtn: { backgroundColor: '#e2e8f0', paddingHorizontal: 15, paddingVertical: 6, borderRadius: 20 },
    filterBtnText: { color: '#475569', fontWeight: 'bold', fontSize: 12 },
    listContainer: { paddingHorizontal: 20, paddingBottom: 100 },
    card: { backgroundColor: '#fff', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 2, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 5 },
    dateBox: { backgroundColor: '#f8fafc', padding: 10, borderRadius: 10, alignItems: 'center', width: 65, marginRight: 15 },
    dateDay: { fontSize: 20, fontWeight: 'bold', color: '#0f172a' },
    dateMonth: { fontSize: 12, color: '#64748b', fontWeight: 'bold' },
    infoBox: { flex: 1 },
    statusText: { fontSize: 14, fontWeight: 'bold', marginBottom: 5 },
    timeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
    timeText: { fontSize: 12, color: '#64748b', marginLeft: 5 },
    emptyText: { textAlign: 'center', color: '#94a3b8', marginTop: 50, fontSize: 14 }
});