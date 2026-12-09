import type { Deity } from '../../data/deities';
import { AccessBadge } from './AccessBadge';

/** Free Devatā pinned to the top of a picker, with the lifetime allowance on the card. */
export function FreeDeityLeadCard({
  deity,
  name,
  badge,
  onClick,
}: {
  deity: Deity;
  name: string;
  badge: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-emerald-500/40 bg-black/40 p-2 text-left hover:border-emerald-400/60"
    >
      <img src={deity.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-white">{name}</span>
        <AccessBadge variant="free" label={badge} size="sm" className="mt-1" />
      </span>
    </button>
  );
}
