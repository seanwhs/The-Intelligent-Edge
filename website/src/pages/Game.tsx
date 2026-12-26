import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../ui";

const EdgeCity = lazy(() => import("../game/EdgeCity"));

/** WebGL capability probe - resolves false when context creation fails. */
function webglSupported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function GamePage() {
  const [supported] = useState(webglSupported);
  const [failed, setFailed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  // Detect successful Canvas mount; only show the failure overlay if it never appears.
  useEffect(() => {
    if (!supported) return;
    const shell = shellRef.current;
    if (!shell) return;

    const check = () => {
      if (shell.querySelector("canvas")) {
        setMounted(true);
        return true;
      }
      return false;
    };

    if (check()) return;

    const observer = new MutationObserver(() => {
      if (check()) observer.disconnect();
    });
    observer.observe(shell, { childList: true, subtree: true });

    const t = setTimeout(() => {
      if (!check()) setFailed(true);
    }, 10_000);

    return () => {
      observer.disconnect();
      clearTimeout(t);
    };
  }, [supported]);

  if (!supported) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-white">Edge City</h1>
        <Card>
          <h2 className="text-lg font-semibold text-white">3D is unavailable on this device</h2>
          <p className="mt-2 text-slate-300">
            Your browser could not create a WebGL context, so Edge City shows its fallback.
            Nothing is broken: the same lesson is available as the sensor-to-insight diagram
            in Chapter 1 and the live demo&apos;s deterministic simulator.
          </p>
          <ul className="mt-3 list-disc pl-6 text-sm text-slate-300">
            <li>8 sensor nodes stream packets to the gateway in the full scene.</li>
            <li>Clicking a node injects an anomaly; the gateway turns amber; alerts rise.</li>
            <li>Everything you can do here, you can do in the Live Demo sandbox.</li>
          </ul>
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
        A neighbourhood of sensor nodes streams packets to a gateway. Click a node to inject
        an anomaly: its stream turns red, packets change, and the gateway alert counter
        rises - exactly the pipeline the book teaches, in three dimensions.
      </p>
      <div
        ref={shellRef}
        className="relative h-[560px] overflow-hidden rounded-xl border border-white/10 bg-black"
      >
        <Suspense
          fallback={
            <div className="grid h-full place-items-center text-slate-400">Loading 3D scene…</div>
          }
        >
          <EdgeCity />
        </Suspense>
        {failed && !mounted && (
          <div className="absolute inset-0 grid place-items-center bg-ink/90 px-6 text-center text-slate-300">
            <p>
              The 3D scene did not mount. Use the{" "}
              <Link className="text-accent-bright underline" to="/live-demo">
                Live Demo
              </Link>{" "}
              instead - the full-surface fallback keeps you learning (never an infinite spinner).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
