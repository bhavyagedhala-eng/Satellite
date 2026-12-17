import { motion } from 'framer-motion';
import { ArrowRight, Database, BrainCircuit, UserCheck, ShieldCheck } from 'lucide-react';
import { GlassPanel } from '@/components/ui/GlassPanel';

const PIPELINE_STEPS = [
  'Operator',
  'Storm Memory Agent',
  'Hindsight Recall',
  'Relevant Memories',
  'Groq LLM',
  'Advisory Output',
  'Human Decision',
  'Synthetic Outcome',
  'Hindsight Retain',
  'Improved Future Advice',
];

const CONCEPTS = [
  {
    icon: Database,
    title: 'Operator-Scoped Memory Bank',
    desc: 'Meridian Orbital owns an isolated Hindsight memory bank. Commercial operators keep sensitive anomaly history private while building durable institutional memory.',
  },
  {
    icon: BrainCircuit,
    title: 'Multi-Strategy Hindsight Recall',
    desc: 'Before advising on a storm, the agent runs Hindsight recall queries for spacecraft-specific history, bus-family patterns, and forecast accuracy.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Citation Verification',
    desc: 'Only actual recalled memory IDs are forwarded to Groq. Every cited memory ID in the UI is validated against the real Hindsight recall response.',
  },
  {
    icon: UserCheck,
    title: 'Human-in-the-Loop Retain',
    desc: 'The operator decides whether to accept or override. Once the synthetic outcome is revealed, the decision, reasoning, cost, and outcome are retained in Hindsight.',
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative z-20 mx-auto max-w-7xl px-6 py-24 md:px-12"
    >
      <div className="max-w-3xl">
        <p className="font-mono text-xs tracking-[0.22em] text-[#34D399] uppercase">
          Scene 05 // Architecture & Memory Loop
        </p>
        <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
          How Hindsight turns every storm into reusable mission intelligence
        </h2>
      </div>

      {/* Animated Architecture Flow */}
      <GlassPanel glow className="mt-10 p-6 sm:p-8">
        <p className="font-mono text-[11px] tracking-wider text-slate-400 uppercase">
          Closed-Loop Learning Pipeline
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {PIPELINE_STEPS.map((step, i) => (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
              className="flex items-center gap-2.5"
            >
              <span
                className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-medium ${
                  step.includes('Hindsight')
                    ? 'border-[#2DD4BF]/50 bg-[#2DD4BF]/15 text-[#5EEAD4]'
                    : step.includes('Groq')
                      ? 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#FCD34D]'
                      : 'border-slate-700/80 bg-slate-900/80 text-slate-200'
                }`}
              >
                {step}
              </span>
              {i < PIPELINE_STEPS.length - 1 && (
                <ArrowRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              )}
            </motion.div>
          ))}
        </div>
      </GlassPanel>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {CONCEPTS.map((c) => {
          const Icon = c.icon;
          return (
            <GlassPanel key={c.title} className="p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{c.title}</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{c.desc}</p>
            </GlassPanel>
          );
        })}
      </div>
    </section>
  );
}
