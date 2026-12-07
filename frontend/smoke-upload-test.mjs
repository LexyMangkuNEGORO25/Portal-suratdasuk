import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { chromium } from 'playwright-core'

const BASE = 'http://127.0.0.1:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const TMP = path.join(os.tmpdir(), 'psp-upload-test')
fs.rmSync(TMP, { recursive: true, force: true })
fs.mkdirSync(TMP, { recursive: true })

function makePdf(text) {
  const content = `BT /F1 18 Tf 40 100 Td (${text}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = []
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf))
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xrefOffset = Buffer.byteLength(pdf)
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  offsets.forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  })
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(pdf)
}

const pdfPath = path.join(TMP, 'uji-surat-penting.pdf')
const pngPath = path.join(TMP, 'uji-dokumen.png')
const docxPath = path.join(TMP, 'uji-laporan.docx')
const txtPath = path.join(TMP, 'format-salah.txt')
const bigPath = path.join(TMP, 'melebihi-batas.pdf')

fs.writeFileSync(pdfPath, makePdf('Uji Surat Penting Puskesmas Dasuk'))
fs.writeFileSync(
  pngPath,
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
    'base64',
  ),
)
fs.writeFileSync(docxPath, 'Dokumen DOCX simulasi untuk pengujian laporan kegiatan.')
fs.writeFileSync(txtPath, 'Format ini tidak diizinkan.')
fs.writeFileSync(bigPath, Buffer.alloc(11 * 1024 * 1024, 65))

let checks = 0
const errors = []
const consoleErrors = []

function check(name, condition, detail = '') {
  checks += 1
  if (!condition) {
    errors.push(`${name}${detail ? ` — ${detail}` : ''}`)
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  } else {
    console.log(`PASS  ${name}`)
  }
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const context = await browser.newContext({
  acceptDownloads: true,
  viewport: { width: 1440, height: 1000 },
})
const page = await context.newPage()
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => consoleErrors.push(error.message))

try {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.evaluate(async () => {
    localStorage.clear()
    await new Promise((resolve) => {
      const request = indexedDB.deleteDatabase('psp_portal_files_v1')
      request.onsuccess = resolve
      request.onerror = resolve
      request.onblocked = resolve
    })
  })
  await page.reload({ waitUntil: 'domcontentloaded' })

  await page.fill('#login-username', 'klaster1')
  await page.fill('#login-password', 'klaster123')
  await page.getByRole('button', { name: /Masuk ke Dashboard/ }).click()
  await page.waitForURL('**/dashboard')
  check('Login Kepala Klaster K1', page.url().endsWith('/dashboard'))

  async function openMenu(name) {
    await page.getByRole('link', { name }).click()
    await page.waitForTimeout(250)
  }

  // ================= ARSIP SURAT =================
  await openMenu('Arsip Surat Penting')
  await page.getByRole('button', { name: 'Tambah Surat' }).click()
  let dialog = page.getByRole('dialog', { name: 'Tambah Surat Penting' })
  await dialog.waitFor()

  const nomor = `450/${Date.now().toString().slice(-4)}/UPTD-PKM/TEST/2026`
  const judulSurat = `Uji Upload Surat ${Date.now()}`
  await page.fill('#surat-nomor', nomor)
  await page.fill('#surat-judul', judulSurat)
  await page.fill('#surat-asal', 'Dinas Kesehatan Kabupaten Sumenep')
  await page.fill('#surat-catatan', 'Pengujian unggah file surat dan pratinjau PDF.')

  await page.locator('#surat-file').setInputFiles(txtPath)
  check(
    'Validasi format file surat ditolak',
    await dialog.getByText('Format file tidak didukung', { exact: false }).isVisible(),
  )

  await page.locator('#surat-file').setInputFiles(pdfPath)
  check(
    'Indikator file PDF berhasil dipilih',
    await dialog.getByText('File berhasil dipilih').isVisible(),
  )
  check(
    'Nama file PDF tampil',
    await dialog.getByText('uji-surat-penting.pdf', { exact: false }).first().isVisible(),
  )
  check(
    'Ukuran file PDF tampil',
    await dialog.getByText(/\d+ (B|KB|MB)/, { exact: false }).first().isVisible(),
  )

  await dialog.getByRole('button', { name: 'Simpan sebagai Draft' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page.getByText(judulSurat, { exact: true }).first().waitFor()
  check('Surat baru tersimpan dan tampil di tabel', true)

  await page.getByText(judulSurat, { exact: true }).first().click()
  dialog = page.getByRole('dialog', { name: 'Detail Surat Penting' })
  await dialog.waitFor()
  check(
    'Detail surat menampilkan nama file',
    await dialog.getByText('uji-surat-penting.pdf', { exact: false }).first().isVisible(),
  )
  check(
    'Detail surat menampilkan format PDF',
    await dialog.getByText('PDF', { exact: true }).first().isVisible(),
  )
  check(
    'Detail surat menampilkan status penyimpanan lokal',
    await dialog.getByText('IndexedDB lokal', { exact: false }).isVisible(),
  )
  check(
    'Tombol Lihat dan Unduh Dokumen tersedia',
    (await dialog.getByRole('button', { name: 'Lihat Dokumen' }).isVisible()) &&
      (await dialog.getByRole('button', { name: 'Unduh Dokumen' }).isVisible()),
  )

  await dialog.getByRole('button', { name: 'Lihat Dokumen' }).click()
  const preview = page.getByRole('dialog', { name: 'Pratinjau uji-surat-penting.pdf' })
  await preview.waitFor()
  check('Pratinjau PDF terbuka dengan iframe', (await preview.locator('iframe').count()) === 1)
  await preview.getByRole('button', { name: 'Tutup pratinjau' }).click()
  await preview.waitFor({ state: 'hidden' })

  let downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Unduh Dokumen' }).click()
  let download = await downloadPromise
  const downloadedPdf = path.join(TMP, download.suggestedFilename())
  await download.saveAs(downloadedPdf)
  check(
    'Unduhan PDF memakai file asli',
    fs.readFileSync(downloadedPdf).equals(fs.readFileSync(pdfPath)),
    download.suggestedFilename(),
  )

  await dialog.getByRole('button', { name: 'Tutup' }).last().click()
  await dialog.waitFor({ state: 'hidden' })

  // Persistence after reload
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByText(judulSurat, { exact: true }).first().waitFor()
  await page.getByText(judulSurat, { exact: true }).first().click()
  dialog = page.getByRole('dialog', { name: 'Detail Surat Penting' })
  await dialog.waitFor()
  check(
    'Lampiran tetap tersedia setelah reload',
    await dialog.getByText('uji-surat-penting.pdf', { exact: false }).first().isVisible(),
  )
  await dialog.getByRole('button', { name: 'Tutup' }).last().click()
  await dialog.waitFor({ state: 'hidden' })

  // Replace attachment
  await page.getByText(judulSurat, { exact: true }).first().click()
  dialog = page.getByRole('dialog', { name: 'Detail Surat Penting' })
  await dialog.getByRole('button', { name: 'Edit' }).click()
  dialog = page.getByRole('dialog', { name: 'Edit Surat' })
  await dialog.waitFor()
  check(
    'Form edit menampilkan lampiran tersimpan',
    await dialog.getByText('Lampiran tersimpan').isVisible(),
  )
  await page.locator('#surat-file').setInputFiles(pngPath)
  check(
    'Ganti lampiran menampilkan file baru',
    await dialog.getByText('uji-dokumen.png', { exact: false }).first().isVisible(),
  )
  await dialog.getByRole('button', { name: 'Simpan Perubahan' }).click()
  await dialog.waitFor({ state: 'hidden' })

  await page.getByText(judulSurat, { exact: true }).first().click()
  dialog = page.getByRole('dialog', { name: 'Detail Surat Penting' })
  await dialog.waitFor()
  check(
    'Lampiran surat berhasil diganti menjadi PNG',
    await dialog.getByText('uji-dokumen.png', { exact: false }).first().isVisible(),
  )
  await dialog.getByRole('button', { name: 'Lihat Dokumen' }).click()
  const imagePreview = page.getByRole('dialog', { name: 'Pratinjau uji-dokumen.png' })
  await imagePreview.waitFor()
  check('Pratinjau gambar PNG tampil', (await imagePreview.locator('img').count()) === 1)
  await imagePreview.getByRole('button', { name: 'Tutup pratinjau' }).click()
  await imagePreview.waitFor({ state: 'hidden' })

  await dialog.getByRole('button', { name: 'Edit' }).click()
  dialog = page.getByRole('dialog', { name: 'Edit Surat' })
  await dialog.waitFor()
  await dialog.getByRole('button', { name: 'Hapus' }).click()
  check(
    'Tombol hapus mengosongkan lampiran',
    await dialog.getByText('Tarik dan lepas file di area ini').isVisible(),
  )
  await dialog.getByRole('button', { name: 'Simpan Perubahan' }).click()
  check(
    'Upload wajib memblokir simpan tanpa file',
    await dialog.getByText('File surat wajib diunggah.').isVisible(),
  )
  await page.locator('#surat-file').setInputFiles(pdfPath)
  await dialog.getByRole('button', { name: 'Simpan Perubahan' }).click()
  await dialog.waitFor({ state: 'hidden' })
  check('Lampiran dapat dipilih ulang setelah dihapus', true)

  // ================= ARSIP DOKUMEN =================
  await openMenu('Arsip Dokumen Umum')
  await page.getByRole('button', { name: 'Unggah Dokumen' }).click()
  dialog = page.getByRole('dialog', { name: 'Unggah Dokumen Umum' })
  await dialog.waitFor()

  const namaDokumen = `Uji Dokumen PNG ${Date.now()}`
  await page.fill('#dokumen-nama', namaDokumen)
  await dialog.getByRole('button', { name: 'Simpan Dokumen' }).click()
  check(
    'Dokumen wajib memiliki file',
    await dialog.getByText('File dokumen wajib diunggah.').isVisible(),
  )

  await page.locator('#dokumen-file').setInputFiles(bigPath)
  check(
    'Validasi ukuran lebih dari 10 MB',
    await dialog.getByText('melebihi batas 10 MB', { exact: false }).isVisible(),
  )

  await page.locator('#dokumen-file').setInputFiles(pngPath)
  check(
    'File dokumen valid diterima',
    await dialog.getByText('File berhasil dipilih').isVisible(),
  )
  await page.fill('#dokumen-deskripsi', 'Pengujian dokumen gambar dengan pratinjau dan unduhan.')
  await dialog.getByRole('button', { name: 'Simpan Dokumen' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page.getByText(namaDokumen, { exact: true }).first().waitFor()
  check('Dokumen baru tampil di koleksi', true)

  await page.getByText(namaDokumen, { exact: true }).first().click()
  dialog = page.getByRole('dialog', { name: 'Detail Dokumen Umum' })
  await dialog.waitFor()
  check(
    'Detail dokumen menampilkan nama file',
    await dialog.getByText('uji-dokumen.png', { exact: false }).first().isVisible(),
  )
  check(
    'Detail dokumen menampilkan format dan ukuran',
    (await dialog.getByText('PNG', { exact: true }).first().isVisible()) &&
      (await dialog.getByText(/\d+ (B|KB|MB)/, { exact: false }).first().isVisible()),
  )
  await dialog.getByRole('button', { name: 'Lihat Dokumen' }).click()
  const docPreview = page.getByRole('dialog', { name: 'Pratinjau uji-dokumen.png' })
  await docPreview.waitFor()
  check('Pratinjau dokumen gambar terbuka', (await docPreview.locator('img').count()) === 1)
  await docPreview.getByRole('button', { name: 'Tutup pratinjau' }).click()
  await docPreview.waitFor({ state: 'hidden' })

  downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Unduh Dokumen' }).click()
  download = await downloadPromise
  const downloadedPng = path.join(TMP, download.suggestedFilename())
  await download.saveAs(downloadedPng)
  check(
    'Unduhan dokumen PNG memakai file asli',
    fs.readFileSync(downloadedPng).equals(fs.readFileSync(pngPath)),
    download.suggestedFilename(),
  )
  await dialog.getByRole('button', { name: 'Tutup' }).last().click()
  await dialog.waitFor({ state: 'hidden' })

  // ================= LAPORAN KEGIATAN =================
  await openMenu('Laporan Kegiatan')
  await page.getByRole('button', { name: 'Tambah Laporan' }).click()
  dialog = page.getByRole('dialog', { name: 'Tambah Laporan Kegiatan' })
  await dialog.waitFor()

  const namaLaporan = `Uji Laporan DOCX ${Date.now()}`
  await page.fill('#lpr-nama', namaLaporan)
  await page.fill('#lpr-pj', 'Penguji Portal')
  await page.fill('#lpr-lokasi', 'Ruang Uji Puskesmas Dasuk')
  await page.fill('#lpr-ringkasan', 'Pengujian unggah lampiran laporan kegiatan.')
  await page.locator('#lpr-file').setInputFiles(docxPath)
  check(
    'Lampiran laporan DOCX diterima',
    await dialog.getByText('uji-laporan.docx', { exact: false }).first().isVisible(),
  )
  await dialog.getByRole('button', { name: 'Simpan Draft Laporan' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page.getByText(namaLaporan, { exact: true }).first().waitFor()
  check('Laporan baru tampil di tabel', true)

  await page.getByText(namaLaporan, { exact: true }).first().click()
  dialog = page.getByRole('dialog', { name: 'Detail Laporan Kegiatan' })
  await dialog.waitFor()
  check(
    'Detail laporan menampilkan lampiran DOCX',
    (await dialog.getByText('uji-laporan.docx', { exact: false }).first().isVisible()) &&
      (await dialog.getByText('DOCX', { exact: true }).first().isVisible()),
  )
  await dialog.getByRole('button', { name: 'Lihat Dokumen' }).click()
  check(
    'Pratinjau DOCX memberi informasi tidak tersedia',
    await page.getByText(/Pratinjau tidak tersedia untuk format DOCX/).isVisible(),
  )

  downloadPromise = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Unduh Dokumen' }).click()
  download = await downloadPromise
  const downloadedDocx = path.join(TMP, download.suggestedFilename())
  await download.saveAs(downloadedDocx)
  check(
    'Unduhan laporan DOCX memakai file asli',
    fs.readFileSync(downloadedDocx).equals(fs.readFileSync(docxPath)),
  )
  await dialog.getByRole('button', { name: 'Tutup' }).last().click()
  await dialog.waitFor({ state: 'hidden' })

  // ================= MOBILE =================
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Buka menu navigasi' }).click()
  await page.getByRole('link', { name: 'Arsip Dokumen Umum' }).click()
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Unggah Dokumen' }).click()
  dialog = page.getByRole('dialog', { name: 'Unggah Dokumen Umum' })
  await dialog.waitFor()
  check(
    'Form upload dapat diakses pada mobile',
    await page.locator('#dokumen-file').count() === 1,
  )
  await page.locator('#dokumen-file').setInputFiles(pngPath)
  check(
    'Upload file berhasil pada viewport mobile',
    await dialog.getByText('File berhasil dipilih').isVisible(),
  )
  await dialog.getByRole('button', { name: 'Batal' }).click()
  await dialog.waitFor({ state: 'hidden' })

  check('Tidak ada error console/runtime', consoleErrors.length === 0, consoleErrors.join(' | '))
} catch (error) {
  errors.push(`Eksekusi pengujian gagal: ${error.stack || error.message}`)
  console.error(error)
} finally {
  await browser.close()
}

console.log(`\nHASIL: ${checks - errors.length}/${checks} pemeriksaan lulus`)
if (errors.length) {
  console.log('Daftar kegagalan:')
  errors.forEach((error) => console.log(`- ${error}`))
  process.exitCode = 1
}
