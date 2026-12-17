import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { OrbitalLoader } from './components/ui/OrbitalLoader';
import { HeroSection } from './components/sections/HeroSection';
import { ProblemSection } from './components/sections/ProblemSection';
import { ComparisonSection } from './components/sections/ComparisonSection';
import { HowItWorksSection } from './components/sections/HowItWorksSection';
import { ImpactFooterSection } from './components/sections/ImpactFooterSection';
import { GlassPanel } from './components/ui/GlassPanel';

gsap.registerPlugin(ScrollTrigger);

const EarthCanvas = lazy(() =>
  import('./components/three/EarthCanvas').then((m) => ({ default: m.EarthCanvas }))
);

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [stormIntensity, setStormIntensity] = useState(0.12);
  const [reducedMotion, setReducedMotion] = useState(false);
  const problemRef = useRef<HTMLDivElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    let rafId = 0;

    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    lenis.on('scroll', ScrollTrigger.update);

    const st = ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress;
        setScrollProgress(Math.min(p * 1.4, 1));
        // Peak storm intensity as user enters Scene 2 Problem section
        const intensity = p < 0.15 ? 0.15 + p * 3.5 : p < 0.45 ? 0.78 : 0.25;
        setStormIntensity(intensity);
      },
    });

    return () => {
      cancelAnimationFrame(rafId);
      st.kill();
      lenis.destroy();
    };
  }, [reducedMotion]);

  const scrollToProblem = () => {
    problemRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const scrollToConsole = () => {
    consoleRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="relative min-h-screen bg-[#05070D] text-slate-100">
      {!loaded && <OrbitalLoader onComplete={() => setLoaded(true)} />}

      {/* Fixed 3D Space Background for Hero & Storytelling */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-85">
        <Suspense fallback={<div className="h-full w-full bg-[#05070D]" />}>
          <EarthCanvas
            scrollProgress={scrollProgress}
            stormIntensity={stormIntensity}
            reducedMotion={reducedMotion}
          />
        </Suspense>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#05070D]/30 via-[#05070D]/55 to-[#05070D]"
        />
      </div>

      {/* Scroll-Driven Narrative */}
      <main className="relative z-10">
        <HeroSection onExplore={scrollToProblem} onLaunchConsole={scrollToConsole} />
        <div ref={problemRef}>
          <ProblemSection />
        </div>
        <ComparisonSection reducedMotion={reducedMotion} />

        {/* Scene 4: Interactive Mission Console placeholder (built in Phase 6 & 7) */}
        <section
          id="console"
          ref={consoleRef}
          className="relative z-20 mx-auto max-w-7xl px-6 py-16 md:px-12"
        >
          <GlassPanel glow className="p-8 text-center">
            <p className="font-mono text-xs tracking-[0.22em] text-[#2DD4BF] uppercase">
              Scene 04 // Interactive Mission Console
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              Meridian Orbital Operations Console Loading Next
            </h2>
          </GlassPanel>
        </section>

        <HowItWorksSection />
        <ImpactFooterSection />
      </main>
    </div>
  );
}
