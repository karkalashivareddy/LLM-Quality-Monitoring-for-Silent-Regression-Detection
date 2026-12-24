export interface PairedObservation {
  id: string;
  baseline: number;
  candidate: number;
}

export type DemoVerdict = "PASS" | "REGRESSION" | "IMPROVEMENT" | "INCONCLUSIVE";

export interface DemoAnalysis {
  observations: PairedObservation[];
  differences: number[];
  baselineMean: number;
  candidateMean: number;
  meanDifference: number;
  ciLower: number;
  ciUpper: number;
  pValue: number;
  sampleSize: number;
  bootstrapResamples: number;
  permutations: number;
  seed: number;
  tolerance: number;
  verdict: DemoVerdict;
}

const baselineScores = [
  0.82, 0.91, 0.88, 0.94, 0.86, 0.90, 0.92, 0.87,
  0.95, 0.89, 0.84, 0.93, 0.88, 0.90, 0.96, 0.85,
  0.91, 0.87, 0.94, 0.89, 0.83, 0.92, 0.90, 0.95,
];

const candidateDifferences = [
  -0.11, -0.08, -0.09, -0.10, -0.06, -0.12, -0.08, -0.09,
  -0.13, -0.07, -0.10, -0.08, -0.11, -0.09, -0.12, -0.06,
  -0.10, -0.07, -0.12, -0.08, -0.09, -0.11, -0.07, -0.10,
];

const BOOTSTRAP_RESAMPLES = 10_000;
const PERMUTATIONS = 20_000;
const SEED = 12_345;
const ALPHA = 0.05;
const TOLERANCE = 0.03;

/** java.util.Random's 48-bit generator, used to match the backend seeded sampling sequence. */
class JavaRandom {
  private seed: bigint;
  private static readonly multiplier = 0x5deece66d;
  private static readonly addend = 0xb;
  private static readonly mask = (1n << 48n) - 1n;

  constructor(seed: number) {
    this.seed = (BigInt(seed) ^ BigInt(JavaRandom.multiplier)) & JavaRandom.mask;
  }

  private next(bits: number): number {
    this.seed = (this.seed * BigInt(JavaRandom.multiplier) + BigInt(JavaRandom.addend)) & JavaRandom.mask;
    return Number(this.seed >> BigInt(48 - bits));
  }

  nextInt(bound: number): number {
    if (!Number.isInteger(bound) || bound <= 0) throw new Error("Bound must be a positive integer");
    if ((bound & -bound) === bound) return Math.floor((bound * this.next(31)) / 0x80000000);

    let bits: number;
    let value: number;
    do {
      bits = this.next(31);
      value = bits % bound;
    } while (((bits - value + (bound - 1)) | 0) < 0);
    return value;
  }

  nextBoolean(): boolean {
    return this.next(1) !== 0;
  }
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function pairedBootstrapInterval(differences: readonly number[], resamples: number, seed: number): [number, number] {
  const random = new JavaRandom(seed);
  const bootstrapMeans = Array.from({ length: resamples }, () => {
    let sum = 0;
    for (let index = 0; index < differences.length; index += 1) {
      sum += differences[random.nextInt(differences.length)];
    }
    return sum / differences.length;
  }).sort((left, right) => left - right);

  // Match PairedBootstrap.bootstrapCi's percentile index convention exactly.
  const lower = bootstrapMeans[Math.ceil(0.025 * resamples) - 1];
  const upper = bootstrapMeans[Math.floor(0.975 * resamples) - 1];
  return [lower, upper];
}

function pairedPermutationPValue(differences: readonly number[], permutations: number, seed: number): number {
  const observed = Math.abs(mean(differences));
  const random = new JavaRandom(seed);
  let atLeastAsExtreme = 0;

  for (let sample = 0; sample < permutations; sample += 1) {
    let sum = 0;
    for (const difference of differences) sum += random.nextBoolean() ? difference : -difference;
    if (Math.abs(sum / differences.length) >= observed) atLeastAsExtreme += 1;
  }

  return (atLeastAsExtreme + 1) / (permutations + 1);
}

/** Recomputes the public, fixed illustrative data using the backend's single-metric continuous method. */
export function calculateObservatoryDemo(): DemoAnalysis {
  const observations = baselineScores.map((baseline, index) => ({
    id: `case-${String(index + 1).padStart(2, "0")}`,
    baseline,
    candidate: baseline + candidateDifferences[index],
  }));
  const baseline = observations.map((observation) => observation.baseline);
  const candidate = observations.map((observation) => observation.candidate);
  const differences = observations.map((observation) => observation.candidate - observation.baseline);
  const meanDifference = mean(differences);
  const [ciLower, ciUpper] = pairedBootstrapInterval(differences, BOOTSTRAP_RESAMPLES, SEED);
  const pValue = pairedPermutationPValue(differences, PERMUTATIONS, SEED);
  const statisticallySignificant = pValue <= ALPHA;
  const practicallySignificant = Math.abs(meanDifference) > TOLERANCE;
  const intervalWithinTolerance = ciLower >= -TOLERANCE && ciUpper <= TOLERANCE;
  const adverseDirection = meanDifference < 0; // Higher quality scores are better.

  let verdict: DemoVerdict;
  if (statisticallySignificant && practicallySignificant) {
    verdict = adverseDirection ? "REGRESSION" : "IMPROVEMENT";
  } else if (intervalWithinTolerance) {
    verdict = "PASS";
  } else {
    verdict = "INCONCLUSIVE";
  }

  return {
    observations,
    differences,
    baselineMean: mean(baseline),
    candidateMean: mean(candidate),
    meanDifference,
    ciLower,
    ciUpper,
    pValue,
    sampleSize: observations.length,
    bootstrapResamples: BOOTSTRAP_RESAMPLES,
    permutations: PERMUTATIONS,
    seed: SEED,
    tolerance: TOLERANCE,
    verdict,
  };
}
