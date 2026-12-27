/**
 * customBgmStore.ts
 * Client-side IndexedDB storage for user-provided custom BGM audio files.
 * Files stay strictly inside the player's own browser and are never uploaded.
 */

export interface CustomBgmTrackMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  addedAt: number;
}

interface CustomBgmTrackRecord extends CustomBgmTrackMeta {
  blob: Blob;
}

const DB_NAME = 'rogue_clone2_custom_bgm_v1';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

const AUDIO_EXT_RE = /\.(mp3|ogg|oga|wav|m4a|aac|flac|webm|opus)$/i;

export class CustomBgmStore {
  private static dbPromise: Promise<IDBDatabase> | null = null;

  private static openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB is not available'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
    });
    return this.dbPromise;
  }

  public static async listTracks(): Promise<CustomBgmTrackMeta[]> {
    try {
      const db = await this.openDb();
      return await new Promise<CustomBgmTrackMeta[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = (req.result as CustomBgmTrackRecord[] | undefined) || [];
          const metas: CustomBgmTrackMeta[] = rows
            .map(({ id, name, size, type, addedAt }) => ({ id, name, size, type, addedAt }))
            .sort((a, b) => a.addedAt - b.addedAt);
          resolve(metas);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  public static async getTrackBlob(id: string): Promise<Blob | null> {
    try {
      const db = await this.openDb();
      return await new Promise<Blob | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => {
          const rec = req.result as CustomBgmTrackRecord | undefined;
          resolve(rec?.blob ?? null);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  public static async addFiles(files: FileList | File[]): Promise<CustomBgmTrackMeta[]> {
    const fileArr = Array.from(files).filter(
      (f) => f.type.startsWith('audio/') || AUDIO_EXT_RE.test(f.name)
    );
    if (fileArr.length === 0) return [];

    const db = await this.openDb();
    const added: CustomBgmTrackMeta[] = [];
    const baseTime = Date.now();

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      fileArr.forEach((file, idx) => {
        const id = `${baseTime}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
        const cleanName = file.name.replace(/\.[^.]+$/, '') || file.name;
        const rec: CustomBgmTrackRecord = {
          id,
          name: cleanName,
          size: file.size,
          type: file.type || 'audio/mpeg',
          addedAt: baseTime + idx,
          blob: file,
        };
        store.put(rec);
        added.push({
          id: rec.id,
          name: rec.name,
          size: rec.size,
          type: rec.type,
          addedAt: rec.addedAt,
        });
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });

    return added;
  }

  public static async deleteTrack(id: string): Promise<void> {
    try {
      const db = await this.openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore storage errors
    }
  }

  public static async clearAll(): Promise<void> {
    try {
      const db = await this.openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore storage errors
    }
  }
}
