import { UploadCloud } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Button, Card, CardTitle } from "../ui";
import {
  createLibraryStore,
  exportLibraryManifest,
  newItem,
  parseLibraryManifest,
  validateFile,
  type LibraryItem,
  type LibraryStore,
} from "../lib/library";

function formatSize(n: number): string {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;
}

export function LibraryPage() {
  const [store, setStore] = useState<LibraryStore | null>(null);
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async (s: LibraryStore) => {
    setItems(await s.list());
  }, []);

  useEffect(() => {
    void (async () => {
      const s = await createLibraryStore();
      setStore(s);
      await refresh(s);
    })();
  }, [refresh]);

  const accept = useCallback(
    async (files: FileList | File[]) => {
      if (!store) return;
      for (const file of Array.from(files)) {
        const v = validateFile(file);
        if (!v.ok) {
          setNotice({ tone: "err", text: `${file.name}: ${v.error}` });
          continue;
        }
        const item = newItem(file, v.kind!);
        await store.add(item, file);
        setNotice({ tone: "ok", text: `Added ${file.name} (${formatSize(file.size)}, ${item.kind})` });
      }
      await refresh(store);
    },
    [store, refresh],
  );

  const exportJson = () => {
    const blob = new Blob([exportLibraryManifest(items)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "library-manifest.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (file: File) => {
    try {
      const incoming = parseLibraryManifest(await file.text());
      if (store) {
        for (const item of incoming) {
          await store.add({ ...item, addedAt: item.addedAt || Date.now() }, new Blob());
        }
        await refresh(store);
        setNotice({ tone: "ok", text: `Imported ${incoming.length} manifest entries` });
      }
    } catch (e) {
      setNotice({ tone: "err", text: e instanceof Error ? e.message : "Import failed" });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-bold text-white">Learning Library</h1>
        <p className="mt-2 text-slate-300">
          Drag-and-drop books, docs, comics, slides, guides or media into your private
          library. Items are validated (MIME + size), persisted in IndexedDB, and can be
          exported or re-imported as a JSON manifest.
        </p>
        {store && <Badge className="mt-2">storage: {store.mode()}</Badge>}
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload files"
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void accept(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter") inputRef.current?.click(); }}
        className={`grid cursor-pointer place-items-center rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragging ? "border-accent-bright bg-accent-bright/10" : "border-white/20 hover:bg-white/5"
        }`}
      >
        <UploadCloud className="text-accent-bright" size={36} aria-hidden />
        <p className="mt-3 font-semibold text-white">Drop files here or click to browse</p>
        <p className="mt-1 text-xs text-slate-400">
          PDF, DOCX, PPTX, Markdown, JSON, CSV, images, audio, video · up to 25 MB each
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => { if (e.target.files) void accept(e.target.files); }}
        />
      </div>

      {notice && (
        <p className={`text-sm ${notice.tone === "ok" ? "text-emerald-300" : "text-rose-300"}`} role="status">
          {notice.text}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportJson}>Export manifest (JSON)</Button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm hover:bg-white/10">
          Import manifest
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importJson(f); }}
          />
        </label>
        {store && (
          <Button
            variant="destructive"
            onClick={() => void (async () => { await store.clear(); await refresh(store); setNotice({ tone: "ok", text: "Library cleared" }); })()}
          >
            Remove all
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <Card key={i.id}>
            <CardTitle className="truncate">{i.name}</CardTitle>
            <p className="mt-1 text-xs text-slate-400">
              {i.kind} · {i.mime} · {formatSize(i.size)} · {new Date(i.addedAt).toLocaleString()}
            </p>
            <Button
              variant="destructive"
              size="sm"
              className="mt-3"
              onClick={() => void (async () => { if (store) { await store.remove(i.id); await refresh(store); } })()}
            >
              Remove
            </Button>
          </Card>
        ))}
        {items.length === 0 && <p className="text-sm text-slate-400">Library is empty - add your first file above.</p>}
      </div>
    </div>
  );
}
