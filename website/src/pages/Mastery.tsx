import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, CardTitle, Progress } from "../ui";
import { withBase } from "../lib/content";
import {
  exportMastery,
  importMastery,
  loadMastery,
  markLab,
  recordQuiz,
  resetMastery,
  type MasteryState,
} from "../lib/mastery";

interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  rationale: string;
  difficulty: string;
}
interface QuizModule {
  id: string;
  title: string;
  questions: QuizQuestion[];
}
interface QuizBank {
  format: string;
  version: number;
  title: string;
  modules: QuizModule[];
}

const ANSWERED_KEY = "edgesense-answered-v1";

function loadAnswered(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(ANSWERED_KEY) ?? "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

export function MasteryPage() {
  const [state, setState] = useState<MasteryState>(() => loadMastery());
  const [bank, setBank] = useState<QuizBank | null>(null);
  const [moduleId, setModuleId] = useState<string>("");
  const [answered, setAnswered] = useState<Record<string, number>>(loadAnswered);
  const [importError, setImportError] = useState("");

  useEffect(() => {
    fetch(withBase("content/assessments/quiz-bank.json"))
      .then((r) => r.json())
      .then((b: QuizBank) => {
        setBank(b);
        setModuleId((m) => m || b.modules[0]?.id || "");
      })
      .catch(() => setBank(null));
  }, []);

  const refresh = useCallback(() => setState(loadMastery()), []);

  const visitedCount = Object.keys(state.visited).length;
  const labCount = Object.keys(state.labs).length;
  const quizCorrect = Object.values(state.quiz).reduce((s, q) => s + q.correct, 0);
  const quizAttempts = Object.values(state.quiz).reduce((s, q) => s + q.attempts, 0);

  const module = bank?.modules.find((m) => m.id === moduleId);
  const questions = module?.questions ?? [];
  const score = questions.filter((q) => answered[q.id] === q.answerIndex).length;

  const exportJson = () => {
    const blob = new Blob([exportMastery()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mastery-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (file: File) => {
    try {
      const report = importMastery(await file.text());
      refresh();
      setImportError(`Imported ${report.imported} entries (${report.skipped} skipped)`);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Import failed");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Mastery Tracker &amp; Assessments</h1>
        <p className="mt-2 text-slate-300">
          Progress lives in your browser (localStorage), survives visits, and can be exported
          and re-imported as JSON. Quizzes give scoring and explanations for every answer.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardTitle>Documents visited</CardTitle>
          <p className="mt-1 text-3xl font-black text-accent-bright">{visitedCount}</p>
          <Progress className="mt-3" value={(visitedCount / 31) * 100} />
        </Card>
        <Card>
          <CardTitle>Labs completed</CardTitle>
          <p className="mt-1 text-3xl font-black text-accent-bright">{labCount}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {Array.from({ length: 10 }, (_, i) => (
              <button
                key={i}
                onClick={() => { markLab(`lab-${i}`); refresh(); }}
                className={`rounded-full border px-2.5 py-1 text-xs ${
                  state.labs[`lab-${i}`] ? "border-emerald-400 bg-emerald-400/15 text-emerald-300" : "border-white/15 text-slate-400"
                }`}
              >
                Lab {i}
              </button>
            ))}
          </div>
        </Card>
        <Card>
          <CardTitle>Quiz performance</CardTitle>
          <p className="mt-1 text-3xl font-black text-accent-bright">
            {quizAttempts ? Math.round((quizCorrect / quizAttempts) * 100) : 0}%
          </p>
          <p className="mt-1 text-xs text-slate-400">{quizCorrect} correct of {quizAttempts} answers</p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportJson}>Export progress (JSON)</Button>
        <label className="inline-flex cursor-pointer items-center rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm hover:bg-white/10">
          Import progress
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void importJson(f); }}
          />
        </label>
        <Button variant="destructive" onClick={() => { resetMastery(); setAnswered({}); localStorage.setItem(ANSWERED_KEY, "{}"); refresh(); }}>
          Reset everything
        </Button>
        <Button variant="ghost" onClick={() => window.print()}>Print worksheet</Button>
        {importError && <Badge className="self-center">{importError}</Badge>}
      </div>

      <Card className="no-print">
        <CardTitle>Assessment bank - {bank?.title ?? "loading…"}</CardTitle>
        {bank && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {bank.modules.map((m) => (
              <button
                key={m.id}
                onClick={() => setModuleId(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs ${
                  moduleId === m.id ? "bg-accent-bright font-semibold text-ink" : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {m.id}
              </button>
            ))}
          </div>
        )}
        {module && (
          <div className="mt-4">
            <p className="text-sm text-slate-300">{module.title} - score {score}/{questions.length}</p>
            <ol className="mt-4 space-y-6">
              {questions.map((q, qi) => {
                const chosen = answered[q.id];
                const hasAnswer = chosen !== undefined;
                return (
                  <li key={q.id} className="border-t border-white/10 pt-4">
                    <p className="font-medium text-slate-100">
                      {qi + 1}. {q.prompt}{" "}
                      <Badge className="ml-1 align-middle">{q.difficulty}</Badge>
                    </p>
                    <div className="mt-2 grid gap-1.5">
                      {q.options.map((opt, oi) => (
                        <button
                          key={oi}
                          disabled={hasAnswer}
                          onClick={() => {
                            setAnswered((prev) => ({ ...prev, [q.id]: oi }));
                            localStorage.setItem(ANSWERED_KEY, JSON.stringify({ ...answered, [q.id]: oi }));
                            recordQuiz(q.id, oi === q.answerIndex);
                            refresh();
                          }}
                          className={`rounded-lg border px-3 py-2 text-left text-sm ${
                            hasAnswer && oi === q.answerIndex
                              ? "border-emerald-400 bg-emerald-400/10 text-emerald-200"
                              : hasAnswer && oi === chosen
                                ? "border-rose-400 bg-rose-400/10 text-rose-200"
                                : "border-white/15 text-slate-200 hover:bg-white/10"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {hasAnswer && (
                      <p className={`mt-2 rounded-lg p-3 text-sm ${chosen === q.answerIndex ? "bg-emerald-950/40 text-emerald-200" : "bg-rose-950/40 text-rose-200"}`}>
                        <strong>Explanation: </strong>{q.rationale}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                const next = { ...answered };
                for (const q of questions) delete next[q.id];
                setAnswered(next);
                localStorage.setItem(ANSWERED_KEY, JSON.stringify(next));
              }}
            >
              Retake this module
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
