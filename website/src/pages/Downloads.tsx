import { Download, FileText } from "lucide-react";
import { Card, CardTitle } from "../ui";
import { withBase } from "../lib/content";

const FILES = [
  { file: "downloads/main-book.pdf", label: "Main Book (PDF)", note: "10 chapters - full-length" },
  { file: "downloads/main-book.docx", label: "Main Book (DOCX)", note: "editable source edition" },
  { file: "downloads/companion-workbook.pdf", label: "Companion Workbook (PDF)", note: "9 labs + capstone + answer key" },
  { file: "downloads/companion-workbook.docx", label: "Companion Workbook (DOCX)", note: "editable source edition" },
  { file: "downloads/slide-deck.pdf", label: "Slide Deck (PDF)", note: "trainer deck with speaker notes" },
  { file: "downloads/slide-deck.pptx", label: "Slide Deck (PPTX)", note: "editable PowerPoint" },
  { file: "downloads/trainer-guide.pdf", label: "Trainer Guide (PDF)", note: "timetable, demos, troubleshooting" },
  { file: "downloads/trainer-guide.docx", label: "Trainer Guide (DOCX)", note: "editable" },
  { file: "downloads/student-guide.pdf", label: "Student Guide (PDF)", note: "schedules, summaries, action plan" },
  { file: "downloads/student-guide.docx", label: "Student Guide (DOCX)", note: "editable" },
];

export function DownloadsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Downloads</h1>
        <p className="mt-2 text-slate-300">
          Every book, deck and guide in one place. Documents are Draft Edition; licences are
          MIT for code and CC BY-SA 4.0 for books, guides and figures.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {FILES.map((f) => (
          <a key={f.file} href={withBase(f.file)} download className="block">
            <Card className="flex items-center gap-4 transition-colors hover:border-accent-bright/50">
              <FileText className="shrink-0 text-accent-bright" aria-hidden />
              <div className="min-w-0">
                <CardTitle>{f.label}</CardTitle>
                <p className="text-sm text-slate-400">{f.note}</p>
              </div>
              <Download className="ml-auto shrink-0 text-slate-400" size={18} aria-hidden />
            </Card>
          </a>
        ))}
      </div>
      <Card>
        <CardTitle>Raw courseware sources</CardTitle>
        <p className="mt-2 text-sm text-slate-300">
          The Markdown corpus behind every document is available under{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5">content/</code> - the reader
          fetches it live. Media attributions live in{" "}
          <a className="text-accent-bright hover:underline" href={withBase("content/attributions.json")}>
            content/attributions.json
          </a>.
        </p>
      </Card>
    </div>
  );
}
