export type ModuleId =
  | 'command'
  | 'simulator'
  | 'fuzzy'
  | 'neural'
  | 'genetic'
  | 'hybrid'
  | 'analytics'
  | 'map'
  | 'learning';

export interface WaterParameters {
  ph: number; // 0 - 14
  turbidity: number; // 0 - 100 NTU
  dissolvedOxygen: number; // 0 - 14 mg/L
  temperature: number; // 0 - 50 °C
  conductivity: number; // 0 - 2000 µS/cm
}

export type ParameterKey = keyof WaterParameters;

export interface ParameterMeta {
  key: ParameterKey;
  label: string;
  shortLabel: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  optimalMin: number;
  optimalMax: number;
  cautionMin: number;
  cautionMax: number;
  description: string;
  scientificNote: string;
}

export type QualityClass = 'Excellent' | 'Good' | 'Moderate' | 'Poor' | 'Critical';

export interface ScenarioPreset {
  id: string;
  name: string;
  description: string;
  expectedContext: string;
  params: WaterParameters;
}

export interface DatasetSample {
  id: string;
  params: WaterParameters;
  targetScore: number; // 0 - 100 reference NSF-WQI inspired score
  label: QualityClass;
  sourceNote: string;
}

export interface DatasetSplit {
  id: 'standard' | 'stress';
  name: string;
  description: string;
  train: DatasetSample[];
  test: DatasetSample[];
}

// ---------- Fuzzy Logic Types ----------

export type TriangularParams = [number, number, number];
export type TrapezoidalParams = [number, number, number, number];

export interface LinguisticTermConfig {
  name: string;
  type: 'triangular' | 'trapezoidal';
  params: number[];
}

export interface FuzzyMFConfig {
  ph: {
    acidic: TrapezoidalParams;
    neutral: TriangularParams;
    alkaline: TrapezoidalParams;
  };
  turbidity: {
    low: TrapezoidalParams;
    medium: TriangularParams;
    high: TrapezoidalParams;
  };
  dissolvedOxygen: {
    low: TrapezoidalParams;
    medium: TriangularParams;
    high: TrapezoidalParams;
  };
  temperature: {
    cool: TrapezoidalParams;
    normal: TriangularParams;
    high: TrapezoidalParams;
  };
  conductivity: {
    low: TrapezoidalParams;
    medium: TriangularParams;
    high: TrapezoidalParams;
  };
  output: {
    poor: TrapezoidalParams;
    moderate: TriangularParams;
    good: TriangularParams;
    excellent: TrapezoidalParams;
  };
}

export interface FuzzificationResult {
  ph: { acidic: number; neutral: number; alkaline: number };
  turbidity: { low: number; medium: number; high: number };
  dissolvedOxygen: { low: number; medium: number; high: number };
  temperature: { cool: number; normal: number; high: number };
  conductivity: { low: number; medium: number; high: number };
}

export type FuzzyOutputLabel = 'poor' | 'moderate' | 'good' | 'excellent';

export interface FuzzyRule {
  id: number;
  conditionText: string;
  consequent: FuzzyOutputLabel;
  consequentText: string;
  operator: 'AND' | 'OR' | 'SINGLE';
  evaluate: (f: FuzzificationResult) => number;
}

export interface RuleActivation {
  id: number;
  conditionText: string;
  consequent: FuzzyOutputLabel;
  consequentText: string;
  operator: 'AND' | 'OR' | 'SINGLE';
  strength: number;
  active: boolean;
}

export interface AggregatedPoint {
  x: number;
  poor: number;
  moderate: number;
  good: number;
  excellent: number;
  aggregated: number;
}

export interface FuzzyResult {
  score: number; // 0 - 100 centroid crisp score
  classification: QualityClass;
  fuzzification: FuzzificationResult;
  rules: RuleActivation[];
  outputStrengths: Record<FuzzyOutputLabel, number>;
  aggregatedCurve: AggregatedPoint[];
  numerator: number;
  denominator: number;
  usedOptimizedMF: boolean;
}

// ---------- Neural Network Types ----------

export type ActivationType = 'tanh' | 'relu';

export interface ANNWeights {
  wIH: number[][]; // [8][5] weights from 5 inputs to 8 hidden neurons
  bH: number[]; // [8] hidden biases
  wHO: number[]; // [8] weights from 8 hidden to 1 output neuron
  bO: number; // output bias
}

export interface ANNForwardPass {
  rawInputs: number[];
  normalizedInputs: number[];
  hiddenWeightedSums: number[]; // z_h
  hiddenActivations: number[]; // a_h
  outputWeightedSum: number; // z_o
  outputActivation: number; // sigmoid(z_o) in [0,1]
  predictedScore: number; // 0 - 100
}

export interface ANNMetrics {
  mse: number;
  mae: number;
  rmse: number;
  r2: number;
}

export interface ANNEpochRecord {
  epoch: number;
  trainLoss: number;
  testLoss: number;
  trainMae: number;
  testMae: number;
}

export interface ANNTestPrediction {
  id: string;
  actual: number;
  predicted: number;
  error: number;
}

// ---------- Genetic Algorithm Types ----------

export type GASelectionMethod = 'tournament' | 'roulette' | 'rank';

export interface GAConfig {
  populationSize: number;
  generations: number;
  mutationRate: number;
  crossoverRate: number;
  elitismCount: number;
  selectionMethod: GASelectionMethod;
}

export interface GAGeneDefinition {
  index: number;
  name: string;
  parameter: string;
  min: number;
  max: number;
  unit: string;
}

export interface GAChromosome {
  id: string;
  genes: number[]; // 14 real-valued fuzzy boundary parameters
  fitness: number;
  trainRmse: number;
  trainMae: number;
}

export interface GAOperatorSnapshot {
  parentA: number[];
  parentB: number[];
  parentAFitness: number;
  parentBFitness: number;
  crossoverPoint: number;
  offspringBeforeMutation: number[];
  offspringAfterMutation: number[];
  mutatedIndices: number[];
}

export interface GAGenerationRecord {
  generation: number;
  bestFitness: number;
  avgFitness: number;
  worstFitness: number;
  bestRmse: number;
  bestMae: number;
}

export interface GAOptimizationSummary {
  baselineTrainMetrics: ANNMetrics;
  baselineTestMetrics: ANNMetrics;
  optimizedTrainMetrics: ANNMetrics;
  optimizedTestMetrics: ANNMetrics;
  baselineGenes: number[];
  optimizedGenes: number[];
}

// ---------- Hybrid Engine & Monitoring ----------

export interface ParameterRiskItem {
  parameter: ParameterKey;
  label: string;
  value: number;
  unit: string;
  severity: 'normal' | 'warning' | 'critical';
  message: string;
}

export interface HybridResult {
  params: WaterParameters;
  normalizedInputs: number[];
  fuzzyScore: number;
  fuzzyBaselineScore: number;
  annScore: number;
  hybridScore: number;
  fuzzyWeight: number;
  annWeight: number;
  usedOptimizedMF: boolean;
  classification: QualityClass;
  riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High';
  parameterRisks: ParameterRiskItem[];
  recommendations: string[];
  scientificLimitationNote: string;
  timestamp: string;
}

export interface ExperimentRecord {
  id: string;
  timestamp: string;
  scenarioName: string;
  params: WaterParameters;
  fuzzyScore: number;
  annScore: number;
  hybridScore: number;
  classification: QualityClass;
  usedOptimizedMF: boolean;
  isSeededSample?: boolean;
}

export interface MonitoringStation {
  id: string;
  code: string;
  name: string;
  waterBodyType: 'River' | 'Lake' | 'Reservoir' | 'Estuary';
  region: string;
  x: number; // SVG coordinate 0..800
  y: number; // SVG coordinate 0..480
  elevationM: number;
  description: string;
  params: WaterParameters;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  type: 'info' | 'success' | 'warning';
  timestamp: string;
  read: boolean;
}
