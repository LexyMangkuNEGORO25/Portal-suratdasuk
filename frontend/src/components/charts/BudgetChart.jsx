import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactCurrency, formatCurrency } from '../../utils/format'

function BudgetTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-float">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
        Klaster {label}
      </p>
      <div className="space-y-1.5">
        {payload.map((item) => (
          <div key={item.dataKey} className="flex items-center justify-between gap-6 text-xs">
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
            <span className="font-bold text-slate-800">{formatCurrency(item.value)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function BudgetChart({ rows }) {
  const data = rows.map((row) => ({
    cluster: row.clusterId,
    pagu: row.pagu,
    realisasi: row.realisasi,
  }))

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
          <XAxis
            dataKey="cluster"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
            dy={8}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#94a3b8', fontSize: 10 }}
            tickFormatter={(value) => formatCompactCurrency(value).replace('Rp ', '')}
            width={50}
          />
          <Tooltip content={<BudgetTooltip />} cursor={{ fill: '#f8fafc' }} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: 11, paddingTop: 10, color: '#64748b' }}
          />
          <Bar dataKey="pagu" name="Pagu anggaran" fill="#bfdbfe" radius={[5, 5, 0, 0]} maxBarSize={38} />
          <Bar dataKey="realisasi" name="Realisasi" fill="#1d4ed8" radius={[5, 5, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
