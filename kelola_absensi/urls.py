from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'karyawan', views.KaryawanViewSet)
router.register(r'absensi', views.AbsensiViewSet)
router.register(r'pengajuan', views.PengajuanViewSet)

urlpatterns = [
    path('api/', include(router.urls)),
    path('api/login/', views.login_api, name='login_api'),
    path('api/proses-absen/', views.proses_absen, name='proses_absen'),
    path('api/ubah-password/', views.ubah_password_api, name='ubah_password_api'),
    path('api/registrasi/', views.registrasi_api, name='registrasi_api'),
    path('api/export-csv/', views.export_csv_api, name='export_csv_api'),
    path('api/import-csv/', views.import_csv_api, name='import_csv_api'),

    # Endpoint Informasi / Pengumuman
    path('api/informasi/', views.informasi_list_create_api, name='informasi_list_create'),
    path('api/informasi/<int:pk>/', views.informasi_detail_api, name='informasi_detail'),
]