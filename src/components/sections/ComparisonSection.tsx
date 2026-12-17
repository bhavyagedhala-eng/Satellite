import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { MemoryConstellationPreview } from '@/components/three/MemoryConstellationPreview';

interface ComparisonSectionProps {
  reducedMotion: boolean;
}

export function ComparisonSection({ reducedMotion }: ComparisonSectionProps) {
  return (
    <section
      id="comparison"
      className="relative z-20 mx-auto max-w-7xl px-6 py-24 md:px-12"
    >
      <div className="max-w-3xl">
        <p className="font-mono text-xs tracking-[0.22em] text-[#2DD4BF] uppercase">
          Scene 03 // Why Memory Matters
        </p>
        <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
          A memoryless AI sees another storm. Storm Memory remembers YOUR satellites.
        </h2>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-12">
        {/* LEFT: Without Memory */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="lg:col-span-4"
        >
          <GlassPanel className="h-full border-[#F43F5E]/30 p-6">
            <span className="font-mono text-xs tracking-wider text-[#FDA4AF] uppercase">
              Without Memory
            </span>
            <h3 className="mt-2 font-display text-2xl font-bold text-white">Memoryless Agent</h3>
            <ul className="mt-5 space-y-3.5 text-sm text-slate-300">
              {[
                'Generic textbook Kp thresholds applied uniformly across buses',
                'No knowledge of this fleet’s star-tracker or drag history',
                'Repeats over-safing mistakes when certain forecasts over-call',
                'Zero awareness of prior operator overrides and reasoning',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </GlassPanel>
        </motion.div>

        {/* CENTER: 3D Memory Constellation Preview */}
        <div className="lg:col-span-4">
          <GlassPanel glow className="flex h-full min-h-[300px] flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#2DD4BF]">
                <Sparkles className="h-3.5 w-3.5" />
                3D MEMORY CONSTELLATION
              </span>
              <span className="font-mono text-[10px] text-slate-400">DRAG TO ORBIT</span>
            </div>
            <div className="relative flex-1 min-h-[240px]">
              <MemoryConstellationPreview reducedMotion={reducedMotion} />
            </div>
            <div className="flex flex-wrap gap-3 border-t border-slate-800/80 px-4 py-2.5 font-mono text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#34D399]" /> Memory
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#2DD4BF]" /> Bus Family
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> Spacecraft
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Storm
              </span>
            </div>
          </GlassPanel>
        </div>

        {/* RIGHT: With Storm Memory */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="lg:col-span-4"
        >
          <GlassPanel glow className="h-full border-[#34D399]/35 p-6">
            <span className="font-mono text-xs tracking-wider text-[#6EE7B7] uppercase">
              With Storm Memory
            </span>
            <h3 className="mt-2 font-display text-2xl font-bold text-white">Hindsight-Backed</h3>
            <ul className="mt-5 space-y-3.5 text-sm text-slate-200">
              {[
                'Recalls verified operational outcomes from your own memory bank',
                'Differentiates spacecraft anomalies & bus-family sensitivities',
                'Accounts for historical forecast accuracy and science-time costs',
                'Cites exact retained memory IDs — never fabricates history',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </GlassPanel>
        </motion.div>
      </div>
    </section>
  );
}
