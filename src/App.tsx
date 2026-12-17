import { useState } from 'react';
import { OrbitalLoader } from './components/ui/OrbitalLoader';
import { GlassPanel } from './components/ui/GlassPanel';

export default function App() {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="min-h-screen bg-[#05070D] text-slate-100">
      {!loaded && <OrbitalLoader onComplete={() => setLoaded(true)} />}
      <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center p-6">
        <GlassPanel glow className="p-8 text-center">
          <p className="font-mono text-xs tracking-[0.25em] text-[#2DD4BF] uppercase">
            SYNTHETIC SCENARIO — MERIDIAN ORBITAL
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold text-white">STORM MEMORY</h1>
          <p className="mt-2 text-slate-300">
            Foundation initialized. Building 3D orbital scenes and Hindsight memory engine.
          </p>
        </GlassPanel>
      </main>
    </div>
  );
}
