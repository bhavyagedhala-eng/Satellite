import { clsx } from 'clsx';
import type { PostureAction, StormLevel } from '@shared/types';

export function PostureBadge({ action }: { action: PostureAction }) {
  const styles: Record<PostureAction, { bg: string; label: string }> = {
    MONITOR: {
      bg: 'bg-[#34D399]/15 text-[#6EE7B7] border-[#34D399]/35',
      label: 'MONITOR',
    },
    DEFER_MANEUVERS: {
      bg: 'bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/40',
      label: 'DEFER MANEUVERS',
    },
    SAFE_MODE: {
      bg: 'bg-[#F43F5E]/18 text-[#FDA4AF] border-[#F43F5E]/45',
      label: 'SAFE MODE',
    },
    RAISE_ALTITUDE: {
      bg: 'bg-[#2DD4BF]/18 text-[#5EEAD4] border-[#2DD4BF]/45',
      label: 'RAISE ALTITUDE',
    },
  };

  const s = styles[action];
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-wide',
        s.bg
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {s.label}
    </span>
  );
}

export function StormLevelBadge({ level }: { level: StormLevel }) {
  const styles: Record<StormLevel, string> = {
    G2: 'bg-[#2DD4BF]/15 text-[#5EEAD4] border-[#2DD4BF]/35',
    G3: 'bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/40',
    G4: 'bg-[#F43F5E]/20 text-[#FDA4AF] border-[#F43F5E]/45',
    'G4/G5-class': 'bg-[#F43F5E]/30 text-rose-200 border-[#F43F5E]/65 shadow-[0_0_16px_rgba(244,63,94,0.3)]',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold',
        styles[level]
      )}
    >
      {level}
    </span>
  );
}
