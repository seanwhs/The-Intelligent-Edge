/**
 * Mastery Tracker unit tests: persistence, lab marking, quiz scoring state,
 * export/import round-trip and reset - all against an injected storage shim.
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  exportMastery,
  importMastery,
  loadMastery,
  markLab,
  markVisit,
  recordQuiz,
  resetMastery,
} from "../src/lib/mastery";

function shim(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    clear: () => void map.clear(),
    key: () => null,
    get length() { return map.size; },
  };
}

describe("mastery store", () => {
  let storage: Storage;
  beforeEach(() => { storage = shim(); });

  it("records visits cumulatively", () => {
    markVisit("main-ch-01", storage);
    markVisit("main-ch-01", storage);
    markVisit("tutorials-part-00-introduction", storage);
    const s = loadMastery(storage);
    expect(s.visited["main-ch-01"]).toBe(2);
    expect(s.visited["tutorials-part-00-introduction"]).toBe(1);
    expect(s.updatedAt).toBeGreaterThan(0);
  });

  it("records labs and quiz stats", () => {
    markLab("lab-3", storage);
    recordQuiz("ch-06-q1", true, storage);
    recordQuiz("ch-06-q1", false, storage);
    const s = loadMastery(storage);
    expect(s.labs["lab-3"]).toBeGreaterThan(0);
    expect(s.quiz["ch-06-q1"]).toEqual({ correct: 1, attempts: 2 });
  });

  it("round-trips through export/import", () => {
    markVisit("main-ch-02", storage);
    markLab("lab-0", storage);
    recordQuiz("ch-01-q1", true, storage);
    const json = exportMastery(storage);
    resetMastery(storage);
    expect(loadMastery(storage).visited).toEqual({});
    const report = importMastery(json, storage);
    expect(report.imported).toBe(3);
    const s = loadMastery(storage);
    expect(s.visited["main-ch-02"]).toBe(1);
    expect(s.quiz["ch-01-q1"]).toEqual({ correct: 1, attempts: 1 });
  });

  it("rejects foreign manifests", () => {
    expect(() => importMastery(JSON.stringify({ format: "other" }), storage)).toThrow();
  });

  it("survives corrupted storage", () => {
    storage.setItem("edgesense-mastery-v1", "{not json");
    expect(loadMastery(storage).visited).toEqual({});
  });
});
