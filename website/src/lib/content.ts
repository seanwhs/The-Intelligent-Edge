/**
 * Content pipeline for the portal reader: manifest fetch, markdown fetch,
 * corpus callout pre-processing, sanitised markdown rendering and code
 * highlighting. All rendering uses FOSS libraries (marked + highlight.js +
 * DOMPurify).
 */
import DOMPurify from "dompurify";
import { marked } from "marked";

export interface DocMeta {
  id: string;
  title: string;
  category: "main" | "workbook" | "tutorials" | "training";
  path: string;
  words: number;
}

export interface ContentManifest {
  format: string;
  version: number;
  docs: DocMeta[];
}

export function withBase(p: string): string {
  const base = import.meta.env.BASE_URL ?? "/";
  const normalized = base.endsWith("/") ? base : `${base}/`;
  const rel = p.replace(/^\//, "");
  return `${normalized}${rel}`;
}

export async function fetchManifest(): Promise<ContentManifest> {
  const res = await fetch(withBase("content/manifest.json"));
  if (!res.ok) throw new Error(`manifest fetch failed: ${res.status}`);
  return (await res.json()) as ContentManifest;
}

export async function fetchDoc(path: string): Promise<string> {
  const res = await fetch(withBase(path));
  if (!res.ok) throw new Error(`doc fetch failed: ${res.status}`);
  return await res.text();
}

/**
 * Convert corpus callouts ("> [!PITFALL] Title" followed by "> body" lines)
 * into styled HTML blocks so the reader can colour-code pedagogy boxes.
 */
export function preprocessAlerts(md: string): string {
  const lines = md.split("\n");
  const out: string[] = [];
  let i = 0;
  const re =
    /^>\s*\[!(KEYCONCEPT|PITFALL|MISCONCEPTION|APPLIED|ANALYTICAL|DEEPDIVE|CHECKPOINT)\]\s*(.*)$/;
  while (i < lines.length) {
    const m = lines[i].match(re);
    if (!m) {
      out.push(lines[i]);
      i += 1;
      continue;
    }
    const kind = m[1].toLowerCase();
    const title = m[2].trim();
    const body: string[] = [];
    i += 1;
    while (i < lines.length && lines[i].startsWith(">")) {
      body.push(lines[i].replace(/^>\s?/, ""));
      i += 1;
    }
    out.push(
      `<div class="alert alert-${kind}"><div class="alert-title">${title || kind}</div>` +
        `<div>${body.join("\n")}</div></div>`,
    );
  }
  return out.join("\n");
}

/**
 * Rewrite relative figure / asset URLs in rendered HTML so they resolve under
 * the Vite base + content root, not the SPA route (/reader/...).
 *
 * Markdown uses paths like figures/fig-sensor-to-insight.png; files live at
 * public/content/figures/. Absolute http(s) and data: URLs are left alone.
 */
export function rewriteContentUrls(html: string): string {
  return html.replace(
    /\b(src|href)=["']([^"']+)["']/gi,
    (full, attr: string, url: string) => {
      if (/^(https?:|data:|mailto:|#)/i.test(url)) {
        return full;
      }
      if (url.startsWith("/") && !url.startsWith("//")) {
        return `${attr}="${withBase(url.slice(1))}"`;
      }
      // figures/... → content/figures/...
      if (url.startsWith("figures/")) {
        return `${attr}="${withBase(`content/${url}`)}"`;
      }
      if (url.startsWith("content/")) {
        return `${attr}="${withBase(url)}"`;
      }
      // ../figures/x.png or ./figures/x.png → content/figures/x.png
      const cleaned = url.replace(/^(\.\.\/)+/, "").replace(/^\.\//, "");
      if (cleaned.startsWith("figures/")) {
        return `${attr}="${withBase(`content/${cleaned}`)}"`;
      }
      return `${attr}="${withBase(`content/${cleaned}`)}"`;
    },
  );
}

marked.setOptions({ gfm: true, breaks: false });

/** Render corpus markdown into sanitised HTML with alert boxes styled. */
export function renderMarkdown(md: string): string {
  const html = marked.parse(preprocessAlerts(md), { async: false }) as string;
  const rewritten = rewriteContentUrls(html);
  return DOMPurify.sanitize(rewritten, { USE_PROFILES: { html: true } });
}

/** Highlight every code block inside a rendered container. */
export function highlightIn(container: HTMLElement | null): void {
  if (!container) return;
  container.querySelectorAll("pre code").forEach((el) => {
    (window as unknown as { hljs?: { highlightElement: (e: Element) => void } }).hljs
      ?.highlightElement(el);
  });
}

export function categoryLabel(c: DocMeta["category"]): string {
  switch (c) {
    case "main":
      return "Main book";
    case "workbook":
      return "Companion workbook";
    case "tutorials":
      return "Tutorial series";
    case "training":
      return "Training guides";
  }
}
