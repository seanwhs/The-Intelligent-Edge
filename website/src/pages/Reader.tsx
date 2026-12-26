import hljs from "highlight.js/lib/common";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, Card, ToggleGroup } from "../ui";
import {
  categoryLabel,
  fetchDoc,
  fetchManifest,
  renderMarkdown,
  withBase,
  type ContentManifest,
  type DocMeta,
} from "../lib/content";
import { markVisit } from "../lib/mastery";

const RIGOR_KEY = "edgesense-rigor-v1";
type Rigor = "all" | "applied" | "analytical" | "deepdive";

function applyRigor(r: Rigor) {
  const b = document.body;
  b.classList.toggle("rigor-hide-applied", r === "analytical" || r === "deepdive");
  b.classList.toggle("rigor-hide-analytical", r === "applied" || r === "deepdive");
  b.classList.toggle("rigor-hide-deepdive", r === "applied" || r === "analytical");
}

export function ReaderPage() {
  const { docId } = useParams();
  const navigate = useNavigate();
  const [manifest, setManifest] = useState<ContentManifest | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | DocMeta["category"]>("all");
  const [rigor, setRigor] = useState<Rigor>(() => {
    return (localStorage.getItem(RIGOR_KEY) as Rigor) ?? "all";
  });
  const [html, setHtml] = useState<string>("");
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    localStorage.setItem(RIGOR_KEY, rigor);
    applyRigor(rigor);
  }, [rigor]);

  useEffect(() => {
    fetchManifest().then(setManifest).catch(() => setManifest(null));
  }, []);

  const docs = useMemo(() => {
    if (!manifest) return [];
    return manifest.docs.filter((d) => {
      const inCategory = category === "all" || d.category === category;
      const q = query.trim().toLowerCase();
      const match = q === "" || d.title.toLowerCase().includes(q) || d.id.includes(q);
      return inCategory && match;
    });
  }, [manifest, query, category]);

  useEffect(() => {
    if (!docId) return;
    const meta = manifest?.docs.find((d) => d.id === docId);
    if (!meta) return;
    markVisit(docId);
    fetchDoc(meta.path).then((md) => setHtml(renderMarkdown(md))).catch(() => setHtml(""));
  }, [docId, manifest]);

  useEffect(() => {
    if (articleRef.current && html) {
      articleRef.current.querySelectorAll("pre code").forEach((el) => hljs.highlightElement(el as HTMLElement));
    }
  }, [html]);

  const activeMeta = manifest?.docs.find((d) => d.id === docId);

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={16} aria-hidden />
          <input
            type="search"
            aria-label="Search the library"
            placeholder="Search documents…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-white/5 py-2 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:outline-2 focus:outline-accent-bright"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "main", "workbook", "tutorials", "training"] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full border px-3 py-1 text-xs ${
                category === c ? "border-accent-bright bg-accent-bright/20 text-accent-bright" : "border-white/15 text-slate-300 hover:bg-white/10"
              }`}
            >
              {c === "all" ? "All" : categoryLabel(c)}
            </button>
          ))}
        </div>
        <Card className="p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Rigor level</p>
          <ToggleGroup
            label="Rigor level"
            value={rigor}
            onChange={(v) => setRigor(v as Rigor)}
            options={[
              { id: "all", label: "All" },
              { id: "applied", label: "Applied" },
              { id: "analytical", label: "Analytical" },
              { id: "deepdive", label: "Deep-dive" },
            ]}
          />
          <p className="mt-2 text-[11px] leading-4 text-slate-400">
            Toggles persist between visits and hide or show the matching pedagogy boxes.
          </p>
        </Card>
        <nav aria-label="Document list" className="max-h-[60vh] space-y-1 overflow-y-auto pr-1">
          {docs.map((d) => (
            <button
              key={d.id}
              onClick={() => navigate(`/reader/${d.id}`)}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                d.id === docId ? "bg-accent-bright/15 text-accent-bright" : "text-slate-300 hover:bg-white/10"
              }`}
            >
              <span className="line-clamp-2">{d.title}</span>
              <span className="text-[10px] uppercase tracking-wide text-slate-500">{categoryLabel(d.category)}</span>
            </button>
          ))}
          {manifest && docs.length === 0 && <p className="p-3 text-sm text-slate-400">No documents match.</p>}
        </nav>
      </aside>

      <article ref={articleRef} className="reader-md min-w-0">
        {!docId && (
          <Card>
            <h2 className="text-2xl font-bold text-white">Welcome to the reader</h2>
            <p className="mt-3 text-slate-300">
              Pick a document from the list. The reader renders the same corpus that produced
              the book, workbook, tutorials and guides - with search, category filters and
              persisted rigor toggles.
            </p>
            <p className="mt-3 text-sm text-slate-400">
              Tip: start with <strong>Main book → Chapter 1</strong>, then follow the
              workbook lab it references.
            </p>
          </Card>
        )}
        {docId && !activeMeta && <p className="text-slate-400">Loading…</p>}
        {docId && activeMeta && html === "" && <p className="text-slate-400">Loading document…</p>}
        {html !== "" && (
          <>
            <div className="no-print mb-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span>{categoryLabel(activeMeta!.category)}</span>
              <span>· {activeMeta!.words.toLocaleString()} words</span>
              <Link to="/mastery" className="text-accent-bright hover:underline">Track this in Mastery →</Link>
            </div>
            <div dangerouslySetInnerHTML={{ __html: html }} />
            <div className="no-print mt-8">
              <Button variant="outline" asChild>
                <a href={withBase(activeMeta!.path)} download>Download this document (Markdown)</a>
              </Button>
            </div>
          </>
        )}
      </article>
    </div>
  );
}
