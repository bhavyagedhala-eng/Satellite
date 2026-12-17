import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Sparkles } from 'lucide-react';
import type { RetainedMemoryRecord, SatelliteSpec, StormEvent } from '@shared/types';
import { GlassPanel } from '@/components/ui/GlassPanel';

interface MemoryConstellationProps {
  memories: RetainedMemoryRecord[];
  recalledMemoryIds: string[];
  satellites: SatelliteSpec[];
  storms: StormEvent[];
  reducedMotion: boolean;
  onSelectSatellite: (satId: string) => void;
}

interface ConstellationNode {
  id: string;
  kind: 'memory' | 'spacecraft' | 'bus' | 'storm';
  pos: [number, number, number];
  highlighted: boolean;
}

function ConstellationScene({
  memories,
  recalledMemoryIds,
  satellites,
  storms,
  reducedMotion,
}: Omit<MemoryConstellationProps, 'onSelectSatellite'>) {
  const groupRef = useRef<THREE.Group>(null);
  const recalledSet = useMemo(() => new Set(recalledMemoryIds), [recalledMemoryIds]);

  const { nodes, edges } = useMemo(() => {
    const nodeList: ConstellationNode[] = [];
    const posMap = new Map<string, [number, number, number]>();

    // Bus Family hubs (top ring)
    const buses: Array<{ id: string; pos: [number, number, number] }> = [
      { id: 'BUS-A', pos: [-1.8, 1.35, 0] },
      { id: 'BUS-B', pos: [0, 1.55, -0.4] },
      { id: 'BUS-C', pos: [1.8, 1.35, 0] },
    ];
    for (const b of buses) {
      const hasRecalled = memories.some((m) => m.bus_family === b.id && recalledSet.has(m.id));
      nodeList.push({ id: b.id, kind: 'bus', pos: b.pos, highlighted: hasRecalled });
      posMap.set(b.id, b.pos);
    }

    // Spacecraft nodes (lower arc)
    satellites.forEach((sat, idx) => {
      const angle = (idx / satellites.length) * Math.PI * 2;
      const pos: [number, number, number] = [Math.cos(angle) * 2.2, -1.15, Math.sin(angle) * 1.4];
      const hasRecalled = memories.some((m) => m.spacecraft_id === sat.id && recalledSet.has(m.id));
      nodeList.push({ id: sat.id, kind: 'spacecraft', pos, highlighted: hasRecalled });
      posMap.set(sat.id, pos);
    });

    // Storm hubs (back arc)
    storms.forEach((st, idx) => {
      const x = (idx - 2) * 0.95;
      const pos: [number, number, number] = [x, 0.25, -1.7];
      const hasRecalled = memories.some((m) => m.storm_id === st.id && recalledSet.has(m.id));
      nodeList.push({ id: st.id, kind: 'storm', pos, highlighted: hasRecalled });
      posMap.set(st.id, pos);
    });

    const edgeList: Array<{
      from: [number, number, number];
      to: [number, number, number];
      highlighted: boolean;
    }> = [];

    // Real retained memory star nodes only!
    memories.forEach((mem, idx) => {
      const goldenAngle = idx * 2.39996;
      const r = 0.55 + ((idx % 5) * 0.22);
      const pos: [number, number, number] = [
        Math.cos(goldenAngle) * r,
        ((idx % 7) - 3) * 0.16,
        Math.sin(goldenAngle) * r,
      ];
      const isRecalled = recalledSet.has(mem.id);
      nodeList.push({ id: mem.id, kind: 'memory', pos, highlighted: isRecalled });

      const satPos = posMap.get(mem.spacecraft_id);
      const busPos = posMap.get(mem.bus_family);
      const stormPos = posMap.get(mem.storm_id);

      if (satPos) edgeList.push({ from: pos, to: satPos, highlighted: isRecalled });
      if (busPos) edgeList.push({ from: pos, to: busPos, highlighted: isRecalled });
      if (stormPos) edgeList.push({ from: pos, to: stormPos, highlighted: isRecalled });
    });

    return { nodes: nodeList, edges: edgeList };
  }, [memories, recalledSet, satellites, storms]);

  useFrame((_, delta) => {
    if (!reducedMotion && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.08;
    }
  });

  const getColor = (n: ConstellationNode) => {
    if (n.kind === 'memory') return n.highlighted ? '#34D399' : '#2DD4BF';
    if (n.kind === 'bus') return n.highlighted ? '#5EEAD4' : '#0EA5E9';
    if (n.kind === 'storm') return n.highlighted ? '#F43F5E' : '#F59E0B';
    return n.highlighted ? '#34D399' : '#64748B';
  };

  return (
    <group ref={groupRef}>
      {edges.map((e, i) => (
        <Line
          key={i}
          points={[e.from, e.to]}
          color={e.highlighted ? '#34D399' : '#1E293B'}
          lineWidth={e.highlighted ? 1.8 : 0.7}
          transparent
          opacity={e.highlighted ? 0.9 : 0.38}
        />
      ))}
      {nodes.map((n) => (
        <mesh key={`${n.kind}:${n.id}`} position={n.pos}>
          <sphereGeometry
            args={[
              n.kind === 'memory'
                ? n.highlighted
                  ? 0.095
                  : 0.06
                : n.highlighted
                  ? 0.1
                  : 0.075,
              12,
              12,
            ]}
          />
          <meshBasicMaterial color={getColor(n)} />
        </mesh>
      ))}
    </group>
  );
}

export function MemoryConstellation(props: MemoryConstellationProps) {
  const recalledSet = new Set(props.recalledMemoryIds);

  return (
    <GlassPanel glow className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#34D399] uppercase">
            Live Memory Constellation
          </p>
          <h3 className="font-display text-base font-semibold text-white">
            {props.memories.length} Retained Memory Star(s) • {props.recalledMemoryIds.length}{' '}
            Illuminated
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#2DD4BF]">
          <Sparkles className="h-3.5 w-3.5" />
          Real Hindsight Units Only
        </span>
      </div>

      <div className="grid lg:grid-cols-12">
        <div className="relative h-[300px] lg:col-span-7">
          {props.memories.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center bg-[#060913] p-6 text-center">
              <p className="font-mono text-xs text-slate-300">
                0 retained memories in the active bank.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Reveal an outcome or run Replay From Scratch to grow real Hindsight memory stars.
              </p>
            </div>
          ) : (
            <Canvas
              dpr={[1, 1.5]}
              camera={{ position: [0, 0.7, 4.9], fov: 46 }}
              aria-label="Live 3D Memory Constellation"
            >
              <color attach="background" args={['#060913']} />
              <ConstellationScene {...props} />
              <OrbitControls enableZoom={false} enablePan={false} />
            </Canvas>
          )}
        </div>

        <div className="max-h-[300px] overflow-y-auto border-t border-slate-800/80 p-4 lg:col-span-5 lg:border-t-0 lg:border-l">
          <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
            Retained Memory Units ({props.memories.length})
          </p>
          <div className="mt-2.5 space-y-2">
            {props.memories.slice(0, 24).map((mem) => {
              const active = recalledSet.has(mem.id);
              return (
                <button
                  key={mem.id}
                  type="button"
                  onClick={() => props.onSelectSatellite(mem.spacecraft_id)}
                  className={`w-full rounded-lg border p-2.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#34D399]/60 bg-[#34D399]/12'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="text-white">
                      {mem.storm_id} → {mem.spacecraft_id} ({mem.bus_family})
                    </span>
                    <span className={active ? 'text-[#34D399]' : 'text-slate-400'}>
                      {active ? 'RECALLED' : mem.operator_decision}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-300">{mem.text}</p>
                  <p className="mt-1 font-mono text-[9px] text-slate-500">ID: {mem.id}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GlassPanel>
  );
}
