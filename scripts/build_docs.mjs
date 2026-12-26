#!/usr/bin/env node
/**
 * build_docs.mjs - generates the four course documents (main book, companion
 * workbook, trainer guide, student guide) from the Markdown corpus using the
 * docx-js library. Cover recipe R1 (DM-1 palette), 3-section page numbering,
 * "Draft Edition" running headers/footers, body >= 12pt.
 * Usage: NODE_PATH=<global node_modules> node scripts/build_docs.mjs
 * License: MIT
 */
import fs from "node:fs";
import path from "node:path";
import url from "node:url";
import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, ImageRun,
  LevelFormat, PageBreak, PageNumber, Packer, Paragraph, SectionType, ShadingType,
  Table, TableCell, TableLayoutType, TableRow, TableOfContents, TextRun, WidthType,
} from "docx";

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "books");
const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { ...noBorders, insideHorizontal: NB, insideVertical: NB };

// DM-1 palette (design-system): deep cyan tech
const P = {
  bg: "162235", titleColor: "FFFFFF", subtitleColor: "B0B8C0", metaColor: "90989F",
  footerColor: "687078", accent: "37DCF2",
  primary: "0B1C2C", body: "000000",
  table: { headerBg: "1B6B7A", headerText: "FFFFFF", innerLine: "C8DDE2", surface: "EDF3F5" },
};

const DOCS = [
  {
    name: "main-book", title: "The Intelligent Edge",
    subtitle: "Building AI-Powered IoT Systems with Python, Raspberry Pi & TypeScript",
    englishLabel: "AI-POWERED IOT EDUCATION",
    header: "The Intelligent Edge - Draft Edition",
    sources: [...Array.from({ length: 10 }, (_, i) => `books/src/main/ch-${String(i + 1).padStart(2, "0")}.md`), "books/src/main/references.md", "books/src/main/glossary.md"],
  },
  {
    name: "companion-workbook", title: "The Intelligent Edge - Companion Workbook",
    subtitle: "Labs, debugging challenges, rubrics and a complete answer key",
    englishLabel: "HANDS-ON LABS",
    header: "Companion Workbook - Draft Edition",
    sources: ["lab-00-environment", "lab-01-first-signals", "lab-02-mqtt-bridge", "lab-03-pipeline-windows", "lab-04-detectors-ensemble", "lab-05-tinyml-plan", "lab-06-edgesense-embed", "lab-07-threat-model", "lab-08-production-runbook", "capstone", "debugging-challenges", "rubrics", "answer-key"].map((n) => `books/src/workbook/${n}.md`),
  },
  {
    name: "trainer-guide", title: "The Intelligent Edge - Trainer Guide",
    subtitle: "Facilitation, demo scripts, troubleshooting matrix and rubrics for the two-day workshop and six-week cohort",
    englishLabel: "FOR FACILITATORS",
    header: "Trainer Guide - Draft Edition",
    sources: ["training/src/trainer-guide.md"],
  },
  {
    name: "student-guide", title: "The Intelligent Edge - Student Guide",
    subtitle: "Preparation, schedules, module summaries and your 30/60/90-day action plan",
    englishLabel: "FOR LEARNERS",
    header: "Student Guide - Draft Edition",
    sources: ["training/src/student-guide.md"],
  },
];

function pngSize(buf) {
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function inlineRuns(text, base = {}) {
  const runs = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
  let last = 0; let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) runs.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const tok = m[0];
    if (tok.startsWith("**")) runs.push(new TextRun({ text: tok.slice(2, -2), bold: true, ...base }));
    else if (tok.startsWith("`")) runs.push(new TextRun({ text: tok.slice(1, -1), font: { ascii: "Consolas", eastAsia: "Consolas" }, size: (base.size ?? 24) - 2, shading: { type: ShadingType.CLEAR, fill: "F1F5F9" }, ...base }));
    else runs.push(new TextRun({ text: tok.slice(1, -1), italics: true, ...base }));
    last = m.index + tok.length;
  }
  if (last < text.length) runs.push(new TextRun({ text: text.slice(last), ...base }));
  return runs;
}

let numberingRefs = 0;
function newNumbering(docRefs) {
  const ref = `list-${numberingRefs++}`;
  docRefs.push({
    reference: ref,
    levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 620, hanging: 360 } } } }],
  });
  return ref;
}

function mdToDocx(md, opts) {
  const out = [];
  const lines = md.split("\n");
  let i = 0; let firstH1 = true;
  const numericRefs = [];
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const buf = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i += 1; }
      i += 1;
      for (const codeLine of buf) {
        out.push(new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: P.table.surface },
          spacing: { line: 240, after: 0 },
          indent: { left: 200, right: 200 },
          children: [new TextRun({ text: codeLine || " ", font: { ascii: "Consolas", eastAsia: "Consolas" }, size: 18, color: "1A2B3C" })],
        }));
      }
      out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      continue;
    }
    if (line.startsWith("| ")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
        if (!cells.every((c) => /^-{2,}$/.test(c))) rows.push(cells);
        i += 1;
      }
      if (rows.length) {
        const nCols = rows[0].length;
        out.push(new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          layout: TableLayoutType.FIXED,
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: P.table.headerBg },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: P.table.headerBg },
            left: NB, right: NB,
            insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: P.table.innerLine },
            insideVertical: NB,
          },
          rows: rows.map((cells, ri) => new TableRow({
            tableHeader: ri === 0,
            cantSplit: true,
            children: cells.map((c) => new TableCell({
              width: { size: Math.floor(100 / nCols), type: WidthType.PERCENTAGE },
              shading: ri === 0 ? { type: ShadingType.CLEAR, fill: P.table.headerBg } : undefined,
              margins: { top: 60, bottom: 60, left: 120, right: 120 },
              children: [new Paragraph({
                spacing: { line: 276 },
                children: inlineRuns(c, { size: 21, color: ri === 0 ? P.table.headerText : P.body, bold: ri === 0 }),
              })],
            })),
          })),
        }));
        out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      }
      continue;
    }
    const fig = line.match(/!\[(.*)\]\((.*)\)/);
    if (fig) {
      const imgPath = path.join(ROOT, "books", "assets", fig[2]);
      if (fs.existsSync(imgPath)) {
        const buf = fs.readFileSync(imgPath);
        const { w, h } = pngSize(buf);
        const dispW = 560;
        out.push(new Paragraph({
          alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160 },
          children: [new ImageRun({ data: buf, type: "png", transformation: { width: dispW, height: Math.round(dispW * (h / w)) } })],
        }));
        out.push(new Paragraph({
          alignment: AlignmentType.CENTER, spacing: { after: 160 },
          children: [new TextRun({ text: fig[1], italics: true, size: 20, color: "555F6B" })],
        }));
      }
      i += 1;
      continue;
    }
    const box = line.match(/^>\s*\[!(KEYCONCEPT|PITFALL|MISCONCEPTION|APPLIED|ANALYTICAL|DEEPDIVE|CHECKPOINT)\]\s*(.*)$/);
    if (box) {
      const bodyLines = [];
      i += 1;
      while (i < lines.length && lines[i].startsWith(">")) { bodyLines.push(lines[i].replace(/^>\s?/, "")); i += 1; }
      const label = { KEYCONCEPT: "KEY CONCEPT", PITFALL: "PITFALL TRAP", MISCONCEPTION: "MISCONCEPTION", APPLIED: "APPLIED", ANALYTICAL: "ANALYTICAL", DEEPDIVE: "DEEP-DIVE", CHECKPOINT: "CHECKPOINT" }[box[1]];
      out.push(new Paragraph({
        spacing: { before: 160, after: 40 }, indent: { left: 200 },
        border: { left: { style: BorderStyle.SINGLE, size: 12, color: P.accent, space: 8 } },
        children: [
          new TextRun({ text: `${label}: `, bold: true, size: 21, color: "12626F" }),
          ...inlineRuns(box[2].trim(), { size: 21, bold: true }),
        ],
      }));
      for (const bl of bodyLines.filter((b) => b.trim())) {
        out.push(new Paragraph({
          spacing: { after: 40 }, indent: { left: 200 },
          border: { left: { style: BorderStyle.SINGLE, size: 12, color: P.accent, space: 8 } },
          children: inlineRuns(bl, { size: 21, color: "26313B" }),
        }));
      }
      out.push(new Paragraph({ spacing: { after: 100 }, children: [] }));
      continue;
    }
    if (line.startsWith("### ")) {
      out.push(new Paragraph({ heading: HeadingLevel.HEADING_3, keepNext: true, spacing: { before: 220, after: 100, line: 312 }, children: inlineRuns(line.slice(4), { size: 24, bold: true, color: P.primary }) }));
      i += 1; continue;
    }
    if (line.startsWith("## ")) {
      out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 280, after: 120, line: 312 }, children: inlineRuns(line.slice(3), { size: 28, bold: true, color: P.primary }) }));
      i += 1; continue;
    }
    if (line.startsWith("# ")) {
      out.push(new Paragraph({
        heading: HeadingLevel.HEADING_1, keepNext: true, pageBreakBefore: !firstH1,
        spacing: { before: 240, after: 200, line: 400 },
        children: inlineRuns(line.slice(2), { size: 32, bold: true, color: P.primary }),
      }));
      firstH1 = false;
      i += 1; continue;
    }
    if (/^- /.test(line)) {
      out.push(new Paragraph({ bullet: { level: 0 }, spacing: { line: 312, after: 60 }, children: inlineRuns(line.slice(2)) }));
      i += 1; continue;
    }
    if (/^\d+\. /.test(line)) {
      if (!numericRefs.includes(`cur`)) {
        const ref = newNumbering(numericRefs);
        numericRefs.push("cur");
        numericRefs.cur = ref;
      }
      out.push(new Paragraph({ numbering: { reference: numericRefs.cur, level: 0 }, spacing: { line: 312, after: 60 }, children: inlineRuns(line.replace(/^\d+\. /, "")) }));
      i += 1; continue;
    }
    if (line.trim() === "") { i += 1; continue; }
    out.push(new Paragraph({ alignment: AlignmentType.LEFT, spacing: { line: 312, after: 140 }, children: inlineRuns(line) }));
    i += 1;
  }
  return { children: out, refs: numericRefs.cur ? [numericRefs.cur] : [] };
}

function calcTitleLayout(title, maxWidthTwips, preferredPt = 40, minPt = 24) {
  const charsPerLine = (pt) => Math.floor(maxWidthTwips / (pt * 11));
  let pt = preferredPt;
  let lines = [title];
  while (pt >= minPt) {
    const cpl = charsPerLine(pt);
    if (title.length <= cpl) { lines = [title]; break; }
    const words = title.split(" ");
    lines = []; let cur = "";
    for (const w of words) {
      if ((cur + " " + w).trim().length > cpl) { if (cur) lines.push(cur); cur = w; }
      else cur = (cur + " " + w).trim();
    }
    if (cur) lines.push(cur);
    if (lines.length <= 3) break;
    pt -= 2;
  }
  return { titlePt: pt, titleLines: lines };
}

function buildCover(config) {
  const padL = 1200, padR = 800;
  const { titlePt, titleLines } = calcTitleLayout(config.title, 11906 - padL - padR - 300, 40, 24);
  const titleSize = titlePt * 2;
  const children = [];
  children.push(new Paragraph({ spacing: { before: 3200 } }));
  children.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { after: 500 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: P.accent, space: 8 } },
    children: [new TextRun({ text: config.englishLabel.split("").join("  "), size: 18, color: P.accent, characterSpacing: 40 })],
  }));
  for (const [idx, tl] of titleLines.entries()) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR },
      spacing: { after: idx < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({ text: tl, size: titleSize, bold: true, color: P.titleColor, font: { ascii: "Arial", eastAsia: "SimHei" } })],
    }));
  }
  children.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { after: 700, line: 300 },
    children: [new TextRun({ text: config.subtitle, size: 24, color: P.subtitleColor })],
  }));
  for (const ml of (config.metaLines ?? ["Author: Sean Wong", "Draft Edition · December 2026", "Singapore · MIT code · CC BY-SA 4.0 docs"])) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: { style: BorderStyle.SINGLE, size: 8, color: P.accent, space: 12 } },
      children: [new TextRun({ text: ml, size: 22, color: P.metaColor })],
    }));
  }
  children.push(new Paragraph({ spacing: { before: 2600 } }));
  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: P.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: "The Intelligent Edge Learning Ecosystem", size: 16, color: P.footerColor }),
      new TextRun({ text: "                                                  " }),
      new TextRun({ text: "Draft Edition - December 2026", size: 16, color: P.footerColor }),
    ],
  }));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({ shading: { type: ShadingType.CLEAR, fill: P.bg }, borders: noBorders, verticalAlign: "top", children })],
    })],
  })];
}

function footerWith(meta) {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { before: 60 },
      border: { top: { style: BorderStyle.SINGLE, size: 2, color: P.table.innerLine, space: 4 } },
      children: [
        new TextRun({ text: `${meta.header}  ·  page `, size: 16, color: "7A8694" }),
        new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "7A8694" }),
      ],
    })],
  });
}

function headerRunning(meta) {
  return new Header({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: meta.header, size: 16, color: "9AA6B2" })],
    })],
  });
}

function buildDoc(meta) {
  const numberingRefs = [];
  const body = [];
  for (const src of meta.sources) {
    const md = fs.readFileSync(path.join(ROOT, src), "utf-8");
    const { children } = mdToDocx(md, {});
    body.push(...children);
  }
  void numberingRefs;
  const pgSize = { width: 11906, height: 16838 };
  const margin = { top: 1440, bottom: 1440, left: 1701, right: 1417 };
  const doc = new Document({
    creator: "Sean Wong",
    title: meta.title,
    description: meta.subtitle,
    styles: {
      default: {
        document: { run: { font: { ascii: "Times New Roman", eastAsia: "SimSun" }, size: 24, color: P.body }, paragraph: { spacing: { line: 312 } } },
        heading1: { run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 32, bold: true, color: P.primary }, paragraph: { spacing: { before: 360, after: 160, line: 312 }, outlineLevel: 0 } },
        heading2: { run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 28, bold: true, color: P.primary }, paragraph: { spacing: { before: 240, after: 120, line: 312 }, outlineLevel: 1 } },
        heading3: { run: { font: { ascii: "Times New Roman", eastAsia: "SimHei" }, size: 24, bold: true, color: P.primary }, paragraph: { spacing: { before: 200, after: 100, line: 312 }, outlineLevel: 2 } },
      },
    },
    sections: [
      {
        properties: { page: { size: pgSize, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
        children: buildCover(meta),
      },
      {
        properties: { type: SectionType.NEXT_PAGE, page: { size: pgSize, margin, pageNumbers: { start: 1 } } },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${meta.header}  ·  Draft Edition`, size: 16, color: "7A8694" })] })] }) },
        children: [
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 480, after: 360 }, children: [new TextRun({ text: "Table of Contents", bold: true, size: 32, color: P.primary, font: { ascii: "Times New Roman" } })] }),
          new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
          new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: "Note: this Table of Contents is generated via field codes. Right-click it and choose \"Update Field\" to refresh page numbers.", italics: true, size: 18, color: "888888" })] }),
        ],
      },
      {
        properties: { type: SectionType.NEXT_PAGE, page: { size: pgSize, margin, pageNumbers: { start: 1, formatType: "decimal" } } },
        headers: { default: headerRunning(meta) },
        footers: { default: footerWith(meta) },
        children: body,
      },
    ],
  });
  return Packer.toBuffer(doc);
}

for (const meta of DOCS) {
  const buf = await buildDoc(meta);
  const outDir = path.join(OUT, path.dirname(meta.sources[0]).split("/")[0]);
  const target = path.join(OUT, `${meta.name}.docx`);
  fs.writeFileSync(target, buf);
  console.log(`built ${target} (${Math.round(buf.length / 1024)} KB)`);
}
console.log("done");
