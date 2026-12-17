import {
  clamp,
  classifyQualityScore,
  normalizeParameters,
  PARAMETER_META,
} from './datasets';
import { DEFAULT_FUZZY_MF_CONFIG, runFuzzyInference } from './fuzzyLogic';
import { forwardPass } from './neuralNetwork';
import {
  ActivationType,
  ANNWeights,
  FuzzyMFConfig,
  HybridResult,
  ParameterRiskItem,
  WaterParameters,
} from './types';

export function assessParameterRisks(params: WaterParameters): ParameterRiskItem[] {
  const items: ParameterRiskItem[] = [];

  // pH
  if (params.ph < 5.5 || params.ph > 9.2) {
    items.push({
      parameter: 'ph',
      label: PARAMETER_META.ph.label,
      value: params.ph,
      unit: 'pH',
      severity: 'critical',
      message:
        params.ph < 5.5
          ? 'Strong acidity outside typical freshwater tolerance (6.5–8.5); corrosive and stressful to aquatic fauna.'
          : 'Strong alkalinity outside typical freshwater tolerance (6.5–8.5); may increase un-ionized ammonia toxicity.',
    });
  } else if (params.ph < 6.5 || params.ph > 8.5) {
    items.push({
      parameter: 'ph',
      label: PARAMETER_META.ph.label,
      value: params.ph,
      unit: 'pH',
      severity: 'warning',
      message: 'Mild pH drift outside the 6.5–8.5 neutral buffering window.',
    });
  } else {
    items.push({
      parameter: 'ph',
      label: PARAMETER_META.ph.label,
      value: params.ph,
      unit: 'pH',
      severity: 'normal',
      message: 'Within the standard 6.5–8.5 freshwater pH reference range.',
    });
  }

  // Turbidity
  if (params.turbidity > 45) {
    items.push({
      parameter: 'turbidity',
      label: PARAMETER_META.turbidity.label,
      value: params.turbidity,
      unit: 'NTU',
      severity: 'critical',
      message:
        'High suspended particulate load (>45 NTU) reduces light penetration and suggests heavy runoff or sediment disturbance.',
    });
  } else if (params.turbidity > 15) {
    items.push({
      parameter: 'turbidity',
      label: PARAMETER_META.turbidity.label,
      value: params.turbidity,
      unit: 'NTU',
      severity: 'warning',
      message: 'Moderately elevated turbidity (15–45 NTU); filtration or settling inspection advised.',
    });
  } else {
    items.push({
      parameter: 'turbidity',
      label: PARAMETER_META.turbidity.label,
      value: params.turbidity,
      unit: 'NTU',
      severity: 'normal',
      message: 'Low suspended solids within clear surface-water range (≤15 NTU).',
    });
  }

  // Dissolved Oxygen
  if (params.dissolvedOxygen < 4.5) {
    items.push({
      parameter: 'dissolvedOxygen',
      label: PARAMETER_META.dissolvedOxygen.label,
      value: params.dissolvedOxygen,
      unit: 'mg/L',
      severity: 'critical',
      message:
        'Hypoxic dissolved oxygen (<4.5 mg/L); insufficient aeration to sustain healthy aerobic aquatic organisms.',
    });
  } else if (params.dissolvedOxygen < 7.0) {
    items.push({
      parameter: 'dissolvedOxygen',
      label: PARAMETER_META.dissolvedOxygen.label,
      value: params.dissolvedOxygen,
      unit: 'mg/L',
      severity: 'warning',
      message: 'Sub-optimal dissolved oxygen (4.5–7.0 mg/L); monitor for organic oxygen demand.',
    });
  } else {
    items.push({
      parameter: 'dissolvedOxygen',
      label: PARAMETER_META.dissolvedOxygen.label,
      value: params.dissolvedOxygen,
      unit: 'mg/L',
      severity: 'normal',
      message: 'Well-oxygenated water column supporting aerobic aquatic life (≥7.0 mg/L).',
    });
  }

  // Temperature
  if (params.temperature > 32 || params.temperature < 4) {
    items.push({
      parameter: 'temperature',
      label: PARAMETER_META.temperature.label,
      value: params.temperature,
      unit: '°C',
      severity: 'critical',
      message:
        params.temperature > 32
          ? 'Elevated thermal load (>32 °C) lowers oxygen solubility and increases ecosystem metabolic stress.'
          : 'Near-freezing thermal regime (<4 °C).',
    });
  } else if (params.temperature > 25 || params.temperature < 12) {
    items.push({
      parameter: 'temperature',
      label: PARAMETER_META.temperature.label,
      value: params.temperature,
      unit: '°C',
      severity: 'warning',
      message: 'Temperature outside optimal 12–25 °C temperate freshwater window.',
    });
  } else {
    items.push({
      parameter: 'temperature',
      label: PARAMETER_META.temperature.label,
      value: params.temperature,
      unit: '°C',
      severity: 'normal',
      message: 'Temperate thermal range supporting stable gas solubility (12–25 °C).',
    });
  }

  // Electrical Conductivity
  if (params.conductivity > 1100) {
    items.push({
      parameter: 'conductivity',
      label: PARAMETER_META.conductivity.label,
      value: params.conductivity,
      unit: 'µS/cm',
      severity: 'critical',
      message:
        'High dissolved ionic concentration (>1100 µS/cm) indicating mineral loading, salinity, or runoff/discharge.',
    });
  } else if (params.conductivity > 500) {
    items.push({
      parameter: 'conductivity',
      label: PARAMETER_META.conductivity.label,
      value: params.conductivity,
      unit: 'µS/cm',
      severity: 'warning',
      message: 'Moderately elevated ionic conductivity (500–1100 µS/cm).',
    });
  } else {
    items.push({
      parameter: 'conductivity',
      label: PARAMETER_META.conductivity.label,
      value: params.conductivity,
      unit: 'µS/cm',
      severity: 'normal',
      message: 'Normal freshwater dissolved-ion range (≤500 µS/cm).',
    });
  }

  return items;
}

export function generateRecommendations(
  risks: ParameterRiskItem[],
  hybridScore: number
): string[] {
  const recs: string[] = [];

  for (const r of risks) {
    if (r.severity === 'normal') continue;
    if (r.parameter === 'ph') {
      recs.push(
        r.value < 6.5
          ? 'Investigate upstream acidic inflows and evaluate carbonate buffering / pH neutralization.'
          : 'Investigate alkaline discharge or algal photosynthesis spikes affecting pH buffering.'
      );
    }
    if (r.parameter === 'turbidity') {
      recs.push(
        'Deploy coagulation-flocculation or sediment filtration and inspect upstream erosion/stormwater controls.'
      );
    }
    if (r.parameter === 'dissolvedOxygen') {
      recs.push(
        'Increase mechanical aeration or flow circulation and test Biochemical Oxygen Demand (BOD) for organic loading.'
      );
    }
    if (r.parameter === 'temperature') {
      recs.push(
        r.value > 25
          ? 'Inspect potential thermal effluent sources and prioritize shade/flow cooling to preserve dissolved oxygen.'
          : 'Verify cold-water sensor calibration and seasonal stratification effects.'
      );
    }
    if (r.parameter === 'conductivity') {
      recs.push(
        'Conduct laboratory ion chromatography to identify the specific dissolved salts elevating conductivity.'
      );
    }
  }

  if (recs.length === 0 && hybridScore >= 75) {
    recs.push(
      'All five measured physicochemical indicators lie within favorable freshwater reference ranges. Maintain routine periodic sampling.'
    );
  }

  recs.push(
    'Scientific Scope Note: These 5 physicochemical indicators cannot detect pathogens, bacteria, heavy metals, or trace organic toxins. Certified laboratory analysis is required before declaring drinking-water safety or regulatory compliance.'
  );

  return recs;
}

export function runHybridAssessment(options: {
  params: WaterParameters;
  activeFuzzyConfig: FuzzyMFConfig;
  usedOptimizedMF: boolean;
  annWeights: ANNWeights;
  annActivation: ActivationType;
  fuzzyWeight: number; // default 0.4
  annWeight: number; // default 0.6
}): HybridResult {
  const {
    params,
    activeFuzzyConfig,
    usedOptimizedMF,
    annWeights,
    annActivation,
  } = options;

  const totalW = options.fuzzyWeight + options.annWeight;
  const fuzzyWeight = totalW > 0 ? Number((options.fuzzyWeight / totalW).toFixed(2)) : 0.4;
  const annWeight = Number((1 - fuzzyWeight).toFixed(2));

  const normalizedInputs = normalizeParameters(params);
  const fuzzyBaseline = runFuzzyInference(params, DEFAULT_FUZZY_MF_CONFIG, false);
  const fuzzyActive = usedOptimizedMF
    ? runFuzzyInference(params, activeFuzzyConfig, true)
    : fuzzyBaseline;
  const annPass = forwardPass(params, annWeights, annActivation);

  const hybridScore = Number(
    clamp(fuzzyWeight * fuzzyActive.score + annWeight * annPass.predictedScore, 0, 100).toFixed(2)
  );
  const classification = classifyQualityScore(hybridScore);
  const parameterRisks = assessParameterRisks(params);
  const criticalCount = parameterRisks.filter((r) => r.severity === 'critical').length;
  const warningCount = parameterRisks.filter((r) => r.severity === 'warning').length;

  let riskLevel: 'Low' | 'Moderate' | 'Elevated' | 'High' = 'Low';
  if (criticalCount >= 2 || hybridScore < 35) {
    riskLevel = 'High';
  } else if (criticalCount === 1 || hybridScore < 55) {
    riskLevel = 'Elevated';
  } else if (warningCount >= 1 || hybridScore < 72) {
    riskLevel = 'Moderate';
  }

  return {
    params,
    normalizedInputs,
    fuzzyScore: fuzzyActive.score,
    fuzzyBaselineScore: fuzzyBaseline.score,
    annScore: annPass.predictedScore,
    hybridScore,
    fuzzyWeight,
    annWeight,
    usedOptimizedMF,
    classification,
    riskLevel,
    parameterRisks,
    recommendations: generateRecommendations(parameterRisks, hybridScore),
    scientificLimitationNote:
      'Assessment reflects five simulated physicochemical inputs only; it does not identify microbial, heavy-metal, or chemical contaminants and does not certify regulatory drinking-water compliance.',
    timestamp: new Date().toISOString(),
  };
}
