import { Suspense, lazy, useEffect, useState } from "react";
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
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(t);
  }, []);

  if (!supported) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-white">Edge City</h1>
        <Card>
          <h2 className="text-lg font-semibold text-white">3D is unavailable on this device</h2>
          <p className="mt-2 text-slate-300">
            Your browser could not create a WebGL context, so Edge City shows its fallback.
            Nothing is broken: the same lesson is available as the sensor-to-insight diagram
            in Chapter 1 and the live demo's deterministic simulator.
          </p>
          <ul className="mt-3 list-disc pl-6 text-sm text-slate-300">
            <li>8 sensor nodes stream packets to the gateway in the full scene.</li>
            <li>Clicking a node injects an anomaly; the gateway turns amber; alerts rise.</li>
            <li>Everything you can do here, you can do in the Live Demo sandbox.</li>
          </ul>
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
      <div className="relative h-[560px] overflow-hidden rounded-xl border border-white/10 bg-black">
        <Suspense fallback={<div className="grid h-full place-items-center text-slate-400">Loading 3D scene…</div>}>
          <EdgeCity />
        </Suspense>
        {timedOut && (
          <div className="absolute inset-0 grid place-items-center bg-ink/90 text-center text-slate-300">
            <p>
              The 3D scene did not mount. Use the{" "}
              <a className="text-accent-bright underline" href="#/live-demo">Live Demo</a> instead -
              the full-surface fallback keeps you learning (never an infinite spinner).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
