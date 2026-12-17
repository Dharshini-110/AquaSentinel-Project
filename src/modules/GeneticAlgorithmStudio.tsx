import React from 'react';
import { Check, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAqua } from '../context/AquaContext';
import { DEFAULT_FUZZY_MF_CONFIG, trapezoidalMF, triangularMF } from '../engine/fuzzyLogic';
import { encodeMFConfigToGenes, GA_GENE_DEFINITIONS } from '../engine/geneticAlgorithm';
import { GASelectionMethod } from '../engine/types';

export const GeneticAlgorithmStudio: React.FC = () => {
  const {
    gaConfig,
    setGaConfig,
    gaStatus,
    gaGeneration,
    gaPopulation,
    gaHistory,
    gaBestChromosome,
    gaOperatorSnapshot,
    gaSummary,
    optimizedMFConfig,
    useOptimizedMF,
    setUseOptimizedMF,
    startGA,
    pauseGA,
    resumeGA,
    stepGAGeneration,
    resetGA,
    theme,
  } = useAqua();

  const baselineGenes = encodeMFConfigToGenes(DEFAULT_FUZZY_MF_CONFIG);
  const currentBestGenes = gaBestChromosome?.genes ?? baselineGenes;
  const latestGen = gaHistory[gaHistory.length - 1];

  // Helper SVG to compare Baseline (dashed) vs GA-Optimized (solid) pH MFs
  const renderComparisonPlot = (
    title: string,
    min: number,
    max: number,
    baseCurves: { label: string; color: string; fn: (x: number) => number }[],
    optCurves: { label: string; color: string; fn: (x: number) => number }[] | null
  ) => {
    const w = 320;
    const h = 118;
    const padL = 24;
    const padR = 10;
    const padT = 10;
    const padB = 22;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const toX = (v: number) => padL + ((v - min) / (max - min)) * pw;
    const toY = (mu: number) => padT + (1 - mu) * ph;

    const linePts = (fn: (x: number) => number) =>
      Array.from({ length: 70 }, (_, i) => {
        const xv = min + (i / 69) * (max - min);
        return `${toX(xv).toFixed(1)},${toY(fn(xv)).toFixed(1)}`;
      }).join(' ');

    return (
      <div className="bg-[#071321]/75 border border-[#1A3954] rounded-lg p-3">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-[#F8FAFC]">{title}</span>
          <span className="text-[10px] font-mono text-[#64748B]">
            Dashed: Baseline · Solid: GA
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
          <line x1={padL} y1={toY(0)} x2={w - padR} y2={toY(0)} stroke="rgba(148,163,184,0.2)" />
          {baseCurves.map((c) => (
            <polyline
              key={`b-${c.label}`}
              points={linePts(c.fn)}
              fill="none"
              stroke={c.color}
              strokeOpacity={0.45}
              strokeWidth={1.3}
              strokeDasharray="4 3"
            />
          ))}
          {optCurves &&
            optCurves.map((c) => (
              <polyline
                key={`o-${c.label}`}
                points={linePts(c.fn)}
                fill="none"
                stroke={c.color}
                strokeWidth={2}
              />
            ))}
          {[min, (min + max) / 2, max].map((tk, i) => (
            <text
              key={i}
              x={toX(tk)}
              y={h - 6}
              textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
              fill="#64748B"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              {Number.isInteger(tk) ? tk : tk.toFixed(1)}
            </text>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & GA Controls */}
      <section className="aqua-panel rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold aqua-title-gradient">
              Genetic Algorithm Optimization Studio
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Evolves 14 real-valued fuzzy membership-function boundary genes with ordering
              constraints to minimize prediction RMSE on the reference water-quality dataset.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {gaStatus === 'running' ? (
              <button
                type="button"
                onClick={pauseGA}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#FFB020] text-[#050918] hover:brightness-110 transition-all whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5 fill-current" />
                Pause
              </button>
            ) : gaStatus === 'paused' ? (
              <button
                type="button"
                onClick={resumeGA}
                className="aqua-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Resume
              </button>
            ) : (
              <button
                type="button"
                onClick={startGA}
                className="aqua-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Start Optimization
              </button>
            )}

            <button
              type="button"
              onClick={stepGAGeneration}
              disabled={gaStatus === 'running' || gaGeneration >= gaConfig.generations}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#071321] border border-[#1E3B55] text-[#CBD5E1] hover:text-[#F8FAFC] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <StepForward className="w-3.5 h-3.5" />
              Step 1 Gen
            </button>

            <button
              type="button"
              onClick={resetGA}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#071321] border border-[#1E3B55] text-[#CBD5E1] hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            {optimizedMFConfig && (
              <button
                type="button"
                onClick={() => setUseOptimizedMF(!useOptimizedMF)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  useOptimizedMF
                    ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#10B981]'
                    : 'bg-[#071321] border-[#1E3B55] text-[#CBD5E1] hover:text-[#F8FAFC]'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                {useOptimizedMF ? 'Applied to Hybrid Engine' : 'Apply Optimized MFs'}
              </button>
            )}
          </div>
        </div>

        {/* Configurable GA Hyperparameters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-3 border-t border-[#1A3954]">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Population Size</span>
              <span className="font-mono text-[#00D4FF]">{gaConfig.populationSize}</span>
            </div>
            <input
              type="range"
              aria-label="Population size"
              min={12}
              max={48}
              step={4}
              disabled={gaStatus === 'running'}
              value={gaConfig.populationSize}
              onChange={(e) =>
                setGaConfig((c) => ({ ...c, populationSize: parseInt(e.target.value, 10) }))
              }
              className="aqua-slider w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Generations</span>
              <span className="font-mono text-[#00D4FF]">{gaConfig.generations}</span>
            </div>
            <input
              type="range"
              aria-label="Number of generations"
              min={10}
              max={60}
              step={5}
              disabled={gaStatus === 'running'}
              value={gaConfig.generations}
              onChange={(e) =>
                setGaConfig((c) => ({ ...c, generations: parseInt(e.target.value, 10) }))
              }
              className="aqua-slider w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Crossover Rate</span>
              <span className="font-mono text-[#00D4FF]">{gaConfig.crossoverRate.toFixed(2)}</span>
            </div>
            <input
              type="range"
              aria-label="Crossover rate"
              min={0.4}
              max={1.0}
              step={0.05}
              value={gaConfig.crossoverRate}
              onChange={(e) =>
                setGaConfig((c) => ({ ...c, crossoverRate: parseFloat(e.target.value) }))
              }
              className="aqua-slider w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Mutation Rate</span>
              <span className="font-mono text-[#00D4FF]">{gaConfig.mutationRate.toFixed(2)}</span>
            </div>
            <input
              type="range"
              aria-label="Mutation rate"
              min={0.02}
              max={0.45}
              step={0.02}
              value={gaConfig.mutationRate}
              onChange={(e) =>
                setGaConfig((c) => ({ ...c, mutationRate: parseFloat(e.target.value) }))
              }
              className="aqua-slider w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ga-selection" className="text-xs text-[#94A3B8]">
              Selection Method
            </label>
            <select
              id="ga-selection"
              value={gaConfig.selectionMethod}
              onChange={(e) =>
                setGaConfig((c) => ({ ...c, selectionMethod: e.target.value as GASelectionMethod }))
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#071321] border border-[#1E3B55] text-xs text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#00D4FF]"
            >
              <option value="tournament">Tournament (k = 3)</option>
              <option value="roulette">Roulette Wheel</option>
              <option value="rank">Rank Selection</option>
            </select>
          </div>
        </div>

        {/* Generation KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#1A3954]">
          <div className="p-3 rounded-lg bg-[#071321]/75 border border-[#1A3954]">
            <div className="text-[11px] text-[#94A3B8]">Generation</div>
            <div className="font-mono text-xl font-bold text-[#F8FAFC] tabular-nums mt-0.5">
              {gaGeneration} / {gaConfig.generations}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#071321]/75 border border-[#1A3954]">
            <div className="text-[11px] text-[#94A3B8]">Best Fitness · 100/(1+RMSE)</div>
            <div className="font-mono text-xl font-bold text-[#10B981] tabular-nums mt-0.5">
              {latestGen ? latestGen.bestFitness.toFixed(3) : '—'}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#071321]/75 border border-[#1A3954]">
            <div className="text-[11px] text-[#94A3B8]">Average Fitness</div>
            <div className="font-mono text-xl font-bold text-[#22B8CF] tabular-nums mt-0.5">
              {latestGen ? latestGen.avgFitness.toFixed(3) : '—'}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#071321]/75 border border-[#1A3954]">
            <div className="text-[11px] text-[#94A3B8]">Best Subset RMSE</div>
            <div className="font-mono text-xl font-bold text-[#00D4FF] tabular-nums mt-0.5">
              {latestGen ? latestGen.bestRmse.toFixed(2) : '—'}
            </div>
          </div>
        </div>
      </section>

      {/* FITNESS CONVERGENCE + LIVE GENETIC OPERATORS VISUALIZATION */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 aqua-panel rounded-xl p-5 space-y-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Fitness Convergence Curve
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Objective fitness = 100 / (1 + RMSE) evaluated on synthetic training benchmark
            </p>
          </div>
          <div className="h-64">
            {gaHistory.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={gaHistory} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="generation" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fill: '#94A3B8', fontSize: 11 }} />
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
                    dataKey="bestFitness"
                    name="Best Fitness"
                    stroke={theme.accent}
                    strokeWidth={2.4}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="avgFitness"
                    name="Average Fitness"
                    stroke={theme.accent2}
                    strokeWidth={1.9}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#64748B] border border-dashed border-[#1E3B55] rounded-lg">
                Click &ldquo;Start Optimization&rdquo; or &ldquo;Step 1 Gen&rdquo; to evolve the
                fuzzy membership-function population.
              </div>
            )}
          </div>
        </section>

        {/* Live Selection, Crossover & Mutation Operator Visualization */}
        <section className="xl:col-span-5 aqua-panel rounded-xl p-5 space-y-4">
          <div className="pb-2 border-b border-[#1A3954]">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Selection, Crossover & Mutation Trace
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Live chromosome recombination snapshot from Generation {gaGeneration}
            </p>
          </div>

          {gaOperatorSnapshot ? (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-[11px] text-[#94A3B8] mb-1">
                  <span>Parent A (Fit: {gaOperatorSnapshot.parentAFitness.toFixed(2)})</span>
                  <span className="font-mono text-[#00D4FF]">
                    Cut @ Gene {gaOperatorSnapshot.crossoverPoint}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 font-mono text-[10px]">
                  {gaOperatorSnapshot.parentA.map((val, i) => (
                    <div
                      key={i}
                      className={`px-1 py-1 rounded text-center tabular-nums ${
                        i < gaOperatorSnapshot.crossoverPoint
                          ? 'bg-[#00D4FF]/20 text-[#00D4FF] border border-[#00D4FF]/35'
                          : 'bg-[#071321] text-[#64748B] border border-[#16324A]'
                      }`}
                    >
                      {val}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-[#94A3B8] mb-1">
                  Parent B (Fit: {gaOperatorSnapshot.parentBFitness.toFixed(2)})
                </div>
                <div className="grid grid-cols-7 gap-1 font-mono text-[10px]">
                  {gaOperatorSnapshot.parentB.map((val, i) => (
                    <div
                      key={i}
                      className={`px-1 py-1 rounded text-center tabular-nums ${
                        i >= gaOperatorSnapshot.crossoverPoint
                          ? 'bg-[#22B8CF]/20 text-[#22B8CF] border border-[#22B8CF]/35'
                          : 'bg-[#071321] text-[#64748B] border border-[#16324A]'
                      }`}
                    >
                      {val}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#94A3B8] mb-1">
                  <span>Offspring After Mutation & Constraint Repair</span>
                  <span className="font-mono text-[#F59E0B]">
                    {gaOperatorSnapshot.mutatedIndices.length} mutated
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 font-mono text-[10px]">
                  {gaOperatorSnapshot.offspringAfterMutation.map((val, i) => {
                    const mutated = gaOperatorSnapshot.mutatedIndices.includes(i);
                    return (
                      <div
                        key={i}
                        className={`px-1 py-1 rounded text-center tabular-nums ${
                          mutated
                            ? 'bg-[#F59E0B]/25 text-[#F59E0B] border border-[#F59E0B]/55 font-semibold'
                            : 'bg-[#10283D] text-[#F8FAFC] border border-[#1E3B55]'
                        }`}
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-[#64748B]">
              Genetic operator trace will display parent chromosomes, crossover split, and mutated
              genes once evolution starts.
            </div>
          )}

          {/* Population Fitness Distribution Bar */}
          {gaPopulation.length > 0 && (
            <div className="pt-3 border-t border-[#1A3954]">
              <div className="text-[11px] text-[#94A3B8] mb-2">
                Population Fitness Spectrum ({gaPopulation.length} chromosomes, sorted elite-first)
              </div>
              <div className="flex items-end gap-1 h-14">
                {gaPopulation.map((chr, idx) => {
                  const maxF = gaPopulation[0].fitness || 1;
                  const minF = gaPopulation[gaPopulation.length - 1].fitness || 0;
                  const norm =
                    maxF === minF ? 0.7 : 0.25 + ((chr.fitness - minF) / (maxF - minF)) * 0.75;
                  return (
                    <div
                      key={chr.id}
                      title={`Rank #${idx + 1} · Fitness ${chr.fitness.toFixed(2)} · RMSE ${chr.trainRmse}`}
                      className="flex-1 rounded-t-xs transition-all duration-150"
                      style={{
                        height: `${norm * 100}%`,
                        backgroundColor:
                          idx < gaConfig.elitismCount ? '#10B981' : 'rgba(0, 212, 255, 0.55)',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* BEFORE VS AFTER OPTIMIZATION COMPARISON */}
      <section className="aqua-panel rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1A3954]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Before vs. After Optimization Evaluation
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Reports exact measured performance on full training (160) and held-out test (40)
              datasets without fabricating improvement.
            </p>
          </div>
        </div>

        {gaSummary && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#071321]/75 border border-[#1A3954] space-y-2 text-xs">
              <div className="font-semibold text-[#94A3B8]">Before Optimization (Baseline MFs)</div>
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums pt-1">
                <div>
                  <div className="text-[#64748B] text-[10px]">Test RMSE</div>
                  <div className="text-base font-bold text-[#F8FAFC]">
                    {gaSummary.baselineTestMetrics.rmse.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[10px]">Test MAE</div>
                  <div className="text-base font-bold text-[#F8FAFC]">
                    {gaSummary.baselineTestMetrics.mae.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[10px]">Test R²</div>
                  <div className="text-base font-bold text-[#F8FAFC]">
                    {gaSummary.baselineTestMetrics.r2.toFixed(3)}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#071321]/75 border border-[#00D4FF]/30 space-y-2 text-xs">
              <div className="font-semibold text-[#00D4FF]">
                After GA Optimization (Gen {gaGeneration})
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums pt-1">
                <div>
                  <div className="text-[#64748B] text-[10px]">Test RMSE</div>
                  <div className="text-base font-bold text-[#10B981]">
                    {gaSummary.optimizedTestMetrics.rmse.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[10px]">Test MAE</div>
                  <div className="text-base font-bold text-[#10B981]">
                    {gaSummary.optimizedTestMetrics.mae.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[10px]">Test R²</div>
                  <div className="text-base font-bold text-[#10B981]">
                    {gaSummary.optimizedTestMetrics.r2.toFixed(3)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Overlay MF Curves */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {renderComparisonPlot(
            'pH Membership Shift',
            0,
            14,
            [
              { label: 'a', color: '#EF4444', fn: (x) => trapezoidalMF(x, DEFAULT_FUZZY_MF_CONFIG.ph.acidic) },
              { label: 'n', color: '#10B981', fn: (x) => triangularMF(x, DEFAULT_FUZZY_MF_CONFIG.ph.neutral) },
              { label: 'k', color: '#F59E0B', fn: (x) => trapezoidalMF(x, DEFAULT_FUZZY_MF_CONFIG.ph.alkaline) },
            ],
            optimizedMFConfig
              ? [
                  { label: 'a', color: '#EF4444', fn: (x) => trapezoidalMF(x, optimizedMFConfig.ph.acidic) },
                  { label: 'n', color: '#10B981', fn: (x) => triangularMF(x, optimizedMFConfig.ph.neutral) },
                  { label: 'k', color: '#F59E0B', fn: (x) => trapezoidalMF(x, optimizedMFConfig.ph.alkaline) },
                ]
              : null
          )}

          {renderComparisonPlot(
            'Turbidity Membership Shift',
            0,
            100,
            [
              { label: 'l', color: '#00D4FF', fn: (x) => trapezoidalMF(x, DEFAULT_FUZZY_MF_CONFIG.turbidity.low) },
              { label: 'm', color: '#F59E0B', fn: (x) => triangularMF(x, DEFAULT_FUZZY_MF_CONFIG.turbidity.medium) },
              { label: 'h', color: '#EF4444', fn: (x) => trapezoidalMF(x, DEFAULT_FUZZY_MF_CONFIG.turbidity.high) },
            ],
            optimizedMFConfig
              ? [
                  { label: 'l', color: '#00D4FF', fn: (x) => trapezoidalMF(x, optimizedMFConfig.turbidity.low) },
                  { label: 'm', color: '#F59E0B', fn: (x) => triangularMF(x, optimizedMFConfig.turbidity.medium) },
                  { label: 'h', color: '#EF4444', fn: (x) => trapezoidalMF(x, optimizedMFConfig.turbidity.high) },
                ]
              : null
          )}

          {renderComparisonPlot(
            'Dissolved Oxygen Shift',
            0,
            14,
            [
              { label: 'l', color: '#EF4444', fn: (x) => trapezoidalMF(x, DEFAULT_FUZZY_MF_CONFIG.dissolvedOxygen.low) },
              { label: 'm', color: '#F59E0B', fn: (x) => triangularMF(x, DEFAULT_FUZZY_MF_CONFIG.dissolvedOxygen.medium) },
              { label: 'h', color: '#10B981', fn: (x) => trapezoidalMF(x, DEFAULT_FUZZY_MF_CONFIG.dissolvedOxygen.high) },
            ],
            optimizedMFConfig
              ? [
                  { label: 'l', color: '#EF4444', fn: (x) => trapezoidalMF(x, optimizedMFConfig.dissolvedOxygen.low) },
                  { label: 'm', color: '#F59E0B', fn: (x) => triangularMF(x, optimizedMFConfig.dissolvedOxygen.medium) },
                  { label: 'h', color: '#10B981', fn: (x) => trapezoidalMF(x, optimizedMFConfig.dissolvedOxygen.high) },
                ]
              : null
          )}
        </div>

        {/* 14-Gene Chromosome Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1A3954] text-[#94A3B8] text-left">
                <th className="py-2 pr-3 font-mono">Gene</th>
                <th className="py-2 px-3">Boundary Parameter</th>
                <th className="py-2 px-3 text-right">Domain Bounds</th>
                <th className="py-2 px-3 text-right">Baseline</th>
                <th className="py-2 px-3 text-right">Optimized</th>
                <th className="py-2 pl-3 text-right">Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#16324A] font-mono tabular-nums">
              {GA_GENE_DEFINITIONS.map((def) => {
                const base = baselineGenes[def.index];
                const opt = currentBestGenes[def.index];
                const delta = opt - base;
                return (
                  <tr key={def.index}>
                    <td className="py-2 pr-3 text-[#64748B]">G{String(def.index + 1).padStart(2, '0')}</td>
                    <td className="py-2 px-3 font-sans text-[#CBD5E1]">{def.name}</td>
                    <td className="py-2 px-3 text-right text-[#64748B]">
                      [{def.min}, {def.max}] {def.unit}
                    </td>
                    <td className="py-2 px-3 text-right text-[#94A3B8]">{base}</td>
                    <td className="py-2 px-3 text-right text-[#00D4FF] font-semibold">{opt}</td>
                    <td
                      className={`py-2 pl-3 text-right ${
                        Math.abs(delta) < 0.01 ? 'text-[#64748B]' : 'text-[#10B981]'
                      }`}
                    >
                      {delta >= 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
