import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { PostureAction, SatelliteSpec, StormEvent } from '@shared/types';

interface ConsoleGlobeProps {
  satellites: SatelliteSpec[];
  activeStorm: StormEvent | undefined;
  selectedSatelliteId: string | null;
  postureBySat: Record<string, PostureAction>;
  highlightedSatIds: Set<string>;
  reducedMotion: boolean;
  onSelectSatellite: (satId: string) => void;
}

const POSTURE_COLOR: Record<PostureAction, string> = {
  MONITOR: '#34D399',
  DEFER_MANEUVERS: '#F59E0B',
  SAFE_MODE: '#F43F5E',
  RAISE_ALTITUDE: '#2DD4BF',
};

function getSatOrbitParams(sat: SatelliteSpec) {
  const altitudeNorm = (sat.orbital_shell_km - 400) / 250; // ~0..1
  const radius = 2.18 + altitudeNorm * 0.65;
  const incRad = THREE.MathUtils.degToRad(sat.inclination_deg);
  const raanRad =
    sat.bus_family === 'BUS-A' ? 0.35 : sat.bus_family === 'BUS-B' ? 1.4 : 2.35;
  const speed = 0.24 - altitudeNorm * 0.08;
  return { radius, incRad, raanRad, speed };
}

function SatelliteNode({
  sat,
  posture,
  selected,
  highlighted,
  reducedMotion,
  onSelect,
  onReportPosition,
}: {
  sat: SatelliteSpec;
  posture: PostureAction;
  selected: boolean;
  highlighted: boolean;
  reducedMotion: boolean;
  onSelect: () => void;
  onReportPosition: (pos: THREE.Vector3) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { radius, incRad, raanRad, speed } = useMemo(() => getSatOrbitParams(sat), [sat]);
  const color = POSTURE_COLOR[posture];

  const orbitPoints = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const euler = new THREE.Euler(incRad, raanRad, 0, 'YXZ');
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius).applyEuler(euler);
      pts.push([v.x, v.y, v.z]);
    }
    return pts;
  }, [radius, incRad, raanRad]);

  const euler = useMemo(() => new THREE.Euler(incRad, raanRad, 0, 'YXZ'), [incRad, raanRad]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const angle = sat.orbit_phase_rad + t * speed;
    const pos = new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius).applyEuler(
      euler
    );
    meshRef.current.position.copy(pos);
    if (selected) {
      onReportPosition(pos);
    }
  });

  return (
    <group>
      <Line
        points={orbitPoints}
        color={selected || highlighted ? color : '#334155'}
        lineWidth={selected ? 2 : highlighted ? 1.4 : 0.8}
        transparent
        opacity={selected ? 0.85 : highlighted ? 0.55 : 0.25}
      />
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <sphereGeometry args={[selected ? 0.088 : highlighted ? 0.072 : 0.056, 16, 16]} />
        <meshBasicMaterial color={color} />
        {(selected || highlighted) && (
          <Html distanceFactor={9} center className="pointer-events-none">
            <div className="rounded-md border border-slate-700/80 bg-[#05070D]/90 px-2 py-0.5 font-mono text-[10px] whitespace-nowrap text-white shadow-lg">
              <span style={{ color }}>{sat.id}</span>
            </div>
          </Html>
        )}
      </mesh>
    </group>
  );
}

function GlobeRig({
  satellites,
  activeStorm,
  selectedSatelliteId,
  postureBySat,
  highlightedSatIds,
  reducedMotion,
  onSelectSatellite,
}: ConsoleGlobeProps) {
  const earthRef = useRef<THREE.Mesh>(null);
  const selectedPosRef = useRef(new THREE.Vector3(0, 0, 0));
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  const kp = activeStorm?.kp_forecast ?? 6;
  const stormGlow = Math.min(Math.max((kp - 4) / 5, 0.1), 1);

  useFrame((_, delta) => {
    if (earthRef.current && !reducedMotion) {
      earthRef.current.rotation.y += delta * 0.05;
    }
    if (selectedSatelliteId && controlsRef.current) {
      // Gently steer camera target slightly toward selected spacecraft without locking OrbitControls
      controlsRef.current.target.lerp(
        selectedPosRef.current.clone().multiplyScalar(0.35),
        0.04
      );
      controlsRef.current.update();
    } else if (controlsRef.current) {
      controlsRef.current.target.lerp(new THREE.Vector3(0, 0, 0), 0.04);
      controlsRef.current.update();
    }
    void camera;
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 3, 4]} intensity={1.35} color="#e2e8f0" />
      <directionalLight
        position={[-4, -2, -3]}
        intensity={0.45 + stormGlow * 0.6}
        color={kp >= 8 ? '#F43F5E' : '#2DD4BF'}
      />

      {/* Synthetic Earth Core */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[1.75, 48, 48]} />
        <meshStandardMaterial
          color="#0B1E36"
          emissive="#071426"
          emissiveIntensity={0.45}
          roughness={0.75}
          metalness={0.15}
        />
      </mesh>
      {/* Latitude/Longitude orbital reference grid */}
      <mesh>
        <sphereGeometry args={[1.765, 24, 18]} />
        <meshBasicMaterial color="#2DD4BF" wireframe transparent opacity={0.12} />
      </mesh>
      {/* Atmosphere halo */}
      <mesh scale={1.08}>
        <sphereGeometry args={[1.75, 32, 32]} />
        <meshBasicMaterial
          color={kp >= 8 ? '#F43F5E' : '#2DD4BF'}
          transparent
          opacity={0.1 + stormGlow * 0.14}
          side={THREE.BackSide}
        />
      </mesh>

      {satellites.map((sat) => (
        <SatelliteNode
          key={sat.id}
          sat={sat}
          posture={postureBySat[sat.id] ?? 'MONITOR'}
          selected={sat.id === selectedSatelliteId}
          highlighted={highlightedSatIds.has(sat.id)}
          reducedMotion={reducedMotion}
          onSelect={() => onSelectSatellite(sat.id)}
          onReportPosition={(pos) => {
            selectedPosRef.current.copy(pos);
          }}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        minDistance={3.4}
        maxDistance={8.5}
      />
    </>
  );
}

export function ConsoleGlobe(props: ConsoleGlobeProps) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 1.8, 5.6], fov: 44 }}
      aria-label="Interactive 3D Meridian Orbital fleet globe"
    >
      <color attach="background" args={['#05070D']} />
      <GlobeRig {...props} />
    </Canvas>
  );
}
