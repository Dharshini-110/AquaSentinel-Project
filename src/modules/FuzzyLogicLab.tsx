import React, { useState } from 'react';
import { ChevronRight, Filter, Layers, RotateCcw } from 'lucide-react';
import { useAqua } from '../context/AquaContext';
import { PARAMETER_META } from '../engine/datasets';
import { trapezoidalMF, triangularMF } from '../engine/fuzzyLogic';
import { ParameterKey, TrapezoidalParams, TriangularParams } from '../engine/types';
import { getQualityColor } from '../components/qualityTheme';

type FuzzyStage = 'all' | 'fuzzification' | 'rules' | 'aggregation' | 'defuzzification';

interface MFSeries {
  label: string;
  color: string;
  degree: number;
  evalFn: (x: number) => number;
}

const MembershipChartSVG: React.FC<{
  title: string;
  unit: string;
  min: number;
  max: number;
  currentValue: number;
  series: MFSeries[];
}> = ({ title, unit, min, max, currentValue, series }) => {
  const width = 340;
  const height = 136;
  const padL = 32;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const toX = (v: number) => padL + ((v - min) / (max - min)) * plotW;
  const toY = (mu: number) => padT + (1 - mu) * plotH;

  const samples = 90;
  const buildPolyline = (fn: (x: number) => number) => {
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const xv = min + (i / samples) * (max - min);
      const yv = fn(xv);
      pts.push(`${toX(xv).toFixed(1)},${toY(yv).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const buildClippedArea = (fn: (x: number) => number, cap: number) => {
    if (cap <= 0.005) return '';
    const pts: string[] = [`${toX(min).toFixed(1)},${toY(0).toFixed(1)}`];
    for (let i = 0; i <= samples; i++) {
      const xv = min + (i / samples) * (max - min);
      const yv = Math.min(cap, fn(xv));
      pts.push(`${toX(xv).toFixed(1)},${toY(yv).toFixed(1)}`);
    }
    pts.push(`${toX(max).toFixed(1)},${toY(0).toFixed(1)}`);
    return pts.join(' ');
  };

  const clampedCurrent = Math.max(min, Math.min(max, Number.isFinite(currentValue) ? currentValue : min));
  const curX = toX(clampedCurrent);

  return (
    <div className="aqua-panel-subtle rounded-xl p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-display font-semibold text-[#F8FAFC]">{title}</span>
        <span className="font-mono text-xs text-[#00D4FF] tabular-nums">
          x = {clampedCurrent} {unit}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`${title} membership function plot`}
      >
        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((mu) => (
          <g key={mu}>
            <line
              x1={padL}
              y1={toY(mu)}
              x2={width - padR}
              y2={toY(mu)}
              stroke="rgba(148,163,184,0.14)"
              strokeDasharray={mu === 0 ? undefined : '3 3'}
            />
            <text
              x={padL - 6}
              y={toY(mu) + 3.5}
              textAnchor="end"
              fill="#64748B"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              {mu.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Clipped active areas */}
        {series.map((s) => {
          const area = buildClippedArea(s.evalFn, s.degree);
          return area ? (
            <polygon key={`${s.label}-area`} points={area} fill={s.color} fillOpacity={0.18} />
          ) : null;
        })}

        {/* Membership curves */}
        {series.map((s) => (
          <polyline
            key={s.label}
            points={buildPolyline(s.evalFn)}
            fill="none"
            stroke={s.color}
            strokeWidth={s.degree > 0.01 ? 2.2 : 1.3}
            strokeOpacity={s.degree > 0.01 ? 1 : 0.45}
          />
        ))}

        {/* Vertical crisp input indicator */}
        <line
          x1={curX}
          y1={padT - 3}
          x2={curX}
          y2={height - padB}
          stroke="#F8FAFC"
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />

        {/* Intersection dots */}
        {series.map(
          (s) =>
            s.degree > 0.005 && (
              <circle
                key={`${s.label}-dot`}
                cx={curX}
                cy={toY(s.degree)}
                r={3.5}
                fill={s.color}
                stroke="#071321"
                strokeWidth={1.2}
              />
            )
        )}

        {/* X axis ticks */}
        {[min, (min + max) / 2, max].map((tick, idx) => (
          <text
            key={idx}
            x={toX(tick)}
            y={height - 8}
            textAnchor={idx === 0 ? 'start' : idx === 2 ? 'end' : 'middle'}
            fill="#94A3B8"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            {Number.isInteger(tick) ? tick : tick.toFixed(1)}
          </text>
        ))}
      </svg>

      {/* Fuzzification membership degree readouts */}
      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#16324A] text-xs">
        {series.map((s) => (
          <div key={s.label} className="flex flex-col">
            <span className="text-[11px]" style={{ color: s.color }}>
              {s.label}
            </span>
            <span className="font-mono font-semibold text-[#F8FAFC] tabular-nums">
              μ = {s.degree.toFixed(3)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const FuzzyLogicLab: React.FC = () => {
  const {
    params,
    updateSingleParam,
    activeFuzzyConfig,
    optimizedMFConfig,
    useOptimizedMF,
    setUseOptimizedMF,
    fuzzyResult,
    setActiveModule,
    theme,
  } = useAqua();

  const [stage, setStage] = useState<FuzzyStage>('all');
  const [activeRulesOnly, setActiveRulesOnly] = useState(false);

  const stageOrder: FuzzyStage[] = ['fuzzification', 'rules', 'aggregation', 'defuzzification'];

  const handleNextStep = () => {
    if (stage === 'all') {
      setStage('fuzzification');
      return;
    }
    const idx = stageOrder.indexOf(stage);
    setStage(stageOrder[(idx + 1) % stageOrder.length]);
  };

  const showFuzzification = stage === 'all' || stage === 'fuzzification';
  const showRules = stage === 'all' || stage === 'rules';
  const showAggregation = stage === 'all' || stage === 'aggregation' || stage === 'defuzzification';
  const showDefuzz = stage === 'all' || stage === 'defuzzification';

  const displayedRules = activeRulesOnly
    ? fuzzyResult.rules.filter((r) => r.active)
    : fuzzyResult.rules;

  // Build SVG for Aggregated Output Curve & Centroid
  const outW = 680;
  const outH = 220;
  const padL = 42;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = outW - padL - padR;
  const plotH = outH - padT - padB;
  const outX = (v: number) => padL + (v / 100) * plotW;
  const outY = (mu: number) => padT + (1 - mu) * plotH;

  const aggregatedPolygon = [
    `${outX(0).toFixed(1)},${outY(0).toFixed(1)}`,
    ...fuzzyResult.aggregatedCurve.map(
      (pt) => `${outX(pt.x).toFixed(1)},${outY(pt.aggregated).toFixed(1)}`
    ),
    `${outX(100).toFixed(1)},${outY(0).toFixed(1)}`,
  ].join(' ');

  const outputRefCurves = [
    {
      key: 'poor' as const,
      label: 'Poor',
      color: '#EF4444',
      fn: (x: number) => trapezoidalMF(x, activeFuzzyConfig.output.poor as TrapezoidalParams),
    },
    {
      key: 'moderate' as const,
      label: 'Moderate',
      color: '#F59E0B',
      fn: (x: number) => triangularMF(x, activeFuzzyConfig.output.moderate as TriangularParams),
    },
    {
      key: 'good' as const,
      label: 'Good',
      color: '#22B8CF',
      fn: (x: number) => triangularMF(x, activeFuzzyConfig.output.good as TriangularParams),
    },
    {
      key: 'excellent' as const,
      label: 'Excellent',
      color: '#10B981',
      fn: (x: number) => trapezoidalMF(x, activeFuzzyConfig.output.excellent as TrapezoidalParams),
    },
  ];

  const quickSliders: ParameterKey[] = [
    'ph',
    'turbidity',
    'dissolvedOxygen',
    'temperature',
    'conductivity',
  ];

  return (
    <div className="space-y-6">
      {/* Header & Step-by-Step Execution Mode Bar */}
      <section className="aqua-panel rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold aqua-title-gradient">
              Mamdani Fuzzy Logic Laboratory
            </h1>
            <p className="text-xs text-[#94A3B8] mt-1">
              Real-time fuzzification, 18-rule Mamdani MIN/MAX inference, output clipping
              aggregation, and centroid defuzzification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {optimizedMFConfig ? (
              <div className="inline-flex items-center p-1 rounded-lg bg-[var(--theme-bg)]/80 border border-[var(--theme-border)] text-xs">
                <button
                  type="button"
                  onClick={() => setUseOptimizedMF(false)}
                  className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                    !useOptimizedMF ? 'bg-white/[0.1] text-[#F8FAFC] font-semibold' : 'text-[#94A3B8]'
                  }`}
                >
                  Baseline MFs
                </button>
                <button
                  type="button"
                  onClick={() => setUseOptimizedMF(true)}
                  className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                    useOptimizedMF
                      ? 'bg-[var(--theme-accent)]/20 text-[var(--theme-accent)] font-semibold'
                      : 'text-[#94A3B8]'
                  }`}
                >
                  GA-Optimized MFs
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModule('genetic')}
                className="px-3 py-1.5 rounded-lg text-xs text-[var(--theme-accent-2)] bg-[var(--theme-bg)]/70 border border-[var(--theme-border-strong)] hover:bg-white/[0.06] transition-colors whitespace-nowrap"
              >
                Tune MFs in GA Studio
              </button>
            )}

            <button
              type="button"
              onClick={handleNextStep}
              className="aqua-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap"
            >
              Step Mode
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            {stage !== 'all' && (
              <button
                type="button"
                onClick={() => setStage('all')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-[#CBD5E1] bg-[var(--theme-bg)]/70 border border-[var(--theme-border)] hover:text-[#F8FAFC] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Show All
              </button>
            )}
          </div>
        </div>

        {/* Stage Stepper */}
        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-white/[0.08]">
          {(
            [
              { id: 'all', label: 'All 4 Stages' },
              { id: 'fuzzification', label: '1. Fuzzification' },
              { id: 'rules', label: '2. Rule Evaluation' },
              { id: 'aggregation', label: '3. Aggregation' },
              { id: 'defuzzification', label: '4. Defuzzification' },
            ] as { id: FuzzyStage; label: string }[]
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStage(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                stage === s.id
                  ? 'bg-[var(--theme-accent)]/15 text-[var(--theme-accent)] border border-[var(--theme-border-strong)]'
                  : 'bg-[var(--theme-bg)]/65 text-[#94A3B8] border border-[var(--theme-border)] hover:text-[#F8FAFC]'
              }`}
            >
              {s.label}
            </button>
          ))}

          <div className="ml-auto flex items-center gap-3 text-xs font-mono">
            <span className="text-[#94A3B8]">Crisp Output:</span>
            <span
              className="font-bold text-base tabular-nums"
              style={{ color: getQualityColor(fuzzyResult.classification) }}
            >
              {fuzzyResult.score.toFixed(2)} ({fuzzyResult.classification})
            </span>
          </div>
        </div>

        {/* Live Interactive Mini-Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-[#1A3954]">
          {quickSliders.map((key) => {
            const meta = PARAMETER_META[key];
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#94A3B8]">{meta.shortLabel}</span>
                  <span className="font-mono text-[#F8FAFC] tabular-nums">
                    {key === 'conductivity' ? Math.round(params[key]) : params[key].toFixed(1)}{' '}
                    {meta.unit}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label={`Adjust ${meta.label} in Fuzzy Lab`}
                  min={meta.min}
                  max={meta.max}
                  step={meta.step}
                  value={Number.isFinite(params[key]) ? params[key] : meta.min}
                  onChange={(e) => updateSingleParam(key, parseFloat(e.target.value))}
                  className="aqua-slider w-full"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* STAGE 1: FUZZIFICATION & MEMBERSHIP FUNCTIONS */}
      {showFuzzification && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Stage 1. Fuzzification & Interactive Membership Functions
            </h2>
            <span className="text-xs font-mono text-[#64748B]">
              Triangular & Trapezoidal MFs · {useOptimizedMF ? 'GA-Tuned' : 'Default'} Boundaries
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <MembershipChartSVG
              title="pH Level"
              unit="pH"
              min={0}
              max={14}
              currentValue={params.ph}
              series={[
                {
                  label: 'Acidic',
                  color: '#EF4444',
                  degree: fuzzyResult.fuzzification.ph.acidic,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.ph.acidic),
                },
                {
                  label: 'Neutral',
                  color: '#10B981',
                  degree: fuzzyResult.fuzzification.ph.neutral,
                  evalFn: (x) => triangularMF(x, activeFuzzyConfig.ph.neutral),
                },
                {
                  label: 'Alkaline',
                  color: '#F59E0B',
                  degree: fuzzyResult.fuzzification.ph.alkaline,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.ph.alkaline),
                },
              ]}
            />

            <MembershipChartSVG
              title="Turbidity"
              unit="NTU"
              min={0}
              max={100}
              currentValue={params.turbidity}
              series={[
                {
                  label: 'Low',
                  color: '#00D4FF',
                  degree: fuzzyResult.fuzzification.turbidity.low,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.turbidity.low),
                },
                {
                  label: 'Medium',
                  color: '#F59E0B',
                  degree: fuzzyResult.fuzzification.turbidity.medium,
                  evalFn: (x) => triangularMF(x, activeFuzzyConfig.turbidity.medium),
                },
                {
                  label: 'High',
                  color: '#EF4444',
                  degree: fuzzyResult.fuzzification.turbidity.high,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.turbidity.high),
                },
              ]}
            />

            <MembershipChartSVG
              title="Dissolved Oxygen"
              unit="mg/L"
              min={0}
              max={14}
              currentValue={params.dissolvedOxygen}
              series={[
                {
                  label: 'Low',
                  color: '#EF4444',
                  degree: fuzzyResult.fuzzification.dissolvedOxygen.low,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.dissolvedOxygen.low),
                },
                {
                  label: 'Medium',
                  color: '#F59E0B',
                  degree: fuzzyResult.fuzzification.dissolvedOxygen.medium,
                  evalFn: (x) => triangularMF(x, activeFuzzyConfig.dissolvedOxygen.medium),
                },
                {
                  label: 'High',
                  color: '#10B981',
                  degree: fuzzyResult.fuzzification.dissolvedOxygen.high,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.dissolvedOxygen.high),
                },
              ]}
            />

            <MembershipChartSVG
              title="Temperature"
              unit="°C"
              min={0}
              max={50}
              currentValue={params.temperature}
              series={[
                {
                  label: 'Cool',
                  color: '#22B8CF',
                  degree: fuzzyResult.fuzzification.temperature.cool,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.temperature.cool),
                },
                {
                  label: 'Normal',
                  color: '#10B981',
                  degree: fuzzyResult.fuzzification.temperature.normal,
                  evalFn: (x) => triangularMF(x, activeFuzzyConfig.temperature.normal),
                },
                {
                  label: 'High',
                  color: '#EF4444',
                  degree: fuzzyResult.fuzzification.temperature.high,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.temperature.high),
                },
              ]}
            />

            <MembershipChartSVG
              title="Electrical Conductivity"
              unit="µS/cm"
              min={0}
              max={2000}
              currentValue={params.conductivity}
              series={[
                {
                  label: 'Low',
                  color: '#00D4FF',
                  degree: fuzzyResult.fuzzification.conductivity.low,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.conductivity.low),
                },
                {
                  label: 'Medium',
                  color: '#F59E0B',
                  degree: fuzzyResult.fuzzification.conductivity.medium,
                  evalFn: (x) => triangularMF(x, activeFuzzyConfig.conductivity.medium),
                },
                {
                  label: 'High',
                  color: '#EF4444',
                  degree: fuzzyResult.fuzzification.conductivity.high,
                  evalFn: (x) => trapezoidalMF(x, activeFuzzyConfig.conductivity.high),
                },
              ]}
            />

            {/* Output Consequent Strengths Summary */}
            <div className="aqua-panel-subtle rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-display font-semibold text-[#F8FAFC]">
                  <Layers className="w-4 h-4 text-[#00D4FF]" />
                  Consequent Firing Strengths
                </div>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Maximum firing strength aggregated across all rules for each output fuzzy set.
                </p>
              </div>
              <div className="space-y-2.5 mt-4">
                {(
                  [
                    { key: 'excellent', label: 'Excellent', color: '#10B981' },
                    { key: 'good', label: 'Good', color: '#22B8CF' },
                    { key: 'moderate', label: 'Moderate', color: '#F59E0B' },
                    { key: 'poor', label: 'Poor', color: '#EF4444' },
                  ] as const
                ).map((item) => {
                  const val = fuzzyResult.outputStrengths[item.key];
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#CBD5E1]">{item.label}</span>
                        <span className="font-mono tabular-nums" style={{ color: item.color }}>
                          {val.toFixed(3)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#071321] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{ width: `${val * 100}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* STAGE 2: FUZZY RULE ENGINE */}
      {showRules && (
        <section className="aqua-panel rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1A3954]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Stage 2. Mamdani Fuzzy Rule Base (18 Documented Rules)
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                AND uses Mamdani minimum operator min(μA, μB); OR uses maximum operator max(μA, μB).
                Currently {fuzzyResult.rules.filter((r) => r.active).length} rules active.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRulesOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                activeRulesOnly
                  ? 'bg-[#00D4FF]/15 text-[#00D4FF] border-[#00D4FF]/45'
                  : 'bg-[#071321] text-[#94A3B8] border-[#1E3B55] hover:text-[#F8FAFC]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              {activeRulesOnly ? 'Showing Active Only' : 'Filter Active Rules'}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#1A3954] text-[#94A3B8] text-left">
                  <th className="py-2 pr-3 font-mono w-14">Rule</th>
                  <th className="py-2 px-3">Antecedent Condition</th>
                  <th className="py-2 px-3">Consequent</th>
                  <th className="py-2 px-3 w-44">Activation Strength</th>
                  <th className="py-2 pl-3 text-right w-20">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#16324A]">
                {displayedRules.map((rule) => {
                  const consequentColor =
                    rule.consequent === 'excellent'
                      ? '#10B981'
                      : rule.consequent === 'good'
                      ? '#22B8CF'
                      : rule.consequent === 'moderate'
                      ? '#F59E0B'
                      : '#EF4444';

                  return (
                    <tr
                      key={rule.id}
                      className={rule.active ? 'bg-[#071321]/45' : 'opacity-50'}
                    >
                      <td className="py-2.5 pr-3 font-mono text-[#94A3B8]">
                        R{String(rule.id).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-3 text-[#CBD5E1]">{rule.conditionText}</td>
                      <td className="py-2.5 px-3 font-medium" style={{ color: consequentColor }}>
                        {rule.consequentText}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-[#071321] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${rule.strength * 100}%`,
                                backgroundColor: consequentColor,
                              }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-[#F8FAFC] w-11 text-right">
                            {rule.strength.toFixed(3)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono">
                        <span className={rule.active ? 'text-[#00D4FF]' : 'text-[#64748B]'}>
                          {rule.active ? 'Active' : 'Idle'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* STAGES 3 & 4: AGGREGATION CURVE & CENTROID DEFUZZIFICATION */}
      {showAggregation && (
        <section className="aqua-panel rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1A3954]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                {stage === 'aggregation'
                  ? 'Stage 3. Implication & Output Aggregation Curve'
                  : 'Stages 3 & 4. Aggregated Output Surface & Centroid Defuzzification'}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Each output fuzzy set is clipped at its maximum rule firing strength, combined via
                MAX envelope, and defuzzified via Center of Gravity (Centroid).
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              {outputRefCurves.map((c) => (
                <span key={c.key} className="font-mono" style={{ color: c.color }}>
                  {c.label}: {fuzzyResult.outputStrengths[c.key].toFixed(2)}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8">
              <svg
                viewBox={`0 0 ${outW} ${outH}`}
                className="w-full h-auto"
                role="img"
                aria-label="Aggregated fuzzy output curve with centroid defuzzification marker"
              >
                {/* Grid */}
                {[0, 0.25, 0.5, 0.75, 1].map((mu) => (
                  <g key={mu}>
                    <line
                      x1={padL}
                      y1={outY(mu)}
                      x2={outW - padR}
                      y2={outY(mu)}
                      stroke="rgba(148,163,184,0.12)"
                      strokeDasharray={mu === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={outY(mu) + 3.5}
                      textAnchor="end"
                      fill="#64748B"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {mu.toFixed(2)}
                    </text>
                  </g>
                ))}

                {/* Reference output MFs (dashed outlines) */}
                {outputRefCurves.map((curve) => {
                  const pts = Array.from({ length: 101 }, (_, i) =>
                    `${outX(i).toFixed(1)},${outY(curve.fn(i)).toFixed(1)}`
                  ).join(' ');
                  return (
                    <polyline
                      key={curve.key}
                      points={pts}
                      fill="none"
                      stroke={curve.color}
                      strokeOpacity={0.45}
                      strokeWidth={1.3}
                      strokeDasharray="4 3"
                    />
                  );
                })}

                {/* Aggregated shaded region */}
                <polygon
                  points={aggregatedPolygon}
                  fill={theme.accent}
                  fillOpacity={0.22}
                  stroke={theme.accent}
                  strokeWidth={2.2}
                />

                {/* Centroid line */}
                {showDefuzz && (
                  <g>
                    <line
                      x1={outX(fuzzyResult.score)}
                      y1={padT - 6}
                      x2={outX(fuzzyResult.score)}
                      y2={outH - padB}
                      stroke="#F8FAFC"
                      strokeWidth={2}
                    />
                    <circle
                      cx={outX(fuzzyResult.score)}
                      cy={padT + 2}
                      r={4.5}
                      fill={theme.accent}
                      stroke={theme.bgBase}
                      strokeWidth={1.5}
                    />
                    <text
                      x={Math.min(outW - padR - 45, Math.max(padL + 45, outX(fuzzyResult.score)))}
                      y={padT - 6}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      Centroid = {fuzzyResult.score.toFixed(2)}
                    </text>
                  </g>
                )}

                {/* X-axis labels */}
                {[0, 20, 40, 60, 80, 100].map((v) => (
                  <text
                    key={v}
                    x={outX(v)}
                    y={outH - 12}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {v}
                  </text>
                ))}
              </svg>
            </div>

            {showDefuzz && (
              <div className="lg:col-span-4 space-y-4 bg-[#071321]/75 border border-[#1A3954] rounded-xl p-4">
                <div className="text-xs font-semibold text-[#94A3B8]">
                  Centroid Defuzzification Calculation
                </div>

                <div className="font-mono text-xs text-[#CBD5E1] bg-[#0B1F33] p-3 rounded-lg border border-[#1E3B55] space-y-1.5">
                  <div className="text-[#94A3B8]">z* = Σ [ x · μ_agg(x) ] / Σ [ μ_agg(x) ]</div>
                  <div className="text-[#00D4FF] tabular-nums">
                    z* = {fuzzyResult.numerator.toFixed(2)} / {fuzzyResult.denominator.toFixed(3)}
                  </div>
                  <div className="text-base font-bold text-[#F8FAFC] pt-1 border-t border-[#1A3954] tabular-nums">
                    z* = {fuzzyResult.score.toFixed(2)} / 100
                  </div>
                </div>

                <div className="text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Crisp Classification</span>
                    <span
                      className="font-semibold"
                      style={{ color: getQualityColor(fuzzyResult.classification) }}
                    >
                      {fuzzyResult.classification}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">Integration Grid</span>
                    <span className="font-mono text-[#CBD5E1]">101 points (Δx = 1.0)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">MF Parameter Source</span>
                    <span className="font-mono text-[#CBD5E1]">
                      {fuzzyResult.usedOptimizedMF ? 'GA-Optimized' : 'Baseline'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
