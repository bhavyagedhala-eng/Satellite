import { motion } from 'framer-motion';
import { ArrowDown, Rocket, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useMissionStore } from '@/store/missionStore';
import { soundEngine } from '@/utils/sound';

interface HeroSectionProps {
  onExplore: () => void;
  onLaunchConsole: () => void;
}

export function HeroSection({ onExplore, onLaunchConsole }: HeroSectionProps) {
  const { soundEnabled, setSoundEnabled } = useMissionStore();

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playRecallChime();
  };

  return (
    <section
      id="hero"
      className="relative flex min-h-screen flex-col justify-between px-6 py-8 md:px-12 lg:px-20"
    >
      {/* Top mission navigation bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#2DD4BF]/40 bg-[#0B1222]/80">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2DD4BF]" />
            <span className="animate-pulse-ring absolute inset-0 rounded-xl border border-[#2DD4BF]/50" />
          </div>
          <div>
            <span className="font-display text-sm font-bold tracking-[0.18em] text-white">
              STORM MEMORY
            </span>
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#2DD4BF]">
              SYNTHETIC SCENARIO — MERIDIAN ORBITAL
            </p>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex items-center gap-3">
          <a
            href="#problem"
            className="hidden rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:text-white sm:inline-block"
          >
            The Problem
          </a>
          <a
            href="#comparison"
            className="hidden rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:text-white sm:inline-block"
          >
            Why Memory
          </a>
          <a
            href="#console"
            className="hidden rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:text-white md:inline-block"
          >
            Mission Console
          </a>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute telemetry audio cues' : 'Enable telemetry audio cues'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 px-3 py-1.5 font-mono text-[11px] text-slate-300 transition hover:border-[#2DD4BF]/50 hover:text-white cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#2DD4BF]" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{soundEnabled ? 'AUDIO ON' : 'AUDIO OFF'}</span>
          </button>
        </nav>
      </header>

      {/* Main Hero Copy */}
      <div className="relative z-20 my-auto max-w-3xl py-16">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/35 bg-[#0A1324]/80 px-4 py-1.5 backdrop-blur-md"
        >
          <ShieldAlert className="h-3.5 w-3.5 text-[#F59E0B]" />
          <span className="font-mono text-xs text-slate-200">
            Advisory Space-Weather Decision Support • Powered by Hindsight
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.1, ease: 'easeOut' }}
          className="mt-6 font-display text-4xl leading-[1.06] font-bold tracking-tight text-white sm:text-5xl lg:text-6xl"
        >
          Every storm is a once-in-years event.{' '}
          <span className="aurora-gradient-text">Your agent should remember all of them.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.22, ease: 'easeOut' }}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300 sm:text-xl"
        >
          Meet the AI mission-operations advisor that learns from your fleet&apos;s operational
          history.
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.3, ease: 'easeOut' }}
          className="mt-3 font-mono text-xs tracking-wide text-[#2DD4BF]"
        >
          Generic AI knows the textbook. Storm Memory knows YOUR fleet.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.38, ease: 'easeOut' }}
          className="mt-9 flex flex-wrap items-center gap-4"
        >
          <MagneticButton size="lg" variant="primary" onClick={onLaunchConsole}>
            <Rocket className="h-4 w-4" />
            Launch mission console
          </MagneticButton>
          <MagneticButton size="lg" variant="secondary" onClick={onExplore}>
            <ArrowDown className="h-4 w-4" />
            Explore the mission
          </MagneticButton>
        </motion.div>
      </div>

      {/* Bottom advisory strip */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/70 pt-4 text-xs text-slate-400">
        <span className="font-mono">
          ADVISORY ONLY — DOES NOT PREDICT STORMS OR REPLACE HUMAN OPERATORS
        </span>
        <span className="font-mono text-slate-500">Scroll to inspect operational evidence ↓</span>
      </div>
    </section>
  );
}
