import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  GitCompare,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAqua } from '../context/AquaContext';
import {
  PARAMETER_META,
  PARAMETER_ORDER,
  SCENARIO_PRESETS,
} from '../engine/datasets';
import { runHybridAssessment } from '../engine/hybridEngine';
import { ParameterKey } from '../engine/types';
import { getQualityColor, getSeverityStyle } from '../components/qualityTheme';
import { QualityGauge } from '../components/QualityGauge';

export const WaterSimulator: React.FC = () => {
  const {
    params,
    updateSingleParam,
    activeScenarioId,
    loadScenario,
    resetParameters,
    validationErrors,
    isAnalyzing,
    runFullAnalysis,
    hybridResult,
    activeFuzzyConfig,
    useOptimizedMF,
    annWeights,
    annActivation,
    fuzzyWeight,
    setActiveModule,
    theme,
  } = useAqua();

  const [showCompare, setShowCompare] = useState(false);
  const [comparePresetId, setComparePresetId] = useState<string>('industrial');

  const comparePreset = useMemo(
    () => SCENARIO_PRESETS.find((s) => s.id === comparePresetId) ?? SCENARIO_PRESETS[2],
    [comparePresetId]
  );

  const compareResult = useMemo(
    () =>
      runHybridAssessment({
        params: comparePreset.params,
        activeFuzzyConfig,
        usedOptimizedMF: useOptimizedMF,
        annWeights,
        annActivation,
        fuzzyWeight,
        annWeight: Number((1 - fuzzyWeight).toFixed(2)),
      }),
    [comparePreset, activeFuzzyConfig, useOptimizedMF, annWeights, annActivation, fuzzyWeight]
  );

  const compareChartData = useMemo(
    () => [
      {
        model: 'Fuzzy Logic',
        current: hybridResult.fuzzyScore,
        comparison: compareResult.fuzzyScore,
      },
      {
        model: 'Neural Network',
        current: hybridResult.annScore,
        comparison: compareResult.annScore,
      },
      {
        model: 'Hybrid Engine',
        current: hybridResult.hybridScore,
        comparison: compareResult.hybridScore,
      },
    ],
    [hybridResult, compareResult]
  );

  const handleNumericChange = (key: ParameterKey, raw: string) => {
    if (raw === '') {
      updateSingleParam(key, Number.NaN);
      return;
    }
    const parsed = parseFloat(raw);
    updateSingleParam(key, parsed);
  };

  return (
    <div className="space-y-6">
      {/* Header & Preset Scenarios */}
      <section className="aqua-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold aqua-title-gradient">
              Water Quality Simulation Laboratory
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Configure simulated physicochemical parameters or load a reproducible benchmark
              scenario. All Soft Computing modules react to this shared state.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCompare((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                showCompare
                  ? 'bg-white/[0.08] border-[var(--theme-border-strong)] text-[var(--theme-accent)]'
                  : 'bg-[var(--theme-bg)]/70 border-[var(--theme-border)] text-[#CBD5E1] hover:text-[#F8FAFC]'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              {showCompare ? 'Hide Comparison' : 'Compare Results'}
            </button>
            <button
              type="button"
              onClick={resetParameters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--theme-bg)]/70 border border-[var(--theme-border)] text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => void runFullAnalysis()}
              disabled={isAnalyzing || validationErrors.length > 0}
              className="aqua-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Executing
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Run Analysis
                </>
              )}
            </button>
          </div>
        </div>

        {/* 7 Preset Scenario Buttons */}
        <div className="pt-3 border-t border-white/[0.08]">
          <div className="text-xs font-medium text-[#94A3B8] mb-2.5">
            Load Reproducible Preset Scenario
          </div>
          <div className="flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map((preset) => {
              const active = activeScenarioId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => loadScenario(preset.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--theme-accent)]/15 text-[var(--theme-accent)] border border-[var(--theme-border-strong)]'
                      : 'bg-[var(--theme-bg)]/65 text-[#94A3B8] border border-[var(--theme-border)] hover:text-[#F8FAFC] hover:border-[var(--theme-border-strong)]'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#64748B] mt-2">
            {SCENARIO_PRESETS.find((s) => s.id === activeScenarioId)?.description}
          </p>
        </div>

        {/* Validation Error State */}
        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/40 text-xs text-[#FCA5A5]"
          >
            <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#F8FAFC]">Invalid Parameter Input</div>
              <ul className="mt-1 list-disc list-inside space-y-0.5">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Main Split: 5 Parameter Controls + Live Output Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-8 aqua-panel rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#1A3954]">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Input Parameters
            </h2>
            <span className="text-xs font-mono text-[#64748B]">
              Normalized to [0.00, 1.00] for ANN
            </span>
          </div>

          <div className="space-y-6">
            {PARAMETER_ORDER.map((key, idx) => {
              const meta = PARAMETER_META[key];
              const value = params[key];
              const isValid =
                typeof value === 'number' &&
                Number.isFinite(value) &&
                value >= meta.min &&
                value <= meta.max;
              const risk = hybridResult.parameterRisks.find((r) => r.parameter === key)!;
              const sev = getSeverityStyle(risk.severity);
              const optLeft = ((meta.optimalMin - meta.min) / (meta.max - meta.min)) * 100;
              const optWidth = ((meta.optimalMax - meta.optimalMin) / (meta.max - meta.min)) * 100;

              return (
                <div key={key} className="space-y-2 pb-5 border-b border-[#16324A] last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label
                        htmlFor={`param-num-${key}`}
                        className="text-sm font-semibold text-[#F8FAFC]"
                      >
                        {meta.label}
                      </label>
                      <span className="ml-2 text-xs text-[#64748B]">
                        Optimal {meta.optimalMin}–{meta.optimalMax} {meta.unit}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`text-xs font-medium ${sev.text}`}>
                        {isValid ? sev.label : 'Out of Range'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          id={`param-num-${key}`}
                          type="number"
                          min={meta.min}
                          max={meta.max}
                          step={meta.step}
                          value={Number.isFinite(value) ? value : ''}
                          onChange={(e) => handleNumericChange(key, e.target.value)}
                          className={`w-24 px-2.5 py-1.5 rounded-lg bg-[#071321] border text-right font-mono text-sm text-[#F8FAFC] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#00D4FF] ${
                            isValid ? 'border-[#1E3B55]' : 'border-[#EF4444]'
                          }`}
                        />
                        <span className="text-xs font-mono text-[#94A3B8] w-12">
                          {meta.unit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Slider with optimal band marker underneath */}
                  <div className="space-y-1.5">
                    <input
                      type="range"
                      aria-label={`${meta.label} slider`}
                      min={meta.min}
                      max={meta.max}
                      step={meta.step}
                      value={Number.isFinite(value) ? Math.min(meta.max, Math.max(meta.min, value)) : meta.min}
                      onChange={(e) => updateSingleParam(key, parseFloat(e.target.value))}
                      className="aqua-slider w-full"
                    />
                    <div className="relative h-1.5 rounded-full bg-[#071321] overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 bg-[#10B981]/35"
                        style={{ left: `${optLeft}%`, width: `${optWidth}%` }}
                        title={`Optimal freshwater range: ${meta.optimalMin}–${meta.optimalMax} ${meta.unit}`}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                      <span>{meta.min} {meta.unit}</span>
                      <span>
                        Norm: {hybridResult.normalizedInputs[idx].toFixed(3)}
                      </span>
                      <span>{meta.max} {meta.unit}</span>
                    </div>
                  </div>

                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    {meta.scientificNote}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Live Output Preview */}
        <section className="xl:col-span-4 aqua-panel rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC] pb-3 border-b border-[#1A3954]">
              Live Model Output
            </h2>

            <div className="flex justify-center py-5">
              <QualityGauge
                score={hybridResult.hybridScore}
                classification={hybridResult.classification}
                size={196}
                isAnalyzing={isAnalyzing}
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-[#1A3954] text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Fuzzy Inference Score</span>
                <span className="font-mono font-semibold text-[#22B8CF] tabular-nums">
                  {hybridResult.fuzzyScore.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">ANN Predicted Score</span>
                <span className="font-mono font-semibold text-[#10B981] tabular-nums">
                  {hybridResult.annScore.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Hybrid Weighted Score</span>
                <span className="font-mono font-bold text-[#00D4FF] tabular-nums">
                  {hybridResult.hybridScore.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Overall Risk Level</span>
                <span
                  className="font-semibold"
                  style={{ color: getQualityColor(hybridResult.classification) }}
                >
                  {hybridResult.riskLevel}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-4 border-t border-[#1A3954]">
            <div className="text-xs text-[#94A3B8] mb-2">Inspect Stage Calculations</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveModule('fuzzy')}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-[#071321] border border-[#1E3B55] text-[#CBD5E1] hover:border-[#00D4FF]/45 hover:text-[#F8FAFC] transition-colors"
              >
                Fuzzy Lab
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('neural')}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-[#071321] border border-[#1E3B55] text-[#CBD5E1] hover:border-[#00D4FF]/45 hover:text-[#F8FAFC] transition-colors"
              >
                ANN Lab
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('genetic')}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-[#071321] border border-[#1E3B55] text-[#CBD5E1] hover:border-[#00D4FF]/45 hover:text-[#F8FAFC] transition-colors"
              >
                GA Studio
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('hybrid')}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-[#071321] border border-[#1E3B55] text-[#CBD5E1] hover:border-[#00D4FF]/45 hover:text-[#F8FAFC] transition-colors"
              >
                Hybrid Engine
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* SCENARIO COMPARISON PANEL */}
      {showCompare && (
        <section className="aqua-panel rounded-xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1A3954]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Side-by-Side Scenario Comparison
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Compare current simulator parameters against any reference preset scenario
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="compare-preset-select" className="text-xs text-[#94A3B8]">
                Compare with:
              </label>
              <select
                id="compare-preset-select"
                value={comparePresetId}
                onChange={(e) => setComparePresetId(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#071321] border border-[#1E3B55] text-xs text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#00D4FF]"
              >
                {SCENARIO_PRESETS.slice(0, 6).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compareChartData} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="model" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.accent}`,
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="current" name="Current Input" fill={theme.accent} radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="comparison"
                    name={comparePreset.name}
                    fill={theme.accent2}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-6 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#1A3954] text-[#94A3B8] text-left">
                    <th className="py-2 pr-3 font-medium">Parameter / Metric</th>
                    <th className="py-2 px-3 text-right font-medium">Current</th>
                    <th className="py-2 px-3 text-right font-medium">{comparePreset.name}</th>
                    <th className="py-2 pl-3 text-right font-medium">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#16324A] font-mono tabular-nums">
                  {PARAMETER_ORDER.map((k) => {
                    const meta = PARAMETER_META[k];
                    const diff = params[k] - comparePreset.params[k];
                    return (
                      <tr key={k}>
                        <td className="py-2 pr-3 font-sans text-[#CBD5E1]">{meta.label}</td>
                        <td className="py-2 px-3 text-right text-[#F8FAFC]">
                          {params[k]} {meta.unit}
                        </td>
                        <td className="py-2 px-3 text-right text-[#94A3B8]">
                          {comparePreset.params[k]} {meta.unit}
                        </td>
                        <td className="py-2 pl-3 text-right text-[#00D4FF]">
                          {diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-[#071321]/50 font-semibold">
                    <td className="py-2.5 pr-3 font-sans text-[#F8FAFC]">Hybrid WQI Score</td>
                    <td className="py-2.5 px-3 text-right text-[#00D4FF]">
                      {hybridResult.hybridScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#F59E0B]">
                      {compareResult.hybridScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-[#F8FAFC]">
                      {(hybridResult.hybridScore - compareResult.hybridScore) >= 0 ? '+' : ''}
                      {(hybridResult.hybridScore - compareResult.hybridScore).toFixed(1)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
