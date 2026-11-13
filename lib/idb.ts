// Lightweight, zero-dependency IndexedDB storage helper for high-volume CRM datasets
// Handles hundreds of thousands of records without 5MB localStorage quota limits.

const DB_NAME = "servicebuddy_crm_cache"
const STORE_NAME = "datasets"
const DB_VERSION = 1

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB is not available in this environment"))
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function getIdb<T>(key: string): Promise<T | null> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly")
      const store = tx.objectStore(STORE_NAME)
      const request = store.get(key)
      request.onsuccess = () => resolve(request.result ?? null)
      request.onerror = () => reject(request.error)
    })
  } catch {
    // Fallback to localStorage if IndexedDB is unavailable
    if (typeof window !== "undefined") {
      try {
        const item = localStorage.getItem(`servicebuddy_${key}`)
        return item ? JSON.parse(item) : null
      } catch {
        return null
      }
    }
    return null
  }
}

export async function setIdb<T>(key: string, val: T): Promise<void> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite")
      const store = tx.objectStore(STORE_NAME)
      const request = store.put(val, key)
      request.onsuccess = () => resolve()
      request.onerror = () => reject(request.error)
    })
  } catch {
    // Fallback to localStorage (best effort within quota)
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`servicebuddy_${key}`, JSON.stringify(val))
      } catch {
        // Ignore quota warnings
      }
    }
  }
}
