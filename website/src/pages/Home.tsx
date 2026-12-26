import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { BookOpen, Gamepad2, GraduationCap, MonitorPlay } from "lucide-react";
import { Badge, Button, Card, CardTitle } from "../ui";
import { fetchManifest, type ContentManifest } from "../lib/content";

const CARDS = [
  { to: "/reader", icon: BookOpen, title: "Read the book", text: "Ten chapters, nine labs, nine tutorial parts and two guides - searchable, with rigor toggles." },
  { to: "/live-demo", icon: MonitorPlay, title: "Run EdgeSense Studio", text: "The reference app embedded in a sandbox: inject anomalies, watch detectors, export manifests." },
  { to: "/game", icon: Gamepad2, title: "Play Edge City", text: "A 3D simulation of sensors, gateways and anomalies built with React Three Fiber." },
  { to: "/mastery", icon: GraduationCap, title: "Track mastery", text: "Quizzes with explanations, lab check-offs and progress you can export and re-import." },
];

export function HomePage() {
  const [manifest, setManifest] = useState<ContentManifest | null>(null);
  useEffect(() => {
    fetchManifest().then(setManifest).catch(() => setManifest(null));
  }, []);
  const words = manifest?.docs.reduce((s, d) => s + d.words, 0) ?? 0;

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-panel to-ink p-8 sm:p-12">
        <Badge>The Intelligent Edge · Draft Edition</Badge>
        <h1 className="mt-4 text-3xl font-black leading-tight text-white sm:text-5xl">
          Building AI-Powered IoT Systems with Python, Raspberry Pi &amp; TypeScript
        </h1>
        <p className="mt-4 max-w-2xl text-slate-300">
          A complete learning ecosystem: a full-length book, a hands-on workbook, a tutorial
          series that builds the EdgeSense Studio reference app 1:1, trainer and student
          guides, an embedded live sandbox and a 3D simulation game.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild><Link to="/reader">Start reading</Link></Button>
          <Button variant="outline" asChild><Link to="/live-demo">Open the live demo</Link></Button>
          {words > 0 && <Badge className="self-center">{(words / 1000).toFixed(0)}k words of courseware</Badge>}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((c) => (
          <Link key={c.to} to={c.to} className="group">
            <Card className="h-full transition-colors group-hover:border-accent-bright/50">
              <c.icon className="text-accent-bright" size={22} aria-hidden />
              <CardTitle className="mt-3">{c.title}</CardTitle>
              <p className="mt-2 text-sm text-slate-300">{c.text}</p>
            </Card>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-white">Author</h2>
        <Card className="mt-4">
          <p className="text-slate-200">
            Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and
            ACTA-certified Technical Trainer based in Singapore. He works at the intersection
            of agentic AI engineering and cybersecurity operations, designing secure,
            AI-augmented systems for high-stakes environments.
          </p>
          <Link to="/about" className="mt-3 inline-block text-accent-bright hover:underline">More about this ecosystem →</Link>
        </Card>
      </section>
    </div>
  );
}
