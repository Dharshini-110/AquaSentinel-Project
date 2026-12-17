import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Play, RefreshCw, Sliders } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAqua } from '../context/AquaContext';
import { PARAMETER_META, PARAMETER_ORDER } from '../engine/datasets';
import { getQualityColor } from '../components/qualityTheme';
import { QualityGauge } from '../components/QualityGauge';

export const HybridIntelligence: React.FC = () => {
  const {
    params,
    hybridResult,
    fuzzyResult,
    fuzzyBaselineResult,
    annForwardPass,
    annEpoch,
    annTestMetrics,
    gaGeneration,
    optimizedMFConfig,
    useOptimizedMF,
    setUseOptimizedMF,
    fuzzyWeight,
    setFuzzyWeight,
    runFullAnalysis,
    setActiveModule,
    theme,
  } = useAqua();

  const [pipelineStep, setPipelineStep] = useState<number>(6);
  const [isStepping, setIsStepping] = useState(false);

  const runSynchronizedPipeline = async () => {
    if (isStepping) return;
    setIsStepping(true);
    setPipelineStep(0);
    for (let s = 1; s <= 6; s++) {
      await new Promise((r) => setTimeout(r, 320));
      setPipelineStep(s);
    }
    await runFullAnalysis('Hybrid Pipeline Run');
    setIsStepping(false);
  };

  const annWeight = Number((1 - fuzzyWeight).toFixed(2));

  const comparisonData = [
    { name: 'Fuzzy Baseline', score: fuzzyBaselineResult.score, color: '#64748B' },
    {
      name: useOptimizedMF ? 'Fuzzy (GA-Tuned)' : 'Fuzzy Active',
      score: fuzzyResult.score,
      color: theme.accent2,
    },
    { name: 'Neural Net (5-8-1)', score: annForwardPass.predictedScore, color: '#10E5A5' },
    { name: 'Hybrid Fusion', score: hybridResult.hybridScore, color: theme.accent },
  ];

  const pipelineStages = [
    {
      step: 1,
      title: '1. Input Normalization',
      detail: `Scaled 5 physicochemical inputs to [0, 1]: [${hybridResult.normalizedInputs
        .map((v) => v.toFixed(2))
        .join(', ')}]`,
    },
    {
      step: 2,
      title: '2. Mamdani Fuzzy Inference',
      detail: `${fuzzyResult.rules.filter((r) => r.active).length}/18 rules fired → Centroid Score = ${fuzzyResult.score.toFixed(2)}`,
    },
    {
      step: 3,
      title: '3. Neural Network Forward Pass',
      detail: `5→8→1 ANN (Epoch ${annEpoch}) → σ(${annForwardPass.outputWeightedSum.toFixed(2)}) × 100 = ${annForwardPass.predictedScore.toFixed(2)}`,
    },
    {
      step: 4,
      title: '4. GA Membership Optimization',
      detail: optimizedMFConfig
        ? useOptimizedMF
          ? `Applied GA Gen ${gaGeneration} boundaries (Δ vs baseline: ${(
              fuzzyResult.score - fuzzyBaselineResult.score
            ).toFixed(2)})`
          : `GA Gen ${gaGeneration} available (currently using baseline boundaries)`
        : 'Using documented baseline boundaries (run GA Studio to evolve)',
    },
    {
      step: 5,
      title: '5. Transparent Weighted Fusion',
      detail: `(${fuzzyWeight.toFixed(2)} × ${hybridResult.fuzzyScore.toFixed(2)}) + (${annWeight.toFixed(2)} × ${hybridResult.annScore.toFixed(2)}) = ${hybridResult.hybridScore.toFixed(2)}`,
    },
    {
      step: 6,
      title: '6. Final Water Assessment',
      detail: `Classified as ${hybridResult.classification} · ${hybridResult.riskLevel} Physicochemical Risk`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Pipeline Trigger */}
      <section className="aqua-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold aqua-title-gradient">
              Hybrid Soft Computing Intelligence Engine
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Integrates rule-based Mamdani Fuzzy Logic, data-driven Artificial Neural Network
              prediction, and Genetic Algorithm parameter tuning into a single transparent fusion
              pipeline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {optimizedMFConfig && (
              <button
                type="button"
                onClick={() => setUseOptimizedMF(!useOptimizedMF)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  useOptimizedMF
                    ? 'bg-[#10E5A5]/20 border-[#10E5A5]/45 text-[#10E5A5]'
                    : 'bg-[var(--theme-bg)]/70 border-[var(--theme-border)] text-[#CBD5E1]'
                }`}
              >
                {useOptimizedMF ? 'GA-Optimized MFs: ON' : 'GA-Optimized MFs: OFF'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void runSynchronizedPipeline()}
              disabled={isStepping}
              className="aqua-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
            >
              {isStepping ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Executing Stage {Math.min(6, pipelineStep + 1)}/6
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Run Synchronized Pipeline
                </>
              )}
            </button>
          </div>
        </div>

        {/* Interactive Fusion Weight Control */}
        <div className="pt-4 border-t border-[#1A3954] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                <Sliders className="w-3.5 h-3.5 text-[#00D4FF]" />
                Configurable Fusion Weights
              </span>
              <span className="font-mono text-[#F8FAFC] tabular-nums">
                Fuzzy {(fuzzyWeight * 100).toFixed(0)}% · ANN {(annWeight * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              aria-label="Fuzzy weight in hybrid fusion"
              min={0}
              max={1}
              step={0.05}
              value={fuzzyWeight}
              onChange={(e) => setFuzzyWeight(parseFloat(e.target.value))}
              className="aqua-slider w-full"
            />
            <div className="flex justify-between text-[10px] font-mono text-[#64748B]">
              <span>0% Fuzzy / 100% ANN</span>
              <span>Default 40% / 60%</span>
              <span>100% Fuzzy / 0% ANN</span>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#071321]/80 border border-[#1E3B55] rounded-lg px-4 py-3 font-mono text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#94A3B8]">
              Hybrid = ({fuzzyWeight.toFixed(2)} ×{' '}
              <span className="text-[#22B8CF]">{hybridResult.fuzzyScore.toFixed(2)}</span>) + (
              {annWeight.toFixed(2)} ×{' '}
              <span className="text-[#10B981]">{hybridResult.annScore.toFixed(2)}</span>)
            </span>
            <span className="text-base font-bold text-[#00D4FF] tabular-nums">
              = {hybridResult.hybridScore.toFixed(2)} / 100
            </span>
          </div>
        </div>
      </section>

      {/* ANIMATED 6-STAGE EXECUTION PIPELINE */}
      <section className="aqua-panel rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#1A3954]">
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Synchronized Soft Computing Execution Pipeline
          </h2>
          <span className="text-xs font-mono text-[#94A3B8]">
            Stage {pipelineStep} / 6 Completed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {pipelineStages.map((s) => {
            const done = pipelineStep >= s.step;
            const active = isStepping && pipelineStep === s.step;
            return (
              <div
                key={s.step}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  active
                    ? 'bg-[#0E2B44] border-[#00D4FF] shadow-[0_0_20px_rgba(0,212,255,0.16)]'
                    : done
                    ? 'bg-[#071321]/75 border-[#1E3F5C]'
                    : 'bg-[#071321]/35 border-[#142B40] opacity-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-semibold text-[#F8FAFC]">
                    {s.title}
                  </span>
                  {done && <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />}
                </div>
                <p className="mt-2 font-mono text-[11px] text-[#94A3B8] leading-relaxed tabular-nums">
                  {done ? s.detail : 'Waiting for preceding stage...'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* COMPARISON CHART + FINAL RESULT & RECOMMENDATIONS */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 aqua-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1A3954]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Model Output Comparison
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Compatible 0–100 scale comparison across independent and fused engines
              </p>
            </div>
            <span className="text-xs font-mono text-[#64748B]">
              ANN Test RMSE: {annTestMetrics.rmse.toFixed(2)}
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 12, right: 16, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1F33',
                    border: '1px solid #1E3F5C',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="score" name="Water Quality Score" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {comparisonData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Input Snapshot */}
          <div className="grid grid-cols-5 gap-2 pt-3 border-t border-[#1A3954] text-center">
            {PARAMETER_ORDER.map((k) => (
              <div key={k} className="p-2 rounded-lg bg-[#071321]/70 border border-[#16324A]">
                <div className="text-[10px] text-[#94A3B8]">{PARAMETER_META[k].shortLabel}</div>
                <div className="font-mono text-xs font-semibold text-[#F8FAFC] tabular-nums mt-0.5">
                  {k === 'conductivity' ? Math.round(params[k]) : params[k].toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="xl:col-span-5 aqua-panel rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#1A3954]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Final Hybrid Decision Summary
              </h2>
              <span
                className="text-xs font-semibold"
                style={{ color: getQualityColor(hybridResult.classification) }}
              >
                {hybridResult.riskLevel} Risk
              </span>
            </div>

            <div className="flex justify-center py-4">
              <QualityGauge
                score={hybridResult.hybridScore}
                classification={hybridResult.classification}
                size={180}
                isAnalyzing={isStepping}
              />
            </div>

            <div className="space-y-2 text-xs text-[#CBD5E1] leading-relaxed">
              {hybridResult.recommendations.map((rec, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="font-mono text-[#00D4FF] shrink-0">{i + 1}.</span>
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#1A3954] flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">
              Note: No uncalibrated confidence % is fabricated.
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('analytics')}
              className="inline-flex items-center gap-1 text-[#00D4FF] hover:text-[#66E5FF] whitespace-nowrap"
            >
              View Analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
