import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Props = {
    navigation: any;
    activeTab: 'Home' | 'Riwayat' | 'Informasi' | 'Profil';
};

export default function BottomNavKaryawan({ navigation, activeTab }: Props) {
    const menus = [
        { name: 'Home', label: 'Home', iconActive: 'home', iconInactive: 'home-outline' },
        { name: 'Riwayat', label: 'Riwayat', iconActive: 'time', iconInactive: 'time-outline' },
        { name: 'Informasi', label: 'Informasi', iconActive: 'newspaper', iconInactive: 'newspaper-outline' },
        { name: 'Profil', label: 'Profil', iconActive: 'person', iconInactive: 'person-outline' },
    ] as const;

    return (
        <View style={styles.bottomNav}>
            {menus.map((item) => {
                const isActive = activeTab === item.name;
                return (
                    <TouchableOpacity
                        key={item.name}
                        style={styles.navItem}
                        onPress={() => navigation.navigate(item.name)}
                    >
                        <Ionicons
                            name={isActive ? item.iconActive : item.iconInactive}
                            size={24}
                            color={isActive ? '#0284c7' : '#9ca3af'}
                        />
                        <Text style={[styles.navText, isActive && styles.navTextActive]}>
                            {item.label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    bottomNav: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 10,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        elevation: 10,
    },
    navItem: { alignItems: 'center', flex: 1 },
    navText: { fontSize: 11, marginTop: 4, color: '#9ca3af' },
    navTextActive: { color: '#0284c7', fontWeight: 'bold' },
});