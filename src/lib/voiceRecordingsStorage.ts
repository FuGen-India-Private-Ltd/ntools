// IndexedDB Storage Bridge for Voice Recordings
// Eliminates 5MB LocalStorage Quota Exceeded risks and stores audio efficiently in IndexedDB

export interface SavedRecording {
  id: string;
  name: string;
  timestamp: string;
  durationSec: number;
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
  category: 'note' | 'meeting' | 'lecture' | 'interview' | 'idea';
  isFavorite?: boolean;
  peaks?: number[];
}

const DB_NAME = 'ntools_voice_recordings_db';
const DB_VERSION = 1;
const STORE_NAME = 'recordings';
const LEGACY_STORAGE_KEY = 'ntools_saved_voice_recordings';

function openRecordingsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported in current environment'));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Retrieves all saved recordings from IndexedDB, automatically migrating
 * any legacy recordings previously stored in localStorage.
 */
export async function loadAllVoiceRecordings(): Promise<SavedRecording[]> {
  try {
    const db = await openRecordingsDB();
    const items: SavedRecording[] = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    // Check for legacy localStorage items to migrate
    if (typeof localStorage !== 'undefined') {
      try {
        const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw) {
          const legacyItems: SavedRecording[] = JSON.parse(legacyRaw);
          if (Array.isArray(legacyItems) && legacyItems.length > 0) {
            const existingIds = new Set(items.map((i) => i.id));
            const toMigrate = legacyItems.filter((i) => !existingIds.has(i.id));

            if (toMigrate.length > 0) {
              const writeTx = db.transaction(STORE_NAME, 'readwrite');
              const writeStore = writeTx.objectStore(STORE_NAME);
              for (const item of toMigrate) {
                writeStore.put(item);
                items.unshift(item);
              }
            }
            // Once migrated, clear legacy storage to free up quota
            localStorage.removeItem(LEGACY_STORAGE_KEY);
          }
        }
      } catch (legacyErr) {
        console.warn('Failed to parse or migrate legacy recordings:', legacyErr);
      }
    }

    // Sort newest first
    return items.sort((a, b) => {
      const timeA = parseInt(a.id.replace('rec_', ''), 10) || 0;
      const timeB = parseInt(b.id.replace('rec_', ''), 10) || 0;
      return timeB - timeA;
    });
  } catch (err) {
    console.warn('IndexedDB unavailable, falling back to localStorage:', err);
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    }
    return [];
  }
}

/**
 * Saves a new or modified recording into IndexedDB.
 */
export async function persistVoiceRecording(recording: SavedRecording): Promise<void> {
  try {
    const db = await openRecordingsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(recording);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Persist to IndexedDB failed, writing fallback:', err);
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
        const existing: SavedRecording[] = raw ? JSON.parse(raw) : [];
        const filtered = existing.filter((r) => r.id !== recording.id);
        filtered.unshift(recording);
        localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(filtered));
      } catch (localErr) {
        console.error('LocalStorage fallback also failed:', localErr);
      }
    }
  }
}

/**
 * Removes a recording by ID from storage.
 */
export async function removeVoiceRecording(id: string): Promise<void> {
  try {
    const db = await openRecordingsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Remove from IndexedDB failed, fallback to localStorage:', err);
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (raw) {
          const existing: SavedRecording[] = JSON.parse(raw);
          const filtered = existing.filter((r) => r.id !== id);
          localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(filtered));
        }
      } catch {}
    }
  }
}
