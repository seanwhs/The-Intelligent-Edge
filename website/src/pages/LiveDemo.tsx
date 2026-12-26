import { Expand, MessageSquareCode, RotateCcw, Satellite } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Button, Card } from "../ui";
import { withBase } from "../lib/content";

interface SandboxState {
  tick: number;
  running: boolean;
  storageMode: string;
  alerts: number;
  devices: { deviceId: string; label: string }[];
}

const STEP_LINKS: { id: string; label: string }[] = [
  { id: "tutorials-part-00-introduction", label: "Part 0 - Introduction and Architecture" },
  { id: "tutorials-part-01-scaffold-and-types", label: "Part 1 - Scaffold and Domain Types" },
  { id: "tutorials-part-02-sensor-simulator", label: "Part 2 - The Sensor Simulator" },
  { id: "tutorials-part-03-windows-and-features", label: "Part 3 - Windows and Features" },
  { id: "tutorials-part-04-detectors", label: "Part 4 - Detectors and the Ensemble" },
  { id: "tutorials-part-05-storage", label: "Part 5 - Storage Adapters" },
  { id: "tutorials-part-06-export-and-ui", label: "Part 6 - Export and the UI" },
  { id: "tutorials-part-07-tests-and-quality-gates", label: "Part 7 - Tests and Quality Gates" },
  { id: "tutorials-part-08-embed-and-deploy", label: "Part 8 - Embedding and Deployment" },
];

export function LiveDemoPage() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SandboxState | null>(null);

  const post = useCallback((msg: unknown) => {
    frameRef.current?.contentWindow?.postMessage(msg, "*");
  }, []);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; payload?: SandboxState } | null;
      if (data?.type === "edgesense:state" && data.payload) setState(data.payload);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const toggleFullscreen = () => {
    const el = shellRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-bold text-white">Embedded live application</h1>
        <p className="mt-2 text-slate-300">
          The built EdgeSense Studio bundle runs below in a sandboxed frame. It persists
          telemetry in IndexedDB (or memory) entirely in your browser.
        </p>
        <Badge className="mt-3 inline-flex items-center gap-1.5 border-emerald-400/40 text-emerald-300">
          <Satellite size={13} aria-hidden /> Running in client-side sandbox mode
        </Badge>
      </div>

      <div className="no-print flex flex-wrap gap-2">
        <Button onClick={() => post({ type: "edgesense:reset" })}>
          <RotateCcw size={15} aria-hidden /> Reset / Sandbox State
        </Button>
        <Button variant="outline" onClick={() => post({ type: "edgesense:get-state" })}>
          Get sandbox state
        </Button>
        <Button variant="outline" onClick={toggleFullscreen}>
          <Expand size={15} aria-hidden /> Full-screen
        </Button>
        {state && (
          <Badge className="self-center">
            tick {state.tick} · alerts {state.alerts} · storage {state.storageMode} ·{" "}
            {state.running ? "running" : "paused"}
          </Badge>
        )}
      </div>

      <div ref={shellRef} className="overflow-hidden rounded-xl border border-white/10 bg-black">
        <iframe
          ref={frameRef}
          title="EdgeSense Studio sandbox"
          src={withBase("app/index.html?embed=1")}
          sandbox="allow-scripts allow-same-origin allow-downloads"
          className="h-[720px] w-full"
        />
      </div>

      <Card className="no-print">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <MessageSquareCode className="text-accent-bright" size={18} aria-hidden /> View source / open the tutorial step
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Every part of this app is built step by step in the tutorial series. Source lives
          in <code className="rounded bg-white/10 px-1.5 py-0.5">app/src/</code> of the repository.
        </p>
        <div className="mt-3 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {STEP_LINKS.map((s) => (
            <Link
              key={s.id}
              to={`/reader/${s.id}`}
              className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:border-accent-bright/50 hover:text-accent-bright"
            >
              {s.label}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
