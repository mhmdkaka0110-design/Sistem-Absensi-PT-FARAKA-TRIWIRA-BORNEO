import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AlertProvider } from './components/CustomAlert';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import RiwayatScreen from './screens/RiwayatScreen';
import InformasiScreen from './screens/InformasiScreen';
import ProfilScreen from './screens/ProfilScreen';
import CameraScreen from './screens/CameraScreen';
import PengajuanSakitScreen from './screens/PengajuanSakitScreen';
import PengajuanCutiScreen from './screens/PengajuanCutiScreen';
import PengajuanIzinScreen from './screens/PengajuanIzinScreen';
import AdminHomeScreen from './screens/AdminHomeScreen';

const Stack = createNativeStackNavigator();

export default function App() {
    return (
        <AlertProvider>
            <NavigationContainer>
                <Stack.Navigator initialRouteName="Login">
                    <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />

                    {/* 4 MENU UTAMA KARYAWAN (TANPA ANIMASI SLIDE AGAR SEPERTI TAB) */}
                    <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false, animation: 'none' }} />
                    <Stack.Screen name="Riwayat" component={RiwayatScreen} options={{ headerShown: false, animation: 'none' }} />
                    <Stack.Screen name="Informasi" component={InformasiScreen} options={{ headerShown: false, animation: 'none' }} />
                    <Stack.Screen name="Profil" component={ProfilScreen} options={{ headerShown: false, animation: 'none' }} />

                    {/* HALAMAN AKSI & FORM */}
                    <Stack.Screen name="Camera" component={CameraScreen} options={{ headerShown: false }} />
                    <Stack.Screen name="PengajuanSakit" component={PengajuanSakitScreen} options={{ headerShown: true, title: 'Pengajuan Sakit' }} />
                    <Stack.Screen name="PengajuanCuti" component={PengajuanCutiScreen} options={{ headerShown: true, title: 'Pengajuan Cuti' }} />
                    <Stack.Screen name="PengajuanIzin" component={PengajuanIzinScreen} options={{ headerShown: true, title: 'Pengajuan Izin' }} />

                    {/* HALAMAN ADMIN */}
                    <Stack.Screen name="AdminHome" component={AdminHomeScreen} options={{ headerShown: false }} />
                </Stack.Navigator>
            </NavigationContainer>
        </AlertProvider>
    );
}