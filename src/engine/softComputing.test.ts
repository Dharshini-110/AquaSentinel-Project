import assert from 'node:assert/strict';
import {
  DATASETS,
  DEFAULT_PARAMETERS,
  normalizeParameters,
  SCENARIO_PRESETS,
  validateParameters,
} from './datasets';
import {
  DEFAULT_FUZZY_MF_CONFIG,
  runFuzzyInference,
  trapezoidalMF,
  triangularMF,
} from './fuzzyLogic';
import {
  createInitialPopulation,
  decodeGenesToMFConfig,
  DEFAULT_GA_CONFIG,
  evolveOneGeneration,
  repairChromosome,
} from './geneticAlgorithm';
import { runHybridAssessment } from './hybridEngine';
import {
  evaluateANN,
  forwardPass,
  initializeANNWeights,
  trainOneEpoch,
} from './neuralNetwork';

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

// 1. Water Simulator Validation & Normalization
runTest('Simulator validation catches out-of-range and NaN inputs', () => {
  assert.equal(validateParameters(DEFAULT_PARAMETERS).length, 0);
  assert.ok(validateParameters({ ...DEFAULT_PARAMETERS, ph: 15.5 }).length > 0);
  assert.ok(validateParameters({ ...DEFAULT_PARAMETERS, turbidity: -2 }).length > 0);
  assert.ok(validateParameters({ ...DEFAULT_PARAMETERS, conductivity: Number.NaN }).length > 0);

  const norm = normalizeParameters({
    ph: 14,
    turbidity: 100,
    dissolvedOxygen: 14,
    temperature: 50,
    conductivity: 2000,
  });
  assert.deepEqual(norm, [1, 1, 1, 1, 1]);
});

// 2. Fuzzy Logic Membership Functions & Mamdani Inference
runTest('Triangular and Trapezoidal membership functions satisfy mathematical boundaries', () => {
  assert.equal(triangularMF(7.2, [5.6, 7.2, 8.8]), 1);
  assert.equal(triangularMF(5.6, [5.6, 7.2, 8.8]), 0);
  assert.equal(triangularMF(8.8, [5.6, 7.2, 8.8]), 0);
  assert.ok(Math.abs(triangularMF(6.4, [5.6, 7.2, 8.8]) - 0.5) < 1e-6);

  assert.equal(trapezoidalMF(0, [0, 0, 5.2, 6.8]), 1);
  assert.equal(trapezoidalMF(5.2, [0, 0, 5.2, 6.8]), 1);
  assert.ok(Math.abs(trapezoidalMF(6.0, [0, 0, 5.2, 6.8]) - 0.5) < 1e-6);
  assert.equal(trapezoidalMF(6.8, [0, 0, 5.2, 6.8]), 0);
});

runTest('Mamdani Fuzzy inference distinguishes clean water from industrial contamination', () => {
  const clean = SCENARIO_PRESETS.find((s) => s.id === 'clean')!.params;
  const industrial = SCENARIO_PRESETS.find((s) => s.id === 'industrial')!.params;

  const cleanRes = runFuzzyInference(clean, DEFAULT_FUZZY_MF_CONFIG);
  const indRes = runFuzzyInference(industrial, DEFAULT_FUZZY_MF_CONFIG);

  assert.ok(cleanRes.score >= 75, `Expected clean water Fuzzy score >= 75, got ${cleanRes.score}`);
  assert.ok(indRes.score <= 35, `Expected industrial Fuzzy score <= 35, got ${indRes.score}`);
  assert.ok(cleanRes.denominator > 0);
  assert.ok(cleanRes.rules.some((r) => r.active));
});

// 3. Artificial Neural Network Forward Pass, Backprop & Held-Out Test Metrics
runTest('ANN training reduces MSE loss and achieves strong R² on held-out test split', () => {
  const split = DATASETS.standard;
  let weights = initializeANNWeights(4201);
  const initEval = evaluateANN(weights, split.test, 'tanh');

  for (let e = 1; e <= 160; e++) {
    const step = trainOneEpoch(weights, split.train, 0.25, 'tanh', e);
    weights = step.weights;
  }

  const finalEval = evaluateANN(weights, split.test, 'tanh');
  assert.ok(
    finalEval.normalizedMse < initEval.normalizedMse,
    `Expected test MSE to drop (${initEval.normalizedMse} -> ${finalEval.normalizedMse})`
  );
  assert.ok(finalEval.metrics.r2 > 0.75, `Expected held-out test R² > 0.75, got ${finalEval.metrics.r2}`);

  const fp = forwardPass(DEFAULT_PARAMETERS, weights, 'tanh');
  assert.ok(fp.predictedScore >= 0 && fp.predictedScore <= 100);
  assert.equal(fp.hiddenActivations.length, 8);
});

// 4. Genetic Algorithm Chromosome Repair, Selection, Crossover, Mutation & Elitism
runTest('GA enforces valid membership ordering and preserves monotonic elite fitness', () => {
  const invalidGenes = [9.5, 8.9, 6.2, 5.0, 4.0, 90, 10, 5, 11, 2, 3, 40, 10, 5000];
  const repaired = repairChromosome(invalidGenes);
  const decoded = decodeGenesToMFConfig(repaired);

  // Verify a <= b <= c for triangular MFs and a <= b <= c <= d for trapezoidal MFs
  assert.ok(decoded.ph.neutral[0] < decoded.ph.neutral[1]);
  assert.ok(decoded.ph.neutral[1] < decoded.ph.neutral[2]);
  assert.ok(decoded.turbidity.low[2] <= decoded.turbidity.low[3]);
  assert.ok(decoded.dissolvedOxygen.medium[0] < decoded.dissolvedOxygen.medium[1]);
  assert.ok(decoded.dissolvedOxygen.medium[1] < decoded.dissolvedOxygen.medium[2]);

  const evalSubset = DATASETS.standard.train.slice(0, 40);
  let pop = createInitialPopulation({ ...DEFAULT_GA_CONFIG, populationSize: 16 }, evalSubset, 7731);
  const gen0Best = pop[0].fitness;

  for (let g = 1; g <= 5; g++) {
    const res = evolveOneGeneration(pop, { ...DEFAULT_GA_CONFIG, populationSize: 16 }, evalSubset, g);
    pop = res.population;
    assert.ok(res.best.fitness >= gen0Best, 'Elitism must keep best fitness non-decreasing');
    assert.equal(res.operatorSnapshot.offspringAfterMutation.length, 14);
  }
});

// 5. Hybrid Engine Weighted Fusion & Reproducibility
runTest('Hybrid engine computes exact weighted fusion and reproducible outputs', () => {
  const weights = initializeANNWeights(4201);
  const runA = runHybridAssessment({
    params: DEFAULT_PARAMETERS,
    activeFuzzyConfig: DEFAULT_FUZZY_MF_CONFIG,
    usedOptimizedMF: false,
    annWeights: weights,
    annActivation: 'tanh',
    fuzzyWeight: 0.4,
    annWeight: 0.6,
  });
  const runB = runHybridAssessment({
    params: DEFAULT_PARAMETERS,
    activeFuzzyConfig: DEFAULT_FUZZY_MF_CONFIG,
    usedOptimizedMF: false,
    annWeights: weights,
    annActivation: 'tanh',
    fuzzyWeight: 0.4,
    annWeight: 0.6,
  });

  const expectedHybrid = Number((0.4 * runA.fuzzyScore + 0.6 * runA.annScore).toFixed(2));
  assert.ok(Math.abs(runA.hybridScore - expectedHybrid) <= 0.02);
  assert.equal(runA.hybridScore, runB.hybridScore);
  assert.equal(runA.classification, runB.classification);
});

console.log('All AquaSentinel Soft Computing unit tests passed.');
