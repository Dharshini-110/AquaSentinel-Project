import React, { useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAqua } from '../context/AquaContext';
import { computeReferenceWQI, DATASETS, PARAMETER_META, PARAMETER_ORDER } from '../engine/datasets';
import { ActivationType } from '../engine/types';

export const NeuralNetworkLab: React.FC = () => {
  const {
    params,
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
    theme,
  } = useAqua();

  const [selectedNeuron, setSelectedNeuron] = useState<{
    layer: 'hidden' | 'output';
    index: number;
  }>({ layer: 'hidden', index: 0 });

  const currentReference = useMemo(() => computeReferenceWQI(params), [params]);
  const predictionDelta = annForwardPass.predictedScore - currentReference;
  const datasetInfo = DATASETS[annDatasetId];

  // SVG Layout coordinates for 5 -> 8 -> 1 network
  const svgW = 660;
  const svgH = 380;
  const inputX = 95;
  const hiddenX = 330;
  const outputX = 565;

  const inputNodes = PARAMETER_ORDER.map((key, idx) => ({
    key,
    label: PARAMETER_META[key].shortLabel,
    raw: annForwardPass.rawInputs[idx],
    norm: annForwardPass.normalizedInputs[idx],
    x: inputX,
    y: 58 + idx * 66,
  }));

  const hiddenNodes = Array.from({ length: 8 }, (_, idx) => ({
    index: idx,
    z: annForwardPass.hiddenWeightedSums[idx],
    a: annForwardPass.hiddenActivations[idx],
    b: annWeights.bH[idx],
    x: hiddenX,
    y: 34 + idx * 44.5,
  }));

  const outputNode = {
    z: annForwardPass.outputWeightedSum,
    a: annForwardPass.outputActivation,
    score: annForwardPass.predictedScore,
    b: annWeights.bO,
    x: outputX,
    y: svgH / 2,
  };

  const progressPct = Math.min(100, Math.round((annEpoch / Math.max(1, annTargetEpochs)) * 100));

  return (
    <div className="space-y-6">
      {/* Header & Training Controls */}
      <section className="aqua-panel rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold aqua-title-gradient">
              Artificial Neural Network Laboratory (5 → 8 → 1)
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Genuine browser-side feed-forward perceptron with mini-batch backpropagation, live
              weight visualization, and honest held-out test set evaluation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {annStatus === 'training' ? (
              <button
                type="button"
                onClick={pauseANNTraining}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FFB020] text-[#050918] hover:brightness-110 transition-all whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                Pause Training
              </button>
            ) : (
              <button
                type="button"
                onClick={startANNTraining}
                className="aqua-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {annStatus === 'paused' ? 'Resume Training' : 'Start Training'}
              </button>
            )}

            <button
              type="button"
              onClick={() => resetANN(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#071321] border border-[#1E3B55] text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Random
            </button>

            <button
              type="button"
              onClick={() => resetANN(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#071321] border border-[#10B981]/35 text-[#10B981] hover:bg-[#10B981]/10 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Pretrain Baseline
            </button>
          </div>
        </div>

        {/* Hyperparameter Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#1A3954]">
          <div className="space-y-1.5">
            <label htmlFor="ann-dataset" className="text-xs font-medium text-[#94A3B8]">
              Training Dataset (Synthetic)
            </label>
            <select
              id="ann-dataset"
              value={annDatasetId}
              disabled={annStatus === 'training'}
              onChange={(e) => setAnnDatasetId(e.target.value as 'standard' | 'stress')}
              className="w-full px-3 py-2 rounded-lg bg-[#071321] border border-[#1E3B55] text-xs text-[#F8FAFC] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#00D4FF]"
            >
              <option value="standard">Standard Freshwater (160/40)</option>
              <option value="stress">Industrial Stress (160/40)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ann-activation" className="text-xs font-medium text-[#94A3B8]">
              Hidden Layer Activation
            </label>
            <select
              id="ann-activation"
              value={annActivation}
              disabled={annStatus === 'training'}
              onChange={(e) => setAnnActivation(e.target.value as ActivationType)}
              className="w-full px-3 py-2 rounded-lg bg-[#071321] border border-[#1E3B55] text-xs text-[#F8FAFC] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#00D4FF]"
            >
              <option value="tanh">Hyperbolic Tangent (tanh)</option>
              <option value="relu">Leaky ReLU (α = 0.01)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Learning Rate (η)</span>
              <span className="font-mono text-[#00D4FF] tabular-nums">
                {annLearningRate.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              aria-label="Learning rate"
              min={0.05}
              max={0.6}
              step={0.05}
              value={annLearningRate}
              onChange={(e) => setAnnLearningRate(parseFloat(e.target.value))}
              className="aqua-slider w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Target Epochs</span>
              <span className="font-mono text-[#00D4FF] tabular-nums">{annTargetEpochs}</span>
            </div>
            <input
              type="range"
              aria-label="Target training epochs"
              min={50}
              max={500}
              step={50}
              value={annTargetEpochs}
              onChange={(e) => setAnnTargetEpochs(parseInt(e.target.value, 10))}
              className="aqua-slider w-full"
            />
          </div>
        </div>

        {/* Training Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#94A3B8]">
              Status: <span className="font-mono text-[#F8FAFC] capitalize">{annStatus}</span> ·
              Epoch <span className="font-mono text-[#00D4FF] tabular-nums">{annEpoch}</span> /{' '}
              {annTargetEpochs}
            </span>
            <span className="text-[11px] text-[#64748B]">{datasetInfo.description}</span>
          </div>
          <div className="h-2 rounded-full bg-[#071321] overflow-hidden">
            <div
              className="h-full bg-[#00D4FF] transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* NETWORK ARCHITECTURE DIAGRAM + NEURON INSPECTOR */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-8 aqua-panel rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1A3954]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Live Feed-Forward Topology (5 → 8 → 1)
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Click any hidden or output neuron to inspect weights, bias, and activation math.
                Cyan edges = positive weight; Amber edges = negative weight.
              </p>
            </div>
            <div className="text-xs font-mono text-[#94A3B8]">48 weights · 9 biases</div>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto"
            role="img"
            aria-label="5-8-1 Artificial Neural Network topology with live connection weights and activations"
          >
            {/* Layer Labels */}
            <text x={inputX} y={16} textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
              Input Layer (5)
            </text>
            <text x={hiddenX} y={16} textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
              Hidden Layer (8 · {annActivation})
            </text>
            <text x={outputX} y={16} textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
              Output (Sigmoid)
            </text>

            {/* Input -> Hidden Connections */}
            {hiddenNodes.map((h) =>
              inputNodes.map((inp, iIdx) => {
                const w = annWeights.wIH[h.index][iIdx];
                const mag = Math.min(1, Math.abs(w) / 2.2);
                const isSelected =
                  selectedNeuron.layer === 'hidden' && selectedNeuron.index === h.index;
                return (
                  <line
                    key={`ih-${h.index}-${iIdx}`}
                    x1={inp.x + 22}
                    y1={inp.y}
                    x2={h.x - 16}
                    y2={h.y}
                    stroke={w >= 0 ? theme.accent : theme.accent2}
                    strokeWidth={isSelected ? 1.2 + mag * 2.4 : 0.6 + mag * 1.4}
                    strokeOpacity={isSelected ? 0.92 : 0.2 + mag * 0.38}
                  />
                );
              })
            )}

            {/* Hidden -> Output Connections */}
            {hiddenNodes.map((h) => {
              const w = annWeights.wHO[h.index];
              const mag = Math.min(1, Math.abs(w) / 2.5);
              const isSelected =
                selectedNeuron.layer === 'output' ||
                (selectedNeuron.layer === 'hidden' && selectedNeuron.index === h.index);
              return (
                <line
                  key={`ho-${h.index}`}
                  x1={h.x + 16}
                  y1={h.y}
                  x2={outputNode.x - 28}
                  y2={outputNode.y}
                  stroke={w >= 0 ? '#10E5A5' : '#FF5C77'}
                  strokeWidth={isSelected ? 1.5 + mag * 2.6 : 0.9 + mag * 1.8}
                  strokeOpacity={isSelected ? 0.95 : 0.35 + mag * 0.42}
                />
              );
            })}

            {/* Input Nodes */}
            {inputNodes.map((inp) => (
              <g key={inp.key}>
                <circle
                  cx={inp.x}
                  cy={inp.y}
                  r={22}
                  fill={theme.surface}
                  stroke={theme.accent}
                  strokeWidth={1.6}
                />
                <text
                  x={inp.x}
                  y={inp.y - 2}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="10"
                  fontWeight="600"
                >
                  {inp.label}
                </text>
                <text
                  x={inp.x}
                  y={inp.y + 11}
                  textAnchor="middle"
                  fill="#00D4FF"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {inp.norm.toFixed(2)}
                </text>
              </g>
            ))}

            {/* Hidden Nodes */}
            {hiddenNodes.map((h) => {
              const intensity = Math.min(1, Math.abs(h.a));
              const isSelected =
                selectedNeuron.layer === 'hidden' && selectedNeuron.index === h.index;
              return (
                <g
                  key={h.index}
                  onClick={() => setSelectedNeuron({ layer: 'hidden', index: h.index })}
                  className="cursor-pointer"
                >
                  <circle
                    cx={h.x}
                    cy={h.y}
                    r={16}
                    fill={
                      h.a >= 0
                        ? `rgba(0, 212, 255, ${(0.12 + intensity * 0.45).toFixed(2)})`
                        : `rgba(245, 158, 11, ${(0.12 + intensity * 0.42).toFixed(2)})`
                    }
                    stroke={isSelected ? '#F8FAFC' : h.a >= 0 ? '#00D4FF' : '#F59E0B'}
                    strokeWidth={isSelected ? 2.4 : 1.4}
                  />
                  <text
                    x={h.x}
                    y={h.y + 3.5}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {h.a.toFixed(2)}
                  </text>
                  <text
                    x={h.x - 24}
                    y={h.y + 3}
                    textAnchor="end"
                    fill="#64748B"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    H{h.index + 1}
                  </text>
                </g>
              );
            })}

            {/* Output Node */}
            <g
              onClick={() => setSelectedNeuron({ layer: 'output', index: 0 })}
              className="cursor-pointer"
            >
              <circle
                cx={outputNode.x}
                cy={outputNode.y}
                r={30}
                fill="rgba(16, 185, 129, 0.2)"
                stroke={selectedNeuron.layer === 'output' ? '#F8FAFC' : '#10B981'}
                strokeWidth={selectedNeuron.layer === 'output' ? 2.6 : 1.8}
              />
              <text
                x={outputNode.x}
                y={outputNode.y - 3}
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize="13"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {outputNode.score.toFixed(1)}
              </text>
              <text
                x={outputNode.x}
                y={outputNode.y + 12}
                textAnchor="middle"
                fill="#10B981"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                σ={outputNode.a.toFixed(3)}
              </text>
            </g>
          </svg>
        </section>

        {/* Selected Neuron & Forward Prop Inspector */}
        <section className="xl:col-span-4 aqua-panel rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="pb-3 border-b border-[#1A3954]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                {selectedNeuron.layer === 'hidden'
                  ? `Hidden Neuron H${selectedNeuron.index + 1} Calculation`
                  : 'Output Neuron Calculation'}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Exact forward-propagation summation and activation
              </p>
            </div>

            {selectedNeuron.layer === 'hidden' ? (
              <div className="space-y-3 text-xs font-mono">
                <div className="space-y-1.5 bg-[#071321]/75 p-3 rounded-lg border border-[#1A3954]">
                  {PARAMETER_ORDER.map((k, iIdx) => {
                    const w = annWeights.wIH[selectedNeuron.index][iIdx];
                    const x = annForwardPass.normalizedInputs[iIdx];
                    return (
                      <div key={k} className="flex justify-between tabular-nums">
                        <span className="text-[#94A3B8]">
                          w[{PARAMETER_META[k].shortLabel}]·x
                        </span>
                        <span className="text-[#CBD5E1]">
                          ({w.toFixed(3)}) × {x.toFixed(3)} = {(w * x).toFixed(3)}
                        </span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between pt-1 border-t border-[#16324A] tabular-nums">
                    <span className="text-[#94A3B8]">Bias b_h</span>
                    <span className="text-[#00D4FF]">
                      {annWeights.bH[selectedNeuron.index].toFixed(4)}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#0B1F33] border border-[#1E3B55] space-y-1 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Weighted Sum z:</span>
                    <span className="text-[#F8FAFC]">
                      {annForwardPass.hiddenWeightedSums[selectedNeuron.index].toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Activation {annActivation}(z):</span>
                    <span className="text-[#00D4FF] font-bold">
                      {annForwardPass.hiddenActivations[selectedNeuron.index].toFixed(4)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs font-mono">
                <div className="space-y-1 bg-[#071321]/75 p-3 rounded-lg border border-[#1A3954] max-h-48 overflow-y-auto">
                  {annWeights.wHO.map((w, hIdx) => {
                    const a = annForwardPass.hiddenActivations[hIdx];
                    return (
                      <div key={hIdx} className="flex justify-between tabular-nums">
                        <span className="text-[#94A3B8]">w[H{hIdx + 1}]·a</span>
                        <span className="text-[#CBD5E1]">
                          ({w.toFixed(3)}) × {a.toFixed(3)} = {(w * a).toFixed(3)}
                        </span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between pt-1 border-t border-[#16324A] tabular-nums">
                    <span className="text-[#94A3B8]">Output Bias b_o</span>
                    <span className="text-[#10B981]">{annWeights.bO.toFixed(4)}</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0B1F33] border border-[#1E3B55] space-y-1 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Output Sum z_o:</span>
                    <span className="text-[#F8FAFC]">
                      {annForwardPass.outputWeightedSum.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Sigmoid σ(z_o):</span>
                    <span className="text-[#10B981]">
                      {annForwardPass.outputActivation.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-[#1A3954] font-bold">
                    <span className="text-[#F8FAFC]">Score (× 100):</span>
                    <span className="text-[#00D4FF]">{annForwardPass.predictedScore.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Prediction vs Synthetic Reference Benchmark */}
          <div className="pt-3 border-t border-[#1A3954] text-xs space-y-1.5">
            <div className="text-[#94A3B8] font-medium">Current Input Prediction Check</div>
            <div className="flex justify-between font-mono tabular-nums">
              <span className="text-[#94A3B8]">ANN Predicted Score</span>
              <span className="text-[#00D4FF] font-semibold">
                {annForwardPass.predictedScore.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between font-mono tabular-nums">
              <span className="text-[#94A3B8]">Synthetic Ref. Benchmark</span>
              <span className="text-[#CBD5E1]">{currentReference.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-mono tabular-nums">
              <span className="text-[#94A3B8]">Residual Error</span>
              <span
                className={
                  Math.abs(predictionDelta) <= 5 ? 'text-[#10B981]' : 'text-[#F59E0B]'
                }
              >
                {predictionDelta >= 0 ? `+${predictionDelta.toFixed(2)}` : predictionDelta.toFixed(2)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* LOSS CURVE + HONEST HELD-OUT TEST EVALUATION */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-6 aqua-panel rounded-xl p-5 space-y-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Training & Held-Out Test Loss (Normalized MSE)
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Tracks convergence over {annEpoch} backpropagation epochs (160 train / 40 unseen test
              samples)
            </p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={annHistory} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="epoch" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme.surface,
                    border: `1px solid ${theme.accent}`,
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="trainLoss"
                  name="Train MSE"
                  stroke={theme.accent}
                  strokeWidth={2.2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="testLoss"
                  name="Held-Out Test MSE"
                  stroke={theme.accent2}
                  strokeWidth={2.2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-6 aqua-panel rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Held-Out Test Set Evaluation (40 Unseen Samples)
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Metrics reported strictly on unseen test split; trained on documented synthetic WQI
                labels
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-[#071321]/75 border border-[#1A3954]">
              <div className="text-[11px] text-[#94A3B8]">Test MAE</div>
              <div className="font-mono text-lg font-bold text-[#00D4FF] tabular-nums mt-0.5">
                {annTestMetrics.mae.toFixed(2)}
              </div>
              <div className="text-[10px] font-mono text-[#64748B]">
                Train {annTrainMetrics.mae.toFixed(2)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#071321]/75 border border-[#1A3954]">
              <div className="text-[11px] text-[#94A3B8]">Test RMSE</div>
              <div className="font-mono text-lg font-bold text-[#22B8CF] tabular-nums mt-0.5">
                {annTestMetrics.rmse.toFixed(2)}
              </div>
              <div className="text-[10px] font-mono text-[#64748B]">
                Train {annTrainMetrics.rmse.toFixed(2)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#071321]/75 border border-[#1A3954]">
              <div className="text-[11px] text-[#94A3B8]">Test R²</div>
              <div className="font-mono text-lg font-bold text-[#10B981] tabular-nums mt-0.5">
                {annTestMetrics.r2.toFixed(3)}
              </div>
              <div className="text-[10px] font-mono text-[#64748B]">
                Train {annTrainMetrics.r2.toFixed(3)}
              </div>
            </div>
          </div>

          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 6, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="actual"
                  name="Actual"
                  domain={[0, 100]}
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <YAxis
                  type="number"
                  dataKey="predicted"
                  name="Predicted"
                  domain={[0, 100]}
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#0B1F33',
                    border: '1px solid #1E3F5C',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Scatter
                  name="Held-Out Test Samples"
                  data={annTestPredictions}
                  fill="#00D4FF"
                  fillOpacity={0.75}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
