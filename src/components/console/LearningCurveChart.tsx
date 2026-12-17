import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts';
import type { StormLearningPoint } from '@shared/types';
import { GlassPanel } from '@/components/ui/GlassPanel';

interface LearningCurveChartProps {
  data: StormLearningPoint[];
}

export function LearningCurveChart({ data }: LearningCurveChartProps) {
  return (
    <GlassPanel glow className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#2DD4BF] uppercase">
            Operational Learning Curve (Storms 1–5)
          </p>
          <h3 className="font-display text-base font-semibold text-white">
            Computed from Ground-Truth Evaluations &amp; Retained Decisions
          </h3>
        </div>
        <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-1 font-mono text-[10px] text-[#FCD34D]">
          SYNTHETIC SCENARIO — NOT REAL-WORLD VALIDATION
        </span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div className="h-[240px]">
          <p className="mb-2 font-mono text-[11px] text-slate-400">
            Decision Alignment Score (%) — Storm Memory vs Memoryless Baseline
          </p>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="storm_name" stroke="#94A3B8" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A101E',
                  border: '1px solid rgba(45,212,191,0.35)',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Line
                type="monotone"
                dataKey="decision_alignment_pct"
                name="Storm Memory Alignment %"
                stroke="#34D399"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#34D399' }}
              />
              <Line
                type="monotone"
                dataKey="memoryless_alignment_pct"
                name="Memoryless Baseline %"
                stroke="#F43F5E"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 3, fill: '#F43F5E' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="h-[240px]">
          <p className="mb-2 font-mono text-[11px] text-slate-400">
            Operational Mitigations (Safings Avoided &amp; Anomalies Pre-empted)
          </p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="storm_name" stroke="#94A3B8" fontSize={11} />
              <YAxis domain={[0, 12]} stroke="#94A3B8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A101E',
                  border: '1px solid rgba(45,212,191,0.35)',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar
                dataKey="unnecessary_safings_avoided"
                name="Unnecessary Safings Avoided"
                fill="#2DD4BF"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="anomalies_preempted"
                name="Anomalies Pre-empted"
                fill="#F59E0B"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </GlassPanel>
  );
}
