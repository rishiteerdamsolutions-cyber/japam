type Props = {
  pct: number;
  done: number;
  target: number;
  complete?: boolean;
};

export function SankalpaProgressBar({ pct, done, target, complete }: Props) {
  const width = Math.max(0, Math.min(100, pct));
  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-[11px] text-amber-100/90 mb-1">
        <span>
          {done.toLocaleString()} / {target.toLocaleString()}
        </span>
        <span className="font-semibold text-amber-300">{width}%</span>
      </div>
      <div
        className="h-3.5 w-full rounded-full bg-black/40 border border-amber-400/40 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            complete ? 'bg-emerald-400' : 'bg-gradient-to-r from-amber-500 to-yellow-300'
          }`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
