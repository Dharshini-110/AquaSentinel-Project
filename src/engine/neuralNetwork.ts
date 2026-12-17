import { clamp, createSeededRandom, normalizeParameters } from './datasets';
import {
  ActivationType,
  ANNForwardPass,
  ANNMetrics,
  ANNTestPrediction,
  ANNWeights,
  DatasetSample,
  WaterParameters,
} from './types';

export const ANN_INPUT_COUNT = 5;
export const ANN_HIDDEN_COUNT = 8;
export const ANN_OUTPUT_COUNT = 1;

export function sigmoid(x: number): number {
  const c = clamp(x, -30, 30);
  return 1 / (1 + Math.exp(-c));
}

export function sigmoidDerivativeFromOutput(a: number): number {
  return a * (1 - a);
}

export function hiddenActivate(z: number, activation: ActivationType): number {
  if (activation === 'relu') {
    return z > 0 ? z : 0.01 * z; // Leaky ReLU (0.01 slope) prevents dead neurons during live lab experiments
  }
  return Math.tanh(clamp(z, -20, 20));
}

export function hiddenDerivative(z: number, a: number, activation: ActivationType): number {
  if (activation === 'relu') {
    return z > 0 ? 1 : 0.01;
  }
  return 1 - a * a;
}

/**
 * Deterministic Xavier/Glorot weight initialization for 5 -> 8 -> 1 architecture.
 */
export function initializeANNWeights(seed = 4201): ANNWeights {
  const rand = createSeededRandom(seed);
  const limitIH = Math.sqrt(6 / (ANN_INPUT_COUNT + ANN_HIDDEN_COUNT));
  const limitHO = Math.sqrt(6 / (ANN_HIDDEN_COUNT + ANN_OUTPUT_COUNT));

  const wIH: number[][] = [];
  const bH: number[] = [];
  for (let h = 0; h < ANN_HIDDEN_COUNT; h++) {
    const row: number[] = [];
    for (let i = 0; i < ANN_INPUT_COUNT; i++) {
      row.push(Number(((rand() * 2 - 1) * limitIH).toFixed(5)));
    }
    wIH.push(row);
    bH.push(Number(((rand() * 2 - 1) * 0.2).toFixed(5)));
  }

  const wHO: number[] = [];
  for (let h = 0; h < ANN_HIDDEN_COUNT; h++) {
    wHO.push(Number(((rand() * 2 - 1) * limitHO).toFixed(5)));
  }
  const bO = 0;

  return { wIH, bH, wHO, bO };
}

export function cloneANNWeights(w: ANNWeights): ANNWeights {
  return {
    wIH: w.wIH.map((row) => [...row]),
    bH: [...w.bH],
    wHO: [...w.wHO],
    bO: w.bO,
  };
}

/**
 * Forward Propagation: 5 -> 8 -> 1
 * Exposes intermediate weighted sums (z) and activations (a) for visualization.
 */
export function forwardPass(
  params: WaterParameters,
  weights: ANNWeights,
  activation: ActivationType = 'tanh'
): ANNForwardPass {
  const rawInputs = [
    params.ph,
    params.turbidity,
    params.dissolvedOxygen,
    params.temperature,
    params.conductivity,
  ];
  const normalizedInputs = normalizeParameters(params);

  const hiddenWeightedSums: number[] = new Array(ANN_HIDDEN_COUNT);
  const hiddenActivations: number[] = new Array(ANN_HIDDEN_COUNT);

  for (let h = 0; h < ANN_HIDDEN_COUNT; h++) {
    let z = weights.bH[h];
    for (let i = 0; i < ANN_INPUT_COUNT; i++) {
      z += weights.wIH[h][i] * normalizedInputs[i];
    }
    hiddenWeightedSums[h] = z;
    hiddenActivations[h] = hiddenActivate(z, activation);
  }

  let outputWeightedSum = weights.bO;
  for (let h = 0; h < ANN_HIDDEN_COUNT; h++) {
    outputWeightedSum += weights.wHO[h] * hiddenActivations[h];
  }

  const outputActivation = sigmoid(outputWeightedSum);
  const predictedScore = Number(clamp(outputActivation * 100, 0, 100).toFixed(2));

  return {
    rawInputs,
    normalizedInputs,
    hiddenWeightedSums,
    hiddenActivations,
    outputWeightedSum,
    outputActivation,
    predictedScore,
  };
}

/**
 * Performs one full epoch of mini-batch Stochastic Gradient Descent with Backpropagation.
 * Returns updated weights (pure / immutable for safe React state updates).
 */
export function trainOneEpoch(
  weights: ANNWeights,
  trainSamples: DatasetSample[],
  learningRate: number,
  activation: ActivationType = 'tanh',
  epochIndex = 0
): { weights: ANNWeights; trainLoss: number } {
  const next = cloneANNWeights(weights);
  const lr = clamp(learningRate, 0.001, 2.0);
  const n = trainSamples.length;
  if (n === 0) return { weights: next, trainLoss: 0 };

  // Deterministic per-epoch shuffling for healthy SGD convergence
  const indices = Array.from({ length: n }, (_, idx) => idx);
  const rand = createSeededRandom(10007 + epochIndex * 97);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }

  const batchSize = 16;
  let totalSquaredError = 0;

  for (let bStart = 0; bStart < n; bStart += batchSize) {
    const bEnd = Math.min(bStart + batchSize, n);
    const bLen = bEnd - bStart;

    const gradWIH: number[][] = Array.from({ length: ANN_HIDDEN_COUNT }, () =>
      new Array(ANN_INPUT_COUNT).fill(0)
    );
    const gradBH: number[] = new Array(ANN_HIDDEN_COUNT).fill(0);
    const gradWHO: number[] = new Array(ANN_HIDDEN_COUNT).fill(0);
    let gradBO = 0;

    for (let k = bStart; k < bEnd; k++) {
      const sample = trainSamples[indices[k]];
      const fp = forwardPass(sample.params, next, activation);
      const targetNorm = clamp(sample.targetScore / 100, 0, 1);
      const error = fp.outputActivation - targetNorm; // y_hat - y
      totalSquaredError += error * error;

      // dL/dz_out for L = 0.5 * (y_hat - y)^2 -> (y_hat - y) * sigmoid'(z_out)
      const deltaOut = error * sigmoidDerivativeFromOutput(fp.outputActivation);
      gradBO += deltaOut;

      for (let h = 0; h < ANN_HIDDEN_COUNT; h++) {
        gradWHO[h] += deltaOut * fp.hiddenActivations[h];
        const deltaH =
          deltaOut *
          next.wHO[h] *
          hiddenDerivative(fp.hiddenWeightedSums[h], fp.hiddenActivations[h], activation);
        gradBH[h] += deltaH;
        for (let i = 0; i < ANN_INPUT_COUNT; i++) {
          gradWIH[h][i] += deltaH * fp.normalizedInputs[i];
        }
      }
    }

    // Apply gradient descent with mild L2 regularization (1e-4) and gradient clipping
    const reg = 1e-4;
    next.bO -= lr * clamp(gradBO / bLen, -2, 2);
    for (let h = 0; h < ANN_HIDDEN_COUNT; h++) {
      const gHO = clamp(gradWHO[h] / bLen + reg * next.wHO[h], -2, 2);
      next.wHO[h] -= lr * gHO;
      next.bH[h] -= lr * clamp(gradBH[h] / bLen, -2, 2);
      for (let i = 0; i < ANN_INPUT_COUNT; i++) {
        const gIH = clamp(gradWIH[h][i] / bLen + reg * next.wIH[h][i], -2, 2);
        next.wIH[h][i] -= lr * gIH;
      }
    }
  }

  return {
    weights: next,
    trainLoss: Number((totalSquaredError / n).toFixed(6)),
  };
}

/**
 * Evaluates the ANN on a dataset split (train or held-out test set).
 * Returns MAE, RMSE, MSE (on 0-100 score scale), and R².
 */
export function evaluateANN(
  weights: ANNWeights,
  samples: DatasetSample[],
  activation: ActivationType = 'tanh'
): { metrics: ANNMetrics; normalizedMse: number; predictions: ANNTestPrediction[] } {
  if (samples.length === 0) {
    return {
      metrics: { mse: 0, mae: 0, rmse: 0, r2: 0 },
      normalizedMse: 0,
      predictions: [],
    };
  }

  let meanTarget = 0;
  for (const s of samples) meanTarget += s.targetScore;
  meanTarget /= samples.length;

  let ssRes = 0;
  let ssTot = 0;
  let sumAbs = 0;
  let normSq = 0;
  const predictions: ANNTestPrediction[] = [];

  for (const s of samples) {
    const fp = forwardPass(s.params, weights, activation);
    const err = fp.predictedScore - s.targetScore;
    ssRes += err * err;
    sumAbs += Math.abs(err);
    const diff = s.targetScore - meanTarget;
    ssTot += diff * diff;
    const normErr = fp.outputActivation - s.targetScore / 100;
    normSq += normErr * normErr;

    predictions.push({
      id: s.id,
      actual: Number(s.targetScore.toFixed(2)),
      predicted: fp.predictedScore,
      error: Number(err.toFixed(2)),
    });
  }

  const mse = ssRes / samples.length;
  const rmse = Math.sqrt(mse);
  const mae = sumAbs / samples.length;
  const r2 = ssTot > 1e-9 ? 1 - ssRes / ssTot : 0;

  return {
    metrics: {
      mse: Number(mse.toFixed(3)),
      mae: Number(mae.toFixed(3)),
      rmse: Number(rmse.toFixed(3)),
      r2: Number(r2.toFixed(4)),
    },
    normalizedMse: Number((normSq / samples.length).toFixed(6)),
    predictions,
  };
}

/**
 * Trains a clean baseline model synchronously for initial startup so the
 * dashboard starts with a genuinely trained model (and exposes real epoch history).
 */
export function pretrainBaselineANN(
  trainSamples: DatasetSample[],
  testSamples: DatasetSample[],
  epochs = 220,
  learningRate = 0.25,
  activation: ActivationType = 'tanh',
  seed = 4201
) {
  let weights = initializeANNWeights(seed);
  const history: {
    epoch: number;
    trainLoss: number;
    testLoss: number;
    trainMae: number;
    testMae: number;
  }[] = [];

  for (let e = 1; e <= epochs; e++) {
    const step = trainOneEpoch(weights, trainSamples, learningRate, activation, e);
    weights = step.weights;

    if (e === 1 || e % 10 === 0 || e === epochs) {
      const trEval = evaluateANN(weights, trainSamples, activation);
      const teEval = evaluateANN(weights, testSamples, activation);
      history.push({
        epoch: e,
        trainLoss: trEval.normalizedMse,
        testLoss: teEval.normalizedMse,
        trainMae: trEval.metrics.mae,
        testMae: teEval.metrics.mae,
      });
    }
  }

  const trainEval = evaluateANN(weights, trainSamples, activation);
  const testEval = evaluateANN(weights, testSamples, activation);

  return {
    weights,
    history,
    trainMetrics: trainEval.metrics,
    testMetrics: testEval.metrics,
    testPredictions: testEval.predictions,
  };
}
