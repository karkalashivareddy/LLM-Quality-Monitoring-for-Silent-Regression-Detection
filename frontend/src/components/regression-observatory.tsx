import type { DemoAnalysis } from "@/lib/observatory-demo";

const scoreMin = 0.65;
const scoreMax = 1;
const binCount = 10;
const differenceMin = -0.15;
const differenceMax = 0.05;

function histogram(values: number[]): number[] {
  const bins = Array.from({ length: binCount }, () => 0);
  for (const value of values) {
    const index = Math.min(binCount - 1, Math.max(0, Math.floor(((value - scoreMin) / (scoreMax - scoreMin)) * binCount)));
    bins[index] += 1;
  }
  return bins;
}

function scoreX(value: number): number {
  return 60 + ((value - scoreMin) / (scoreMax - scoreMin)) * 640;
}

function differenceX(value: number): number {
  return 60 + ((value - differenceMin) / (differenceMax - differenceMin)) * 640;
}

function pairedX(value: number): number {
  return 60 + ((value - scoreMin) / (scoreMax - scoreMin)) * 290;
}

function pairedY(value: number): number {
  return 360 - ((value - scoreMin) / (scoreMax - scoreMin)) * 130;
}

export function RegressionObservatory({ analysis, revision }: { analysis: DemoAnalysis; revision: number }) {
  const baselineBins = histogram(analysis.observations.map(({ baseline }) => baseline));
  const candidateBins = histogram(analysis.observations.map(({ candidate }) => candidate));
  const maxCount = Math.max(...baselineBins, ...candidateBins, 1);
  const barGroupWidth = 640 / binCount;
  const intervalX = differenceX(analysis.ciLower);
  const intervalEndX = differenceX(analysis.ciUpper);
  const meanX = differenceX(analysis.meanDifference);
  const thresholdX = differenceX(-analysis.tolerance);
  const positiveThresholdX = differenceX(analysis.tolerance);
  const differenceTicks = [-0.15, -0.1, -0.05, 0, 0.05];
  const scoreTicks = [0.65, 0.75, 0.85, 0.95, 1];

  return (
    <figure className="observatory-reveal min-w-0 rounded-xl border border-border bg-card p-4 sm:p-5" key={revision}>
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold text-foreground">Regression Observatory</span>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
          Illustrative sample data
        </span>
      </figcaption>
      <p className="mb-3 text-xs text-muted-foreground">24 paired answer-quality scores · higher is better · candidate minus baseline</p>

      <div className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" role="region" aria-label="Scrollable statistical artwork" tabIndex={0}>
      <svg
        className="h-auto w-full min-w-[620px] sm:min-w-0"
        viewBox="0 0 760 500"
        role="img"
        aria-labelledby="observatory-title"
        aria-describedby="observatory-description"
      >
        <title id="observatory-title">Paired baseline and candidate quality observations</title>
        <desc id="observatory-description">
          Histograms compare 24 illustrative baseline and candidate scores. A paired scatter plot shows candidate observations below the equality line. The lower interval plot shows a seeded 95 percent paired bootstrap interval and the configured negative tolerance threshold.
        </desc>

        <text x="60" y="25" fill="#17231E" fontSize="13" fontWeight="600">Score distributions</text>
        <rect x="500" y="13" width="10" height="10" rx="2" fill="#526158" />
        <text x="516" y="22" fill="#526158" fontSize="11">Baseline</text>
        <rect x="590" y="13" width="10" height="10" rx="2" fill="#286345" />
        <text x="606" y="22" fill="#526158" fontSize="11">Candidate</text>

        {baselineBins.map((count, index) => {
          const groupX = 60 + index * barGroupWidth;
          const baselineHeight = (count / maxCount) * 78;
          const candidateHeight = (candidateBins[index] / maxCount) * 78;
          return (
            <g key={`bin-${index}`}>
              <rect x={groupX + 3} y={170 - baselineHeight} width={barGroupWidth * 0.42} height={baselineHeight} rx="2" fill="#526158" fillOpacity="0.62" />
              <rect x={groupX + barGroupWidth * 0.48} y={170 - candidateHeight} width={barGroupWidth * 0.42} height={candidateHeight} rx="2" fill="#286345" fillOpacity="0.82" />
            </g>
          );
        })}
        <line x1="60" y1="171" x2="700" y2="171" stroke="#A9AD99" />
        {scoreTicks.map((tick) => (
          <g key={`score-tick-${tick}`}>
            <line x1={scoreX(tick)} y1="171" x2={scoreX(tick)} y2="176" stroke="#526158" />
            <text x={scoreX(tick)} y="190" textAnchor="middle" fill="#526158" fontSize="10">{tick.toFixed(2)}</text>
          </g>
        ))}
        <text x="700" y="207" textAnchor="end" fill="#526158" fontSize="10">quality score</text>

        <text x="60" y="218" fill="#17231E" fontSize="13" fontWeight="600">Paired observations</text>
        <line x1="60" y1="360" x2="350" y2="230" stroke="#526158" strokeDasharray="4 5" />
        {analysis.observations.map(({ id, baseline, candidate }) => (
          <g key={id}>
            <line x1={pairedX(baseline)} y1={pairedY(baseline)} x2={pairedX(baseline)} y2={pairedY(candidate)} stroke="#286345" strokeOpacity="0.38" />
            <circle cx={pairedX(baseline)} cy={pairedY(candidate)} r="3.3" fill="#286345" stroke="#FCF8EF" strokeWidth="1" />
          </g>
        ))}
        <line x1="60" y1="360" x2="350" y2="360" stroke="#A9AD99" />
        <line x1="60" y1="230" x2="60" y2="360" stroke="#A9AD99" />
        <text x="205" y="378" textAnchor="middle" fill="#526158" fontSize="10">Baseline score</text>
        <text x="43" y="295" textAnchor="middle" fill="#526158" fontSize="10" transform="rotate(-90 43 295)">Candidate score</text>
        <text x="370" y="252" fill="#526158" fontSize="11">Each point is one paired case.</text>
        <text x="370" y="271" fill="#526158" fontSize="11">The dashed line marks no change.</text>
        <text x="370" y="290" fill="#526158" fontSize="11">Points below it have lower candidate scores.</text>
        <text x="370" y="329" fill="#526158" fontSize="10">Pairs stay linked; the test uses their differences.</text>

        <text x="60" y="414" fill="#17231E" fontSize="13" fontWeight="600">Mean paired difference and 95% bootstrap interval</text>
        <rect x={thresholdX} y="429" width={positiveThresholdX - thresholdX} height="32" fill="#B42E20" fillOpacity="0.08" />
        <line x1={thresholdX} y1="425" x2={thresholdX} y2="464" stroke="#B42E20" strokeDasharray="3 3" />
        <line x1={positiveThresholdX} y1="425" x2={positiveThresholdX} y2="464" stroke="#B42E20" strokeDasharray="3 3" />
        <line x1={differenceX(0)} y1="425" x2={differenceX(0)} y2="464" stroke="#526158" strokeOpacity="0.72" />
        <line x1={intervalX} y1="445" x2={intervalEndX} y2="445" stroke="#286345" strokeWidth="5" strokeLinecap="round" />
        <line x1={intervalX} y1="437" x2={intervalX} y2="453" stroke="#286345" strokeWidth="2" />
        <line x1={intervalEndX} y1="437" x2={intervalEndX} y2="453" stroke="#286345" strokeWidth="2" />
        <circle cx={meanX} cy="445" r="5" fill="#17231E" stroke="#FCF8EF" strokeWidth="2" />
        {differenceTicks.map((tick) => (
          <g key={`difference-tick-${tick}`}>
            <line x1={differenceX(tick)} y1="465" x2={differenceX(tick)} y2="470" stroke="#526158" />
            <text x={differenceX(tick)} y="486" textAnchor="middle" fill="#526158" fontSize="10">{tick > 0 ? "+" : ""}{tick.toFixed(2)}</text>
          </g>
        ))}
        <text x={thresholdX - 5} y="428" textAnchor="end" fill="#B42E20" fontSize="9">− tolerance</text>
        <text x={positiveThresholdX + 5} y="428" fill="#B42E20" fontSize="9">+ tolerance</text>
        <text x={differenceX(0) + 5} y="428" fill="#526158" fontSize="9">0</text>
      </svg>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground sm:hidden">Swipe the chart horizontally to inspect its labels.</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        The forest interval is the seeded paired-bootstrap result. Vermilion rules mark the configured tolerance; the ink marker is the observed mean difference.
      </p>
    </figure>
  );
}
