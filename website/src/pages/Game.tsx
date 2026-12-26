import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../ui";
import type { GameStats } from "../game/EdgeCity";

const EdgeCity = lazy(() => import("../game/EdgeCity"));

function webglSupported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function fmtMs(t: number): string {
  const s = Math.floor(t / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}:${String(r).padStart(2, "0")}` : `0:${String(r).padStart(2, "0")}`;
}

const STATE_HELP: Record<string, string> = {
  healthy: "Normal readings. Cyan packets flow to the gateway.",
  anomaly: "Detector flagged this stream. Red packets; alert counted at the gateway.",
  recovering: "You cleared the fault. Amber while the stream settles back to healthy.",
};

export function GamePage() {
  const [supported] = useState(webglSupported);
  const [failed, setFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState<GameStats>({
    alerts: 0,
    selected: null,
    events: [],
    anomalyCount: 0,
  });
  const shellRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);

  const markMounted = useCallback(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    setMounted(true);
    setFailed(false);
  }, []);

  const onStats = useCallback((s: GameStats) => setStats(s), []);

  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    let observer: MutationObserver | null = null;
    let intervalId: number | undefined;
    let timeoutId: number | undefined;

    const attach = () => {
      const shell = shellRef.current;
      if (!shell || cancelled) return false;
      const hasCanvas = () => Boolean(shell.querySelector("canvas"));
      if (hasCanvas()) {
        markMounted();
        return true;
      }
      observer = new MutationObserver(() => {
        if (hasCanvas()) {
          markMounted();
          observer?.disconnect();
        }
      });
      observer.observe(shell, { childList: true, subtree: true });
      intervalId = window.setInterval(() => {
        if (hasCanvas()) {
          markMounted();
          if (intervalId) window.clearInterval(intervalId);
          observer?.disconnect();
        }
      }, 250);
      timeoutId = window.setTimeout(() => {
        if (!mountedRef.current && !hasCanvas()) setFailed(true);
      }, 12_000);
      return true;
    };

    if (!attach()) {
      const raf = requestAnimationFrame(() => attach());
      return () => {
        cancelled = true;
        cancelAnimationFrame(raf);
      };
    }
    return () => {
      cancelled = true;
      observer?.disconnect();
      if (intervalId) window.clearInterval(intervalId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [supported, markMounted]);

  if (!supported) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-white">Edge City</h1>
        <Card>
          <h2 className="text-lg font-semibold text-white">3D is unavailable on this device</h2>
          <p className="mt-2 text-slate-300">
            Your browser could not create a WebGL context. The same lesson lives in Chapter 1 and
            the Live Demo sandbox.
          </p>
          <p className="mt-4">
            <Link to="/live-demo" className="text-accent-bright underline">
              Open the Live Demo
            </Link>
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-white">Edge City - the 3D simulation</h1>
      <p className="max-w-3xl text-slate-300">
        This is the book&apos;s sensor-to-insight loop in three dimensions: sensors measure,
        packets travel to an edge gateway, a detector decides, and an alert is raised. Click a
        block to inject a fault, watch the stream change colour, and see the gateway react — the
        same pipeline you build in the tutorials and run in the Live Demo.
      </p>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div
          ref={shellRef}
          className="relative h-[560px] overflow-hidden rounded-xl border border-white/10 bg-black"
        >
          <Suspense
            fallback={
              <div className="grid h-full place-items-center text-slate-400">Loading 3D scene…</div>
            }
          >
            <EdgeCity onReady={markMounted} onStats={onStats} />
          </Suspense>
          {failed && !mounted && (
            <div className="absolute inset-0 z-20 grid place-items-center bg-ink/90 px-6 text-center text-slate-300">
              <p>
                The 3D scene did not mount. Use the{" "}
                <Link className="text-accent-bright underline" to="/live-demo">
                  Live Demo
                </Link>{" "}
                instead.
              </p>
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-3 text-sm">
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              What you are practising
            </h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-slate-300">
              <li>Sensors stream readings to the gateway (cyan dots).</li>
              <li>Click a sensor to inject an anomaly (turns red; packets turn red).</li>
              <li>The gateway lights amber and the alert counter rises.</li>
              <li>Click again to recover (amber), then once more for healthy (green).</li>
            </ol>
          </Card>

          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Legend</h2>
            <ul className="mt-2 space-y-1.5 text-slate-300">
              <li className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-sm bg-[#62d2a2]" /> Healthy sensor
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-sm bg-[#ff7a6b]" /> Anomaly
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-sm bg-[#ffc857]" /> Recovering
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-sm bg-[#37dcf2]" /> Normal packet
              </li>
              <li className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-full bg-[#1b6b7a]" /> Gateway (amber when
                any anomaly is active)
              </li>
            </ul>
          </Card>

          <Card>
            <div className="flex items-baseline justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Live status
              </h2>
              <span className="font-mono text-accent-bright">{stats.alerts} alerts</span>
            </div>
            <p className="mt-1 text-slate-400">
              Active anomalies: <span className="text-white">{stats.anomalyCount}</span>
            </p>
            {stats.selected ? (
              <div className="mt-2 rounded-lg bg-white/5 px-3 py-2">
                <p className="font-semibold text-white">{stats.selected.label}</p>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  {stats.selected.kind} · {stats.selected.state}
                </p>
                <p className="mt-1 text-slate-300">{STATE_HELP[stats.selected.state]}</p>
              </div>
            ) : (
              <p className="mt-2 text-slate-400">Click a sensor block to inspect it.</p>
            )}
          </Card>

          <Card className="min-h-0 flex-1">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Event log
            </h2>
            {stats.events.length === 0 ? (
              <p className="mt-2 text-slate-400">
                No events yet — inject an anomaly on any green block.
              </p>
            ) : (
              <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                {stats.events.map((e, i) => (
                  <li key={`${e.t}-${i}`} className="border-l-2 border-accent-bright/40 pl-2 text-slate-300">
                    <span className="font-mono text-[10px] text-slate-500">{fmtMs(e.t)}</span>
                    <br />
                    {e.message}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <p className="text-xs text-slate-500">
            Same loop as{" "}
            <Link to="/reader/main-ch-01" className="text-accent-bright hover:underline">
              Chapter 1
            </Link>{" "}
            and the{" "}
            <Link to="/live-demo" className="text-accent-bright hover:underline">
              Live Demo
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
