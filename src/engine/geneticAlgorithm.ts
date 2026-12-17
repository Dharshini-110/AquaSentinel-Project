import { clamp, createSeededRandom } from './datasets';
import {
  DEFAULT_FUZZY_MF_CONFIG,
  evaluateFuzzyDataset,
  evaluateFuzzyScoreFast,
} from './fuzzyLogic';
import {
  DatasetSample,
  FuzzyMFConfig,
  GAChromosome,
  GAConfig,
  GAGeneDefinition,
  GAOperatorSnapshot,
  GASelectionMethod,
} from './types';

export const DEFAULT_GA_CONFIG: GAConfig = {
  populationSize: 28,
  generations: 35,
  mutationRate: 0.18,
  crossoverRate: 0.8,
  elitismCount: 3,
  selectionMethod: 'tournament',
};

/**
 * 14 real-valued genes representing key membership-function transition boundaries
 * across all 5 water-quality input variables.
 */
export const GA_GENE_DEFINITIONS: GAGeneDefinition[] = [
  { index: 0, name: 'pH Acidic Shoulder', parameter: 'pH', min: 3.5, max: 6.2, unit: 'pH' },
  { index: 1, name: 'pH Neutral Left', parameter: 'pH', min: 5.0, max: 7.0, unit: 'pH' },
  { index: 2, name: 'pH Neutral Peak', parameter: 'pH', min: 6.7, max: 7.8, unit: 'pH' },
  { index: 3, name: 'pH Neutral Right', parameter: 'pH', min: 7.5, max: 9.4, unit: 'pH' },
  { index: 4, name: 'pH Alkaline Shoulder', parameter: 'pH', min: 8.2, max: 10.8, unit: 'pH' },
  { index: 5, name: 'Turbidity Low Upper', parameter: 'Turbidity', min: 10, max: 38, unit: 'NTU' },
  { index: 6, name: 'Turbidity Med Peak', parameter: 'Turbidity', min: 22, max: 58, unit: 'NTU' },
  { index: 7, name: 'Turbidity High Start', parameter: 'Turbidity', min: 35, max: 78, unit: 'NTU' },
  { index: 8, name: 'DO Low Upper', parameter: 'DO', min: 3.0, max: 6.2, unit: 'mg/L' },
  { index: 9, name: 'DO Med Peak', parameter: 'DO', min: 5.0, max: 8.0, unit: 'mg/L' },
  { index: 10, name: 'DO High Shoulder', parameter: 'DO', min: 7.2, max: 11.2, unit: 'mg/L' },
  { index: 11, name: 'Temp Normal Peak', parameter: 'Temp', min: 14, max: 25, unit: '°C' },
  { index: 12, name: 'Temp High Start', parameter: 'Temp', min: 22, max: 36, unit: '°C' },
  { index: 13, name: 'EC Med Peak', parameter: 'EC', min: 520, max: 1250, unit: 'µS/cm' },
];

export function encodeMFConfigToGenes(cfg: FuzzyMFConfig): number[] {
  return [
    cfg.ph.acidic[2],
    cfg.ph.neutral[0],
    cfg.ph.neutral[1],
    cfg.ph.neutral[2],
    cfg.ph.alkaline[1],
    cfg.turbidity.low[3],
    cfg.turbidity.medium[1],
    cfg.turbidity.high[0],
    cfg.dissolvedOxygen.low[3],
    cfg.dissolvedOxygen.medium[1],
    cfg.dissolvedOxygen.high[1],
    cfg.temperature.normal[1],
    cfg.temperature.high[0],
    cfg.conductivity.medium[1],
  ];
}

/**
 * Enforces strict mathematical ordering and physical domain bounds on a chromosome
 * so decoded membership functions are always valid (a <= b <= c <= d).
 */
export function repairChromosome(raw: number[]): number[] {
  const g = raw.map((v, idx) =>
    clamp(v, GA_GENE_DEFINITIONS[idx].min, GA_GENE_DEFINITIONS[idx].max)
  );

  // pH ordering: acidicShoulder < neutralPeak < alkalineShoulder; neutralLeft < neutralPeak < neutralRight
  g[2] = clamp(g[2], 6.7, 7.8);
  g[1] = clamp(Math.min(g[1], g[2] - 0.5), 5.0, 6.9);
  g[0] = clamp(Math.min(g[0], g[1] + 0.4), 3.5, 6.2);
  g[3] = clamp(Math.max(g[3], g[2] + 0.5), 7.5, 9.4);
  g[4] = clamp(Math.max(g[4], g[3] - 0.2), 8.2, 10.8);

  // Turbidity ordering: lowUpper <= medPeak + 6; medPeak <= highStart + 10
  g[5] = clamp(g[5], 10, 38);
  g[6] = clamp(Math.max(g[6], g[5] + 6), 22, 58);
  g[7] = clamp(Math.max(g[7], g[6] + 4), 35, 78);

  // DO ordering: lowUpper < medPeak < highShoulder
  g[8] = clamp(g[8], 3.0, 6.2);
  g[9] = clamp(Math.max(g[9], g[8] + 0.6), 5.0, 8.0);
  g[10] = clamp(Math.max(g[10], g[9] + 0.8), 7.2, 11.2);

  // Temp ordering: normalPeak < highStart
  g[11] = clamp(g[11], 14, 25);
  g[12] = clamp(Math.max(g[12], g[11] + 3), 22, 36);

  // EC
  g[13] = clamp(g[13], 520, 1250);

  return g.map((v, idx) => (idx === 13 ? Math.round(v) : Number(v.toFixed(2))));
}

/**
 * Decodes a 14-gene chromosome into a mathematically valid FuzzyMFConfig.
 */
export function decodeGenesToMFConfig(rawGenes: number[]): FuzzyMFConfig {
  const g = repairChromosome(rawGenes);

  const phAcidicShoulder = g[0];
  const phNeutralLeft = g[1];
  const phNeutralPeak = g[2];
  const phNeutralRight = g[3];
  const phAlkalineShoulder = g[4];

  const turbLowUpper = g[5];
  const turbMedPeak = g[6];
  const turbHighStart = g[7];

  const doLowUpper = g[8];
  const doMedPeak = g[9];
  const doHighShoulder = g[10];

  const tempNormalPeak = g[11];
  const tempHighStart = g[12];

  const ecMedPeak = g[13];

  return {
    ph: {
      acidic: [0, 0, phAcidicShoulder, clamp(phNeutralLeft + 0.9, phAcidicShoulder + 0.4, 7.2)],
      neutral: [phNeutralLeft, phNeutralPeak, phNeutralRight],
      alkaline: [
        clamp(phNeutralRight - 0.8, 7.2, phAlkalineShoulder - 0.4),
        phAlkalineShoulder,
        14,
        14,
      ],
    },
    turbidity: {
      low: [0, 0, clamp(turbLowUpper * 0.35, 2, turbLowUpper - 4), turbLowUpper],
      medium: [
        clamp(turbLowUpper * 0.45, 4, turbMedPeak - 5),
        turbMedPeak,
        clamp(turbHighStart + 16, turbMedPeak + 8, 92),
      ],
      high: [turbHighStart, clamp(turbHighStart + 20, turbHighStart + 8, 98), 100, 100],
    },
    dissolvedOxygen: {
      low: [0, 0, clamp(doLowUpper * 0.58, 1.2, doLowUpper - 0.6), doLowUpper],
      medium: [
        clamp(doLowUpper - 1.2, 2.0, doMedPeak - 0.8),
        doMedPeak,
        clamp(doHighShoulder - 0.2, doMedPeak + 0.8, 11.5),
      ],
      high: [clamp(doMedPeak + 0.5, 5.5, doHighShoulder - 0.6), doHighShoulder, 14, 14],
    },
    temperature: {
      cool: [0, 0, clamp(tempNormalPeak - 9, 4, 14), clamp(tempNormalPeak - 2, 10, 22)],
      normal: [
        clamp(tempNormalPeak - 8, 6, tempNormalPeak - 3),
        tempNormalPeak,
        clamp(tempHighStart + 4, tempNormalPeak + 4, 38),
      ],
      high: [tempHighStart, clamp(tempHighStart + 8, tempHighStart + 4, 46), 50, 50],
    },
    conductivity: {
      low: [0, 0, clamp(Math.round(ecMedPeak * 0.35), 120, 450), clamp(Math.round(ecMedPeak * 0.78), 380, 950)],
      medium: [
        clamp(Math.round(ecMedPeak * 0.48), 240, ecMedPeak - 120),
        ecMedPeak,
        clamp(Math.round(ecMedPeak * 1.48), ecMedPeak + 160, 1780),
      ],
      high: [
        clamp(Math.round(ecMedPeak * 1.15), 760, 1520),
        clamp(Math.round(ecMedPeak * 1.6), 1150, 1920),
        2000,
        2000,
      ],
    },
    output: DEFAULT_FUZZY_MF_CONFIG.output,
  };
}

/**
 * Objective Fitness Function:
 * Evaluates a candidate chromosome's decoded Fuzzy Inference System against the
 * training subset (uses a deterministic 70-sample stratified subset for snappy
 * browser generation speed, while final summary evaluates full train + test sets).
 * Fitness = 100 / (1 + RMSE) -> Higher is strictly better (lower prediction error).
 */
export function evaluateChromosome(
  id: string,
  rawGenes: number[],
  evalSamples: DatasetSample[]
): GAChromosome {
  const genes = repairChromosome(rawGenes);
  const cfg = decodeGenesToMFConfig(genes);

  let sumSq = 0;
  let sumAbs = 0;
  const n = evalSamples.length || 1;

  for (let i = 0; i < evalSamples.length; i++) {
    const s = evalSamples[i];
    const pred = evaluateFuzzyScoreFast(s.params, cfg);
    const err = pred - s.targetScore;
    sumSq += err * err;
    sumAbs += Math.abs(err);
  }

  const rmse = Math.sqrt(sumSq / n);
  const mae = sumAbs / n;
  const fitness = 100 / (1 + rmse);

  return {
    id,
    genes,
    fitness: Number(fitness.toFixed(4)),
    trainRmse: Number(rmse.toFixed(3)),
    trainMae: Number(mae.toFixed(3)),
  };
}

export function createInitialPopulation(
  config: GAConfig,
  evalSamples: DatasetSample[],
  seed = 7731
): GAChromosome[] {
  const rand = createSeededRandom(seed);
  const baseline = encodeMFConfigToGenes(DEFAULT_FUZZY_MF_CONFIG);
  const pop: GAChromosome[] = [];

  // Chromosome 0 is always the exact baseline so elitism never performs worse than baseline
  pop.push(evaluateChromosome('chr-0-0', baseline, evalSamples));

  for (let i = 1; i < config.populationSize; i++) {
    const genes = GA_GENE_DEFINITIONS.map((def, gIdx) => {
      if (i < Math.floor(config.populationSize * 0.45)) {
        // Local exploration around baseline
        const span = def.max - def.min;
        return baseline[gIdx] + (rand() - 0.5) * span * 0.45;
      }
      // Broad global exploration across valid domain
      return def.min + rand() * (def.max - def.min);
    });
    pop.push(evaluateChromosome(`chr-0-${i}`, genes, evalSamples));
  }

  pop.sort((a, b) => b.fitness - a.fitness);
  return pop;
}

function selectParent(
  population: GAChromosome[],
  method: GASelectionMethod,
  rand: () => number
): GAChromosome {
  const n = population.length;
  if (method === 'tournament') {
    const k = Math.min(3, n);
    let best = population[Math.floor(rand() * n)];
    for (let i = 1; i < k; i++) {
      const candidate = population[Math.floor(rand() * n)];
      if (candidate.fitness > best.fitness) best = candidate;
    }
    return best;
  }

  if (method === 'roulette') {
    const minFit = population[n - 1].fitness;
    const weights = population.map((c) => Math.max(0.01, c.fitness - minFit + 0.5));
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rand() * total;
    for (let i = 0; i < n; i++) {
      r -= weights[i];
      if (r <= 0) return population[i];
    }
    return population[0];
  }

  // Rank selection (population is sorted descending by fitness)
  const totalRank = (n * (n + 1)) / 2;
  let r = rand() * totalRank;
  for (let i = 0; i < n; i++) {
    const rankWeight = n - i;
    r -= rankWeight;
    if (r <= 0) return population[i];
  }
  return population[0];
}

function crossoverGenes(
  a: number[],
  b: number[],
  crossoverRate: number,
  rand: () => number
): { child: number[]; point: number } {
  if (rand() > crossoverRate) {
    return { child: [...a], point: -1 };
  }
  const point = 1 + Math.floor(rand() * (a.length - 1));
  const alpha = 0.25 + rand() * 0.5;
  const child = a.map((valA, idx) => {
    if (idx < point) {
      // Mild arithmetic blend near crossover seam for continuous real-valued tuning
      return idx === point - 1 ? alpha * valA + (1 - alpha) * b[idx] : valA;
    }
    return b[idx];
  });
  return { child: repairChromosome(child), point };
}

function mutateGenes(
  genes: number[],
  mutationRate: number,
  rand: () => number
): { mutated: number[]; mutatedIndices: number[] } {
  const mutatedIndices: number[] = [];
  const next = genes.map((val, idx) => {
    if (rand() < mutationRate) {
      mutatedIndices.push(idx);
      const def = GA_GENE_DEFINITIONS[idx];
      const span = def.max - def.min;
      // Box-Muller approximate Gaussian step
      const u1 = Math.max(1e-6, rand());
      const u2 = rand();
      const gauss = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      return val + gauss * span * 0.14;
    }
    return val;
  });
  return { mutated: repairChromosome(next), mutatedIndices };
}

/**
 * Advances the Genetic Algorithm by 1 generation.
 * Returns the next sorted population plus an exact operator snapshot (Parent A, Parent B,
 * crossover point, offspring before/after mutation) for live visual demonstration.
 */
export function evolveOneGeneration(
  population: GAChromosome[],
  config: GAConfig,
  evalSamples: DatasetSample[],
  generationIndex: number
): {
  population: GAChromosome[];
  best: GAChromosome;
  avgFitness: number;
  worstFitness: number;
  operatorSnapshot: GAOperatorSnapshot;
} {
  const rand = createSeededRandom(91009 + generationIndex * 313);
  const sorted = [...population].sort((a, b) => b.fitness - a.fitness);
  const eliteCount = clamp(config.elitismCount, 1, Math.max(1, sorted.length - 2));

  const nextPop: GAChromosome[] = [];
  for (let i = 0; i < eliteCount; i++) {
    nextPop.push({
      ...sorted[i],
      id: `chr-${generationIndex}-e${i}`,
    });
  }

  let operatorSnapshot: GAOperatorSnapshot | null = null;

  while (nextPop.length < config.populationSize) {
    const parentA = selectParent(sorted, config.selectionMethod, rand);
    const parentB = selectParent(sorted, config.selectionMethod, rand);
    const { child: preMut, point } = crossoverGenes(
      parentA.genes,
      parentB.genes,
      config.crossoverRate,
      rand
    );
    const { mutated, mutatedIndices } = mutateGenes(preMut, config.mutationRate, rand);

    if (!operatorSnapshot) {
      operatorSnapshot = {
        parentA: parentA.genes,
        parentB: parentB.genes,
        parentAFitness: parentA.fitness,
        parentBFitness: parentB.fitness,
        crossoverPoint: point === -1 ? Math.floor(parentA.genes.length / 2) : point,
        offspringBeforeMutation: preMut,
        offspringAfterMutation: mutated,
        mutatedIndices,
      };
    }

    nextPop.push(evaluateChromosome(`chr-${generationIndex}-${nextPop.length}`, mutated, evalSamples));
  }

  nextPop.sort((a, b) => b.fitness - a.fitness);
  const best = nextPop[0];
  const avgFitness = Number(
    (nextPop.reduce((acc, c) => acc + c.fitness, 0) / nextPop.length).toFixed(4)
  );
  const worstFitness = nextPop[nextPop.length - 1].fitness;

  return {
    population: nextPop,
    best,
    avgFitness,
    worstFitness,
    operatorSnapshot: operatorSnapshot!,
  };
}

export function computeGAEvaluationSummary(
  optimizedGenes: number[],
  trainSamples: DatasetSample[],
  testSamples: DatasetSample[]
) {
  const baselineGenes = encodeMFConfigToGenes(DEFAULT_FUZZY_MF_CONFIG);
  const optimizedConfig = decodeGenesToMFConfig(optimizedGenes);

  return {
    baselineTrainMetrics: evaluateFuzzyDataset(trainSamples, DEFAULT_FUZZY_MF_CONFIG),
    baselineTestMetrics: evaluateFuzzyDataset(testSamples, DEFAULT_FUZZY_MF_CONFIG),
    optimizedTrainMetrics: evaluateFuzzyDataset(trainSamples, optimizedConfig),
    optimizedTestMetrics: evaluateFuzzyDataset(testSamples, optimizedConfig),
    baselineGenes,
    optimizedGenes: repairChromosome(optimizedGenes),
  };
}
