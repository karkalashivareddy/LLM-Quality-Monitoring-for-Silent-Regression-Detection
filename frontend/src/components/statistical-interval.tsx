type StatisticalIntervalProps = {
  label: string;
  estimate: number;
  lower: number;
  upper: number;
  tolerance?: number;
  unit?: string;
  decision?: string;
};

function finite(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value);
}

function format(value: number, unit: string) {
  const suffix = unit && !unit.startsWith(" ") && !/^[%°]/.test(unit) ? ` ${unit}` : unit;
  return `${value > 0 ? "+" : ""}${value.toFixed(3)}${suffix}`;
}

/** A zero-centered interval plot whose geometry is derived only from the supplied report values. */
export function StatisticalInterval({ label, estimate, lower, upper, tolerance, unit = "", decision }: StatisticalIntervalProps) {
  if (![estimate, lower, upper].every(Number.isFinite)) return <p className="text-sm text-muted-foreground">Statistical interval unavailable.</p>;
  const extent = Math.max(Math.abs(estimate), Math.abs(lower), Math.abs(upper), finite(tolerance) ? Math.abs(tolerance) : 0, 0.001) * 1.18;
  const position = (value: number) => Math.max(0, Math.min(100, ((value + extent) / (2 * extent)) * 100));
  const ticks = [-extent, -extent / 2, 0, extent / 2, extent];
  return <figure className="min-w-0" aria-label={`${label}: difference ${format(estimate, unit)}, confidence interval ${format(lower, unit)} to ${format(upper, unit)}${finite(tolerance) ? `, practical tolerance plus or minus ${tolerance.toFixed(3)}${unit}` : ""}${decision ? `, decision ${decision}` : ""}`}>
    <div className="relative mt-4 h-9" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
      {finite(tolerance) && [-tolerance, tolerance].map((value) => <div key={value} className="absolute inset-y-1 left-0 border-l border-dashed border-inconclusive/80" style={{ left: `${position(value)}%` }} />)}
      <div className="absolute inset-y-0 left-0 border-l border-foreground/70" style={{ left: `${position(0)}%` }} />
      <div className={`absolute top-1/2 h-1 -translate-y-1/2 ${decision === "REGRESSION" ? "bg-regression" : decision === "IMPROVEMENT" ? "bg-ok" : "bg-primary"}`} style={{ left: `${position(lower)}%`, width: `${Math.max(0, position(upper) - position(lower))}%` }} />
      <div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-background bg-foreground" style={{ left: `${position(estimate)}%` }} />
    </div>
    <div className="relative h-5 font-mono text-[0.68rem] text-muted-foreground" aria-hidden="true">
      {ticks.map((tick, index) => <span key={index} className={`absolute top-0 whitespace-nowrap ${index === 0 ? "" : index === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"} ${index === 1 || index === 3 ? "hidden sm:block" : ""}`} style={{ left: `${position(tick)}%` }}>{tick.toFixed(2)}</span>)}
    </div>
    <figcaption className="sr-only">{label}: estimate {format(estimate, unit)}; interval {format(lower, unit)} to {format(upper, unit)}; zero indicates no change. Dashed marks show practical tolerance where configured.</figcaption>
  </figure>;
}
