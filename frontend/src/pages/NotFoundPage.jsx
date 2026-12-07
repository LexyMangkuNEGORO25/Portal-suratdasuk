import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Home, SearchX } from 'lucide-react'
import Button from '../components/ui/Button'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-card sm:p-12">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <SearchX size={30} />
        </span>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
          Error 404
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
          Halaman tidak ditemukan
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
          Halaman yang Anda tuju tidak tersedia pada prototype Portal Satu Pintu atau tidak dapat
          diakses oleh role Anda.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={15} />
            Kembali
          </Button>
          <Button onClick={() => navigate('/dashboard')}>
            <Home size={15} />
            Ke Dashboard
          </Button>
        </div>
      </div>
    </div>
  )
}
