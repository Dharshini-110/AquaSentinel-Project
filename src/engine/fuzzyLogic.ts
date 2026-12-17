import { clamp, classifyQualityScore } from './datasets';
import {
  AggregatedPoint,
  ANNMetrics,
  DatasetSample,
  FuzzificationResult,
  FuzzyMFConfig,
  FuzzyOutputLabel,
  FuzzyResult,
  FuzzyRule,
  RuleActivation,
  TrapezoidalParams,
  TriangularParams,
  WaterParameters,
} from './types';

/**
 * Triangular Membership Function μ(x; a, b, c)
 * Handles degenerate edge triangles cleanly when a === b or b === c.
 */
export function triangularMF(x: number, [a, b, c]: TriangularParams): number {
  if (x <= a || x >= c) {
    if (x === b && (a === b || b === c)) return 1;
    return 0;
  }
  if (x === b) return 1;
  if (x < b) {
    return b === a ? 1 : (x - a) / (b - a);
  }
  return c === b ? 1 : (c - x) / (c - b);
}

/**
 * Trapezoidal Membership Function μ(x; a, b, c, d)
 * Supports left-shoulder (a === b) and right-shoulder (c === d) trapezoids.
 */
export function trapezoidalMF(x: number, [a, b, c, d]: TrapezoidalParams): number {
  if (x >= b && x <= c) return 1;
  if (x <= a || x >= d) return 0;
  if (x > a && x < b) {
    return b === a ? 1 : (x - a) / (b - a);
  }
  return d === c ? 1 : (d - x) / (d - c);
}

/**
 * Default scientifically motivated Mamdani membership boundaries.
 * Deliberately slightly conservative/coarse so Genetic Algorithm optimization
 * can genuinely tune transition boundaries against the reference dataset.
 */
export const DEFAULT_FUZZY_MF_CONFIG: FuzzyMFConfig = {
  ph: {
    acidic: [0, 0, 5.2, 6.8],
    neutral: [5.6, 7.2, 8.8],
    alkaline: [7.6, 9.2, 14, 14],
  },
  turbidity: {
    low: [0, 0, 8, 26],
    medium: [12, 38, 65],
    high: [45, 70, 100, 100],
  },
  dissolvedOxygen: {
    low: [0, 0, 3.2, 5.6],
    medium: [4.0, 6.5, 8.8],
    high: [7.2, 9.2, 14, 14],
  },
  temperature: {
    cool: [0, 0, 10, 18],
    normal: [12, 21, 30],
    high: [25, 34, 50, 50],
  },
  conductivity: {
    low: [0, 0, 320, 650],
    medium: [420, 850, 1300],
    high: [1000, 1450, 2000, 2000],
  },
  output: {
    poor: [0, 0, 18, 38],
    moderate: [26, 48, 68],
    good: [56, 73, 88],
    excellent: [78, 90, 100, 100],
  },
};

export function cloneMFConfig(cfg: FuzzyMFConfig): FuzzyMFConfig {
  return JSON.parse(JSON.stringify(cfg)) as FuzzyMFConfig;
}

/**
 * Documented 18-rule Mamdani Fuzzy Rule Base covering all 5 physicochemical inputs.
 * Uses Mamdani MIN for AND, MAX for OR.
 */
export const FUZZY_RULES: FuzzyRule[] = [
  {
    id: 1,
    conditionText: 'IF Turbidity is LOW AND Dissolved Oxygen is HIGH AND pH is NEUTRAL',
    consequent: 'excellent',
    consequentText: 'Water Quality is EXCELLENT',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.low, f.dissolvedOxygen.high, f.ph.neutral),
  },
  {
    id: 2,
    conditionText: 'IF Dissolved Oxygen is HIGH AND Conductivity is LOW AND Temperature is NORMAL',
    consequent: 'excellent',
    consequentText: 'Water Quality is EXCELLENT',
    operator: 'AND',
    evaluate: (f) => Math.min(f.dissolvedOxygen.high, f.conductivity.low, f.temperature.normal),
  },
  {
    id: 3,
    conditionText: 'IF Turbidity is LOW AND Dissolved Oxygen is HIGH AND Temperature is COOL',
    consequent: 'excellent',
    consequentText: 'Water Quality is EXCELLENT',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.low, f.dissolvedOxygen.high, f.temperature.cool),
  },
  {
    id: 4,
    conditionText: 'IF Turbidity is LOW AND Dissolved Oxygen is MEDIUM AND pH is NEUTRAL',
    consequent: 'good',
    consequentText: 'Water Quality is GOOD',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.low, f.dissolvedOxygen.medium, f.ph.neutral),
  },
  {
    id: 5,
    conditionText: 'IF Turbidity is MEDIUM AND Dissolved Oxygen is HIGH AND pH is NEUTRAL',
    consequent: 'good',
    consequentText: 'Water Quality is GOOD',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.medium, f.dissolvedOxygen.high, f.ph.neutral),
  },
  {
    id: 6,
    conditionText: 'IF Dissolved Oxygen is HIGH AND Conductivity is MEDIUM AND pH is NEUTRAL',
    consequent: 'good',
    consequentText: 'Water Quality is GOOD',
    operator: 'AND',
    evaluate: (f) => Math.min(f.dissolvedOxygen.high, f.conductivity.medium, f.ph.neutral),
  },
  {
    id: 7,
    conditionText: 'IF Temperature is NORMAL AND Conductivity is LOW AND pH is NEUTRAL',
    consequent: 'good',
    consequentText: 'Water Quality is GOOD',
    operator: 'AND',
    evaluate: (f) => Math.min(f.temperature.normal, f.conductivity.low, f.ph.neutral),
  },
  {
    id: 8,
    conditionText: 'IF Turbidity is MEDIUM AND Dissolved Oxygen is MEDIUM',
    consequent: 'moderate',
    consequentText: 'Water Quality is MODERATE',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.medium, f.dissolvedOxygen.medium),
  },
  {
    id: 9,
    conditionText: 'IF Turbidity is HIGH AND Dissolved Oxygen is MEDIUM AND pH is NEUTRAL',
    consequent: 'moderate',
    consequentText: 'Water Quality is MODERATE',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.high, f.dissolvedOxygen.medium, f.ph.neutral),
  },
  {
    id: 10,
    conditionText: 'IF Conductivity is HIGH AND Dissolved Oxygen is MEDIUM',
    consequent: 'moderate',
    consequentText: 'Water Quality is MODERATE',
    operator: 'AND',
    evaluate: (f) => Math.min(f.conductivity.high, f.dissolvedOxygen.medium),
  },
  {
    id: 11,
    conditionText: 'IF Temperature is HIGH AND Dissolved Oxygen is MEDIUM',
    consequent: 'moderate',
    consequentText: 'Water Quality is MODERATE',
    operator: 'AND',
    evaluate: (f) => Math.min(f.temperature.high, f.dissolvedOxygen.medium),
  },
  {
    id: 12,
    conditionText: 'IF (pH is ACIDIC OR pH is ALKALINE) AND Dissolved Oxygen is HIGH',
    consequent: 'moderate',
    consequentText: 'Water Quality is MODERATE',
    operator: 'OR',
    evaluate: (f) => Math.min(Math.max(f.ph.acidic, f.ph.alkaline), f.dissolvedOxygen.high),
  },
  {
    id: 13,
    conditionText: 'IF Turbidity is HIGH AND Dissolved Oxygen is HIGH',
    consequent: 'moderate',
    consequentText: 'Water Quality is MODERATE',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.high, f.dissolvedOxygen.high),
  },
  {
    id: 14,
    conditionText: 'IF Turbidity is HIGH AND Dissolved Oxygen is LOW',
    consequent: 'poor',
    consequentText: 'Water Quality is POOR',
    operator: 'AND',
    evaluate: (f) => Math.min(f.turbidity.high, f.dissolvedOxygen.low),
  },
  {
    id: 15,
    conditionText: 'IF Temperature is HIGH AND Dissolved Oxygen is LOW',
    consequent: 'poor',
    consequentText: 'Water Quality is POOR',
    operator: 'AND',
    evaluate: (f) => Math.min(f.temperature.high, f.dissolvedOxygen.low),
  },
  {
    id: 16,
    conditionText: 'IF (pH is ACIDIC OR pH is ALKALINE) AND Dissolved Oxygen is LOW',
    consequent: 'poor',
    consequentText: 'Water Quality is POOR',
    operator: 'OR',
    evaluate: (f) => Math.min(Math.max(f.ph.acidic, f.ph.alkaline), f.dissolvedOxygen.low),
  },
  {
    id: 17,
    conditionText: 'IF Conductivity is HIGH AND (pH is ACIDIC OR pH is ALKALINE)',
    consequent: 'poor',
    consequentText: 'Water Quality is POOR',
    operator: 'OR',
    evaluate: (f) => Math.min(f.conductivity.high, Math.max(f.ph.acidic, f.ph.alkaline)),
  },
  {
    id: 18,
    conditionText: 'IF Dissolved Oxygen is LOW OR (Turbidity is HIGH AND Conductivity is HIGH)',
    consequent: 'poor',
    consequentText: 'Water Quality is POOR',
    operator: 'OR',
    evaluate: (f) =>
      Math.max(f.dissolvedOxygen.low * 0.85, Math.min(f.turbidity.high, f.conductivity.high)),
  },
];

export function fuzzifyInputs(
  params: WaterParameters,
  config: FuzzyMFConfig = DEFAULT_FUZZY_MF_CONFIG
): FuzzificationResult {
  const ph = clamp(params.ph, 0, 14);
  const turb = clamp(params.turbidity, 0, 100);
  const doVal = clamp(params.dissolvedOxygen, 0, 14);
  const temp = clamp(params.temperature, 0, 50);
  const ec = clamp(params.conductivity, 0, 2000);

  return {
    ph: {
      acidic: Number(trapezoidalMF(ph, config.ph.acidic).toFixed(4)),
      neutral: Number(triangularMF(ph, config.ph.neutral).toFixed(4)),
      alkaline: Number(trapezoidalMF(ph, config.ph.alkaline).toFixed(4)),
    },
    turbidity: {
      low: Number(trapezoidalMF(turb, config.turbidity.low).toFixed(4)),
      medium: Number(triangularMF(turb, config.turbidity.medium).toFixed(4)),
      high: Number(trapezoidalMF(turb, config.turbidity.high).toFixed(4)),
    },
    dissolvedOxygen: {
      low: Number(trapezoidalMF(doVal, config.dissolvedOxygen.low).toFixed(4)),
      medium: Number(triangularMF(doVal, config.dissolvedOxygen.medium).toFixed(4)),
      high: Number(trapezoidalMF(doVal, config.dissolvedOxygen.high).toFixed(4)),
    },
    temperature: {
      cool: Number(trapezoidalMF(temp, config.temperature.cool).toFixed(4)),
      normal: Number(triangularMF(temp, config.temperature.normal).toFixed(4)),
      high: Number(trapezoidalMF(temp, config.temperature.high).toFixed(4)),
    },
    conductivity: {
      low: Number(trapezoidalMF(ec, config.conductivity.low).toFixed(4)),
      medium: Number(triangularMF(ec, config.conductivity.medium).toFixed(4)),
      high: Number(trapezoidalMF(ec, config.conductivity.high).toFixed(4)),
    },
  };
}

/**
 * Full Mamdani Fuzzy Inference System:
 * 1. Fuzzification
 * 2. Rule Evaluation (MIN/MAX)
 * 3. Implication (Mamdani Clipping) & Aggregation (MAX)
 * 4. Centroid Defuzzification over [0, 100]
 */
export function runFuzzyInference(
  params: WaterParameters,
  config: FuzzyMFConfig = DEFAULT_FUZZY_MF_CONFIG,
  usedOptimizedMF = false,
  sampleSteps = 100
): FuzzyResult {
  const fuzzification = fuzzifyInputs(params, config);

  const rules: RuleActivation[] = FUZZY_RULES.map((rule) => {
    const strength = Number(clamp(rule.evaluate(fuzzification), 0, 1).toFixed(4));
    return {
      id: rule.id,
      conditionText: rule.conditionText,
      consequent: rule.consequent,
      consequentText: rule.consequentText,
      operator: rule.operator,
      strength,
      active: strength > 0.001,
    };
  });

  // Aggregate firing strength per output linguistic term (MAX across rules)
  const outputStrengths: Record<FuzzyOutputLabel, number> = {
    poor: 0,
    moderate: 0,
    good: 0,
    excellent: 0,
  };

  for (const r of rules) {
    if (r.strength > outputStrengths[r.consequent]) {
      outputStrengths[r.consequent] = r.strength;
    }
  }

  // Build aggregated output curve & compute Centroid Defuzzification
  const aggregatedCurve: AggregatedPoint[] = [];
  let numerator = 0;
  let denominator = 0;
  const dx = 100 / sampleSteps;

  for (let i = 0; i <= sampleSteps; i++) {
    const x = i * dx;
    const poor = Math.min(outputStrengths.poor, trapezoidalMF(x, config.output.poor));
    const moderate = Math.min(outputStrengths.moderate, triangularMF(x, config.output.moderate));
    const good = Math.min(outputStrengths.good, triangularMF(x, config.output.good));
    const excellent = Math.min(
      outputStrengths.excellent,
      trapezoidalMF(x, config.output.excellent)
    );
    const aggregated = Math.max(poor, moderate, good, excellent);

    aggregatedCurve.push({
      x: Number(x.toFixed(1)),
      poor: Number(poor.toFixed(4)),
      moderate: Number(moderate.toFixed(4)),
      good: Number(good.toFixed(4)),
      excellent: Number(excellent.toFixed(4)),
      aggregated: Number(aggregated.toFixed(4)),
    });

    numerator += x * aggregated;
    denominator += aggregated;
  }

  // Fallback to neutral midpoint 50 only if zero rules activated
  const rawScore = denominator > 1e-6 ? numerator / denominator : 50;
  const score = Number(clamp(rawScore, 0, 100).toFixed(2));

  return {
    score,
    classification: classifyQualityScore(score),
    fuzzification,
    rules,
    outputStrengths,
    aggregatedCurve,
    numerator: Number(numerator.toFixed(2)),
    denominator: Number(denominator.toFixed(3)),
    usedOptimizedMF,
  };
}

/**
 * Fast score-only evaluation for Genetic Algorithm fitness loops (50 sample steps for speed + precision)
 */
export function evaluateFuzzyScoreFast(
  params: WaterParameters,
  config: FuzzyMFConfig
): number {
  const f = fuzzifyInputs(params, config);
  let sPoor = 0;
  let sMod = 0;
  let sGood = 0;
  let sExc = 0;

  for (let i = 0; i < FUZZY_RULES.length; i++) {
    const rule = FUZZY_RULES[i];
    const str = rule.evaluate(f);
    if (rule.consequent === 'poor') {
      if (str > sPoor) sPoor = str;
    } else if (rule.consequent === 'moderate') {
      if (str > sMod) sMod = str;
    } else if (rule.consequent === 'good') {
      if (str > sGood) sGood = str;
    } else {
      if (str > sExc) sExc = str;
    }
  }

  let num = 0;
  let den = 0;
  const steps = 50;
  const dx = 100 / steps;

  for (let i = 0; i <= steps; i++) {
    const x = i * dx;
    const p = sPoor > 0 ? Math.min(sPoor, trapezoidalMF(x, config.output.poor)) : 0;
    const m = sMod > 0 ? Math.min(sMod, triangularMF(x, config.output.moderate)) : 0;
    const g = sGood > 0 ? Math.min(sGood, triangularMF(x, config.output.good)) : 0;
    const e = sExc > 0 ? Math.min(sExc, trapezoidalMF(x, config.output.excellent)) : 0;
    const agg = Math.max(p, m, g, e);
    num += x * agg;
    den += agg;
  }

  return den > 1e-6 ? clamp(num / den, 0, 100) : 50;
}

export function evaluateFuzzyDataset(
  samples: DatasetSample[],
  config: FuzzyMFConfig
): ANNMetrics {
  if (samples.length === 0) {
    return { mse: 0, mae: 0, rmse: 0, r2: 0 };
  }
  let sumSq = 0;
  let sumAbs = 0;
  let meanTarget = 0;
  for (const s of samples) meanTarget += s.targetScore;
  meanTarget /= samples.length;

  let ssTot = 0;
  for (const s of samples) {
    const pred = evaluateFuzzyScoreFast(s.params, config);
    const err = pred - s.targetScore;
    sumSq += err * err;
    sumAbs += Math.abs(err);
    const diff = s.targetScore - meanTarget;
    ssTot += diff * diff;
  }

  const mse = sumSq / samples.length;
  const rmse = Math.sqrt(mse);
  const mae = sumAbs / samples.length;
  const r2 = ssTot > 1e-9 ? 1 - sumSq / ssTot : 0;

  return {
    mse: Number(mse.toFixed(3)),
    mae: Number(mae.toFixed(3)),
    rmse: Number(rmse.toFixed(3)),
    r2: Number(r2.toFixed(4)),
  };
}
