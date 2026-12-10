import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3 } from 'lucide-react'
import EmptyState from '../ui/EmptyState'
import { ACTIVITY_TREND } from '../../data/chartData'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-float">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
        Bulan {label}
      </p>
      <div className="space-y-1.5">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-6 text-xs">
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
            <span className="font-bold text-slate-800">{item.value} dokumen</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DashboardActivityChart() {
  if (!ACTIVITY_TREND.length) {
    return (
      <EmptyState
        icon={BarChart3}
        title="Belum ada data aktivitas"
        description="Grafik akan tampil setelah surat, laporan kegiatan, atau pengadaan mulai dicatat."
        className="h-[270px] py-0"
      />
    )
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-600" /> Surat
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Laporan kegiatan
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Pengadaan
        </span>
      </div>
      <div className="h-[270px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={ACTIVITY_TREND} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gradientSurat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradientLaporan" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
            <XAxis
              dataKey="bulan"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              allowDecimals={false}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#cbd5e1', strokeDasharray: '3 3' }} />
            <Area
              type="monotone"
              dataKey="surat"
              name="Surat"
              stroke="#2563eb"
              strokeWidth={2.4}
              fill="url(#gradientSurat)"
              activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
            />
            <Area
              type="monotone"
              dataKey="laporan"
              name="Laporan"
              stroke="#10b981"
              strokeWidth={2.2}
              fill="url(#gradientLaporan)"
              activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
            />
            <Area
              type="monotone"
              dataKey="pengadaan"
              name="Pengadaan"
              stroke="#fbbf24"
              strokeWidth={2}
              fill="transparent"
              activeDot={{ r: 3.5, strokeWidth: 2, stroke: '#fff' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
