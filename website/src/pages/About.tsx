import { Badge, Card, CardTitle } from "../ui";
import { withBase } from "../lib/content";

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold text-white">About this ecosystem</h1>
      <Card>
        <CardTitle>About the author</CardTitle>
        <p className="mt-3 text-slate-200">
          Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and
          ACTA-certified Technical Trainer based in Singapore. He works at the intersection
          of agentic AI engineering and cybersecurity operations, designing secure,
          AI-augmented systems for high-stakes environments. Through training in Singapore
          and regulated industries, he helps engineers and technical leaders move from
          experimental AI pilots to resilient production systems.
        </p>
      </Card>
      <Card>
        <CardTitle>The material</CardTitle>
        <p className="mt-3 text-slate-300">
          The curriculum is grounded in the topics of eight published IoT and AI books,
          listed in the main book's Further Reading appendix; all prose, labs, code and
          figures here are original. Figures are drawn programmatically and labelled
          illustrative where they use sample data.
        </p>
        <p className="mt-3 text-sm text-slate-400">
          Licences: code under MIT; books, guides, figures and the assessment bank under
          CC BY-SA 4.0. Attributions:{" "}
          <a className="text-accent-bright hover:underline" href={withBase("content/attributions.json")}>
            content/attributions.json
          </a>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge>React 19</Badge>
          <Badge>TypeScript 5</Badge>
          <Badge>React Three Fiber</Badge>
          <Badge>Vite</Badge>
          <Badge>Vitest</Badge>
          <Badge>Playwright</Badge>
          <Badge>Tailwind CSS</Badge>
        </div>
      </Card>
    </div>
  );
}
