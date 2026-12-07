import { useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { Badge } from './Badge'
import { FILE_ACCEPT, formatFileSize, getFileFormat, validateFile } from '../../utils/files'

export default function FileUpload({
  id = 'file-upload',
  label = 'File',
  required = false,
  file = null,
  existing = null,
  onSelect,
  onRemove,
  error = '',
  hint = '',
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState('')

  const existingName = existing?.fileName || ''
  const existingFormat =
    existing?.fileFormat || (existingName ? getFileFormat(existingName) : '')
  const existingSize = existing?.fileSizeLabel || (existing?.fileSize ? formatFileSize(existing.fileSize) : '')
  const hasFile = Boolean(file)
  const hasExisting = Boolean(existingName)
  const shownError = localError || error

  function pickFile(fileList) {
    const nextFile = fileList?.[0]
    if (!nextFile) return
    const validation = validateFile(nextFile)
    if (validation) {
      setLocalError(validation)
      return
    }
    setLocalError('')
    onSelect?.(nextFile)
  }

  function handleInput(event) {
    pickFile(event.target.files)
    event.target.value = ''
  }

  function handleDrop(event) {
    event.preventDefault()
    event.stopPropagation()
    setDragging(false)
    pickFile(event.dataTransfer?.files)
  }

  function handleRemove() {
    setLocalError('')
    onRemove?.()
  }

  function openPicker() {
    inputRef.current?.click()
  }

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
        <label htmlFor={id} className="label-base !mb-0">
          {label}
          {required ? <span className="ml-1 text-rose-500">*</span> : null}
        </label>
        <span className="text-[10px] font-medium text-slate-400">
          PDF, DOC, DOCX, JPG, JPEG, PNG • Maks. 10 MB
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          setDragging(false)
        }}
        onDrop={handleDrop}
      >
        {hasFile ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm ring-1 ring-emerald-100">
                <CheckCircle2 size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-all text-xs font-bold leading-5 text-slate-800">{file.name}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone="green" dot>
                    File berhasil dipilih
                  </Badge>
                  <Badge tone="slate">{getFileFormat(file.name)}</Badge>
                  <Badge tone="slate">{formatFileSize(file.size)}</Badge>
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-emerald-200/70 pt-3">
              <button
                type="button"
                onClick={openPicker}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <RefreshCw size={13} />
                Ganti File
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 size={13} />
                Hapus
              </button>
            </div>
          </div>
        ) : hasExisting ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-slate-200">
                <FileText size={21} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-all text-xs font-bold leading-5 text-slate-800">{existingName}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {existing.fileId ? (
                    <Badge tone="green" dot>
                      Lampiran tersimpan
                    </Badge>
                  ) : (
                    <Badge tone="amber" dot>
                      Metadata simulasi
                    </Badge>
                  )}
                  {existingFormat ? <Badge tone="slate">{existingFormat}</Badge> : null}
                  <Badge tone="slate">{existingSize || 'Ukuran tidak tercatat'}</Badge>
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={openPicker}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <RefreshCw size={13} />
                Ganti File
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 size={13} />
                Hapus
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
              dragging
                ? 'border-brand-400 bg-brand-50/70 ring-4 ring-brand-500/10'
                : 'border-slate-200 bg-slate-50/70 hover:border-brand-300 hover:bg-brand-50/40'
            }`}
          >
            <span
              className={`grid h-12 w-12 place-items-center rounded-2xl shadow-sm ring-1 transition ${
                dragging
                  ? 'bg-brand-600 text-white ring-brand-500'
                  : 'bg-white text-brand-600 ring-slate-200'
              }`}
            >
              <UploadCloud size={23} />
            </span>
            <p className="mt-3 text-xs font-bold text-slate-700">
              {dragging ? 'Lepaskan file di sini' : 'Tarik dan lepas file di area ini'}
            </p>
            <p className="mt-1 text-[10px] text-slate-400">atau pilih file dari perangkat Anda</p>
            <button
              type="button"
              onClick={openPicker}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-brand-800"
            >
              <UploadCloud size={14} />
              Pilih File
            </button>
            <p className="mt-3 flex items-center gap-1 text-[10px] text-slate-400">
              <ShieldCheck size={12} />
              Disimpan lokal di browser (simulasi, tidak dikirim ke server)
            </p>
          </div>
        )}

        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={FILE_ACCEPT}
          className="sr-only"
          onChange={handleInput}
        />
      </div>

      {shownError ? (
        <p className="mt-2 flex items-start gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          {shownError}
        </p>
      ) : hint ? (
        <p className="mt-2 text-[11px] leading-5 text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}
