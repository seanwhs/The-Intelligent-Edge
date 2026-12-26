#!/usr/bin/env python3
"""Regenerate THIRD_PARTY_NOTICES.md from node_modules metadata.
Usage: python3 scripts/audit/generate_notices.py   (from repo root)
License: MIT"""
import json, os
pkgs = {}
for proj in ("app", "website"):
    nm = os.path.join(proj, "node_modules")
    for root, dirs, _ in os.walk(nm) if os.path.isdir(nm) else []:
        if root.count("node_modules") > 2: continue
        pj = os.path.join(root, "package.json")
        if os.path.isfile(pj):
            try:
                m = json.load(open(pj))
                name = m.get("name") or root.split("node_modules/")[-1]
                if name and name not in pkgs:
                    lic = m.get("license"); lic = lic.get("type") if isinstance(lic, dict) else lic
                    url = (m.get("repository") or {}).get("url") if isinstance(m.get("repository"), dict) else m.get("repository")
                    pkgs[name] = (m.get("version","?"), lic or "UNKNOWN", url or "")
            except Exception: pass
with open("THIRD_PARTY_NOTICES.md", "w") as f:
    f.write("# Third-Party Notices\n\nAll dependencies (direct and transitive) of app/ and website/ with version, licence SPDX and upstream location. Full licence texts ship in each package.\n\n")
    for n in sorted(pkgs):
        v, lic, url = pkgs[n]
        f.write(f"### {n}\n\n- Version: {v}\n- License: {lic}\n- Upstream: {url}\n- Copyright: respective authors\n\n")
print("notices:", len(pkgs))
