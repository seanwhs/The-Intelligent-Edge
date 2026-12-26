#!/usr/bin/env node
/**
 * run-all.mjs - repository audit gate (CI & local).
 * Verifies: hygiene (no debris/secret patterns/placeholders), TypeScript-only
 * portal sources, licence coverage (THIRD_PARTY_NOTICES.md vs package.json
 * dependencies + node_modules licence allowlist), content depth minimums,
 * assessment-bank schema, attribution manifest completeness and required
 * artifacts. Exit code 1 on any failure.
 * Usage: node scripts/audit/run-all.mjs [--skip-build-artifacts]
 * License: MIT
 */
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..", "..");
let failures = 0;

function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures += 1;
}

function walk(dir, skip = new Set(["node_modules", ".git", "dist"])) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p, skip));
    else out.push(p);
  }
  return out;
}

const files = walk(ROOT);

/* 1. Hygiene: scraper debris, node_modules, placeholder tokens */
const debris = files.filter((f) => /hts-cache|hts-log\.txt|\.whtt|cdn-cgi|node_modules|\.env$|\.pem$|\.key$/.test(f));
check("no scraper debris / node_modules / secret files", debris.length === 0, debris.slice(0, 5).join(", "));

const srcFiles = files.filter((f) => /\.(ts|tsx|mjs|py|md|json|ya?ml|html|css|js)$/.test(f) && !f.includes("package-lock.json") && !f.includes("tests/e2e/") && !f.includes("docs/STYLE-CONTRACT.md") && !f.includes("scripts/audit/"));
const placeholderHits = [];
const BAN = /\bTODO\b|\bFIXME\b|\bTBD\b|【|】|待补充|to be completed|\bXXX\b/;
for (const f of srcFiles) {
  const text = fs.readFileSync(f, "utf-8");
  if (BAN.test(text)) placeholderHits.push(f);
}
check("zero placeholder tokens in sources", placeholderHits.length === 0, placeholderHits.slice(0, 5).join(", "));

/* 2. Portal is TS/TSX only */
const webSrc = walk(path.join(ROOT, "website", "src"));
const jsPortal = webSrc.filter((f) => /\.(js|jsx)$/.test(f));
check("website/src is TypeScript-only (no .js/.jsx portal code)", jsPortal.length === 0, jsPortal.join(", "));
check("portal entry uses typed React", webSrc.some((f) => f.endsWith("main.tsx")));

/* 3. Licence coverage */
const notices = fs.readFileSync(path.join(ROOT, "THIRD_PARTY_NOTICES.md"), "utf-8");
const allow = /(MIT|ISC|Apache-2\.0|BSD-\d-Clause|0BSD|CC-BY-\S*|OFL-1\.[01]|BlueOak-1\.0\.0|MPL-2\.0|Python-2\.0|Unlicense|CC0-1\.0|MIT OR|Apache-2\.0 OR|\(MIT|WTFPL)/;
let missing = [];
for (const proj of ["app", "website"]) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, proj, "package.json"), "utf-8"));
  const deps = Object.keys(pkg.dependencies ?? {}).concat(Object.keys(pkg.devDependencies ?? {}));
  for (const dep of deps) {
    if (!notices.includes(`### ${dep}`)) missing.push(`${proj}/${dep}`);
    const nmPkg = path.join(ROOT, proj, "node_modules", dep, "package.json");
    if (fs.existsSync(nmPkg)) {
      const meta = JSON.parse(fs.readFileSync(nmPkg, "utf-8"));
      const lic = typeof meta.license === "string" ? meta.license : (meta.license?.type ?? "");
      if (lic && !allow.test(lic)) missing.push(`${proj}/${dep} licence ${lic}`);
    }
  }
}
check("100% of direct dependencies covered + licence allowlist", missing.length === 0, missing.slice(0, 8).join(", "));

/* 4. Content depth */
function countWords(p) {
  const text = fs.readFileSync(p, "utf-8");
  return text.replace(/[#>*`|\-]/g, " ").split(/\s+/).filter(Boolean).length;
}
function dirWords(rel) {
  const d = path.join(ROOT, rel);
  return fs.readdirSync(d).filter((f) => f.endsWith(".md")).reduce((s, f) => s + countWords(path.join(d, f)), 0);
}
const mainWords = dirWords("books/src/main");
const workbookWords = dirWords("books/src/workbook");
const tutorialWords = dirWords("tutorials");
const trainerWords = countWords("training/src/trainer-guide.md");
const studentWords = countWords("training/src/student-guide.md");
check("main book >= 25,000 words", mainWords >= 25000, `${mainWords}`);
check("workbook >= 10,000 words", workbookWords >= 10000, `${workbookWords}`);
check("tutorials >= 12,000 words", tutorialWords >= 12000, `${tutorialWords}`);
check("trainer guide >= 6,500 words", trainerWords >= 6500, `${trainerWords}`);
check("student guide >= 5,000 words", studentWords >= 5000, `${studentWords}`);

/* 5. Assessment bank schema */
const bank = JSON.parse(fs.readFileSync(path.join(ROOT, "website/public/content/assessments/quiz-bank.json"), "utf-8"));
let bankBad = 0;
for (const m of bank.modules) {
  if (m.questions.length !== 4) bankBad += 1;
  for (const q of m.questions) {
    if (q.rationale?.length < 40 || q.answerIndex < 0 || q.answerIndex >= q.options.length) bankBad += 1;
  }
}
check("quiz bank: 10 modules x 4 items, all answered + rationales", bank.modules.length === 10 && bankBad === 0);

/* 6. Attributions manifest */
const attr = JSON.parse(fs.readFileSync(path.join(ROOT, "website/public/content/attributions.json"), "utf-8"));
const figures = fs.readdirSync(path.join(ROOT, "books/assets/figures")).filter((f) => f.endsWith(".png"));
check("attributions manifest covers every figure", attr.figures.length === figures.length, `${attr.figures.length}/${figures.length}`);

/* 7. Required repository artifacts */
const required = [
  "README.md", "LICENSE", "THIRD_PARTY_NOTICES.md", ".github/workflows/deploy-pages.yml",
  "docs/CONFIGURATION.md", "docs/STYLE-CONTRACT.md", "website/vite.config.ts",
  "app/vite.config.ts", "scripts/build-content.py", "scripts/build_docs.mjs",
  "website/public/content/manifest.json", "website/public/app/index.html",
  ...Array.from({ length: 9 }, (_, i) => `tutorials/part-0${i}-${["introduction", "scaffold-and-types", "sensor-simulator", "windows-and-features", "detectors", "storage", "export-and-ui", "tests-and-quality-gates", "embed-and-deploy"][i]}.md`),
];
const missingFiles = required.filter((r) => !fs.existsSync(path.join(ROOT, r)));
check("required artifacts present", missingFiles.length === 0, missingFiles.join(", "));

/* 8. Embedded app uses relative base */
const appHtml = fs.readFileSync(path.join(ROOT, "website/public/app/index.html"), "utf-8");
check("embedded app bundle uses relative asset paths", /src="\.\/assets\//.test(appHtml) || !/src="\/assets\//.test(appHtml));

console.log(failures === 0 ? "\nAUDIT PASSED - all checks green" : `\nAUDIT FAILED - ${failures} check(s) red`);
process.exit(failures === 0 ? 0 : 1);
