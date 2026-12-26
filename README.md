# The Intelligent Edge — AI-Powered IoT Learning Ecosystem

**Series:** The Intelligent Edge: Building AI-Powered IoT Systems with Python, Raspberry Pi & TypeScript
**Author:** Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, ACTA-certified Technical Trainer (Singapore)
**Licences:** MIT (code) · CC BY-SA 4.0 (books, guides, diagrams, media)
**Portal:** React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui-style components + React Router v7 + React Three Fiber — no plain HTML/JS portal pages.

This repository is a complete educational ecosystem for learning to design, build, secure
and operate AI-powered IoT systems ("intelligent edge"). It contains a full-length main
book, a hands-on companion workbook, a multi-part tutorial series that builds a reference
application 1:1, instructor-grade training materials, a React + TypeScript portal with a
3D simulation game, an embedded live sandbox of the reference app, and the automation that
audits all of it.

## Repository layout

| Path | Contents |
| --- | --- |
| `app/` | **EdgeSense Studio** — the TypeScript reference application (sensor simulation, streaming pipeline, anomaly detection, storage, export) with Vitest unit/integration tests |
| `books/` | Main book + companion workbook (DOCX + PDF) and their Markdown corpus in `books/src/` |
| `tutorials/` | `part-00 … part-08` — multi-file tutorial series aligned 1:1 with `app/` |
| `training/` | Slide deck (PPTX + PDF), trainer guide (DOCX + PDF), student guide (DOCX + PDF) |
| `website/` | React 19 + TS + R3F portal: online reader, downloads, embedded live demo, 3D game, learning library uploader, mastery tracker & quizzes. Unit tests (Vitest + RTL) and Playwright smoke tests |
| `scripts/audit/` | Runnable FOSS, hygiene, schema and content audits (`run-all.mjs`) |
| `.github/workflows/deploy-pages.yml` | CI: audits → tests → builds → GitHub Pages deploy |
| `docs/` | Filled configuration decisions and the corpus style contract |

## Quick start

```bash
# Reference app (Node >= 20)
cd app && npm ci && npm test && npm run build
# → static bundle is emitted to ../website/public/app/ (relative base ./)

# Portal (builds with GitHub Pages-compatible base)
cd ../website && npm ci && npm run test:run && npm run build
# VITE_BASE=/intelligent-edge/ npm run build   # repo-named base for GitHub Pages
npx serve dist -s                              # local verification of the built portal

# Audits (hygiene, licences, content depth, schemas)
node scripts/audit/run-all.mjs
```

The portal ships four major interactive surfaces:

1. **Reader** — online editions of the main book, workbook, tutorials and student guide
   with full-text search, module filters, persisted rigor toggles
   (Applied / Analytical / Deep-Dive) and syntax-highlighted code.
2. **Live Demo** — the built EdgeSense Studio bundle embedded in a sandboxed frame with
   Reset / Sandbox State, View Source → Open Tutorial Step, full-screen toggle, and a
   "Running in client-side sandbox mode" banner.
3. **Edge City** — a React Three Fiber 3D simulation game tying sensor, gateway and
   anomaly concepts together, with an explicit WebGL fallback (no infinite spinner).
4. **Learning Library + Mastery Tracker** — drag-and-drop content uploader (MIME/size
   validation, IndexedDB persistence, JSON manifest export/import) and a quiz engine
   with scoring, explanations and localStorage progress export/re-import.

## Deployment (GitHub Pages)

The CI workflow builds everything with `VITE_BASE: /${{ github.event.repository.name }}/`,
copies `dist/index.html` to `dist/404.html` for SPA fallback, and publishes
`website/dist` via `actions/deploy-pages`. The embedded app lives under
`website/public/app/` with relative asset paths, so it works from any base.

## Author

> Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified
> Technical Trainer based in Singapore. He works at the intersection of agentic AI
> engineering and cybersecurity operations, designing secure, AI-augmented systems for
> high-stakes environments. Through training in Singapore and regulated industries, he
> helps engineers and technical leaders move from experimental AI pilots to resilient
> production systems.
