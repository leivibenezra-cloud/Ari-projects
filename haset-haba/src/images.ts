// Nutrition photos live in IndexedDB (too big for localStorage).
const open = () =>
  new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open('haset-haba-img', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('img')
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })

const tx = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const db = await open()
  return new Promise<T>((res, rej) => {
    const req = fn(db.transaction('img', mode).objectStore('img'))
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
}

export const putImage = (id: string, blob: Blob) => tx('readwrite', (s) => s.put(blob, id))
export const getImage = (id: string) => tx<Blob | undefined>('readonly', (s) => s.get(id))
export const delImage = (id: string) => tx('readwrite', (s) => s.delete(id))

/** Shrinks a phone photo to ~1600px so storage stays small. */
export async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob((b) => res(b ?? file), 'image/jpeg', 0.85))
}
