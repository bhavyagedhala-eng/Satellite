import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface EarthSceneProps {
  scrollProgress: number;
  stormIntensity: number; // 0..1
  reducedMotion: boolean;
}

const EARTH_VERTEX = `
  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPosWorld;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPosWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const EARTH_FRAGMENT = `
  uniform float uTime;
  uniform float uStormIntensity;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPosWorld;
  varying vec3 vLocalPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 n = normalize(vNormalWorld);
    vec3 sunDir = normalize(uSunDir);
    float ndl = dot(n, sunDir);
    float dayMask = smoothstep(-0.18, 0.25, ndl);

    vec3 p = normalize(vLocalPos) * 2.6;
    float continent = fbm(p);
    float detail = fbm(p * 3.1);
    float landMask = smoothstep(0.49, 0.55, continent + detail * 0.16);

    vec3 oceanDay = vec3(0.03, 0.14, 0.28);
    vec3 oceanNight = vec3(0.01, 0.03, 0.07);
    vec3 landDay = mix(vec3(0.06, 0.22, 0.24), vec3(0.16, 0.31, 0.28), detail);
    vec3 landNight = vec3(0.02, 0.04, 0.08);

    vec3 dayColor = mix(oceanDay, landDay, landMask);
    vec3 nightColor = mix(oceanNight, landNight, landMask);

    // Subtle city lights on night side land
    float cityNoise = smoothstep(0.68, 0.84, fbm(p * 8.5)) * landMask;
    nightColor += vec3(0.95, 0.65, 0.25) * cityNoise * (1.0 - dayMask) * 0.55;

    vec3 baseColor = mix(nightColor, dayColor * (0.35 + 0.75 * max(ndl, 0.0)), dayMask);

    // Polar aurora surface tint
    float lat = abs(normalize(vLocalPos).y);
    float auroraBand = smoothstep(0.62, 0.82, lat) * (1.0 - smoothstep(0.84, 0.98, lat));
    float auroraWave = 0.5 + 0.5 * sin(vLocalPos.x * 8.0 + uTime * 1.4 + vLocalPos.z * 6.0);
    vec3 auroraColor = mix(vec3(0.18, 0.83, 0.75), vec3(0.96, 0.25, 0.37), uStormIntensity * 0.65);
    baseColor += auroraColor * auroraBand * auroraWave * (0.28 + 0.55 * uStormIntensity);

    // Fresnel atmospheric limb
    vec3 viewDir = normalize(cameraPosition - vPosWorld);
    float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.4);
    vec3 atmos = mix(vec3(0.17, 0.83, 0.75), vec3(0.96, 0.28, 0.42), uStormIntensity * 0.45);
    baseColor += atmos * fresnel * (0.55 + 0.3 * dayMask);

    gl_FragColor = vec4(baseColor, 1.0);
  }
`;

const ATMOS_VERTEX = `
  varying vec3 vNormalWorld;
  varying vec3 vPosWorld;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPosWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMOS_FRAGMENT = `
  uniform float uStormIntensity;
  varying vec3 vNormalWorld;
  varying vec3 vPosWorld;
  void main() {
    vec3 viewDir = normalize(cameraPosition - vPosWorld);
    float rim = pow(0.68 - dot(normalize(vNormalWorld), viewDir), 3.2);
    vec3 color = mix(vec3(0.18, 0.83, 0.75), vec3(0.96, 0.32, 0.45), uStormIntensity * 0.55);
    gl_FragColor = vec4(color, clamp(rim, 0.0, 0.75));
  }
`;

function Starfield({ count = 1100, reducedMotion }: { count?: number; reducedMotion: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const stars = useMemo(() => {
    const arr: Array<{ pos: [number, number, number]; scale: number }> = [];
    for (let i = 0; i < count; i++) {
      // Deterministic golden-ratio sphere distribution
      const t = i / count;
      const phi = Math.acos(1 - 2 * t);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 18 + (i % 7) * 3.2;
      arr.push({
        pos: [
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi),
        ],
        scale: 0.018 + (i % 5) * 0.008,
      });
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    stars.forEach((s, i) => {
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [stars, dummy]);

  useFrame((_, delta) => {
    if (reducedMotion || !meshRef.current) return;
    meshRef.current.rotation.y += delta * 0.012;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#cbd5e1" transparent opacity={0.78} />
    </instancedMesh>
  );
}

function SolarWindParticles({
  count = 420,
  stormIntensity,
  reducedMotion,
}: {
  count?: number;
  stormIntensity: number;
  reducedMotion: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const particles = useMemo(() => {
    const list: Array<{ x: number; y: number; z: number; speed: number; offset: number }> = [];
    for (let i = 0; i < count; i++) {
      const seedA = Math.sin(i * 12.9898) * 43758.5453;
      const randA = seedA - Math.floor(seedA);
      const seedB = Math.sin(i * 78.233) * 43758.5453;
      const randB = seedB - Math.floor(seedB);
      list.push({
        x: 3.5 + randA * 12,
        y: (randB - 0.5) * 4.4,
        z: ((i % 29) / 29 - 0.5) * 4.4,
        speed: 1.4 + (i % 9) * 0.28,
        offset: (i * 0.13) % 10,
      });
    }
    return list;
  }, [count]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();
    const speedMult = 1 + stormIntensity * 2.2;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const travel = ((p.x - t * p.speed * speedMult + p.offset) % 14 + 14) % 14 - 3.5;
      // Deflect gently around magnetosphere near x ~ 2.4
      const distYZ = Math.sqrt(p.y * p.y + p.z * p.z) + 0.001;
      const deflect = travel < 2.6 && travel > -1.5 && distYZ < 2.3 ? (2.3 - distYZ) * 0.65 : 0;
      const py = p.y + (p.y / distYZ) * deflect;
      const pz = p.z + (p.z / distYZ) * deflect;

      dummy.position.set(travel, py, pz);
      dummy.scale.set(0.06 + stormIntensity * 0.09, 0.014, 0.014);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      colorObj.set(stormIntensity > 0.45 ? '#F43F5E' : '#F59E0B');
      if (i % 4 === 0 && stormIntensity < 0.45) {
        colorObj.set('#2DD4BF');
      }
      mesh.setColorAt(i, colorObj);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial transparent opacity={0.42 + stormIntensity * 0.42} />
    </instancedMesh>
  );
}

function OrbitingSatellites({
  stormIntensity,
  reducedMotion,
}: {
  stormIntensity: number;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const orbits = useMemo(
    () => [
      { radius: 2.35, tiltX: 0.45, tiltZ: 0.2, speed: 0.42, phase: 0.0, alert: false },
      { radius: 2.42, tiltX: 0.45, tiltZ: 0.2, speed: 0.42, phase: 2.1, alert: true },
      { radius: 2.58, tiltX: -0.65, tiltZ: 0.35, speed: 0.33, phase: 1.1, alert: false },
      { radius: 2.66, tiltX: -0.65, tiltZ: 0.35, speed: 0.33, phase: 4.2, alert: true },
      { radius: 2.82, tiltX: 1.05, tiltZ: -0.25, speed: 0.27, phase: 0.6, alert: false },
      { radius: 2.88, tiltX: 1.05, tiltZ: -0.25, speed: 0.27, phase: 3.4, alert: true },
    ],
    []
  );

  const satRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame(({ clock }) => {
    const t = reducedMotion ? 1.5 : clock.getElapsedTime();
    orbits.forEach((orb, idx) => {
      const mesh = satRefs.current[idx];
      if (!mesh) return;
      const angle = orb.phase + t * orb.speed;
      const local = new THREE.Vector3(Math.cos(angle) * orb.radius, 0, Math.sin(angle) * orb.radius);
      local.applyEuler(new THREE.Euler(orb.tiltX, 0, orb.tiltZ));
      mesh.position.copy(local);

      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (orb.alert && stormIntensity > 0.35) {
        const flicker = Math.sin(t * 14 + idx * 3) > 0 ? 1 : 0.35;
        mat.color.set('#F43F5E');
        mat.opacity = flicker;
      } else if (stormIntensity > 0.25) {
        mat.color.set('#F59E0B');
        mat.opacity = 0.95;
      } else {
        mat.color.set('#2DD4BF');
        mat.opacity = 0.95;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {orbits.map((orb, idx) => (
        <React.Fragment key={idx}>
          <mesh rotation={[Math.PI / 2 + orb.tiltX, 0, orb.tiltZ]}>
            <ringGeometry args={[orb.radius - 0.005, orb.radius + 0.005, 96]} />
            <meshBasicMaterial
              color={orb.alert && stormIntensity > 0.35 ? '#F43F5E' : '#2DD4BF'}
              transparent
              opacity={0.18 + stormIntensity * 0.14}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh
            ref={(el) => {
              satRefs.current[idx] = el;
            }}
          >
            <sphereGeometry args={[0.048, 12, 12]} />
            <meshBasicMaterial color="#2DD4BF" transparent opacity={0.95} />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
}

function AuroraRibbons({
  stormIntensity,
  reducedMotion,
}: {
  stormIntensity: number;
  reducedMotion: boolean;
}) {
  const northRef = useRef<THREE.Mesh>(null);
  const southRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    if (northRef.current) {
      northRef.current.rotation.z = t * 0.22;
      northRef.current.scale.setScalar(1 + Math.sin(t * 1.8) * 0.03 * (1 + stormIntensity));
    }
    if (southRef.current) {
      southRef.current.rotation.z = -t * 0.18;
      southRef.current.scale.setScalar(1 + Math.cos(t * 1.6) * 0.03 * (1 + stormIntensity));
    }
  });

  const color = stormIntensity > 0.45 ? '#F43F5E' : '#34D399';
  return (
    <>
      <mesh ref={northRef} position={[0, 1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.88, 0.035 + stormIntensity * 0.03, 12, 72]} />
        <meshBasicMaterial color={color} transparent opacity={0.35 + stormIntensity * 0.4} />
      </mesh>
      <mesh ref={southRef} position={[0, -1.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.88, 0.035 + stormIntensity * 0.03, 12, 72]} />
        <meshBasicMaterial color="#2DD4BF" transparent opacity={0.3 + stormIntensity * 0.35} />
      </mesh>
    </>
  );
}

function EarthCore({ scrollProgress, stormIntensity, reducedMotion }: EarthSceneProps) {
  const earthRef = useRef<THREE.Mesh>(null);
  const { camera } = useThree();

  const earthUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uStormIntensity: { value: stormIntensity },
      uSunDir: { value: new THREE.Vector3(1.2, 0.35, 0.85) },
    }),
    []
  );

  const atmosUniforms = useMemo(
    () => ({
      uStormIntensity: { value: stormIntensity },
    }),
    []
  );

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    earthUniforms.uTime.value = t;
    earthUniforms.uStormIntensity.value = THREE.MathUtils.lerp(
      earthUniforms.uStormIntensity.value,
      stormIntensity,
      0.06
    );
    atmosUniforms.uStormIntensity.value = earthUniforms.uStormIntensity.value;

    if (earthRef.current && !reducedMotion) {
      earthRef.current.rotation.y += delta * 0.075;
    }

    // Scroll-driven camera pull-back + subtle storm shake
    const targetZ = 5.4 + scrollProgress * 2.6;
    const targetX = scrollProgress * 0.7;
    const shakeX =
      !reducedMotion && stormIntensity > 0.55 ? Math.sin(t * 28) * 0.025 * stormIntensity : 0;
    const shakeY =
      !reducedMotion && stormIntensity > 0.55 ? Math.cos(t * 33) * 0.02 * stormIntensity : 0;

    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.06);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX + shakeX, 0.06);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.35 + shakeY, 0.06);
    camera.lookAt(0, 0, 0);
  });

  return (
    <group>
      <Starfield reducedMotion={reducedMotion} />
      <mesh ref={earthRef}>
        <sphereGeometry args={[1.85, 64, 64]} />
        <shaderMaterial
          vertexShader={EARTH_VERTEX}
          fragmentShader={EARTH_FRAGMENT}
          uniforms={earthUniforms}
        />
      </mesh>
      <mesh scale={1.12}>
        <sphereGeometry args={[1.85, 48, 48]} />
        <shaderMaterial
          vertexShader={ATMOS_VERTEX}
          fragmentShader={ATMOS_FRAGMENT}
          uniforms={atmosUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      <AuroraRibbons stormIntensity={stormIntensity} reducedMotion={reducedMotion} />
      <SolarWindParticles stormIntensity={stormIntensity} reducedMotion={reducedMotion} />
      <OrbitingSatellites stormIntensity={stormIntensity} reducedMotion={reducedMotion} />
    </group>
  );
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-radial from-[#0D1B2A] via-[#05070D] to-[#05070D]">
          <div className="h-64 w-64 rounded-full border border-[#2DD4BF]/30 bg-[#0B1728]/70 shadow-[0_0_90px_rgba(45,212,191,0.25)]" />
        </div>
      );
    }
    return this.props.children;
  }
}

export function EarthCanvas({ scrollProgress, stormIntensity, reducedMotion }: EarthSceneProps) {
  return (
    <CanvasErrorBoundary>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.35, 5.4], fov: 45 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        aria-label="Interactive 3D Earth and orbiting LEO satellite constellation"
      >
        <color attach="background" args={['#05070D']} />
        <ambientLight intensity={0.4} />
        <EarthCore
          scrollProgress={scrollProgress}
          stormIntensity={stormIntensity}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
