/**
 * Mastery Tracker - localStorage-backed progress store.
 * Tracks visited docs, completed labs and quiz performance; supports JSON
 * export/import (validated merge), reset and timestamps. Storage is injected
 * so tests can use a fresh Map-based shim.
 */
export interface QuizStat {
  correct: number;
  attempts: number;
}

export interface MasteryState {
  visited: Record<string, number>;
  labs: Record<string, number>;
  quiz: Record<string, QuizStat>;
  updatedAt: number;
}

const KEY = "edgesense-mastery-v1";

function empty(): MasteryState {
  return { visited: {}, labs: {}, quiz: {}, updatedAt: 0 };
}

export function loadMastery(storage: Storage = globalThis.localStorage): MasteryState {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<MasteryState>;
    return {
      visited: parsed.visited ?? {},
      labs: parsed.labs ?? {},
      quiz: parsed.quiz ?? {},
      updatedAt: parsed.updatedAt ?? 0,
    };
  } catch {
    return empty();
  }
}

export function saveMastery(state: MasteryState, storage: Storage = globalThis.localStorage): void {
  state.updatedAt = Date.now();
  storage.setItem(KEY, JSON.stringify(state));
}

export function markVisit(docId: string, storage: Storage = globalThis.localStorage): MasteryState {
  const s = loadMastery(storage);
  s.visited[docId] = (s.visited[docId] ?? 0) + 1;
  saveMastery(s, storage);
  return s;
}

export function markLab(labId: string, storage: Storage = globalThis.localStorage): MasteryState {
  const s = loadMastery(storage);
  s.labs[labId] = Date.now();
  saveMastery(s, storage);
  return s;
}

export function recordQuiz(
  questionId: string,
  correct: boolean,
  storage: Storage = globalThis.localStorage,
): MasteryState {
  const s = loadMastery(storage);
  const stat = s.quiz[questionId] ?? { correct: 0, attempts: 0 };
  stat.attempts += 1;
  if (correct) stat.correct += 1;
  s.quiz[questionId] = stat;
  saveMastery(s, storage);
  return s;
}

export function resetMastery(storage: Storage = globalThis.localStorage): MasteryState {
  const s = empty();
  saveMastery(s, storage);
  return s;
}

export function exportMastery(storage: Storage = globalThis.localStorage): string {
  return JSON.stringify({ format: "edgesense-mastery", version: 1, ...loadMastery(storage) }, null, 2);
}

export interface ImportReport {
  imported: number;
  skipped: number;
}

/** Import an exported mastery JSON: merge counts, ignore unknown shapes. */
export function importMastery(
  json: string,
  storage: Storage = globalThis.localStorage,
): ImportReport {
  const parsed = JSON.parse(json) as Partial<MasteryState> & { format?: string };
  if (parsed.format !== "edgesense-mastery") {
    throw new Error("not an edgesense-mastery export");
  }
  const s = loadMastery(storage);
  let imported = 0;
  let skipped = 0;
  for (const [id, n] of Object.entries(parsed.visited ?? {})) {
    if (typeof n === "number") {
      s.visited[id] = (s.visited[id] ?? 0) + n;
      imported += 1;
    } else skipped += 1;
  }
  for (const [id, ts] of Object.entries(parsed.labs ?? {})) {
    if (typeof ts === "number") {
      s.labs[id] = ts;
      imported += 1;
    } else skipped += 1;
  }
  for (const [id, stat] of Object.entries(parsed.quiz ?? {})) {
    if (stat && typeof stat.correct === "number" && typeof stat.attempts === "number") {
      const cur = s.quiz[id] ?? { correct: 0, attempts: 0 };
      s.quiz[id] = {
        correct: cur.correct + stat.correct,
        attempts: cur.attempts + stat.attempts,
      };
      imported += 1;
    } else skipped += 1;
  }
  saveMastery(s, storage);
  return { imported, skipped };
}
