import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock3,
  Database,
  FileStack,
  FileText,
  FolderOpen,
  Package,
  ReceiptText,
  ShoppingCart,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import SectionCard from '../components/ui/SectionCard'
import ProgressBar from '../components/ui/ProgressBar'
import Avatar from '../components/ui/Avatar'
import EmptyState from '../components/ui/EmptyState'
import { Badge } from '../components/ui/Badge'
import Button from '../components/ui/Button'
import DashboardActivityChart from '../components/charts/DashboardActivityChart'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import { getRoleLabel } from '../data/roles'
import { getCluster } from '../data/clusters'
import {
  scopeBudgets,
  scopeDokumen,
  scopeInventaris,
  scopePengadaan,
  scopeSurat,
  scopeTransaksi,
} from '../utils/permissions'
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatLongDate,
  formatNumber,
  greeting,
  firstName,
  isToday,
} from '../utils/format'
import { getBudgetSummary, getDashboardTasks, timeLabel } from '../utils/dashboard'

const TASK_ICONS = {
  surat: Archive,
  laporan: FileStack,
  keuangan: ReceiptText,
  pengadaan: ShoppingCart,
  pengguna: Users,
  aktivitas: CheckCircle2,
  dokumen: FolderOpen,
  inventaris: Package,
}

const MODULE_TONES = {
  'Arsip Surat': 'blue',
  Keuangan: 'green',
  Inventaris: 'amber',
  Pengadaan: 'purple',
  'Laporan Kegiatan': 'indigo',
  'Arsip Dokumen': 'sky',
  'Manajemen Pengguna': 'slate',
  Autentikasi: 'slate',
}

const QUICK_ACTIONS = {
  admin: { label: 'Kelola Pengguna', path: '/manajemen-pengguna' },
  pegawai: { label: 'Lihat Arsip Dokumen', path: '/arsip-dokumen' },
  kepala_klaster: { label: 'Kelola Arsip Surat', path: '/arsip-surat' },
  bendahara: { label: 'Kelola Keuangan', path: '/keuangan' },
  kepala_puskesmas: { label: 'Tinjau Persetujuan', path: '/arsip-surat' },
}

export default function DashboardPage() {
  const { user } = useAuth()
  const data = useData()
  const navigate = useNavigate()

  const scopedSurat = useMemo(() => scopeSurat(user, data.surat), [user, data.surat])
  const scopedDokumen = useMemo(() => scopeDokumen(user, data.dokumen), [user, data.dokumen])
  const scopedInventaris = useMemo(
    () => scopeInventaris(user, data.inventaris),
    [user, data.inventaris],
  )
  const scopedPengadaan = useMemo(
    () => scopePengadaan(user, data.pengadaan),
    [user, data.pengadaan],
  )
  const budgetSummary = useMemo(() => {
    if (!['kepala_klaster', 'bendahara', 'kepala_puskesmas'].includes(user.role)) return null
    return getBudgetSummary(
      scopeBudgets(user, data.budgets),
      scopeTransaksi(user, data.transaksi),
    )
  }, [user, data.budgets, data.transaksi])

  const tasks = getDashboardTasks(user, data)
  const menuSurat = ['pegawai', 'kepala_klaster', 'kepala_puskesmas'].includes(user.role)
  const cluster = getCluster(user.clusterId)
  const quickAction = QUICK_ACTIONS[user.role]
  const pendingSurat = scopedSurat.filter((item) =>
    ['menunggu_tu', 'menunggu_kepala'].includes(item.status),
  ).length
  const totalDokumen = scopedSurat.length + scopedDokumen.length
  const totalUnit = scopedInventaris.reduce((sum, item) => sum + Number(item.jumlah || 0), 0)
  const perluPerhatian = scopedInventaris.filter((item) => item.kondisi !== 'baik').length
  const pengadaanAktif = scopedPengadaan.filter((item) =>
    ['diajukan', 'diverifikasi'].includes(item.status),
  ).length
  const pengadaanDiajukan = scopedPengadaan.filter((item) => item.status === 'diajukan').length
  const pengadaanDiverifikasi = scopedPengadaan.filter(
    (item) => item.status === 'diverifikasi',
  ).length
  const recentActivities = data.aktivitas.slice(0, 6)
  const latestDocuments = scopedDokumen.slice(0, 4)
  const activeUsers = data.users.filter((item) => item.status === 'aktif').length
  const inactiveUsers = data.users.length - activeUsers
  const todayActivities = data.aktivitas.filter((item) => isToday(item.time)).length

  const pendingLabel = tasks.length
    ? `${tasks.length} hal perlu tindak lanjut`
    : 'Tidak ada tindak lanjut mendesak'

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Ringkasan Operasional"
        title="Dashboard"
        description={`${formatLongDate(new Date())} • Ringkasan operasional Portal Satu Pintu UPT Puskesmas Dasuk.`}
        badge={<Badge tone="green" dot>Sistem Aktif</Badge>}
      />

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-900 to-navy-950 p-5 text-white shadow-float sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-60" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sky-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-200">
                {getRoleLabel(user.role)}
              </span>
              {cluster ? (
                <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-blue-100/70">
                  {cluster.label}
                </span>
              ) : null}
              {tasks.length ? (
                <span className="rounded-full bg-amber-400/90 px-2.5 py-1 text-[10px] font-bold text-navy-950">
                  {pendingLabel}
                </span>
              ) : null}
            </div>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-[28px]">
              {greeting()}, {firstName(user.name)}.
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-6 text-blue-100/70 sm:text-sm">
              {user.role === 'admin'
                ? 'Pantau kesehatan sistem, kelola akun pengguna, dan telusuri aktivitas aplikasi.'
                : user.role === 'pegawai'
                  ? 'Telusuri surat dan dokumen yang telah disetujui serta informasi umum puskesmas.'
                  : 'Berikut ringkasan administrasi dan pekerjaan yang perlu ditindaklanjuti hari ini.'}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate(quickAction.path)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-brand-800 shadow-lg shadow-navy-950/20 transition hover:bg-blue-50"
            >
              {quickAction.label}
              <ArrowRight size={15} />
            </button>
            {menuSurat ? (
              <button
                type="button"
                onClick={() => navigate('/arsip-surat')}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
              >
                <FileText size={15} />
                Alur Persetujuan
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Dokumen"
          value={formatNumber(totalDokumen)}
          subtitle={`${scopedSurat.length} surat penting • ${scopedDokumen.length} dokumen umum`}
          icon={FileText}
          tone="blue"
        />
        <StatCard
          label="Menunggu Persetujuan"
          value={formatNumber(pendingSurat)}
          subtitle={`${scopedSurat.filter((item) => item.status === 'menunggu_tu').length} di TU • ${scopedSurat.filter((item) => item.status === 'menunggu_kepala').length} di Kepala Puskesmas`}
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          label="Inventaris"
          value={formatNumber(totalUnit)}
          subtitle={`${scopedInventaris.length} jenis barang • ${perluPerhatian} perlu perhatian`}
          icon={Package}
          tone="emerald"
        />
        <StatCard
          label="Pengajuan Pengadaan"
          value={formatNumber(pengadaanAktif)}
          subtitle={`${pengadaanDiajukan} diajukan • ${pengadaanDiverifikasi} diverifikasi`}
          icon={ShoppingCart}
          tone="purple"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Tren Aktivitas Dokumen"
          description="Volume surat, laporan kegiatan, dan pengadaan dalam enam bulan terakhir."
          icon={ArrowUpRight}
          action={<Badge tone="blue">Semester II 2026</Badge>}
        >
          <DashboardActivityChart />
        </SectionCard>

        <SectionCard
          title="Perlu Tindak Lanjut"
          description="Pekerjaan yang menunggu peran Anda."
          icon={CheckCircle2}
          action={
            tasks.length ? (
              <span className="grid h-6 min-w-6 place-items-center rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-700">
                {tasks.length}
              </span>
            ) : null
          }
          noPadding
        >
          <div className="divide-y divide-slate-100">
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-10 text-center">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-500">
                  <BadgeCheck size={22} />
                </span>
                <p className="mt-3 text-sm font-bold text-slate-700">Semua tertangani</p>
                <p className="mt-1 max-w-[220px] text-[11px] leading-5 text-slate-500">
                  Tidak ada pekerjaan mendesak untuk peran Anda saat ini.
                </p>
              </div>
            ) : (
              tasks.map((task) => {
                const Icon = TASK_ICONS[task.kind] || CheckCircle2
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => navigate(task.path)}
                    className="group flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50"
                  >
                    <span
                      className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                        task.priority === 'high'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-brand-50 text-brand-600'
                      }`}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-slate-800">{task.title}</span>
                      <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">
                        {task.meta}
                      </span>
                    </span>
                    <ArrowRight
                      size={14}
                      className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500"
                    />
                  </button>
                )
              })
            )}
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Aktivitas Terbaru"
          description="Jejak aktivitas pengguna pada sistem."
          icon={Clock3}
          action={
            ['admin', 'kepala_puskesmas'].includes(user.role) ? (
              <Button variant="ghost" size="sm" onClick={() => navigate('/riwayat-aktivitas')}>
                Lihat riwayat <ArrowRight size={13} />
              </Button>
            ) : (
              <Badge tone="slate">6 terbaru</Badge>
            )
          }
          noPadding
        >
          <div className="divide-y divide-slate-100">
            {recentActivities.length === 0 ? (
              <EmptyState
                icon={Clock3}
                title="Belum ada aktivitas"
                description="Aktivitas pengguna akan tercatat di sini setelah ada tindakan pada modul."
                className="py-10"
              />
            ) : (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 px-5 py-3.5">
                  <Avatar name={activity.userName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-xs font-semibold text-slate-800">{activity.userName}</p>
                      <span className="text-[10px] text-slate-300">•</span>
                      <p className="text-[11px] text-slate-500">{activity.activity}</p>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{activity.description}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone={MODULE_TONES[activity.module] || 'slate'} className="!text-[9px]">
                      {activity.module}
                    </Badge>
                    <p className="mt-1 text-[9px] text-slate-400">{timeLabel(activity.time)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </SectionCard>

        {budgetSummary ? (
          <SectionCard
            title="Ringkasan Anggaran"
            description={
              user.role === 'kepala_klaster'
                ? 'Pagu dan realisasi klaster Anda.'
                : 'Serapan anggaran seluruh klaster.'
            }
            icon={Wallet}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/keuangan')}>
                Detail
              </Button>
            }
          >
            <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-slate-50 p-4 ring-1 ring-brand-100">
              <p className="text-[10px] font-bold uppercase tracking-wide text-brand-700/60">
                Total pagu anggaran
              </p>
              <p className="mt-1 text-lg font-extrabold text-brand-950">{formatCurrency(budgetSummary.pagu)}</p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-500">Realisasi</span>
                <span className="font-bold text-brand-800">{budgetSummary.persentase}%</span>
              </div>
              <ProgressBar value={budgetSummary.persentase} className="mt-1.5" tone="brand" />
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Realisasi</span>
                <span className="text-xs font-bold text-emerald-700">
                  {formatCurrency(budgetSummary.realisasi)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Sisa anggaran</span>
                <span className="text-xs font-bold text-slate-800">{formatCurrency(budgetSummary.sisa)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Menunggu pencairan</span>
                <span className="text-xs font-semibold text-amber-700">
                  {formatCompactCurrency(budgetSummary.pending)}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
              {budgetSummary.rows
                .slice()
                .sort((a, b) => b.persentase - a.persentase)
                .slice(0, 3)
                .map((row) => (
                  <div key={row.clusterId}>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-slate-600">{row.clusterId}</span>
                      <span className="text-slate-400">{row.persentase}%</span>
                    </div>
                    <ProgressBar value={row.persentase} height="h-1.5" className="mt-1" tone="emerald" />
                  </div>
                ))}
            </div>
          </SectionCard>
        ) : user.role === 'admin' ? (
          <SectionCard
            title="Ringkasan Sistem"
            description="Kondisi akun dan penyimpanan aplikasi."
            icon={Database}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/manajemen-pengguna')}>
                Kelola
              </Button>
            }
          >
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100">
                <p className="text-[10px] font-semibold text-emerald-700">Akun aktif</p>
                <p className="mt-1 text-xl font-extrabold text-emerald-800">{activeUsers}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                <p className="text-[10px] font-semibold text-slate-500">Nonaktif</p>
                <p className="mt-1 text-xl font-extrabold text-slate-700">{inactiveUsers}</p>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 ring-1 ring-blue-100">
                <p className="text-[10px] font-semibold text-blue-700">Total pengguna</p>
                <p className="mt-1 text-xl font-extrabold text-blue-800">{data.users.length}</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-100">
                <p className="text-[10px] font-semibold text-amber-700">Aktivitas hari ini</p>
                <p className="mt-1 text-xl font-extrabold text-amber-800">{todayActivities}</p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">
              <Database size={13} className="mt-0.5 shrink-0 text-slate-400" />
              Data tersimpan di localStorage browser. Admin tidak memiliki kewenangan operasional
              keuangan secara default.
            </div>
          </SectionCard>
        ) : (
          <SectionCard
            title="Dokumen Terbaru"
            description="Dokumen umum yang dapat Anda akses."
            icon={FolderOpen}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/arsip-dokumen')}>
                Semua
              </Button>
            }
            noPadding
          >
            <div className="divide-y divide-slate-100">
              {latestDocuments.length === 0 ? (
                <EmptyState
                  icon={FolderOpen}
                  title="Belum ada dokumen"
                  description="Dokumen umum yang diunggah akan tampil di sini."
                  className="py-10"
                />
              ) : (
                latestDocuments.map((document) => (
                  <button
                    key={document.id}
                    type="button"
                    onClick={() => navigate('/arsip-dokumen')}
                    className="flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600">
                      <FileText size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-slate-800">
                        {document.nama}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">
                        {document.kategori} • {formatDate(document.tanggalUnggah)}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </SectionCard>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[10px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <UserRound size={12} /> Masuk sebagai <span className="font-semibold text-slate-600">{user.name}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <Building2 size={12} /> UPT Puskesmas Dasuk • {formatDateTime(new Date())}
        </span>
      </div>
    </div>
  )
}
