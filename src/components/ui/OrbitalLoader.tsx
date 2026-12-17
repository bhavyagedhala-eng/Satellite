import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface OrbitalLoaderProps {
  onComplete: () => void;
}

export function OrbitalLoader({ onComplete }: OrbitalLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setProgress(100);
      const t = setTimeout(() => {
        setDone(true);
        onComplete();
      }, 250);
      return () => clearTimeout(t);
    }

    let current = 0;
    const interval = setInterval(() => {
      current += current < 65 ? 14 : current < 92 ? 7 : 4;
      if (current >= 100) {
        current = 100;
        setProgress(100);
        clearInterval(interval);
        setTimeout(() => {
          setDone(true);
          setTimeout(onComplete, 420);
        }, 220);
      } else {
        setProgress(current);
      }
    }, 45);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#05070D]"
          role="status"
          aria-label="Initializing Storm Memory mission telemetry"
        >
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="90"
                cy="90"
                r="74"
                fill="none"
                stroke="rgba(148,163,184,0.14)"
                strokeWidth="1.5"
              />
              <circle
                cx="90"
                cy="90"
                r="58"
                fill="none"
                stroke="rgba(45,212,191,0.22)"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <circle
                cx="90"
                cy="90"
                r="74"
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 74}
                strokeDashoffset={2 * Math.PI * 74 * (1 - progress / 100)}
                className="transition-[stroke-dashoffset] duration-100 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-semibold text-white">{progress}%</span>
              <span className="mt-1 font-mono text-[10px] tracking-[0.22em] text-[#2DD4BF]">
                ORBITAL SYNC
              </span>
            </div>
          </div>
          <p className="mt-6 font-display text-sm tracking-[0.28em] text-slate-400 uppercase">
            STORM MEMORY // MERIDIAN ORBITAL
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
