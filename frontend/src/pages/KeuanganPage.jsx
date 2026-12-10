import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  HandCoins,
  Pencil,
  Percent,
  PiggyBank,
  Plus,
  ReceiptText,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import StatCard from '../components/ui/StatCard'
import SectionCard from '../components/ui/SectionCard'
import Tabs from '../components/ui/Tabs'
import DataTable from '../components/ui/DataTable'
import SearchInput from '../components/ui/SearchInput'
import FilterSelect from '../components/ui/FilterSelect'
import StatusBadge, { Badge } from '../components/ui/Badge'
import ProgressBar from '../components/ui/ProgressBar'
import Button from '../components/ui/Button'
import BudgetChart from '../components/charts/BudgetChart'
import TransaksiFormModal from '../components/keuangan/TransaksiFormModal'
import PengajuanFormModal from '../components/keuangan/PengajuanFormModal'
import PengajuanDetailModal from '../components/keuangan/PengajuanDetailModal'
import useAuth from '../hooks/useAuth'
import useData from '../hooks/useData'
import useToast from '../hooks/useToast'
import { CLUSTERS, getCluster } from '../data/clusters'
import {
  canManageKeuangan,
  scopeBudgets,
  scopeLabel,
  scopePengajuanAnggaran,
  scopeTransaksi,
} from '../utils/permissions'
import { getBudgetSummary } from '../utils/dashboard'
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
} from '../utils/format'

function ClusterTag({ clusterId }) {
  const cluster = getCluster(clusterId)
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-600">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: cluster?.color || '#94a3b8' }}
      />
      {clusterId}
    </span>
  )
}

export default function KeuanganPage() {
  const { user } = useAuth()
  const data = useData()
  const toast = useToast()

  const [tab, setTab] = useState('ringkasan')
  const [txSearch, setTxSearch] = useState('')
  const [txStatus, setTxStatus] = useState('')
  const [txCluster, setTxCluster] = useState('')
  const [pjaSearch, setPjaSearch] = useState('')
  const [pjaStatus, setPjaStatus] = useState('')
  const [transOpen, setTransOpen] = useState(false)
  const [editingTrx, setEditingTrx] = useState(null)
  const [pjaFormOpen, setPjaFormOpen] = useState(false)
  const [pjaDetail, setPjaDetail] = useState(null)
  const [pjaDetailOpen, setPjaDetailOpen] = useState(false)

  const scopedBudgets = useMemo(() => scopeBudgets(user, data.budgets), [user, data.budgets])
  const scopedTrx = useMemo(() => scopeTransaksi(user, data.transaksi), [user, data.transaksi])
  const scopedPja = useMemo(
    () => scopePengajuanAnggaran(user, data.pengajuanAnggaran),
    [user, data.pengajuanAnggaran],
  )
  const summary = useMemo(
    () => getBudgetSummary(scopedBudgets, scopedTrx),
    [scopedBudgets, scopedTrx],
  )

  const canManage = canManageKeuangan(user)
  const canRequest = ['kepala_klaster', 'bendahara'].includes(user.role)

  const transaksiRows = useMemo(() => {
    const keyword = txSearch.trim().toLowerCase()
    return scopedTrx
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.uraian, item.kategori, item.bukti, item.clusterId]
            .join(' ')
            .toLowerCase()
            .includes(keyword)
        const matchStatus = !txStatus || item.status === txStatus
        const matchCluster = !txCluster || item.clusterId === txCluster
        return matchSearch && matchStatus && matchCluster
      })
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
  }, [scopedTrx, txSearch, txStatus, txCluster])

  const pengajuanRows = useMemo(() => {
    const keyword = pjaSearch.trim().toLowerCase()
    return scopedPja
      .filter((item) => {
        const matchSearch =
          !keyword ||
          [item.keperluan, item.pengaju, item.keterangan].join(' ').toLowerCase().includes(keyword)
        const matchStatus = !pjaStatus || item.status === pjaStatus
        return matchSearch && matchStatus
      })
      .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
  }, [scopedPja, pjaSearch, pjaStatus])

  const recentTransactions = useMemo(
    () =>
      [...scopedTrx]
        .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
        .slice(0, 5),
    [scopedTrx],
  )

  const clusterOptions = CLUSTERS.filter((cluster) =>
    scopedTrx.some((item) => item.clusterId === cluster.id),
  ).map((cluster) => ({ value: cluster.id, label: cluster.label }))

  const pendingTrx = scopedTrx.filter((item) => item.status === 'menunggu')
  const pendingPja = scopedPja.filter((item) => item.status === 'menunggu')

  function openAddTransaksi() {
    setEditingTrx(null)
    setTransOpen(true)
  }

  function openEditTransaksi(row) {
    setEditingTrx(row)
    setTransOpen(true)
  }

  function handleSaveTransaksi(payload) {
    if (editingTrx) {
      data.updateTransaksi(
        editingTrx.id,
        payload,
        {
          activity: 'Memperbarui transaksi',
          description: `${payload.uraian} diperbarui.`,
        },
      )
      toast.success('Transaksi diperbarui pada data lokal.')
    } else {
      data.addTransaksi(payload)
      toast.success('Transaksi baru dicatat pada data lokal.')
    }
    setTransOpen(false)
    setEditingTrx(null)
  }

  function handleCairkan(row) {
    data.updateTransaksi(
      row.id,
      { status: 'dicairkan' },
      {
        activity: 'Mencairkan transaksi',
        description: `${row.uraian} sebesar ${formatCurrency(row.jumlah)} ditandai dicairkan.`,
      },
    )
    toast.success('Status transaksi diubah menjadi dicairkan.')
  }

  function handleSavePengajuan(payload) {
    data.addPengajuanAnggaran(payload)
    setPjaFormOpen(false)
    toast.success('Permintaan anggaran dikirim untuk diverifikasi.')
  }

  function handlePjaAction(item, action, note) {
    const approved = action === 'setujui'
    data.updatePengajuanAnggaran(
      item.id,
      {
        status: approved ? 'disetujui' : 'ditolak',
        catatan: note || (approved ? 'Disetujui sesuai pagu yang tersedia.' : 'Ditolak.'),
      },
      {
        activity: approved ? 'Menyetujui pengajuan anggaran' : 'Menolak pengajuan anggaran',
        description: `${item.keperluan} ${approved ? 'disetujui' : 'ditolak'} oleh Bendahara.`,
      },
    )
    setPjaDetailOpen(false)
    setPjaDetail(null)
    toast.success(approved ? 'Permintaan anggaran disetujui.' : 'Permintaan anggaran ditolak.')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operasional"
        title="Keuangan"
        description="Pantau pagu, realisasi, transaksi, dan permintaan anggaran. Data tersimpan secara lokal dan belum terhubung ke sistem keuangan resmi."
        badge={
          canManage ? (
            <Badge tone="green" dot>Pengelola Anggaran</Badge>
          ) : user.role === 'kepala_puskesmas' ? (
            <Badge tone="indigo">Monitoring</Badge>
          ) : (
            <Badge tone="blue">Akses Klaster</Badge>
          )
        }
        actions={
          <>
            {canRequest ? (
              <Button
                variant={canManage ? 'secondary' : 'primary'}
                onClick={() => setPjaFormOpen(true)}
              >
                <HandCoins size={15} />
                Permintaan Anggaran
              </Button>
            ) : null}
            {canManage ? (
              <Button onClick={openAddTransaksi}>
                <Plus size={15} />
                Catat Transaksi
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Anggaran"
          value={formatCompactCurrency(summary.pagu)}
          subtitle={formatCurrency(summary.pagu)}
          icon={Wallet}
          tone="blue"
        />
        <StatCard
          label="Realisasi"
          value={formatCompactCurrency(summary.realisasi)}
          subtitle={`${summary.persentase}% dari total pagu`}
          icon={TrendingUp}
          tone="emerald"
        />
        <StatCard
          label="Sisa Anggaran"
          value={formatCompactCurrency(summary.sisa)}
          subtitle={`${formatCurrency(summary.pending)} menunggu pencairan`}
          icon={PiggyBank}
          tone="amber"
        />
        <StatCard
          label="Serapan Anggaran"
          value={`${summary.persentase}%`}
          subtitle={`${pendingTrx.length} transaksi belum dicairkan`}
          icon={Percent}
          tone="indigo"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          items={[
            { id: 'ringkasan', label: 'Ringkasan' },
            { id: 'transaksi', label: 'Transaksi', count: scopedTrx.length },
            { id: 'pengajuan', label: 'Pengajuan Anggaran', count: pendingPja.length },
          ]}
          value={tab}
          onChange={setTab}
          className="sm:max-w-xl"
        />
        <p className="hidden text-[10px] text-slate-400 sm:block">
          {scopeLabel('keuangan', user)}
        </p>
      </div>

      {tab === 'ringkasan' ? (
        <div className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-3">
            <SectionCard
              className="xl:col-span-2"
              title="Pagu dan Realisasi per Klaster"
              description="Perbandingan pagu anggaran dengan realisasi yang telah dicairkan."
              icon={TrendingUp}
              action={<Badge tone="blue">Tahun Anggaran 2026</Badge>}
            >
              <BudgetChart rows={summary.rows} />
            </SectionCard>

            <SectionCard
              title="Serapan per Klaster"
              description="Persentase realisasi terhadap pagu."
              icon={PiggyBank}
            >
              <div className="space-y-4">
                {summary.rows.map((row) => (
                  <div key={row.clusterId}>
                    <div className="mb-1.5 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-700">{row.clusterId}</p>
                        <p className="text-[10px] text-slate-400">
                          {formatCompactCurrency(row.realisasi)} / {formatCompactCurrency(row.pagu)}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-brand-700">{row.persentase}%</span>
                    </div>
                    <ProgressBar
                      value={row.persentase}
                      tone={row.persentase > 85 ? 'emerald' : row.persentase > 60 ? 'brand' : 'amber'}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl border border-amber-100 bg-amber-50/70 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700">
                  Menunggu pencairan
                </p>
                <p className="mt-1 text-sm font-extrabold text-amber-800">
                  {formatCurrency(summary.pending)}
                </p>
                <p className="mt-0.5 text-[10px] text-amber-700/60">
                  {pendingTrx.length} transaksi belum masuk realisasi.
                </p>
              </div>
            </SectionCard>
          </div>

          <SectionCard
            title="Transaksi Terbaru"
            description="Ringkasan transaksi terakhir sesuai hak akses."
            icon={ReceiptText}
            action={
              <Button variant="ghost" size="sm" onClick={() => setTab('transaksi')}>
                Lihat semua
              </Button>
            }
            noPadding
          >
            <DataTable
              rows={recentTransactions}
              minWidth="760px"
              emptyTitle="Belum ada transaksi"
              columns={[
                {
                  key: 'tanggal',
                  label: 'Tanggal',
                  render: (row) => <span className="text-xs text-slate-500">{formatDate(row.tanggal)}</span>,
                },
                {
                  key: 'uraian',
                  label: 'Uraian',
                  render: (row) => (
                    <div>
                      <p className="text-xs font-semibold text-slate-800">{row.uraian}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400">{row.kategori}</p>
                    </div>
                  ),
                },
                {
                  key: 'cluster',
                  label: 'Klaster',
                  render: (row) => <ClusterTag clusterId={row.clusterId} />,
                },
                {
                  key: 'jumlah',
                  label: 'Jumlah',
                  className: 'text-right',
                  headerClassName: 'text-right',
                  render: (row) => (
                    <span className="whitespace-nowrap text-xs font-bold text-slate-800">
                      {formatCurrency(row.jumlah)}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  label: 'Status',
                  render: (row) => <StatusBadge status={row.status} />,
                },
              ]}
            />
          </SectionCard>
        </div>
      ) : null}

      {tab === 'transaksi' ? (
        <SectionCard
          title="Daftar Transaksi"
          description="Catatan realisasi dan pengeluaran per klaster."
          icon={ReceiptText}
          action={
            canManage ? (
              <Button size="sm" onClick={openAddTransaksi}>
                <Plus size={14} />
                Tambah
              </Button>
            ) : null
          }
          noPadding
        >
          <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
            <SearchInput
              value={txSearch}
              onChange={setTxSearch}
              placeholder="Cari uraian, kategori, atau bukti..."
              className="flex-1"
            />
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <FilterSelect
                value={txStatus}
                onChange={setTxStatus}
                options={[
                  { value: 'dicairkan', label: 'Dicairkan' },
                  { value: 'menunggu', label: 'Menunggu Pencairan' },
                ]}
                placeholder="Semua Status"
                label="Filter status transaksi"
              />
              {clusterOptions.length > 1 ? (
                <FilterSelect
                  value={txCluster}
                  onChange={setTxCluster}
                  options={clusterOptions}
                  placeholder="Semua Klaster"
                  label="Filter klaster"
                />
              ) : null}
            </div>
          </div>
          <DataTable
            rows={transaksiRows}
            minWidth="1050px"
            emptyTitle="Transaksi tidak ditemukan"
            emptyDescription="Ubah filter atau tambahkan transaksi baru."
            columns={[
              {
                key: 'tanggal',
                label: 'Tanggal',
                render: (row) => (
                  <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(row.tanggal)}</span>
                ),
              },
              {
                key: 'uraian',
                label: 'Uraian',
                className: 'min-w-[240px]',
                render: (row) => (
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{row.uraian}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {row.kategori} • {row.metode}
                    </p>
                  </div>
                ),
              },
              {
                key: 'cluster',
                label: 'Klaster',
                render: (row) => <ClusterTag clusterId={row.clusterId} />,
              },
              {
                key: 'jumlah',
                label: 'Jumlah',
                className: 'text-right',
                headerClassName: 'text-right',
                render: (row) => (
                  <span className="whitespace-nowrap text-xs font-bold text-slate-800">
                    {formatCurrency(row.jumlah)}
                  </span>
                ),
              },
              {
                key: 'bukti',
                label: 'Bukti',
                render: (row) => (
                  <span className="inline-flex max-w-[140px] items-center gap-1.5 truncate text-[10px] text-slate-400">
                    <ReceiptText size={12} className="shrink-0" />
                    <span className="truncate">{row.bukti}</span>
                  </span>
                ),
              },
              {
                key: 'status',
                label: 'Status',
                render: (row) => <StatusBadge status={row.status} />,
              },
              ...(canManage
                ? [
                    {
                      key: 'action',
                      label: 'Aksi',
                      className: 'w-[110px]',
                      render: (row) => (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTransaksi(row)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600"
                            title="Edit transaksi"
                            aria-label="Edit transaksi"
                          >
                            <Pencil size={14} />
                          </button>
                          {row.status === 'menunggu' ? (
                            <button
                              type="button"
                              onClick={() => handleCairkan(row)}
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
                              title="Tandai dicairkan"
                              aria-label="Tandai transaksi dicairkan"
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          ) : null}
                        </div>
                      ),
                    },
                  ]
                : []),
            ]}
          />
          <div className="border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
            Menampilkan {transaksiRows.length} dari {scopedTrx.length} transaksi
          </div>
        </SectionCard>
      ) : null}

      {tab === 'pengajuan' ? (
        <SectionCard
          title="Permintaan Anggaran"
          description="Usulan kebutuhan anggaran dari klaster dan proses verifikasinya."
          icon={HandCoins}
          action={
            canRequest ? (
              <Button size="sm" onClick={() => setPjaFormOpen(true)}>
                <Plus size={14} />
                Ajukan
              </Button>
            ) : null
          }
          noPadding
        >
          <div className="flex flex-col gap-2.5 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
            <SearchInput
              value={pjaSearch}
              onChange={setPjaSearch}
              placeholder="Cari keperluan atau pengaju..."
              className="flex-1"
            />
            <FilterSelect
              value={pjaStatus}
              onChange={setPjaStatus}
              options={[
                { value: 'menunggu', label: 'Menunggu Verifikasi' },
                { value: 'disetujui', label: 'Disetujui' },
                { value: 'ditolak', label: 'Ditolak' },
              ]}
              placeholder="Semua Status"
              label="Filter status pengajuan"
            />
          </div>
          <DataTable
            rows={pengajuanRows}
            minWidth="980px"
            onRowClick={(row) => {
              setPjaDetail(row)
              setPjaDetailOpen(true)
            }}
            emptyTitle="Belum ada permintaan anggaran"
            emptyDescription="Ajukan kebutuhan anggaran klaster untuk memulai proses verifikasi."
            columns={[
              {
                key: 'tanggal',
                label: 'Tanggal',
                render: (row) => (
                  <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(row.tanggal)}</span>
                ),
              },
              {
                key: 'keperluan',
                label: 'Keperluan',
                className: 'min-w-[240px]',
                render: (row) => (
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{row.keperluan}</p>
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">{row.keterangan}</p>
                  </div>
                ),
              },
              {
                key: 'cluster',
                label: 'Klaster',
                render: (row) => <ClusterTag clusterId={row.clusterId} />,
              },
              {
                key: 'pengaju',
                label: 'Pengaju',
                render: (row) => <span className="text-xs text-slate-600">{row.pengaju}</span>,
              },
              {
                key: 'jumlah',
                label: 'Jumlah',
                className: 'text-right',
                headerClassName: 'text-right',
                render: (row) => (
                  <span className="whitespace-nowrap text-xs font-bold text-slate-800">
                    {formatCurrency(row.jumlah)}
                  </span>
                ),
              },
              {
                key: 'status',
                label: 'Status',
                render: (row) => <StatusBadge status={row.status} />,
              },
            ]}
          />
        </SectionCard>
      ) : null}

      <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-[10px] text-slate-400">
        Seluruh angka dan transaksi merupakan data lokal. Aplikasi ini tidak terhubung ke
        database keuangan maupun API backend.
      </p>

      <TransaksiFormModal
        open={transOpen}
        initial={editingTrx}
        onClose={() => {
          setTransOpen(false)
          setEditingTrx(null)
        }}
        onSave={handleSaveTransaksi}
      />

      <PengajuanFormModal
        open={pjaFormOpen}
        user={user}
        onClose={() => setPjaFormOpen(false)}
        onSave={handleSavePengajuan}
      />

      <PengajuanDetailModal
        open={pjaDetailOpen}
        item={pjaDetail}
        onClose={() => {
          setPjaDetailOpen(false)
          setPjaDetail(null)
        }}
        onAction={(action, note) => pjaDetail && handlePjaAction(pjaDetail, action, note)}
      />
    </div>
  )
}
