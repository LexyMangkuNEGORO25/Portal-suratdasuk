import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import ProtectedRoute from './ProtectedRoute'
import RoleRoute from './RoleRoute'
import { ALL_NAV_ITEMS } from './navigation'
import LoginPage from '../pages/LoginPage'
import DashboardPage from '../pages/DashboardPage'
import ArsipSuratPage from '../pages/ArsipSuratPage'
import KeuanganPage from '../pages/KeuanganPage'
import InventarisPage from '../pages/InventarisPage'
import PengadaanPage from '../pages/PengadaanPage'
import LaporanKegiatanPage from '../pages/LaporanKegiatanPage'
import ArsipDokumenPage from '../pages/ArsipDokumenPage'
import SharedDocumentsPage from '../pages/SharedDocumentsPage'
import ManajemenPenggunaPage from '../pages/ManajemenPenggunaPage'
import RiwayatAktivitasPage from '../pages/RiwayatAktivitasPage'
import NotFoundPage from '../pages/NotFoundPage'

function rolesFor(path) {
  return ALL_NAV_ITEMS.find((item) => item.path === path)?.roles || []
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route
            path="arsip-surat"
            element={
              <RoleRoute roles={rolesFor('/arsip-surat')}>
                <ArsipSuratPage />
              </RoleRoute>
            }
          />
          <Route
            path="keuangan"
            element={
              <RoleRoute roles={rolesFor('/keuangan')}>
                <KeuanganPage />
              </RoleRoute>
            }
          />
          <Route
            path="inventaris"
            element={
              <RoleRoute roles={rolesFor('/inventaris')}>
                <InventarisPage />
              </RoleRoute>
            }
          />
          <Route
            path="pengadaan"
            element={
              <RoleRoute roles={rolesFor('/pengadaan')}>
                <PengadaanPage />
              </RoleRoute>
            }
          />
          <Route
            path="laporan-kegiatan"
            element={
              <RoleRoute roles={rolesFor('/laporan-kegiatan')}>
                <LaporanKegiatanPage />
              </RoleRoute>
            }
          />
          <Route
            path="arsip-dokumen"
            element={
              <RoleRoute roles={rolesFor('/arsip-dokumen')}>
                <ArsipDokumenPage />
              </RoleRoute>
            }
          />
          <Route
            path="arsip-dokumen-bersama"
            element={
              <RoleRoute roles={rolesFor('/arsip-dokumen-bersama')}>
                <SharedDocumentsPage />
              </RoleRoute>
            }
          />
          <Route
            path="manajemen-pengguna"
            element={
              <RoleRoute roles={rolesFor('/manajemen-pengguna')}>
                <ManajemenPenggunaPage />
              </RoleRoute>
            }
          />
          <Route
            path="riwayat-aktivitas"
            element={
              <RoleRoute roles={rolesFor('/riwayat-aktivitas')}>
                <RiwayatAktivitasPage />
              </RoleRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
