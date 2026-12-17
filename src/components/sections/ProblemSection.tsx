import { motion } from 'framer-motion';
import { AlertTriangle, Clock, ExternalLink, FileText, Lock } from 'lucide-react';
import { GlassPanel } from '@/components/ui/GlassPanel';

const EVIDENCE_CARDS = [
  {
    id: 'fact-1',
    tag: 'FACT 01 // LIMITED OPERATIONAL MITIGATION',
    stat: '2 / 26 (8%)',
    title: 'Most operators did not safe or maneuver spacecraft',
    fact: 'A 2026 survey of 26 satellite operators during Solar Cycle 25 found that only 2 operators (8%) placed satellites in safe mode or moved them, despite literature recommending such mitigations.',
    significance:
      'Operators under time pressure often hesitate to trigger costly protective postures without fleet-specific confidence.',
    sourceLabel: 'LaNeve (2026), Space Weather',
    sourceUrl: 'https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2026SW005072',
    accent: 'text-[#F43F5E]',
  },
  {
    id: 'fact-2',
    tag: 'FACT 02 // MANUAL HISTORICAL COMPILATION',
    stat: 'Oct–Nov 2003',
    title: 'Storm responses had to be compiled manually into tables',
    fact: 'After the October–November 2003 storms, spacecraft responses, including which spacecraft were safed and recovery times, had to be compiled manually into tables.',
    significance:
      'Post-storm lessons sit in static spreadsheets and reports rather than living, queryable operational memory.',
    sourceLabel: 'AGU Space Weather (2004)',
    sourceUrl: 'https://agupubs.onlinelibrary.wiley.com/doi/pdfdirect/10.1029/2004SW000064',
    accent: 'text-[#F59E0B]',
  },
  {
    id: 'fact-3',
    tag: 'FACT 03 // INCONSISTENT LESSON TRANSFER',
    stat: 'GAO-02-195',
    title: 'Lack of time prevents capturing and reusing lessons',
    fact: 'GAO found that NASA lacked assurance that lessons learned were applied to future missions, partly because teams lacked sufficient time to capture lessons.',
    significance:
      'Capturing and recalling experience must happen directly inside the operator decision loop, not as an extra paperwork burden.',
    sourceLabel: 'U.S. GAO Report (2002)',
    sourceUrl: 'https://www.gao.gov/assets/gao-02-195.pdf',
    accent: 'text-[#2DD4BF]',
  },
  {
    id: 'fact-4',
    tag: 'FACT 04 // DATA-SHARING LIMITATIONS',
    stat: 'RAND RR560',
    title: 'Commercial anomaly data is rarely shared externally',
    fact: 'Commercial operators may be reluctant to share detailed anomaly data. Therefore, each operator’s own operational history is particularly valuable.',
    significance:
      'A private, operator-scoped memory bank turns an organization’s proprietary storm history into durable decision intelligence.',
    sourceLabel: 'RAND Corporation (2014)',
    sourceUrl: 'https://www.rand.org/pubs/research_reports/RR560.html',
    accent: 'text-[#34D399]',
  },
];

export function ProblemSection() {
  return (
    <section
      id="problem"
      className="relative z-20 mx-auto max-w-7xl px-6 py-24 md:px-12 lg:py-32"
    >
      <div className="max-w-3xl">
        <p className="font-mono text-xs tracking-[0.22em] text-[#F59E0B] uppercase">
          Scene 02 // Why Generic Playbooks Break Under Pressure
        </p>
        <h2 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
          Severe geomagnetic storms are rare. Institutional memory fades between them.
        </h2>
        <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
          When solar wind shocks hit Earth&apos;s magnetosphere, mission teams have minutes to decide
          whether to command{' '}
          <span className="text-white font-medium">safe mode</span>,{' '}
          <span className="text-white font-medium">raise altitude</span>,{' '}
          <span className="text-white font-medium">defer planned maneuvers</span>, or{' '}
          <span className="text-white font-medium">continue monitoring</span>. Yet for any single
          operator, severe storms happen years apart—leaving operational history scattered and hard
          to reuse.
        </p>
      </div>

      {/* Four Approved Evidence Cards */}
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {EVIDENCE_CARDS.map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, delay: idx * 0.08 }}
          >
            <GlassPanel className="flex h-full flex-col justify-between p-6 hover:border-[#2DD4BF]/40">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] tracking-wider text-slate-400">
                    {card.tag}
                  </span>
                  <span className={`font-mono text-sm font-semibold ${card.accent}`}>
                    {card.stat}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold text-white">{card.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{card.fact}</p>
                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    Operational Significance
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{card.significance}</p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-3.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
                  <FileText className="h-3.5 w-3.5" />
                  {card.sourceLabel}
                </span>
                <a
                  href={card.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs text-[#2DD4BF] hover:underline"
                >
                  Source
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </GlassPanel>
          </motion.div>
        ))}
      </div>

      {/* Mini-story: Operator at 3 a.m. (clearly labeled fictional illustrative scenario) */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
        className="mt-10"
      >
        <GlassPanel glow className="border-[#F59E0B]/35 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#F59E0B]" />
              <span className="font-display text-lg font-semibold text-white">
                &ldquo;Operator at 3 a.m.&rdquo;
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-1 font-mono text-[11px] text-[#FCD34D]">
              <AlertTriangle className="h-3 w-3" />
              FICTIONAL ILLUSTRATIVE SCENARIO
            </span>
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-3 text-sm leading-relaxed text-slate-300">
              <p>
                At 03:14 UTC, space-weather telemetry upgrades an incoming geomagnetic storm to{' '}
                <strong className="text-[#FDA4AF]">G4 (Kp 8)</strong>. An on-call flight director is
                watching a mixed LEO fleet of <strong className="text-white">12 spacecraft</strong>{' '}
                across three bus families and multiple orbital altitudes.
              </p>
              <p>
                The generic mission playbook recommends a blanket posture—either risking preventable
                star-tracker dropouts on vulnerable buses or safing high-value imaging payloads that
                actually held steady during earlier storms. What the playbook lacks is the lived
                memory of <strong className="text-[#2DD4BF]">THIS</strong> fleet.
              </p>
            </div>
            <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#05070D]/80 p-4">
              <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
                <Lock className="h-3.5 w-3.5 text-[#2DD4BF]" />
                OPERATOR-SCOPED MEMORY
              </div>
              <p className="mt-2 font-mono text-xs leading-relaxed text-slate-300">
                Fleet: 12 LEO Spacecraft
                <br />
                Buses: A, B, C
                <br />
                Forecast: Upgraded to G4
                <br />
                Decision Window: Urgent
              </p>
            </div>
          </div>
        </GlassPanel>
      </motion.div>
    </section>
  );
}
