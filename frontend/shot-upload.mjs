import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } })
await page.goto('http://127.0.0.1:5173', { waitUntil: 'domcontentloaded' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'domcontentloaded' })
await page.fill('#login-username', 'klaster1')
await page.fill('#login-password', 'klaster123')
await page.getByRole('button', { name: /Masuk ke Dashboard/ }).click()
await page.waitForURL('**/dashboard')
await page.getByRole('link', { name: 'Arsip Surat Penting' }).click()
await page.getByRole('button', { name: 'Tambah Surat' }).click()
await page.getByRole('dialog', { name: 'Tambah Surat Penting' }).waitFor()
await page.waitForTimeout(800)
await page.screenshot({ path: 'shot-upload-empty.png' })
await page.locator('#surat-file').setInputFiles({
  name: 'contoh-surat.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\ncontoh'),
})
await page.waitForTimeout(300)
await page.screenshot({ path: 'shot-upload-filled.png' })
await browser.close()
