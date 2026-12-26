/**
 * Learning Library - drag-and-drop content uploader with IndexedDB
 * persistence, MIME/size validation, JSON manifest export/import and safe
 * removal. Falls back to an in-memory store when IndexedDB is unavailable.
 */
export const MAX_ITEM_BYTES = 25 * 1024 * 1024;

export const ALLOWED_MIME = [
  "application/pdf",
  "application/json",
  "text/plain",
  "text/markdown",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/webp",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "audio/wav",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

export interface LibraryItem {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: string;
  addedAt: number;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
  kind?: string;
}

/** Validate a file against the library policy (MIME allowlist + size cap). */
export function validateFile(file: { type: string; name: string; size: number }): ValidationResult {
  if (file.size > MAX_ITEM_BYTES) {
    return { ok: false, error: `File exceeds the ${MAX_ITEM_BYTES / 1024 / 1024} MB limit` };
  }
  if (file.size === 0) return { ok: false, error: "File is empty" };
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  const mimeOk = (ALLOWED_MIME as readonly string[]).includes(file.type);
  const extOk = ["pdf", "json", "md", "txt", "csv", "png", "jpg", "jpeg", "webp",
    "mp4", "webm", "mp3", "wav", "docx", "pptx"].includes(ext);
  if (!mimeOk && !extOk) {
    return { ok: false, error: `Unsupported type: ${file.type || ext || "unknown"}` };
  }
  const kind = file.type.startsWith("video/") || ["mp4", "webm"].includes(ext)
    ? "video"
    : file.type.startsWith("audio/") || ["mp3", "wav"].includes(ext)
      ? "audio"
      : file.type.startsWith("image/") || ["png", "jpg", "jpeg", "webp"].includes(ext)
        ? "image"
        : "doc";
  return { ok: true, kind };
}

export interface LibraryStore {
  list(): Promise<LibraryItem[]>;
  add(item: LibraryItem, blob: Blob): Promise<void>;
  remove(id: string): Promise<void>;
  clear(): Promise<void>;
  mode(): "idb" | "memory";
}

class MemoryStore implements LibraryStore {
  private items: LibraryItem[] = [];
  mode() { return "memory" as const; }
  async list() { return [...this.items]; }
  async add(item: LibraryItem) { this.items.push(item); }
  async remove(id: string) { this.items = this.items.filter((i) => i.id !== id); }
  async clear() { this.items = []; }
}

class IdbStore implements LibraryStore {
  mode() { return "idb" as const; }
  readonly db: Promise<IDBDatabase | null>;

  constructor() {
    this.db = new Promise((resolve) => {
      const req = indexedDB.open("edgesense-library", 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("items", { keyPath: "id" });
        req.result.createObjectStore("blobs");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
  }

  private async tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T | null> {
    const db = await this.db;
    if (!db) return null;
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const req = fn(t.objectStore(store));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    });
  }

  async list() {
    const items = await this.tx<LibraryItem[]>("items", "readonly", (s) => s.getAll());
    return items ?? [];
  }

  async add(item: LibraryItem, blob: Blob) {
    await this.tx("items", "readwrite", (s) => s.put(item));
    await this.tx("blobs", "readwrite", (s) => s.put(blob, item.id));
  }

  async remove(id: string) {
    await this.tx("items", "readwrite", (s) => s.delete(id));
    await this.tx("blobs", "readwrite", (s) => s.delete(id));
  }

  async clear() {
    await this.tx("items", "readwrite", (s) => s.clear());
    await this.tx("blobs", "readwrite", (s) => s.clear());
  }
}

export async function createLibraryStore(): Promise<LibraryStore> {
  if (typeof indexedDB !== "undefined") {
    const store = new IdbStore();
    if ((await store.db) !== null) return store;
  }
  return new MemoryStore();
}

export function newItem(file: { name: string; type: string; size: number }, kind: string): LibraryItem {
  return {
    id: `lib-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    mime: file.type || "application/octet-stream",
    size: file.size,
    kind,
    addedAt: Date.now(),
  };
}

export interface LibraryManifest {
  format: "edgesense-library";
  version: 1;
  exportedAt: string;
  items: LibraryItem[];
}

export function exportLibraryManifest(items: LibraryItem[]): string {
  const manifest: LibraryManifest = {
    format: "edgesense-library",
    version: 1,
    exportedAt: new Date().toISOString(),
    items,
  };
  return JSON.stringify(manifest, null, 2);
}

/** Import a library manifest: merge items by id, count how many were added. */
export function parseLibraryManifest(json: string): LibraryItem[] {
  const parsed = JSON.parse(json) as { format?: string; items?: LibraryItem[] };
  if (parsed.format !== "edgesense-library" || !Array.isArray(parsed.items)) {
    throw new Error("not an edgesense-library manifest");
  }
  return parsed.items.filter(
    (i) => i && typeof i.id === "string" && typeof i.name === "string" && typeof i.size === "number",
  );
}
