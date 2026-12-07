import { Search } from 'lucide-react'

export default function SearchInput({ value, onChange, placeholder = 'Cari data...', className = '', ...props }) {
  return (
    <div className={`relative ${className}`}>
      <Search
        size={16}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="input-base pl-10"
        {...props}
      />
    </div>
  )
}
