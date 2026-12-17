import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

interface PreviewNode {
  id: string;
  label: string;
  kind: 'spacecraft' | 'bus' | 'storm' | 'memory';
  position: [number, number, number];
}

const PREVIEW_NODES: PreviewNode[] = [
  { id: 'BUS-A', label: 'Bus A', kind: 'bus', position: [-1.7, 0.8, 0.2] },
  { id: 'BUS-B', label: 'Bus B', kind: 'bus', position: [0, 1.35, -0.4] },
  { id: 'BUS-C', label: 'Bus C', kind: 'bus', position: [1.7, 0.7, 0.3] },
  { id: 'SAT-1', label: 'MER-A01', kind: 'spacecraft', position: [-2.1, -0.4, 0.6] },
  { id: 'SAT-2', label: 'MER-A02', kind: 'spacecraft', position: [-1.1, -0.8, -0.5] },
  { id: 'SAT-3', label: 'MER-B01', kind: 'spacecraft', position: [0.2, -0.2, 0.8] },
  { id: 'SAT-4', label: 'MER-C01', kind: 'spacecraft', position: [1.9, -0.6, -0.3] },
  { id: 'STORM-1', label: 'Storm 1', kind: 'storm', position: [-0.8, 0.1, -1.2] },
  { id: 'STORM-2', label: 'Storm 2', kind: 'storm', position: [0.9, 0.2, -1.1] },
  { id: 'MEM-1', label: 'Star-tracker dropout @ Kp6', kind: 'memory', position: [-1.45, 0.2, 0.3] },
  { id: 'MEM-2', label: 'SWPC over-call pattern', kind: 'memory', position: [0.05, 0.6, 0.2] },
  { id: 'MEM-3', label: '410km drag margin', kind: 'memory', position: [1.25, 0.1, 0.1] },
];

const PREVIEW_EDGES: Array<[number, number, boolean]> = [
  [0, 3, true],
  [0, 4, true],
  [1, 5, false],
  [2, 6, false],
  [9, 0, true],
  [9, 3, true],
  [9, 7, true],
  [10, 1, false],
  [10, 7, false],
  [10, 8, true],
  [11, 2, false],
  [11, 6, false],
  [11, 8, false],
];

function ConstellationGraph({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!reducedMotion && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14;
    }
  });

  const colorMap: Record<PreviewNode['kind'], string> = {
    bus: '#2DD4BF',
    spacecraft: '#38BDF8',
    storm: '#F59E0B',
    memory: '#34D399',
  };

  const sizeMap: Record<PreviewNode['kind'], number> = {
    bus: 0.12,
    spacecraft: 0.085,
    storm: 0.11,
    memory: 0.135,
  };

  const lines = useMemo(
    () =>
      PREVIEW_EDGES.map(([a, b, highlighted]) => ({
        points: [PREVIEW_NODES[a].position, PREVIEW_NODES[b].position] as [
          [number, number, number],
          [number, number, number],
        ],
        highlighted,
      })),
    []
  );

  return (
    <group ref={groupRef}>
      {lines.map((edge, idx) => (
        <Line
          key={idx}
          points={edge.points}
          color={edge.highlighted ? '#34D399' : '#334155'}
          lineWidth={edge.highlighted ? 1.8 : 1}
          transparent
          opacity={edge.highlighted ? 0.85 : 0.45}
        />
      ))}
      {PREVIEW_NODES.map((node) => (
        <mesh key={node.id} position={node.position}>
          <sphereGeometry args={[sizeMap[node.kind], 16, 16]} />
          <meshBasicMaterial color={colorMap[node.kind]} />
        </mesh>
      ))}
    </group>
  );
}

export function MemoryConstellationPreview({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.4, 4.4], fov: 46 }}
      aria-label="3D Memory Constellation preview connecting spacecraft, bus families, storms, and memories"
    >
      <color attach="background" args={['#060913']} />
      <ConstellationGraph reducedMotion={reducedMotion} />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate={false} />
    </Canvas>
  );
}
