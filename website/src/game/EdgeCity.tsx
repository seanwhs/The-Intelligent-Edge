import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";

type NodeState = "healthy" | "anomaly" | "recovering";

interface CityNode {
  id: string;
  x: number;
  z: number;
  kind: string;
  state: NodeState;
}

const NODES: CityNode[] = [
  { id: "fridge-01", x: -3, z: -2, kind: "temperature", state: "healthy" },
  { id: "fridge-02", x: -1, z: -2.6, kind: "temperature", state: "healthy" },
  { id: "store-room", x: 1.2, z: -2.2, kind: "humidity", state: "healthy" },
  { id: "compressor", x: 3, z: -1.6, kind: "vibration", state: "healthy" },
  { id: "chiller-a", x: -3, z: 1.8, kind: "temperature", state: "healthy" },
  { id: "dock-sensor", x: -1, z: 2.4, kind: "humidity", state: "healthy" },
  { id: "air-unit", x: 1.2, z: 2, kind: "co2", state: "healthy" },
  { id: "backup-sensor", x: 3, z: 1.6, kind: "temperature", state: "healthy" },
];

function Packet({ from, to, speed, color }: { from: THREE.Vector3; to: THREE.Vector3; speed: number; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(Math.random());
  useFrame((_, delta) => {
    t.current += delta * speed;
    if (t.current > 1) t.current -= 1;
    const p = ref.current;
    if (p) {
      p.position.lerpVectors(from, to, t.current);
      p.position.y = 0.9 + Math.sin(t.current * Math.PI) * 0.9;
    }
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.07, 12, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
    </mesh>
  );
}

function SensorNode({ node, onInject }: { node: CityNode; onInject: (id: string) => void }) {
  const color = node.state === "anomaly" ? "#ff7a6b" : node.state === "recovering" ? "#ffc857" : "#62d2a2";
  return (
    <mesh
      position={[node.x, 0.5, node.z]}
      onClick={() => onInject(node.id)}
      castShadow
    >
      <boxGeometry args={[0.9, 1, 0.9]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={node.state === "anomaly" ? 0.9 : 0.25} />
    </mesh>
  );
}

export default function EdgeCity({ onReady }: { onReady?: () => void } = {}) {
  const [nodes, setNodes] = useState(NODES);
  const [alerts, setAlerts] = useState(0);
  const gateway = useMemo(() => new THREE.Vector3(0, 1.6, 0), []);

  const inject = (id: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, state: n.state === "anomaly" ? "recovering" : "anomaly" } : n)),
    );
    setAlerts((a) => a + 1);
  };

  const packets = useMemo(
    () =>
      nodes.flatMap((n, i) =>
        [0, 1].map((k) => ({
          key: `${n.id}-${k}`,
          from: new THREE.Vector3(n.x, 0.8, n.z),
          to: gateway,
          speed: 0.35 + (i % 4) * 0.08 + (n.state === "anomaly" ? 0.5 : 0),
          color: n.state === "anomaly" ? "#ff7a6b" : "#37dcf2",
        })),
      ),
    [nodes, gateway],
  );

  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-lg bg-black/60 px-3 py-2 text-sm text-slate-200">
        Alerts: <span className="font-bold text-accent-bright">{alerts}</span> · click a node to
        inject an anomaly, click again to start recovery
      </div>
      <Canvas camera={{ position: [0, 7.5, 9], fov: 50 }} shadows onCreated={() => onReady?.()}>
        <color attach="background" args={["#081522"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[6, 10, 4]} intensity={1.2} castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial color="#0d2136" />
        </mesh>
        {/* gateway tower */}
        <mesh position={[0, 1.6, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.75, 3.2, 6]} />
          <meshStandardMaterial color="#1b6b7a" emissive="#37dcf2" emissiveIntensity={0.25} />
        </mesh>
        {/* cloud */}
        <mesh position={[0, 6.4, 0]}>
          <sphereGeometry args={[0.9, 24, 24]} />
          <meshStandardMaterial color="#37dcf2" transparent opacity={0.55} />
        </mesh>
        {nodes.map((n) => (
          <SensorNode key={n.id} node={n} onInject={inject} />
        ))}
        {packets.map((p) => (
          <Packet key={p.key} from={p.from} to={p.to} speed={p.speed} color={p.color} />
        ))}
        <OrbitControls maxPolarAngle={Math.PI / 2.1} minDistance={5} maxDistance={20} />
      </Canvas>
    </>
  );
}
