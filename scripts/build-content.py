#!/usr/bin/env python3
"""Copy the Markdown corpus into website/public/content and emit manifest.json.

Run from repository root: python3 scripts/build-content.py
Idempotent; rebuilds the reader's content tree from the single source of truth
under books/src, tutorials/ and training/src.
"""
import json
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "website", "public", "content")
MAP = {
    "books/src/main": "books/main",
    "books/src/workbook": "books/workbook",
    "tutorials": "tutorials",
    "training/src": "training",
}
TITLE_RE = re.compile(r"^#\s+(.+)$", re.M)


def title_of(md: str, fallback: str) -> str:
    m = TITLE_RE.search(md)
    return m.group(1).strip() if m else fallback


manifest = {"format": "edgesense-content-manifest", "version": 1, "docs": []}
for src, dest in MAP.items():
    src_dir = os.path.join(ROOT, src)
    dest_dir = os.path.join(PUBLIC, dest)
    os.makedirs(dest_dir, exist_ok=True)
    for name in sorted(os.listdir(src_dir)):
        if not name.endswith(".md"):
            continue
        text = open(os.path.join(src_dir, name), encoding="utf-8").read()
        shutil.copyfile(os.path.join(src_dir, name), os.path.join(dest_dir, name))
        words = len(re.sub(r"[#>*`|\-]", " ", text).split())
        category = dest.split("/")[-1]
        manifest["docs"].append({
            "id": f"{category}-{name[:-3]}",
            "title": title_of(text, name[:-3]),
            "category": category,
            "path": f"content/{dest}/{name}",
            "words": words,
        })

os.makedirs(PUBLIC, exist_ok=True)
with open(os.path.join(PUBLIC, "manifest.json"), "w", encoding="utf-8") as fh:
    json.dump(manifest, fh, indent=2)
print(f"manifest: {len(manifest['docs'])} docs, total words "
      f"{sum(d['words'] for d in manifest['docs'])}")
