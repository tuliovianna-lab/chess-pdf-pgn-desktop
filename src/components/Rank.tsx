import { cn } from "cn";

/** Progress drawn as a rank of the board. Without a value, nothing is known yet. */
export function Rank({ value, label }: { value: number | null; label: string }) {
  const percent = value === null ? undefined : Math.round(100 * value);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="rank @container h-2.5 overflow-hidden rounded-[3px]"
    >
      <div className={cn("rank-on h-full", value === null && "rank-walk")} style={{ width: value === null ? undefined : `${percent}%` }} />
    </div>
  );
}
