import {
  DatasetSample,
  DatasetSplit,
  MonitoringStation,
  ParameterKey,
  ParameterMeta,
  QualityClass,
  ScenarioPreset,
  WaterParameters,
} from './types';

export const PARAMETER_META: Record<ParameterKey, ParameterMeta> = {
  ph: {
    key: 'ph',
    label: 'pH Level',
    shortLabel: 'pH',
    unit: 'pH',
    min: 0,
    max: 14,
    step: 0.1,
    optimalMin: 6.5,
    optimalMax: 8.5,
    cautionMin: 5.5,
    cautionMax: 9.2,
    description: 'Acidity or alkalinity on a logarithmic hydrogen-ion scale (0–14).',
    scientificNote:
      'Most freshwater aquatic ecosystems thrive between pH 6.5 and 8.5. Extreme acidity or alkalinity stresses aquatic organisms and alters metal solubility.',
  },
  turbidity: {
    key: 'turbidity',
    label: 'Turbidity',
    shortLabel: 'Turbidity',
    unit: 'NTU',
    min: 0,
    max: 100,
    step: 0.5,
    optimalMin: 0,
    optimalMax: 15,
    cautionMin: 15,
    cautionMax: 45,
    description: 'Cloudiness caused by suspended silt, clay, organic matter, or plankton.',
    scientificNote:
      'Elevated turbidity reduces light penetration for aquatic photosynthesis and can indicate runoff or sediment resuspension. Measured in Nephelometric Turbidity Units (NTU).',
  },
  dissolvedOxygen: {
    key: 'dissolvedOxygen',
    label: 'Dissolved Oxygen',
    shortLabel: 'DO',
    unit: 'mg/L',
    min: 0,
    max: 14,
    step: 0.1,
    optimalMin: 7.0,
    optimalMax: 12.0,
    cautionMin: 4.5,
    cautionMax: 7.0,
    description: 'Concentration of molecular oxygen dissolved in water available to aquatic life.',
    scientificNote:
      'Healthy oxygenated surface waters typically hold 7–11 mg/L depending on temperature. Values below 4 mg/L indicate hypoxic stress for fish and invertebrates.',
  },
  temperature: {
    key: 'temperature',
    label: 'Temperature',
    shortLabel: 'Temp',
    unit: '°C',
    min: 0,
    max: 50,
    step: 0.5,
    optimalMin: 12,
    optimalMax: 25,
    cautionMin: 6,
    cautionMax: 32,
    description: 'Thermal state of the water body affecting gas solubility and metabolism.',
    scientificNote:
      'Warm water holds significantly less dissolved oxygen than cool water and accelerates biochemical reaction rates; thermal effluent can degrade aquatic habitat.',
  },
  conductivity: {
    key: 'conductivity',
    label: 'Electrical Conductivity',
    shortLabel: 'EC',
    unit: 'µS/cm',
    min: 0,
    max: 2000,
    step: 10,
    optimalMin: 50,
    optimalMax: 500,
    cautionMin: 500,
    cautionMax: 1100,
    description: 'Capacity of water to conduct electrical current via dissolved ionic salts.',
    scientificNote:
      'Typical inland freshwaters range from 50–500 µS/cm. Sudden spikes often reflect dissolved mineral loading, agricultural drainage, or industrial ionic discharge.',
  },
};

export const PARAMETER_ORDER: ParameterKey[] = [
  'ph',
  'turbidity',
  'dissolvedOxygen',
  'temperature',
  'conductivity',
];

export const DEFAULT_PARAMETERS: WaterParameters = {
  ph: 7.2,
  turbidity: 6.5,
  dissolvedOxygen: 8.6,
  temperature: 19.5,
  conductivity: 290,
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'clean',
    name: 'Clean Water',
    description: 'Well-oxygenated, near-neutral pH freshwater with low suspended solids and mineral load.',
    expectedContext: 'Reference upland freshwater stream condition.',
    params: { ph: 7.2, turbidity: 4.5, dissolvedOxygen: 9.2, temperature: 18.0, conductivity: 240 },
  },
  {
    id: 'moderate',
    name: 'Moderate Pollution',
    description: 'Mildly elevated turbidity, ionic loading, and reduced dissolved oxygen.',
    expectedContext: 'Peri-urban river reach with mixed stormwater inflow.',
    params: { ph: 6.4, turbidity: 32.0, dissolvedOxygen: 6.1, temperature: 24.5, conductivity: 690 },
  },
  {
    id: 'industrial',
    name: 'Industrial Contamination',
    description: 'Strongly acidic pH, elevated thermal load, high ionic conductivity, and low oxygen.',
    expectedContext: 'Simulated untreated industrial effluent impact zone.',
    params: { ph: 4.2, turbidity: 68.0, dissolvedOxygen: 3.1, temperature: 36.5, conductivity: 1620 },
  },
  {
    id: 'agricultural',
    name: 'Agricultural Runoff',
    description: 'Alkaline drift, suspended sediment turbidity, and elevated conductivity from dissolved salts.',
    expectedContext: 'Post-rainfall drainage near intensive farmland.',
    params: { ph: 8.7, turbidity: 48.0, dissolvedOxygen: 5.4, temperature: 26.0, conductivity: 1080 },
  },
  {
    id: 'low_oxygen',
    name: 'Low Oxygen Condition',
    description: 'Severely depressed dissolved oxygen coupled with warm water temperature (hypoxia).',
    expectedContext: 'Stagnant stratified reservoir during summer warming.',
    params: { ph: 7.0, turbidity: 22.0, dissolvedOxygen: 2.3, temperature: 31.5, conductivity: 540 },
  },
  {
    id: 'high_turbidity',
    name: 'High Turbidity Condition',
    description: 'Heavy suspended sediment load despite near-neutral pH and moderate oxygenation.',
    expectedContext: 'High-flow river surge after heavy erosion or dredging.',
    params: { ph: 7.4, turbidity: 86.0, dissolvedOxygen: 6.8, temperature: 20.5, conductivity: 480 },
  },
  {
    id: 'custom',
    name: 'Custom Scenario',
    description: 'Manually configured water parameters for exploratory sensitivity testing.',
    expectedContext: 'User-defined experimental laboratory profile.',
    params: { ph: 7.1, turbidity: 14.0, dissolvedOxygen: 7.6, temperature: 21.0, conductivity: 410 },
  },
];

export const MONITORING_STATIONS: MonitoringStation[] = [
  {
    id: 'st-01',
    code: 'AR-01',
    name: 'Northcrest Headwaters',
    waterBodyType: 'River',
    region: 'Upper Aurelia Basin (Demo)',
    x: 130,
    y: 95,
    elevationM: 612,
    description: 'Simulated alpine tributary upstream of urban development.',
    params: { ph: 7.3, turbidity: 3.5, dissolvedOxygen: 9.8, temperature: 14.5, conductivity: 185 },
  },
  {
    id: 'st-02',
    code: 'AL-02',
    name: 'Sapphire Basin Lake',
    waterBodyType: 'Lake',
    region: 'North Plateau (Demo)',
    x: 295,
    y: 145,
    elevationM: 420,
    description: 'Simulated deep glacial lake with high clarity and neutral buffering.',
    params: { ph: 7.5, turbidity: 5.0, dissolvedOxygen: 9.0, temperature: 17.5, conductivity: 260 },
  },
  {
    id: 'st-03',
    code: 'AR-03',
    name: 'Cedar Valley Weir',
    waterBodyType: 'River',
    region: 'Mid-Basin Valley (Demo)',
    x: 255,
    y: 260,
    elevationM: 290,
    description: 'Simulated mid-reach river station bordering mixed pastureland.',
    params: { ph: 7.1, turbidity: 19.5, dissolvedOxygen: 7.4, temperature: 21.0, conductivity: 460 },
  },
  {
    id: 'st-04',
    code: 'AG-04',
    name: 'Greenfield Irrigation Canal',
    waterBodyType: 'River',
    region: 'Eastern Terrace (Demo)',
    x: 525,
    y: 165,
    elevationM: 215,
    description: 'Simulated agricultural return-flow channel with elevated dissolved salts.',
    params: { ph: 8.6, turbidity: 44.0, dissolvedOxygen: 5.6, temperature: 25.5, conductivity: 1040 },
  },
  {
    id: 'st-05',
    code: 'RS-05',
    name: 'Clearwater Detention Reservoir',
    waterBodyType: 'Reservoir',
    region: 'Central Basin (Demo)',
    x: 420,
    y: 285,
    elevationM: 180,
    description: 'Simulated warm-season stratified impoundment showing hypoxic stress.',
    params: { ph: 6.9, turbidity: 24.0, dissolvedOxygen: 3.2, temperature: 30.5, conductivity: 610 },
  },
  {
    id: 'st-06',
    code: 'IN-06',
    name: 'Ironworks Discharge Reach',
    waterBodyType: 'River',
    region: 'South Industrial Belt (Demo)',
    x: 590,
    y: 315,
    elevationM: 94,
    description: 'Simulated industrial corridor monitoring point with acidic thermal stress.',
    params: { ph: 4.6, turbidity: 64.0, dissolvedOxygen: 3.4, temperature: 35.0, conductivity: 1540 },
  },
  {
    id: 'st-07',
    code: 'AR-07',
    name: 'Redrock Gorge Gauge',
    waterBodyType: 'River',
    region: 'Western Gorge (Demo)',
    x: 165,
    y: 365,
    elevationM: 148,
    description: 'Simulated high-velocity gorge experiencing post-storm sediment turbidity.',
    params: { ph: 7.4, turbidity: 79.0, dissolvedOxygen: 7.1, temperature: 19.5, conductivity: 440 },
  },
  {
    id: 'st-08',
    code: 'ES-08',
    name: 'Aurelia Delta Estuary',
    waterBodyType: 'Estuary',
    region: 'Coastal Outfall (Demo)',
    x: 685,
    y: 410,
    elevationM: 8,
    description: 'Simulated lower delta mixing zone with moderate brackish conductivity.',
    params: { ph: 7.9, turbidity: 31.0, dissolvedOxygen: 6.3, temperature: 24.0, conductivity: 1180 },
  },
];

// Deterministic PRNG (Mulberry32) for 100% reproducible datasets & model training
export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function classifyQualityScore(score: number): QualityClass {
  if (score >= 80) return 'Excellent';
  if (score >= 65) return 'Good';
  if (score >= 45) return 'Moderate';
  if (score >= 25) return 'Poor';
  return 'Critical';
}

export function normalizeParameters(params: WaterParameters): number[] {
  return [
    clamp(params.ph / 14, 0, 1),
    clamp(params.turbidity / 100, 0, 1),
    clamp(params.dissolvedOxygen / 14, 0, 1),
    clamp(params.temperature / 50, 0, 1),
    clamp(params.conductivity / 2000, 0, 1),
  ];
}

export function validateParameters(params: WaterParameters): string[] {
  const errors: string[] = [];
  for (const key of PARAMETER_ORDER) {
    const meta = PARAMETER_META[key];
    const v = params[key];
    if (typeof v !== 'number' || Number.isNaN(v) || !Number.isFinite(v)) {
      errors.push(`${meta.label} must be a valid finite number.`);
    } else if (v < meta.min || v > meta.max) {
      errors.push(`${meta.label} must be between ${meta.min} and ${meta.max} ${meta.unit}.`);
    }
  }
  return errors;
}

/**
 * NSF-WQI inspired composite sub-index reference function (0 - 100).
 * Used strictly as a documented synthetic ground-truth benchmark for educational
 * Soft Computing training (ANN) and objective fitness evaluation (GA).
 * Weights: DO (0.30), pH (0.22), Turbidity (0.22), Conductivity (0.14), Temperature (0.12).
 * Includes synergistic stress penalty when extreme acidity/alkalinity or severe hypoxia occurs.
 */
export function computeReferenceWQI(params: WaterParameters): number {
  const ph = clamp(params.ph, 0, 14);
  const turb = clamp(params.turbidity, 0, 100);
  const doVal = clamp(params.dissolvedOxygen, 0, 14);
  const temp = clamp(params.temperature, 0, 50);
  const ec = clamp(params.conductivity, 0, 2000);

  // pH sub-index: peak 100 at 7.3, smooth symmetric decay, steep drop outside [5.5, 9.0]
  const phDist = Math.abs(ph - 7.3);
  const qPh = 100 * Math.exp(-Math.pow(phDist / 2.25, 2.2));

  // Dissolved Oxygen sub-index: rises nonlinearly toward optimal 8.5–11 mg/L
  let qDo: number;
  if (doVal <= 9.5) {
    qDo = 100 * Math.pow(doVal / 9.5, 1.35);
  } else {
    // Supersaturation mild penalty above 12 mg/L
    qDo = Math.max(78, 100 - (doVal - 9.5) * 4.5);
  }

  // Turbidity sub-index: exponential clarity decay
  const qTurb = 100 * Math.exp(-turb / 38);

  // Temperature sub-index: optimal around 18 °C (range 12–24 °C)
  const tempDist = Math.abs(temp - 18.5);
  const qTemp = 100 * Math.exp(-Math.pow(tempDist / 16.5, 2.1));

  // Conductivity sub-index: clean freshwater optimal below 400 µS/cm
  const qEc =
    ec <= 300
      ? 100 - (ec / 300) * 6
      : 94 * Math.exp(-Math.pow((ec - 300) / 980, 1.45));

  let weighted =
    0.30 * qDo +
    0.22 * qPh +
    0.22 * qTurb +
    0.14 * qEc +
    0.12 * qTemp;

  // Non-linear synergistic interaction penalties (captures why linear rules fail)
  if (doVal < 3.5 && temp > 29) {
    weighted *= 0.82; // Thermal hypoxia compounding
  }
  if (ph < 5.0 || ph > 9.5) {
    weighted *= 0.72; // Severe acid/alkali shock
  }
  if (turb > 75 && doVal < 4.5) {
    weighted *= 0.85; // Heavy sediment + oxygen depletion
  }

  return Number(clamp(weighted, 0, 100).toFixed(2));
}

function generateDataset(
  id: 'standard' | 'stress',
  name: string,
  description: string,
  seed: number,
  trainCount: number,
  testCount: number,
  stressBias: boolean
): DatasetSplit {
  const rand = createSeededRandom(seed);
  const total = trainCount + testCount;
  const all: DatasetSample[] = [];

  for (let i = 0; i < total; i++) {
    let ph: number;
    let turbidity: number;
    let dissolvedOxygen: number;
    let temperature: number;
    let conductivity: number;

    const regime = rand();
    if (!stressBias) {
      if (regime < 0.28) {
        // Clean / Good band
        ph = 6.6 + rand() * 1.6;
        turbidity = rand() * 16;
        dissolvedOxygen = 7.4 + rand() * 3.6;
        temperature = 12 + rand() * 12;
        conductivity = 80 + rand() * 380;
      } else if (regime < 0.68) {
        // Moderate band
        ph = 5.5 + rand() * 3.6;
        turbidity = 12 + rand() * 48;
        dissolvedOxygen = 4.2 + rand() * 4.5;
        temperature = 14 + rand() * 18;
        conductivity = 320 + rand() * 880;
      } else {
        // Poor / Critical band & broad space coverage
        ph = 2.5 + rand() * 9.5;
        turbidity = 35 + rand() * 65;
        dissolvedOxygen = 0.6 + rand() * 5.2;
        temperature = 5 + rand() * 42;
        conductivity = 650 + rand() * 1350;
      }
    } else {
      // Industrial & extreme hydrological variability stress dataset
      if (regime < 0.2) {
        ph = 6.7 + rand() * 1.4;
        turbidity = rand() * 12;
        dissolvedOxygen = 8.0 + rand() * 3.2;
        temperature = 13 + rand() * 10;
        conductivity = 100 + rand() * 320;
      } else if (regime < 0.55) {
        ph = 3.2 + rand() * 8.4;
        turbidity = 25 + rand() * 75;
        dissolvedOxygen = 1.0 + rand() * 6.0;
        temperature = 22 + rand() * 26;
        conductivity = 750 + rand() * 1250;
      } else {
        ph = 1.5 + rand() * 11.5;
        turbidity = rand() * 100;
        dissolvedOxygen = rand() * 13.5;
        temperature = 2 + rand() * 46;
        conductivity = 50 + rand() * 1950;
      }
    }

    const params: WaterParameters = {
      ph: Number(clamp(ph, 0, 14).toFixed(2)),
      turbidity: Number(clamp(turbidity, 0, 100).toFixed(1)),
      dissolvedOxygen: Number(clamp(dissolvedOxygen, 0, 14).toFixed(2)),
      temperature: Number(clamp(temperature, 0, 50).toFixed(1)),
      conductivity: Math.round(clamp(conductivity, 0, 2000)),
    };

    // Tiny deterministic measurement noise (+/- 1.2 pts) to emulate empirical variance
    const noise = (rand() - 0.5) * 2.4;
    const targetScore = Number(clamp(computeReferenceWQI(params) + noise, 0, 100).toFixed(2));

    all.push({
      id: `${id}-${String(i + 1).padStart(3, '0')}`,
      params,
      targetScore,
      label: classifyQualityScore(targetScore),
      sourceNote: 'Synthetic NSF-WQI reference benchmark sample (educational model training)',
    });
  }

  return {
    id,
    name,
    description,
    train: all.slice(0, trainCount),
    test: all.slice(trainCount),
  };
}

export const DATASETS: Record<'standard' | 'stress', DatasetSplit> = {
  standard: generateDataset(
    'standard',
    'Standard Freshwater Benchmark (200 samples)',
    'Balanced synthetic dataset covering clean, moderate, and degraded freshwater profiles (160 train / 40 held-out test). Target labels computed via documented NSF-WQI composite sub-indices.',
    20260411,
    160,
    40,
    false
  ),
  stress: generateDataset(
    'stress',
    'Industrial & Extreme Stress Benchmark (200 samples)',
    'High-variance synthetic dataset emphasizing acidic/alkaline shocks, thermal hypoxia, and heavy turbidity/conductivity stress (160 train / 40 held-out test).',
    20260917,
    160,
    40,
    true
  ),
};
