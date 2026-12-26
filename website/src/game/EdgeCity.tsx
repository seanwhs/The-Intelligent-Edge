import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

type NodeState = "healthy" | "anomaly" | "recovering";

export interface CityNode {
  id: string;
  x: number;
  z: number;
  kind: string;
  label: string;
  state: NodeState;
}

export interface GameEvent {
  t: number;
  message: string;
}

export interface GameStats {
  alerts: number;
  selected: CityNode | null;
  events: GameEvent[];
  anomalyCount: number;
}

const INITIAL: CityNode[] = [
  { id: "fridge-01", x: -3, z: -2, kind: "temperature", label: "Fridge F-01", state: "healthy" },
  { id: "fridge-02", x: -1, z: -2.6, kind: "temperature", label: "Fridge F-02", state: "healthy" },
  { id: "store-room", x: 1.2, z: -2.2, kind: "humidity", label: "Store room", state: "healthy" },
  { id: "compressor", x: 3, z: -1.6, kind: "vibration", label: "Compressor", state: "healthy" },
  { id: "chiller-a", x: -3, z: 1.8, kind: "temperature", label: "Chiller A", state: "healthy" },
  { id: "dock-sensor", x: -1, z: 2.4, kind: "humidity", label: "Dock sensor", state: "healthy" },
  { id: "air-unit", x: 1.2, z: 2, kind: "co2", label: "Air unit", state: "healthy" },
  { id: "backup-sensor", x: 3, z: 1.6, kind: "temperature", label: "Backup sensor", state: "healthy" },
];

function Packet({
  from,
  to,
  speed,
  color,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  speed: number;
  color: string;
}) {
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

function SensorNode({
  node,
  selected,
  onInject,
}: {
  node: CityNode;
  selected: boolean;
  onInject: (id: string) => void;
}) {
  const color =
    node.state === "anomaly" ? "#ff7a6b" : node.state === "recovering" ? "#ffc857" : "#62d2a2";
  return (
    <group position={[node.x, 0.5, node.z]}>
      <mesh onClick={() => onInject(node.id)} castShadow>
        <boxGeometry args={[0.9, 1, 0.9]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={node.state === "anomaly" ? 0.9 : selected ? 0.55 : 0.25}
        />
      </mesh>
      {selected && (
        <mesh position={[0, -0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.65, 0.8, 32]} />
          <meshBasicMaterial color="#37dcf2" transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

export default function EdgeCity({
  onReady,
  onStats,
}: {
  onReady?: () => void;
  onStats?: (s: GameStats) => void;
} = {}) {
  const [nodes, setNodes] = useState(INITIAL);
  const [alerts, setAlerts] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const gateway = useMemo(() => new THREE.Vector3(0, 1.6, 0), []);
  const started = useRef(Date.now());

  const selected = nodes.find((n) => n.id === selectedId) ?? null;
  const anomalyCount = nodes.filter((n) => n.state === "anomaly").length;

  useEffect(() => {
    onStats?.({ alerts, selected, events, anomalyCount });
  }, [alerts, selected, events, anomalyCount, onStats]);

  const inject = (id: string) => {
    setSelectedId(id);
    const elapsed = Date.now() - started.current;
    setNodes((prev) => {
      const target = prev.find((n) => n.id === id);
      if (!target) return prev;

      let message: string;
      let nextState: NodeState;
      if (target.state === "healthy") {
        nextState = "anomaly";
        message = `${target.label} (${target.kind}): anomaly injected — edge detector flags the stream; gateway raises an alert`;
        setAlerts((a) => a + 1);
      } else if (target.state === "anomaly") {
        nextState = "recovering";
        message = `${target.label}: recovery started — readings are settling; detector still watches`;
      } else {
        nextState = "healthy";
        message = `${target.label}: healthy again — packets return to normal (cyan)`;
      }
      setEvents((e) => [{ t: elapsed, message }, ...e].slice(0, 10));
      return prev.map((n) => (n.id === id ? { ...n, state: nextState } : n));
    });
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

  const gatewayColor = anomalyCount > 0 ? "#c9a227" : "#1b6b7a";
  const gatewayEmissive = anomalyCount > 0 ? 0.6 : 0.25;

  return (
    <Canvas camera={{ position: [0, 7.5, 9], fov: 50 }} shadows onCreated={() => onReady?.()}>
      <color attach="background" args={["#081522"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 10, 4]} intensity={1.2} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#0d2136" />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.75, 3.2, 6]} />
        <meshStandardMaterial
          color={gatewayColor}
          emissive="#37dcf2"
          emissiveIntensity={gatewayEmissive}
        />
      </mesh>
      <mesh position={[0, 6.4, 0]}>
        <sphereGeometry args={[0.9, 24, 24]} />
        <meshStandardMaterial color="#37dcf2" transparent opacity={0.55} />
      </mesh>
      {nodes.map((n) => (
        <SensorNode key={n.id} node={n} selected={n.id === selectedId} onInject={inject} />
      ))}
      {packets.map((p) => (
        <Packet key={p.key} from={p.from} to={p.to} speed={p.speed} color={p.color} />
      ))}
      <OrbitControls maxPolarAngle={Math.PI / 2.1} minDistance={5} maxDistance={20} />
    </Canvas>
  );
}
