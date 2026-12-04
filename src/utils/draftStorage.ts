'use client';

const DB_NAME = 'mash_eco_drafts';
const STORE_NAME = 'draft_files';
const DB_VERSION = 1;

interface StoredFileRecord {
  name: string;
  type: string;
  lastModified: number;
  buffer: ArrayBuffer;
}

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveDraftImages(key: string, files: File[]): Promise<void> {
  try {
    const serialized: StoredFileRecord[] = await Promise.all(
      files.map(async (file) => ({
        name: file.name,
        type: file.type || 'image/png',
        lastModified: file.lastModified || Date.now(),
        buffer: await file.arrayBuffer(),
      }))
    );

    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (serialized.length === 0) {
        store.delete(key);
      } else {
        store.put(serialized, key);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore storage errors (e.g. private mode or quota exceeded)
  }
}

export async function loadDraftImages(key: string): Promise<File[]> {
  try {
    const db = await openDraftDb();
    const records = await new Promise<StoredFileRecord[] | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        db.close();
        resolve(req.result as StoredFileRecord[] | undefined);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });

    if (!Array.isArray(records) || records.length === 0) return [];
    return records.map(
      (rec) =>
        new File([rec.buffer], rec.name, {
          type: rec.type || 'image/png',
          lastModified: rec.lastModified || Date.now(),
        })
    );
  } catch {
    return [];
  }
}

export async function clearDraftImages(key: string): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore storage errors
  }
}
