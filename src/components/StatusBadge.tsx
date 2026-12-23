import type { ClaimStatus, GameStatus } from '../types/tambola';

export function GameStatusBadge({ status }: { status: GameStatus }) {
  const map: Record<GameStatus, { label: string; classes: string; dot: string }> = {
    upcoming: {
      label: 'Upcoming',
      classes: 'bg-[#D5B16C]/20 text-[#E8CF99] border-[#D5B16C]/40',
      dot: 'bg-[#E8CF99]',
    },
    live: {
      label: 'LIVE NOW',
      classes: 'bg-[#A62E36]/90 text-[#FFF7E9] border-[#E8CF99]/50',
      dot: 'bg-[#FFF7E9] animate-pulse',
    },
    paused: {
      label: 'Paused',
      classes: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
      dot: 'bg-amber-300',
    },
    completed: {
      label: 'Completed',
      classes: 'bg-[#1D604B]/60 text-[#FFF7E9] border-[#D5B16C]/30',
      dot: 'bg-[#D5B16C]',
    },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${cfg.classes}`}
    >
      <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const map: Record<ClaimStatus, { label: string; classes: string }> = {
    pending: {
      label: 'Pending Review',
      classes: 'bg-amber-100 text-amber-800 border-amber-300',
    },
    verified: {
      label: 'Verified Winner',
      classes: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    },
    rejected: {
      label: 'Rejected',
      classes: 'bg-red-100 text-red-800 border-red-300',
    },
  };
  const cfg = map[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}
