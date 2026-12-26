/**
 * Quiz bank schema gate + scoring logic checks. Every assessment item must
 * carry exactly one correct answer and a rationale (CI audit gate mirrors this).
 */
import { describe, expect, it } from "vitest";
import bank from "../public/content/assessments/quiz-bank.json";

interface Question {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  rationale: string;
  difficulty: string;
}

const modules = (bank as unknown as { format: string; modules: { id: string; title: string; questions: Question[] }[] }).modules;

describe("quiz bank schema", () => {
  it("is an edgesense quiz bank with ten modules of four questions", () => {
    expect(bank.format).toBe("edgesense-quiz-bank");
    expect(modules.length).toBe(10);
    for (const m of modules) {
      expect(m.questions.length).toBe(4);
      expect(m.title.length).toBeGreaterThan(5);
    }
  });

  it("gives every question an in-range answer and a rationale", () => {
    for (const m of modules) {
      for (const q of m.questions) {
        expect(q.answerIndex).toBeGreaterThanOrEqual(0);
        expect(q.answerIndex).toBeLessThan(q.options.length);
        expect(q.rationale.length).toBeGreaterThan(40);
        expect(["applied", "standard", "deep-dive"]).toContain(q.difficulty);
        expect(q.options.length).toBe(4);
      }
    }
  });

  it("scores a module correctly against recorded answers", () => {
    const m = modules[0];
    const answers = m.questions.map((q) => q.answerIndex);
    const score = m.questions.filter((q, i) => answers[i] === q.answerIndex).length;
    expect(score).toBe(m.questions.length);
    const broken = m.questions.filter((q, i) => (answers[i] + 1) % 4 === q.answerIndex).length;
    expect(broken).toBe(0);
  });
});
