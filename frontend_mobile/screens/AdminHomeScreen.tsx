import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
  useWindowDimensions,
  AppState,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { adminStyles as styles } from "../styles/AdminHomeStyles";
import { useAlert } from "../components/CustomAlert";
import AdminDashboardTab from "../components/AdminDashboardTab";
import AdminPersetujuanTab from "../components/AdminPersetujuanTab";
import AdminKaryawanTab from "../components/AdminKaryawanTab";
import AdminInformasiTab from "../components/AdminInformasiTab";
import AdminCsvTab from "../components/AdminCsvTab";
import ImagePreviewModal from "../components/ImagePreviewModal";

const API_BASE_URL = "https://kakajong.pythonanywhere.com";

type AdminTab = "dashboard" | "persetujuan" | "karyawan" | "informasi" | "csv";

// Helper format tanggal lokal YYYY-MM-DD (akurat jam 00:00 WITA/WIB/WIT, bukan UTC)
const getLocalIsoDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export default function AdminHomeScreen({ navigation }: any) {
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === "web" && width >= 820;
  const { showAlert, showConfirm } = useAlert();

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [namaAdmin, setNamaAdmin] = useState("Admin HRD");
  const [waktuSekarang, setWaktuSekarang] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [karyawanList, setKaryawanList] = useState<any[]>([]);
  const [absensiList, setAbsensiList] = useState<any[]>([]);
  const [pengajuanList, setPengajuanList] = useState<any[]>([]);
  const [informasiList, setInformasiList] = useState<any[]>([]);

  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewImageTitle, setPreviewImageTitle] = useState<string>("");

  const todayIso = getLocalIsoDate(waktuSekarang);
  const lastDateRef = useRef<string>(todayIso);

  const fetchAllAdminData = useCallback(async () => {
    try {
      const namaStored = await AsyncStorage.getItem("namaKaryawan");
      if (namaStored) setNamaAdmin(namaStored);

      const headers = {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        "ngrok-skip-browser-warning": "true",
      };

      const [resKaryawan, resAbsensi, resPengajuan, resInformasi] = await Promise.all([
        fetch(`${API_BASE_URL}/api/karyawan/`, { headers, cache: "no-store" }),
        fetch(`${API_BASE_URL}/api/absensi/`, { headers, cache: "no-store" }),
        fetch(`${API_BASE_URL}/api/pengajuan/`, { headers, cache: "no-store" }),
        fetch(`${API_BASE_URL}/api/informasi/`, { headers, cache: "no-store" }),
      ]);

      if (resKaryawan.ok) {
        const dataK = await resKaryawan.json();
        setKaryawanList(Array.isArray(dataK) ? dataK : []);
      }
      if (resAbsensi.ok) {
        const dataA = await resAbsensi.json();
        setAbsensiList(Array.isArray(dataA) ? dataA : []);
      }
      if (resPengajuan.ok) {
        const dataP = await resPengajuan.json();
        setPengajuanList(Array.isArray(dataP) ? dataP : []);
      }
      if (resInformasi.ok) {
        const dataI = await resInformasi.json();
        setInformasiList(Array.isArray(dataI?.data) ? dataI.data : []);
      }
    } catch (error) {
      console.error("Gagal memuat data admin:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Timer detik + deteksi otomatis pergantian hari pukul 00:00
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setWaktuSekarang(now);

      const currentIso = getLocalIsoDate(now);
      if (currentIso !== lastDateRef.current) {
        lastDateRef.current = currentIso;
        fetchAllAdminData();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [fetchAllAdminData]);

  // Load awal + Auto-Sync Latar Belakang tiap 5 detik + saat pindah tab browser / buka aplikasi
  useEffect(() => {
    fetchAllAdminData();

    const autoSyncInterval = setInterval(() => {
      fetchAllAdminData();
    }, 5000);

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        fetchAllAdminData();
      }
    });

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchAllAdminData();
      }
    };

    if (Platform.OS === "web" && typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      clearInterval(autoSyncInterval);
      appStateSub.remove();
      if (Platform.OS === "web" && typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [fetchAllAdminData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAllAdminData();
  };

  const resolveMediaUrl = (rawPath: string | null) => {
    if (!rawPath) return null;
    const mediaIndex = rawPath.indexOf("/media/");
    if (mediaIndex !== -1) {
      return `${API_BASE_URL}${rawPath.substring(mediaIndex)}`;
    }
    if (rawPath.startsWith("http://") || rawPath.startsWith("https://")) {
      return rawPath.replace("http://", "https://");
    }
    return `${API_BASE_URL}${rawPath.startsWith("/") ? "" : "/"}${rawPath}`;
  };

  const getNamaKaryawan = (item: any) => {
    if (item.nama_karyawan) return item.nama_karyawan;
    const found = karyawanList.find((k) => String(k.id) === String(item.karyawan));
    return found ? found.nama_lengkap : `Karyawan #${item.karyawan}`;
  };

  const getJabatanKaryawan = (item: any) => {
    if (item.jabatan_karyawan) return item.jabatan_karyawan;
    const found = karyawanList.find((k) => String(k.id) === String(item.karyawan));
    return found ? found.jabatan : "-";
  };

  // Hitung statistik khusus HARI INI (todayIso)
  const karyawanAktifList = karyawanList.filter((k) => k.is_active !== false);
  const absensiHariIni = absensiList.filter((a) => a.tanggal === todayIso);
  const pengajuanAktifHariIni = pengajuanList.filter(
    (p) =>
      p.status === "Disetujui" &&
      p.tanggal_mulai <= todayIso &&
      p.tanggal_selesai >= todayIso
  );

  const jumlahHadir = absensiHariIni.filter((a) => a.status_masuk === "Hadir").length;
  const jumlahTerlambat = absensiHariIni.filter((a) => a.status_masuk === "Terlambat").length;
  const jumlahIzinSakit = pengajuanAktifHariIni.length;

  const sudahTercatatIds = new Set([
    ...absensiHariIni.map((a) => String(a.karyawan)),
    ...pengajuanAktifHariIni.map((p) => String(p.karyawan)),
  ]);
  const jumlahAlpa = karyawanAktifList.filter(
    (k) => !sudahTercatatIds.has(String(k.id))
  ).length;

  const menungguCount = pengajuanList.filter(
    (p) => p.status === "Menunggu Persetujuan"
  ).length;

  const handleLogout = () => {
    showConfirm(
      "Konfirmasi Keluar",
      "Apakah Anda yakin ingin keluar dari Dashboard Admin?",
      async () => {
        await AsyncStorage.clear();
        navigation.replace("Login");
      },
      "Ya, Keluar",
      "Batal"
    );
  };

  const ubahStatusPengajuan = (
    pengajuan: any,
    statusBaru: "Disetujui" | "Ditolak"
  ) => {
    const nama = getNamaKaryawan(pengajuan);
    showConfirm(
      `${statusBaru === "Disetujui" ? "Setujui" : "Tolak"} Pengajuan`,
      `Ubah status pengajuan ${pengajuan.jenis_pengajuan} milik ${nama} menjadi "${statusBaru}"?`,
      async () => {
        try {
          const response = await fetch(
            `${API_BASE_URL}/api/pengajuan/${pengajuan.id}/`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                "ngrok-skip-browser-warning": "true",
              },
              body: JSON.stringify({ status: statusBaru }),
            }
          );
          if (response.ok) {
            showAlert(
              "sukses",
              "Status Diperbarui",
              `Pengajuan ${nama} telah ${statusBaru.toLowerCase()}.`
            );
            fetchAllAdminData();
          } else {
            showAlert(
              "error",
              "Gagal Memperbarui",
              "Tidak dapat mengubah status pengajuan."
            );
          }
        } catch (err) {
          console.error(err);
          showAlert("error", "Kesalahan Jaringan", "Gagal terhubung ke server Django.");
        }
      },
      statusBaru === "Disetujui" ? "Setujui" : "Tolak",
      "Batal"
    );
  };

  const hapusPengajuan = (pengajuan: any) => {
    showConfirm(
      "Hapus Pengajuan",
      `Hapus permanen data pengajuan ${pengajuan.jenis_pengajuan} milik ${getNamaKaryawan(pengajuan)}?`,
      async () => {
        try {
          const res = await fetch(
            `${API_BASE_URL}/api/pengajuan/${pengajuan.id}/`,
            {
              method: "DELETE",
              headers: { "ngrok-skip-browser-warning": "true" },
            }
          );
          if (res.ok || res.status === 204) {
            showAlert("sukses", "Terhapus", "Data pengajuan berhasil dihapus.");
            fetchAllAdminData();
          }
        } catch (e) {
          console.error(e);
        }
      },
      "Hapus",
      "Batal"
    );
  };

  const hapusLogAbsensi = (absen: any) => {
    showConfirm(
      "Hapus Log Absensi",
      `Hapus catatan absensi ${getNamaKaryawan(absen)} pada tanggal ${absen.tanggal}?`,
      async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/api/absensi/${absen.id}/`, {
            method: "DELETE",
            headers: { "ngrok-skip-browser-warning": "true" },
          });
          if (res.ok || res.status === 204) {
            showAlert("sukses", "Log Dihapus", "Catatan absensi berhasil dihapus.");
            fetchAllAdminData();
          }
        } catch (e) {
          console.error(e);
        }
      },
      "Hapus",
      "Batal"
    );
  };

  const hapusKaryawan = (karyawan: any) => {
    showConfirm(
      "Hapus Data Karyawan",
      `Yakin ingin menghapus permanen akun "${karyawan.nama_lengkap}" (${karyawan.nik}) beserta seluruh riwayat absensinya?`,
      async () => {
        try {
          const res = await fetch(
            `${API_BASE_URL}/api/karyawan/${karyawan.id}/`,
            {
              method: "DELETE",
              headers: { "ngrok-skip-browser-warning": "true" },
            }
          );
          if (res.ok || res.status === 204) {
            showAlert(
              "sukses",
              "Karyawan Dihapus",
              `${karyawan.nama_lengkap} berhasil dihapus.`
            );
            fetchAllAdminData();
          }
        } catch (e) {
          console.error(e);
        }
      },
      "Hapus Permanen",
      "Batal"
    );
  };

  const hapusInformasi = (info: any) => {
    showConfirm(
      "Hapus Pengumuman",
      `Hapus permanen pengumuman "${info.judul}"?`,
      async () => {
        try {
          const res = await fetch(`${API_BASE_URL}/api/informasi/${info.id}/`, {
            method: "DELETE",
            headers: { "ngrok-skip-browser-warning": "true" },
          });
          if (res.ok || res.status === 204) {
            showAlert("sukses", "Dihapus", "Pengumuman berhasil dihapus.");
            fetchAllAdminData();
          }
        } catch (e) {
          console.error(e);
        }
      },
      "Hapus",
      "Batal"
    );
  };

  const handlePreviewImage = (title: string, url: string) => {
    setPreviewImageTitle(title);
    setPreviewImageUrl(url);
  };

  const renderActiveContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#ea580c" />
          <Text style={{ marginTop: 10, color: "#64748b" }}>
            Memuat data Administrator...
          </Text>
        </View>
      );
    }

    switch (activeTab) {
      case "persetujuan":
        return (
          <AdminPersetujuanTab
            pengajuanList={pengajuanList}
            getNamaKaryawan={getNamaKaryawan}
            getJabatanKaryawan={getJabatanKaryawan}
            resolveMediaUrl={resolveMediaUrl}
            onPreviewImage={handlePreviewImage}
            onUbahStatus={ubahStatusPengajuan}
            onHapusPengajuan={hapusPengajuan}
          />
        );
      case "karyawan":
        return (
          <AdminKaryawanTab
            karyawanList={karyawanList}
            apiBaseUrl={API_BASE_URL}
            onRefreshData={fetchAllAdminData}
            onHapusKaryawan={hapusKaryawan}
          />
        );
      case "informasi":
        return (
          <AdminInformasiTab
            informasiList={informasiList}
            apiBaseUrl={API_BASE_URL}
            namaAdmin={namaAdmin}
            onRefreshData={fetchAllAdminData}
            onHapusInformasi={hapusInformasi}
          />
        );
      case "csv":
        return (
          <AdminCsvTab
            apiBaseUrl={API_BASE_URL}
            todayIso={todayIso}
            onRefreshData={fetchAllAdminData}
          />
        );
      default:
        return (
          <AdminDashboardTab
            navigation={navigation}
            isDesktopWeb={isDesktopWeb}
            waktuSekarang={waktuSekarang}
            todayIso={todayIso}
            jumlahHadir={jumlahHadir}
            jumlahTerlambat={jumlahTerlambat}
            jumlahIzinSakit={jumlahIzinSakit}
            jumlahAlpa={jumlahAlpa}
            karyawanList={karyawanAktifList}
            absensiList={absensiList}
            pengajuanList={pengajuanList}
            getNamaKaryawan={getNamaKaryawan}
            getJabatanKaryawan={getJabatanKaryawan}
            resolveMediaUrl={resolveMediaUrl}
            onRefresh={onRefresh}
            onPreviewImage={handlePreviewImage}
            onHapusLogAbsensi={hapusLogAbsensi}
          />
        );
    }
  };

  return (
    <View style={[styles.rootContainer, isDesktopWeb && styles.rootDesktop]}>
      {isDesktopWeb && (
        <View style={styles.sidebar}>
          <View style={styles.sidebarBrand}>
            <View style={styles.shieldCircle}>
              <Ionicons name="shield-checkmark" size={24} color="#ea580c" />
            </View>
            <View>
              <Text style={styles.sidebarBrandTitle}>ADMIN PANEL</Text>
              <Text style={styles.sidebarBrandSub}>PT Faraka Triwira</Text>
            </View>
          </View>

          <View style={styles.sidebarUserBox}>
            <Text style={styles.sidebarUserLabel}>Masuk sebagai:</Text>
            <Text style={styles.sidebarUserName}>{namaAdmin}</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.sideMenuItem,
              activeTab === "dashboard" && styles.sideMenuItemActive,
            ]}
            onPress={() => setActiveTab("dashboard")}
          >
            <Ionicons
              name="grid-outline"
              size={20}
              color={activeTab === "dashboard" ? "#fff" : "#cbd5e1"}
            />
            <Text
              style={[
                styles.sideMenuText,
                activeTab === "dashboard" && styles.sideMenuTextActive,
              ]}
            >
              Dashboard & Monitoring
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sideMenuItem,
              activeTab === "persetujuan" && styles.sideMenuItemActive,
            ]}
            onPress={() => setActiveTab("persetujuan")}
          >
            <Ionicons
              name="document-text-outline"
              size={20}
              color={activeTab === "persetujuan" ? "#fff" : "#cbd5e1"}
            />
            <Text
              style={[
                styles.sideMenuText,
                activeTab === "persetujuan" && styles.sideMenuTextActive,
              ]}
            >
              Persetujuan ({menungguCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sideMenuItem,
              activeTab === "karyawan" && styles.sideMenuItemActive,
            ]}
            onPress={() => setActiveTab("karyawan")}
          >
            <Ionicons
              name="people-outline"
              size={20}
              color={activeTab === "karyawan" ? "#fff" : "#cbd5e1"}
            />
            <Text
              style={[
                styles.sideMenuText,
                activeTab === "karyawan" && styles.sideMenuTextActive,
              ]}
            >
              Data Karyawan
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sideMenuItem,
              activeTab === "informasi" && styles.sideMenuItemActive,
            ]}
            onPress={() => setActiveTab("informasi")}
          >
            <Ionicons
              name="megaphone-outline"
              size={20}
              color={activeTab === "informasi" ? "#fff" : "#cbd5e1"}
            />
            <Text
              style={[
                styles.sideMenuText,
                activeTab === "informasi" && styles.sideMenuTextActive,
              ]}
            >
              Informasi & Pengumuman
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.sideMenuItem,
              activeTab === "csv" && styles.sideMenuItemActive,
            ]}
            onPress={() => setActiveTab("csv")}
          >
            <Ionicons
              name="swap-vertical-outline"
              size={20}
              color={activeTab === "csv" ? "#fff" : "#cbd5e1"}
            />
            <Text
              style={[
                styles.sideMenuText,
                activeTab === "csv" && styles.sideMenuTextActive,
              ]}
            >
              Import / Export CSV
            </Text>
          </TouchableOpacity>

          <View style={{ flex: 1 }} />

          <TouchableOpacity style={styles.sideLogoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#fca5a5" />
            <Text style={styles.sideLogoutText}>Keluar Akun</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.mainContent}>
        {!isDesktopWeb && (
          <View style={styles.mobileHeader}>
            <View style={styles.mobileHeaderLeft}>
              <View style={styles.mobileAvatar}>
                <Ionicons name="shield-checkmark" size={24} color="#ea580c" />
              </View>
              <View>
                <Text style={styles.mobileHeaderSub}>Dashboard Admin,</Text>
                <Text style={styles.mobileHeaderName}>
                  {namaAdmin.toUpperCase()}
                </Text>
                <Text style={styles.mobileHeaderCompany}>PT Faraka Triwira</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleLogout}
              style={styles.logoutIconBtn}
            >
              <Ionicons name="log-out-outline" size={24} color="#fca5a5" />
            </TouchableOpacity>
          </View>
        )}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.scrollBody,
            isDesktopWeb && styles.scrollBodyDesktop,
            !isDesktopWeb && { paddingBottom: 95 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#ea580c"]}
            />
          }
        >
          {renderActiveContent()}
        </ScrollView>

        {!isDesktopWeb && (
          <View style={styles.bottomNav}>
            <TouchableOpacity
              style={[
                styles.navItem,
                activeTab === "dashboard" && styles.navItemActive,
              ]}
              onPress={() => setActiveTab("dashboard")}
            >
              <Ionicons
                name={activeTab === "dashboard" ? "grid" : "grid-outline"}
                size={20}
                color={activeTab === "dashboard" ? "#ffffff" : "#cbd5e1"}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === "dashboard" && styles.navTextActive,
                ]}
              >
                Dashboard
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navItem,
                activeTab === "persetujuan" && styles.navItemActive,
              ]}
              onPress={() => setActiveTab("persetujuan")}
            >
              <Ionicons
                name={
                  activeTab === "persetujuan"
                    ? "document-text"
                    : "document-text-outline"
                }
                size={20}
                color={activeTab === "persetujuan" ? "#ffffff" : "#cbd5e1"}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === "persetujuan" && styles.navTextActive,
                ]}
              >
                Izin {menungguCount > 0 ? `(${menungguCount})` : ""}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navItem,
                activeTab === "karyawan" && styles.navItemActive,
              ]}
              onPress={() => setActiveTab("karyawan")}
            >
              <Ionicons
                name={activeTab === "karyawan" ? "people" : "people-outline"}
                size={20}
                color={activeTab === "karyawan" ? "#ffffff" : "#cbd5e1"}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === "karyawan" && styles.navTextActive,
                ]}
              >
                Karyawan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navItem,
                activeTab === "informasi" && styles.navItemActive,
              ]}
              onPress={() => setActiveTab("informasi")}
            >
              <Ionicons
                name={
                  activeTab === "informasi" ? "megaphone" : "megaphone-outline"
                }
                size={20}
                color={activeTab === "informasi" ? "#ffffff" : "#cbd5e1"}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === "informasi" && styles.navTextActive,
                ]}
              >
                Info
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navItem,
                activeTab === "csv" && styles.navItemActive,
              ]}
              onPress={() => setActiveTab("csv")}
            >
              <Ionicons
                name={
                  activeTab === "csv"
                    ? "swap-vertical"
                    : "swap-vertical-outline"
                }
                size={20}
                color={activeTab === "csv" ? "#ffffff" : "#cbd5e1"}
              />
              <Text
                style={[
                  styles.navText,
                  activeTab === "csv" && styles.navTextActive,
                ]}
              >
                CSV
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ImagePreviewModal
        visible={!!previewImageUrl}
        title={previewImageTitle}
        imageUrl={previewImageUrl}
        onClose={() => setPreviewImageUrl(null)}
      />
    </View>
  );
}