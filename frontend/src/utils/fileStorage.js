const DB_NAME = 'psp_portal_files_v1'
const STORE_NAME = 'files'
const DB_VERSION = 1

let dbPromise = null

function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB tidak tersedia pada browser ini.'))
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)

      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        }
      }

      request.onsuccess = () => {
        const db = request.result
        db.onversionchange = () => db.close()
        resolve(db)
      }

      request.onerror = () => {
        dbPromise = null
        reject(request.error || new Error('Gagal membuka penyimpanan file lokal.'))
      }
    })
  }

  return dbPromise
}

function runTransaction(mode, executor) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode)
        const store = transaction.objectStore(STORE_NAME)
        let result

        try {
          result = executor(store)
        } catch (error) {
          reject(error)
          return
        }

        transaction.oncomplete = () => resolve(result)
        transaction.onerror = () => reject(transaction.error || new Error('Transaksi file gagal.'))
        transaction.onabort = () => reject(transaction.error || new Error('Transaksi file dibatalkan.'))
      }),
  )
}

export async function saveFileBlob(fileId, file) {
  if (!fileId || !isBlobLike(file)) {
    throw new Error('File tidak valid untuk disimpan.')
  }

  await runTransaction('readwrite', (store) => {
    store.put({
      id: fileId,
      blob: file,
      name: file.name || '',
      type: file.type || '',
      size: file.size || 0,
      savedAt: new Date().toISOString(),
    })
  })

  return fileId
}

export async function getFileBlob(fileId) {
  if (!fileId) return null

  return new Promise((resolve, reject) => {
    openDatabase()
      .then((db) => {
        const transaction = db.transaction(STORE_NAME, 'readonly')
        const request = transaction.objectStore(STORE_NAME).get(fileId)
        request.onsuccess = () => resolve(request.result?.blob || null)
        request.onerror = () => reject(request.error || new Error('Gagal membaca file lokal.'))
      })
      .catch(reject)
  })
}

export async function deleteFileBlob(fileId) {
  if (!fileId) return false

  await runTransaction('readwrite', (store) => {
    store.delete(fileId)
  })

  return true
}

export async function clearAllFiles() {
  try {
    await runTransaction('readwrite', (store) => {
      store.clear()
    })
    return true
  } catch {
    return false
  }
}

function isBlobLike(value) {
  return Boolean(value) && typeof value === 'object' && typeof value.size === 'number'
}
