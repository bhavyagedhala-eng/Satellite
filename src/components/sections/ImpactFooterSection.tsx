import { Compass, Layers, Shield, Users } from 'lucide-react';
import { GlassPanel } from '@/components/ui/GlassPanel';

const BENEFICIARIES = [
  {
    icon: Layers,
    title: 'Small Satellite Operators',
    desc: 'Potential user group operating lean constellations without multi-decade mission-control archives.',
  },
  {
    icon: Compass,
    title: 'New LEO Operators',
    desc: 'Teams operating novel commercial buses where generic solar-cycle playbooks lack bus-specific nuances.',
  },
  {
    icon: Users,
    title: 'Mission-Operations Teams',
    desc: 'Shift directors who need fast, cited recall of prior overrides, anomalies, and recovery timelines.',
  },
  {
    icon: Shield,
    title: 'Insurers & Risk Analysts',
    desc: 'Potentially useful for post-event resilience audits and structured anomaly-mitigation reviews.',
  },
];

const ROADMAP = [
  '1. Improve memory retrieval tuning across temporal and entity-graph weights',
  '2. Integrate verified historical space-weather operational datasets',
  '3. Add real spacecraft telemetry ingest adapters (CCSDS / XTCE)',
  '4. Improve operator feedback and post-storm debrief workflows',
  '5. Validate advisory thresholds with flight-dynamics domain experts',
  '6. Explore responsible on-premise deployment for commercial operators',
];

export function ImpactFooterSection() {
  return (
    <section
      id="impact"
      className="relative z-20 mx-auto max-w-7xl px-6 pt-16 pb-20 md:px-12"
    >
      <div className="max-w-3xl">
        <p className="font-mono text-xs tracking-[0.22em] text-[#2DD4BF] uppercase">
          Scene 06 // Potential Impact & Roadmap
        </p>
        <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
          Built for real-world orbital operations workflows
        </h2>
        <p className="mt-3 text-sm text-slate-400">
          The groups below represent potential users explored in this prototype—not confirmed
          customers or operational deployments.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {BENEFICIARIES.map((b) => {
          const Icon = b.icon;
          return (
            <GlassPanel key={b.title} className="p-5">
              <Icon className="h-5 w-5 text-[#2DD4BF]" />
              <h3 className="mt-3 font-display text-base font-semibold text-white">{b.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{b.desc}</p>
            </GlassPanel>
          );
        })}
      </div>

      <GlassPanel className="mt-8 p-6 sm:p-8">
        <h3 className="font-display text-xl font-semibold text-white">Engineering Roadmap</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROADMAP.map((step) => (
            <div
              key={step}
              className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 font-mono text-xs text-slate-300"
            >
              {step}
            </div>
          ))}
        </div>
      </GlassPanel>

      <footer className="mt-14 border-t border-slate-800/80 pt-8 text-xs text-slate-400">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <p className="font-display text-sm font-semibold text-white">STORM MEMORY</p>
            <p>
              <strong>Advisory &amp; Synthetic Data Disclaimer:</strong> Meridian Orbital, its 12
              spacecraft, and Storms 1–5 are fictional synthetic scenarios. Storm Memory does not
              predict geomagnetic storms, replace human operators, guarantee spacecraft safety, or
              claim real-world operational validation.
            </p>
          </div>
          <div className="space-y-1.5 font-mono">
            <p className="text-slate-300">
              Stack: React • Three.js • Fastify • Hindsight • Groq Free Tier
            </p>
            <p className="text-slate-400">Team: Bhavya Gedhala (Hackathon Submission)</p>
            <p>
              <a
                href="https://github.com/bhavyagedhala-eng/Satellite"
                target="_blank"
                rel="noreferrer"
                className="text-[#2DD4BF] hover:underline"
              >
                github.com/bhavyagedhala-eng/Satellite
              </a>
            </p>
          </div>
        </div>
      </footer>
    </section>
  );
}
