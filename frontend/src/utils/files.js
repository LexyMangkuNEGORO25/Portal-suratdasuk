import { createId } from './ids'
import { deleteFileBlob, saveFileBlob, getFileBlob } from './fileStorage'

export const MAX_FILE_SIZE = 10 * 1024 * 1024

export const ALLOWED_FILE_FORMATS = ['PDF', 'DOC', 'DOCX', 'JPG', 'JPEG', 'PNG']
export const ALLOWED_FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png']
export const FILE_ACCEPT = '.pdf,.doc,.docx,.jpg,.jpeg,.png'

const MIME_BY_FORMAT = {
  PDF: 'application/pdf',
  DOC: 'application/msword',
  DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  JPG: 'image/jpeg',
  JPEG: 'image/jpeg',
  PNG: 'image/png',
}

export function getFileExtension(fileName = '') {
  const parts = String(fileName).toLowerCase().split('.')
  return parts.length > 1 ? parts.pop() : ''
}

export function getFileFormat(fileName = '') {
  return getFileExtension(fileName).toUpperCase()
}

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`
  return `${(size / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

export function isAllowedFormat(format) {
  return ALLOWED_FILE_FORMATS.includes(String(format || '').toUpperCase())
}

export function isPreviewableFormat(format) {
  return ['PDF', 'JPG', 'JPEG', 'PNG'].includes(String(format || '').toUpperCase())
}

export function validateFile(file) {
  if (!file) return 'File wajib dipilih.'
  if (!file.size) return 'File kosong atau tidak dapat dibaca.'
  if (!isAllowedFormat(getFileFormat(file.name))) {
    return 'Format file tidak didukung. Gunakan PDF, DOC, DOCX, JPG, JPEG, atau PNG.'
  }
  if (file.size > MAX_FILE_SIZE) {
    return `Ukuran file melebihi batas 10 MB (${formatFileSize(file.size)}).`
  }
  return null
}

export function mimeForFormat(format) {
  return MIME_BY_FORMAT[String(format || '').toUpperCase()] || ''
}

export async function persistAttachmentFile(file) {
  const fileId = createId('file')
  await saveFileBlob(fileId, file)
  return {
    fileId,
    fileName: file.name,
    fileFormat: getFileFormat(file.name),
    fileSize: file.size,
    fileSizeLabel: formatFileSize(file.size),
    mimeType: file.type || mimeForFormat(getFileFormat(file.name)),
    uploadedAt: new Date().toISOString(),
    storage: 'indexeddb',
  }
}

export async function resolveFormAttachment(pendingFile, selectedAttachment, previousAttachment) {
  if (pendingFile) {
    const meta = await persistAttachmentFile(pendingFile)
    if (previousAttachment?.fileId && previousAttachment.fileId !== meta.fileId) {
      await deleteFileBlob(previousAttachment.fileId).catch(() => {})
    }
    return meta
  }

  if (!selectedAttachment && previousAttachment?.fileId) {
    await deleteFileBlob(previousAttachment.fileId).catch(() => {})
    return null
  }

  return selectedAttachment || null
}

export async function getAttachmentBlob(attachment) {
  if (!attachment?.fileId) return null
  try {
    return await getFileBlob(attachment.fileId)
  } catch {
    return null
  }
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function simulatedTextFile(lines) {
  return new Blob([Array.isArray(lines) ? lines.join('\n') : String(lines || '')], {
    type: 'text/plain;charset=utf-8',
  })
}

export function simulationFileName(fileName = 'lampiran') {
  const base = String(fileName).replace(/\.[^/.]+$/, '') || 'lampiran'
  return `SIMULASI-${base}.txt`
}
