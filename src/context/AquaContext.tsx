import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DATASETS,
  DEFAULT_PARAMETERS,
  SCENARIO_PRESETS,
  validateParameters,
} from '../engine/datasets';
import { DEFAULT_FUZZY_MF_CONFIG, runFuzzyInference } from '../engine/fuzzyLogic';
import {
  computeGAEvaluationSummary,
  createInitialPopulation,
  decodeGenesToMFConfig,
  DEFAULT_GA_CONFIG,
  encodeMFConfigToGenes,
  evolveOneGeneration,
} from '../engine/geneticAlgorithm';
import { runHybridAssessment } from '../engine/hybridEngine';
import {
  evaluateANN,
  forwardPass,
  initializeANNWeights,
  pretrainBaselineANN,
  trainOneEpoch,
} from '../engine/neuralNetwork';
import {
  ActivationType,
  ANNEpochRecord,
  ANNForwardPass,
  ANNMetrics,
  ANNTestPrediction,
  ANNWeights,
  AppNotification,
  ExperimentRecord,
  FuzzyMFConfig,
  FuzzyResult,
  GAChromosome,
  GAConfig,
  GAGenerationRecord,
  GAOperatorSnapshot,
  GAOptimizationSummary,
  HybridResult,
  ModuleId,
  WaterParameters,
} from '../engine/types';

import { MARINE_THEMES, MarineTheme, ThemeId } from '../engine/themes';

const HISTORY_STORAGE_KEY = 'aquasentinel_experiments_v1';
const THEME_STORAGE_KEY = 'aquasentinel_theme_v1';

interface AquaContextValue {
  // Theme
  themeId: ThemeId;
  theme: MarineTheme;
  setThemeId: (id: ThemeId) => void;

  // Navigation
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;

  // Water parameters & simulation state
  params: WaterParameters;
  setParams: (next: WaterParameters, scenarioId?: string) => void;
  updateSingleParam: (key: keyof WaterParameters, value: number) => void;
  activeScenarioId: string;
  loadScenario: (scenarioId: string) => void;
  loadCustomReading: (params: WaterParameters, label: string) => void;
  resetParameters: () => void;
  validationErrors: string[];
  isAnalyzing: boolean;
  lastAnalyzedAt: string;
  runFullAnalysis: (scenarioLabel?: string) => Promise<void>;

  // Fuzzy Logic
  activeFuzzyConfig: FuzzyMFConfig;
  optimizedMFConfig: FuzzyMFConfig | null;
  useOptimizedMF: boolean;
  setUseOptimizedMF: (val: boolean) => void;
  fuzzyResult: FuzzyResult;
  fuzzyBaselineResult: FuzzyResult;

  // Artificial Neural Network
  annWeights: ANNWeights;
  annActivation: ActivationType;
  setAnnActivation: (act: ActivationType) => void;
  annDatasetId: 'standard' | 'stress';
  setAnnDatasetId: (id: 'standard' | 'stress') => void;
  annLearningRate: number;
  setAnnLearningRate: (lr: number) => void;
  annTargetEpochs: number;
  setAnnTargetEpochs: (ep: number) => void;
  annEpoch: number;
  annStatus: 'idle' | 'training' | 'paused' | 'completed';
  annHistory: ANNEpochRecord[];
  annTrainMetrics: ANNMetrics;
  annTestMetrics: ANNMetrics;
  annTestPredictions: ANNTestPrediction[];
  annForwardPass: ANNForwardPass;
  startANNTraining: () => void;
  pauseANNTraining: () => void;
  resetANN: (pretrained?: boolean) => void;

  // Genetic Algorithm
  gaConfig: GAConfig;
  setGaConfig: React.Dispatch<React.SetStateAction<GAConfig>>;
  gaStatus: 'idle' | 'running' | 'paused' | 'completed';
  gaGeneration: number;
  gaPopulation: GAChromosome[];
  gaHistory: GAGenerationRecord[];
  gaBestChromosome: GAChromosome | null;
  gaOperatorSnapshot: GAOperatorSnapshot | null;
  gaSummary: GAOptimizationSummary | null;
  startGA: () => void;
  pauseGA: () => void;
  resumeGA: () => void;
  stepGAGeneration: () => void;
  resetGA: () => void;

  // Hybrid Engine
  fuzzyWeight: number;
  setFuzzyWeight: (w: number) => void;
  hybridResult: HybridResult;

  // History & Notifications
  experimentHistory: ExperimentRecord[];
  clearExperimentHistory: () => void;
  notifications: AppNotification[];
  markAllNotificationsRead: () => void;
}

const AquaContext = createContext<AquaContextValue | null>(null);

function buildInitialSeededHistory(annWeights: ANNWeights): ExperimentRecord[] {
  const baseTime = Date.now() - 1000 * 60 * 60 * 6;
  return SCENARIO_PRESETS.slice(0, 6).map((preset, idx) => {
    const res = runHybridAssessment({
      params: preset.params,
      activeFuzzyConfig: DEFAULT_FUZZY_MF_CONFIG,
      usedOptimizedMF: false,
      annWeights,
      annActivation: 'tanh',
      fuzzyWeight: 0.4,
      annWeight: 0.6,
    });
    return {
      id: `seed-${preset.id}`,
      timestamp: new Date(baseTime + idx * 1000 * 60 * 48).toISOString(),
      scenarioName: preset.name,
      params: preset.params,
      fuzzyScore: res.fuzzyScore,
      annScore: res.annScore,
      hybridScore: res.hybridScore,
      classification: res.classification,
      usedOptimizedMF: false,
      isSeededSample: true,
    };
  });
}

export function AquaProvider({ children }: { children: React.ReactNode }) {
  // Deterministic initial baseline ANN trained on startup (~8ms in JS)
  const initialPretrained = useMemo(
    () =>
      pretrainBaselineANN(
        DATASETS.standard.train,
        DATASETS.standard.test,
        200,
        0.25,
        'tanh',
        4201
      ),
    []
  );

  const [themeId, setThemeIdState] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
      if (saved && saved in MARINE_THEMES) return saved;
    } catch {
      // ignore
    }
    return 'abyss';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeId);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeId);
    } catch {
      // ignore
    }
  }, [themeId]);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
  }, []);

  const theme = MARINE_THEMES[themeId];

  const [activeModule, setActiveModule] = useState<ModuleId>('command');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [params, setParamsState] = useState<WaterParameters>(DEFAULT_PARAMETERS);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('clean');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalyzedAt, setLastAnalyzedAt] = useState<string>(() => new Date().toISOString());

  // Fuzzy state
  const [optimizedMFConfig, setOptimizedMFConfig] = useState<FuzzyMFConfig | null>(null);
  const [useOptimizedMF, setUseOptimizedMF] = useState(false);

  // ANN state
  const [annDatasetId, setAnnDatasetId] = useState<'standard' | 'stress'>('standard');
  const [annActivation, setAnnActivation] = useState<ActivationType>('tanh');
  const [annLearningRate, setAnnLearningRate] = useState<number>(0.25);
  const [annTargetEpochs, setAnnTargetEpochs] = useState<number>(250);
  const [annWeights, setAnnWeights] = useState<ANNWeights>(initialPretrained.weights);
  const [annEpoch, setAnnEpoch] = useState<number>(200);
  const [annStatus, setAnnStatus] = useState<'idle' | 'training' | 'paused' | 'completed'>(
    'completed'
  );
  const [annHistory, setAnnHistory] = useState<ANNEpochRecord[]>(initialPretrained.history);
  const [annTrainMetrics, setAnnTrainMetrics] = useState<ANNMetrics>(
    initialPretrained.trainMetrics
  );
  const [annTestMetrics, setAnnTestMetrics] = useState<ANNMetrics>(initialPretrained.testMetrics);
  const [annTestPredictions, setAnnTestPredictions] = useState<ANNTestPrediction[]>(
    initialPretrained.testPredictions
  );

  // GA state
  const [gaConfig, setGaConfig] = useState<GAConfig>(DEFAULT_GA_CONFIG);
  const [gaStatus, setGaStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const [gaGeneration, setGaGeneration] = useState<number>(0);
  const [gaPopulation, setGaPopulation] = useState<GAChromosome[]>([]);
  const [gaHistory, setGaHistory] = useState<GAGenerationRecord[]>([]);
  const [gaBestChromosome, setGaBestChromosome] = useState<GAChromosome | null>(null);
  const [gaOperatorSnapshot, setGaOperatorSnapshot] = useState<GAOperatorSnapshot | null>(null);
  const [gaSummary, setGaSummary] = useState<GAOptimizationSummary | null>(null);

  // Hybrid fusion weight
  const [fuzzyWeight, setFuzzyWeightState] = useState<number>(0.4);

  // Notifications
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'init-1',
      title: 'Baseline Models Initialized',
      detail:
        'Mamdani Fuzzy Engine (18 rules) and 5-8-1 ANN (200 epochs on Standard synthetic benchmark) are ready.',
      type: 'info',
      timestamp: new Date().toISOString(),
      read: false,
    },
  ]);

  const pushNotification = useCallback(
    (title: string, detail: string, type: 'info' | 'success' | 'warning' = 'info') => {
      setNotifications((prev) => [
        {
          id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          detail,
          type,
          timestamp: new Date().toISOString(),
          read: false,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  // Experiment history persisted in localStorage
  const [experimentHistory, setExperimentHistory] = useState<ExperimentRecord[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ExperimentRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage failure
    }
    return buildInitialSeededHistory(initialPretrained.weights);
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(experimentHistory.slice(0, 60)));
    } catch {
      // ignore storage failure
    }
  }, [experimentHistory]);

  const validationErrors = useMemo(() => validateParameters(params), [params]);

  const activeFuzzyConfig = useMemo(
    () => (useOptimizedMF && optimizedMFConfig ? optimizedMFConfig : DEFAULT_FUZZY_MF_CONFIG),
    [useOptimizedMF, optimizedMFConfig]
  );

  const fuzzyBaselineResult = useMemo(
    () => runFuzzyInference(params, DEFAULT_FUZZY_MF_CONFIG, false),
    [params]
  );

  const fuzzyResult = useMemo(
    () =>
      useOptimizedMF && optimizedMFConfig
        ? runFuzzyInference(params, optimizedMFConfig, true)
        : fuzzyBaselineResult,
    [params, useOptimizedMF, optimizedMFConfig, fuzzyBaselineResult]
  );

  const annForwardPass = useMemo(
    () => forwardPass(params, annWeights, annActivation),
    [params, annWeights, annActivation]
  );

  const hybridResult = useMemo(
    () =>
      runHybridAssessment({
        params,
        activeFuzzyConfig,
        usedOptimizedMF: useOptimizedMF && Boolean(optimizedMFConfig),
        annWeights,
        annActivation,
        fuzzyWeight,
        annWeight: Number((1 - fuzzyWeight).toFixed(2)),
      }),
    [params, activeFuzzyConfig, useOptimizedMF, optimizedMFConfig, annWeights, annActivation, fuzzyWeight]
  );

  // Parameter setters
  const setParams = useCallback((next: WaterParameters, scenarioId = 'custom') => {
    setParamsState(next);
    setActiveScenarioId(scenarioId);
  }, []);

  const updateSingleParam = useCallback((key: keyof WaterParameters, value: number) => {
    setParamsState((prev) => ({ ...prev, [key]: value }));
    setActiveScenarioId('custom');
  }, []);

  const loadScenario = useCallback(
    (scenarioId: string) => {
      const preset = SCENARIO_PRESETS.find((s) => s.id === scenarioId);
      if (!preset) return;
      setParamsState({ ...preset.params });
      setActiveScenarioId(preset.id);
      setLastAnalyzedAt(new Date().toISOString());
    },
    []
  );

  const loadCustomReading = useCallback((nextParams: WaterParameters, label: string) => {
    setParamsState({ ...nextParams });
    setActiveScenarioId('custom');
    setLastAnalyzedAt(new Date().toISOString());
    pushNotification('Station Parameters Loaded', `Loaded simulated readings from ${label} into active workspace.`, 'info');
  }, [pushNotification]);

  const resetParameters = useCallback(() => {
    setParamsState({ ...DEFAULT_PARAMETERS });
    setActiveScenarioId('clean');
    setLastAnalyzedAt(new Date().toISOString());
  }, []);

  const runFullAnalysis = useCallback(
    async (scenarioLabel?: string) => {
      const errs = validateParameters(params);
      if (errs.length > 0) {
        pushNotification('Validation Error', errs[0], 'warning');
        return;
      }
      setIsAnalyzing(true);
      await new Promise((resolve) => setTimeout(resolve, 420));

      const fresh = runHybridAssessment({
        params,
        activeFuzzyConfig,
        usedOptimizedMF: useOptimizedMF && Boolean(optimizedMFConfig),
        annWeights,
        annActivation,
        fuzzyWeight,
        annWeight: Number((1 - fuzzyWeight).toFixed(2)),
      });

      const presetName =
        scenarioLabel ||
        SCENARIO_PRESETS.find((s) => s.id === activeScenarioId)?.name ||
        'Custom Analysis';

      const record: ExperimentRecord = {
        id: `exp-${Date.now()}`,
        timestamp: fresh.timestamp,
        scenarioName: presetName,
        params: { ...params },
        fuzzyScore: fresh.fuzzyScore,
        annScore: fresh.annScore,
        hybridScore: fresh.hybridScore,
        classification: fresh.classification,
        usedOptimizedMF: fresh.usedOptimizedMF,
      };

      setExperimentHistory((prev) => [record, ...prev].slice(0, 60));
      setLastAnalyzedAt(fresh.timestamp);
      setIsAnalyzing(false);

      pushNotification(
        `Analysis Complete · ${fresh.classification}`,
        `Hybrid WQI: ${fresh.hybridScore.toFixed(1)} (Fuzzy ${fresh.fuzzyScore.toFixed(1)} · ANN ${fresh.annScore.toFixed(1)})`,
        fresh.riskLevel === 'High' || fresh.riskLevel === 'Elevated' ? 'warning' : 'success'
      );
    },
    [
      params,
      activeFuzzyConfig,
      useOptimizedMF,
      optimizedMFConfig,
      annWeights,
      annActivation,
      fuzzyWeight,
      activeScenarioId,
      pushNotification,
    ]
  );

  // ---------- ANN Live Training Loop ----------
  const annTimerRef = useRef<number | null>(null);
  const annWeightsRef = useRef(annWeights);
  annWeightsRef.current = annWeights;
  const annEpochRef = useRef(annEpoch);
  annEpochRef.current = annEpoch;

  const stopANNLoop = useCallback(() => {
    if (annTimerRef.current !== null) {
      window.clearInterval(annTimerRef.current);
      annTimerRef.current = null;
    }
  }, []);

  const resetANN = useCallback(
    (pretrained = false) => {
      stopANNLoop();
      const split = DATASETS[annDatasetId];
      if (pretrained) {
        const res = pretrainBaselineANN(
          split.train,
          split.test,
          200,
          annLearningRate,
          annActivation,
          4201
        );
        setAnnWeights(res.weights);
        setAnnEpoch(200);
        setAnnHistory(res.history);
        setAnnTrainMetrics(res.trainMetrics);
        setAnnTestMetrics(res.testMetrics);
        setAnnTestPredictions(res.testPredictions);
        setAnnStatus('completed');
      } else {
        const freshW = initializeANNWeights(4201 + Math.floor(Date.now() % 97));
        const trEval = evaluateANN(freshW, split.train, annActivation);
        const teEval = evaluateANN(freshW, split.test, annActivation);
        setAnnWeights(freshW);
        setAnnEpoch(0);
        setAnnHistory([
          {
            epoch: 0,
            trainLoss: trEval.normalizedMse,
            testLoss: teEval.normalizedMse,
            trainMae: trEval.metrics.mae,
            testMae: teEval.metrics.mae,
          },
        ]);
        setAnnTrainMetrics(trEval.metrics);
        setAnnTestMetrics(teEval.metrics);
        setAnnTestPredictions(teEval.predictions);
        setAnnStatus('idle');
      }
    },
    [annDatasetId, annLearningRate, annActivation, stopANNLoop]
  );

  const pauseANNTraining = useCallback(() => {
    stopANNLoop();
    setAnnStatus('paused');
  }, [stopANNLoop]);

  const startANNTraining = useCallback(() => {
    stopANNLoop();
    const split = DATASETS[annDatasetId];

    // If already at or past target epochs, reset fresh before starting
    let currentWeights = annWeightsRef.current;
    let currentEpoch = annEpochRef.current;
    if (currentEpoch >= annTargetEpochs) {
      currentWeights = initializeANNWeights(4201);
      currentEpoch = 0;
      const tr0 = evaluateANN(currentWeights, split.train, annActivation);
      const te0 = evaluateANN(currentWeights, split.test, annActivation);
      setAnnWeights(currentWeights);
      setAnnEpoch(0);
      setAnnHistory([
        {
          epoch: 0,
          trainLoss: tr0.normalizedMse,
          testLoss: te0.normalizedMse,
          trainMae: tr0.metrics.mae,
          testMae: te0.metrics.mae,
        },
      ]);
      annWeightsRef.current = currentWeights;
      annEpochRef.current = 0;
    }

    setAnnStatus('training');

    annTimerRef.current = window.setInterval(() => {
      const batchEpochs = 5;
      let w = annWeightsRef.current;
      let ep = annEpochRef.current;
      const target = annTargetEpochs;

      for (let step = 0; step < batchEpochs && ep < target; step++) {
        ep += 1;
        const res = trainOneEpoch(w, split.train, annLearningRate, annActivation, ep);
        w = res.weights;
      }

      const trEval = evaluateANN(w, split.train, annActivation);
      const teEval = evaluateANN(w, split.test, annActivation);

      annWeightsRef.current = w;
      annEpochRef.current = ep;
      setAnnWeights(w);
      setAnnEpoch(ep);
      setAnnTrainMetrics(trEval.metrics);
      setAnnTestMetrics(teEval.metrics);
      setAnnTestPredictions(teEval.predictions);
      setAnnHistory((prev) => [
        ...prev,
        {
          epoch: ep,
          trainLoss: trEval.normalizedMse,
          testLoss: teEval.normalizedMse,
          trainMae: trEval.metrics.mae,
          testMae: teEval.metrics.mae,
        },
      ]);

      if (ep >= target) {
        stopANNLoop();
        setAnnStatus('completed');
        pushNotification(
          'ANN Training Complete',
          `${ep} epochs finished · Held-out Test RMSE: ${teEval.metrics.rmse.toFixed(2)}, R²: ${teEval.metrics.r2.toFixed(3)}`,
          'success'
        );
      }
    }, 65);
  }, [annDatasetId, annTargetEpochs, annLearningRate, annActivation, stopANNLoop, pushNotification]);

  useEffect(() => () => stopANNLoop(), [stopANNLoop]);

  // ---------- Genetic Algorithm Live Optimization Loop ----------
  const gaTimerRef = useRef<number | null>(null);
  const gaPopRef = useRef<GAChromosome[]>(gaPopulation);
  gaPopRef.current = gaPopulation;
  const gaGenRef = useRef<number>(gaGeneration);
  gaGenRef.current = gaGeneration;

  // Deterministic 72-sample training subset for fast responsive browser GA evolution
  const gaEvalSubset = useMemo(() => {
    const train = DATASETS[annDatasetId].train;
    return train.filter((_, idx) => idx % 2 === 0).slice(0, 72);
  }, [annDatasetId]);

  const stopGALoop = useCallback(() => {
    if (gaTimerRef.current !== null) {
      window.clearInterval(gaTimerRef.current);
      gaTimerRef.current = null;
    }
  }, []);

  const finalizeGASummary = useCallback(
    (bestChr: GAChromosome) => {
      const split = DATASETS[annDatasetId];
      const summary = computeGAEvaluationSummary(bestChr.genes, split.train, split.test);
      const decoded = decodeGenesToMFConfig(bestChr.genes);
      setOptimizedMFConfig(decoded);
      setGaSummary(summary);
      return summary;
    },
    [annDatasetId]
  );

  const resetGA = useCallback(() => {
    stopGALoop();
    setGaStatus('idle');
    setGaGeneration(0);
    setGaPopulation([]);
    setGaHistory([]);
    setGaBestChromosome(null);
    setGaOperatorSnapshot(null);
    setGaSummary(null);
    setOptimizedMFConfig(null);
    setUseOptimizedMF(false);
    gaPopRef.current = [];
    gaGenRef.current = 0;
  }, [stopGALoop]);

  const advanceOneGAGen = useCallback(() => {
    let pop = gaPopRef.current;
    let gen = gaGenRef.current;

    if (pop.length === 0) {
      pop = createInitialPopulation(gaConfig, gaEvalSubset, 7731);
      const best0 = pop[0];
      const avg0 = Number((pop.reduce((a, c) => a + c.fitness, 0) / pop.length).toFixed(4));
      gaPopRef.current = pop;
      gaGenRef.current = 0;
      setGaPopulation(pop);
      setGaBestChromosome(best0);
      setGaHistory([
        {
          generation: 0,
          bestFitness: best0.fitness,
          avgFitness: avg0,
          worstFitness: pop[pop.length - 1].fitness,
          bestRmse: best0.trainRmse,
          bestMae: best0.trainMae,
        },
      ]);
    }

    gen += 1;
    const step = evolveOneGeneration(pop, gaConfig, gaEvalSubset, gen);
    gaPopRef.current = step.population;
    gaGenRef.current = gen;

    setGaPopulation(step.population);
    setGaGeneration(gen);
    setGaBestChromosome(step.best);
    setGaOperatorSnapshot(step.operatorSnapshot);
    setGaHistory((prev) => [
      ...prev,
      {
        generation: gen,
        bestFitness: step.best.fitness,
        avgFitness: step.avgFitness,
        worstFitness: step.worstFitness,
        bestRmse: step.best.trainRmse,
        bestMae: step.best.trainMae,
      },
    ]);

    const decoded = decodeGenesToMFConfig(step.best.genes);
    setOptimizedMFConfig(decoded);

    if (gen >= gaConfig.generations) {
      stopGALoop();
      setGaStatus('completed');
      const summary = finalizeGASummary(step.best);
      setUseOptimizedMF(true);
      const delta = summary.baselineTestMetrics.rmse - summary.optimizedTestMetrics.rmse;
      pushNotification(
        'GA Optimization Complete',
        `Test RMSE: ${summary.baselineTestMetrics.rmse.toFixed(2)} → ${summary.optimizedTestMetrics.rmse.toFixed(2)} (${delta >= 0 ? `-${delta.toFixed(2)} improved` : `+${Math.abs(delta).toFixed(2)} change`}). Optimized MFs applied.`,
        'success'
      );
    }
  }, [gaConfig, gaEvalSubset, stopGALoop, finalizeGASummary, pushNotification]);

  const startGA = useCallback(() => {
    stopGALoop();
    const initialPop = createInitialPopulation(gaConfig, gaEvalSubset, 7731);
    const best0 = initialPop[0];
    const avg0 = Number(
      (initialPop.reduce((a, c) => a + c.fitness, 0) / initialPop.length).toFixed(4)
    );
    gaPopRef.current = initialPop;
    gaGenRef.current = 0;

    setGaPopulation(initialPop);
    setGaGeneration(0);
    setGaBestChromosome(best0);
    setGaOperatorSnapshot(null);
    setGaHistory([
      {
        generation: 0,
        bestFitness: best0.fitness,
        avgFitness: avg0,
        worstFitness: initialPop[initialPop.length - 1].fitness,
        bestRmse: best0.trainRmse,
        bestMae: best0.trainMae,
      },
    ]);
    setGaSummary(
      computeGAEvaluationSummary(
        encodeMFConfigToGenes(DEFAULT_FUZZY_MF_CONFIG),
        DATASETS[annDatasetId].train,
        DATASETS[annDatasetId].test
      )
    );
    setGaStatus('running');

    gaTimerRef.current = window.setInterval(() => {
      advanceOneGAGen();
    }, 110);
  }, [gaConfig, gaEvalSubset, annDatasetId, stopGALoop, advanceOneGAGen]);

  const pauseGA = useCallback(() => {
    stopGALoop();
    setGaStatus('paused');
    if (gaPopRef.current.length > 0) {
      finalizeGASummary(gaPopRef.current[0]);
    }
  }, [stopGALoop, finalizeGASummary]);

  const resumeGA = useCallback(() => {
    if (gaGenRef.current >= gaConfig.generations) return;
    stopGALoop();
    setGaStatus('running');
    gaTimerRef.current = window.setInterval(() => {
      advanceOneGAGen();
    }, 110);
  }, [gaConfig.generations, stopGALoop, advanceOneGAGen]);

  const stepGAGeneration = useCallback(() => {
    stopGALoop();
    if (gaGenRef.current >= gaConfig.generations) return;
    advanceOneGAGen();
    if (gaGenRef.current < gaConfig.generations) {
      setGaStatus('paused');
      if (gaPopRef.current.length > 0) {
        finalizeGASummary(gaPopRef.current[0]);
      }
    }
  }, [gaConfig.generations, stopGALoop, advanceOneGAGen, finalizeGASummary]);

  useEffect(() => () => stopGALoop(), [stopGALoop]);

  const setFuzzyWeight = useCallback((w: number) => {
    const clamped = Math.max(0, Math.min(1, Number(w.toFixed(2))));
    setFuzzyWeightState(clamped);
  }, []);

  const clearExperimentHistory = useCallback(() => {
    setExperimentHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value: AquaContextValue = {
    themeId,
    theme,
    setThemeId,
    activeModule,
    setActiveModule,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    params,
    setParams,
    updateSingleParam,
    activeScenarioId,
    loadScenario,
    loadCustomReading,
    resetParameters,
    validationErrors,
    isAnalyzing,
    lastAnalyzedAt,
    runFullAnalysis,
    activeFuzzyConfig,
    optimizedMFConfig,
    useOptimizedMF,
    setUseOptimizedMF,
    fuzzyResult,
    fuzzyBaselineResult,
    annWeights,
    annActivation,
    setAnnActivation,
    annDatasetId,
    setAnnDatasetId,
    annLearningRate,
    setAnnLearningRate,
    annTargetEpochs,
    setAnnTargetEpochs,
    annEpoch,
    annStatus,
    annHistory,
    annTrainMetrics,
    annTestMetrics,
    annTestPredictions,
    annForwardPass,
    startANNTraining,
    pauseANNTraining,
    resetANN,
    gaConfig,
    setGaConfig,
    gaStatus,
    gaGeneration,
    gaPopulation,
    gaHistory,
    gaBestChromosome,
    gaOperatorSnapshot,
    gaSummary,
    startGA,
    pauseGA,
    resumeGA,
    stepGAGeneration,
    resetGA,
    fuzzyWeight,
    setFuzzyWeight,
    hybridResult,
    experimentHistory,
    clearExperimentHistory,
    notifications,
    markAllNotificationsRead,
  };

  return <AquaContext.Provider value={value}>{children}</AquaContext.Provider>;
}

export function useAqua() {
  const ctx = useContext(AquaContext);
  if (!ctx) throw new Error('useAqua must be used within AquaProvider');
  return ctx;
}
