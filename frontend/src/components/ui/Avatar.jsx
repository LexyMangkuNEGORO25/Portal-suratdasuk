import { initials } from '../../utils/format'

const COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-purple-100 text-purple-700',
  'bg-cyan-100 text-cyan-700',
  'bg-indigo-100 text-indigo-700',
]

const SIZES = {
  sm: 'h-8 w-8 text-[10px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
}

export default function Avatar({ name = '', size = 'md', className = '', online = false }) {
  const code = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const color = COLORS[code % COLORS.length]
  return (
    <span className={`relative inline-grid shrink-0 place-items-center rounded-full font-bold ${color} ${SIZES[size]} ${className}`}>
      {initials(name)}
      {online ? (
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
      ) : null}
    </span>
  )
}
