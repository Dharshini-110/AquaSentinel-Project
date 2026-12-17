import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Droplets,
  Gauge,
  Info,
  Thermometer,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAqua } from '../context/AquaContext';
import { PARAMETER_META, PARAMETER_ORDER, SCENARIO_PRESETS } from '../engine/datasets';
import { ParameterKey } from '../engine/types';
import { QualityGauge } from '../components/QualityGauge';
import { getQualityColor, getSeverityStyle } from '../components/qualityTheme';
import { WaterCanvas } from '../components/WaterCanvas';

const PARAM_ICONS: Record<ParameterKey, React.ComponentType<{ className?: string }>> = {
  ph: Droplets,
  turbidity: Waves,
  dissolvedOxygen: Wind,
  temperature: Thermometer,
  conductivity: Zap,
};

export const CommandCenter: React.FC = () => {
  const {
    params,
    activeScenarioId,
    hybridResult,
    fuzzyResult,
    annForwardPass,
    annEpoch,
    annTestMetrics,
    gaStatus,
    gaGeneration,
    useOptimizedMF,
    experimentHistory,
    isAnalyzing,
    lastAnalyzedAt,
    setActiveModule,
    theme,
  } = useAqua();

  const scenarioName =
    SCENARIO_PRESETS.find((s) => s.id === activeScenarioId)?.name ?? 'Custom Scenario';

  // Build mini sparkline histories per parameter from real experiment records
  const chronologicalHistory = useMemo(
    () => [...experimentHistory].slice(0, 12).reverse(),
    [experimentHistory]
  );

  const trendChartData = useMemo(
    () =>
      chronologicalHistory.map((item, idx) => ({
        run: `#${idx + 1}`,
        label: item.scenarioName,
        hybrid: item.hybridScore,
        fuzzy: item.fuzzyScore,
        ann: item.annScore,
      })),
    [chronologicalHistory]
  );

  // Normalized radar comparison (health proximity 0-100 for intuitive visual profile)
  const radarData = useMemo(() => {
    const phHealth = Math.max(0, 100 - Math.abs(params.ph - 7.3) * 18);
    const turbHealth = Math.max(0, 100 - params.turbidity);
    const doHealth = Math.min(100, (params.dissolvedOxygen / 10) * 100);
    const tempHealth = Math.max(0, 100 - Math.abs(params.temperature - 18.5) * 3.5);
    const ecHealth = Math.max(0, 100 - (params.conductivity / 2000) * 100);
    return [
      { metric: 'pH Balance', score: Number(phHealth.toFixed(1)) },
      { metric: 'Clarity (NTU)', score: Number(turbHealth.toFixed(1)) },
      { metric: 'Oxygen (DO)', score: Number(doHealth.toFixed(1)) },
      { metric: 'Thermal', score: Number(tempHealth.toFixed(1)) },
      { metric: 'Low Salinity', score: Number(ecHealth.toFixed(1)) },
    ];
  }, [params]);

  const activeRuleCount = fuzzyResult.rules.filter((r) => r.active).length;

  return (
    <div className="space-y-6">
      {/* HERO BAND: Animated Environmental Water Canvas + Overall WQI Gauge */}
      <section className="relative rounded-2xl overflow-hidden border border-[var(--theme-border-strong)] shadow-[0_18px_45px_-18px_rgba(0,0,0,0.75)] min-h-[280px]">
        <div className="absolute inset-0">
          <WaterCanvas
            classification={hybridResult.classification}
            turbidity={params.turbidity}
            dissolvedOxygen={params.dissolvedOxygen}
            score={hybridResult.hybridScore}
            theme={theme}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--theme-bg)]/92 via-[var(--theme-bg)]/68 to-transparent pointer-events-none" />
        </div>

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 pointer-events-none">
          <div className="max-w-2xl space-y-4 pointer-events-auto">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
              <span className="font-mono text-[var(--theme-accent)]">
                Simulated Environmental State
              </span>
              <span aria-hidden="true">·</span>
              <span>Profile: {scenarioName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Analyzed {new Date(lastAnalyzedAt).toLocaleTimeString()}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold aqua-title-gradient leading-tight">
              Intelligent Water Quality Assessment
            </h1>

            <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-xl">
              Hybrid Soft Computing fusion combining Mamdani Fuzzy Inference ({activeRuleCount}/18
              rules firing) with a trained 5-8-1 Artificial Neural Network
              {useOptimizedMF ? ' using Genetic Algorithm-optimized membership boundaries.' : '.'}
            </p>

            {/* Transparent Formula Breakdown Strip */}
            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#F8FAFC]/10 text-xs">
              <div>
                <div className="text-[#94A3B8]">Fuzzy Logic ({Math.round(hybridResult.fuzzyWeight * 100)}%)</div>
                <div className="font-mono text-lg font-semibold text-[#F8FAFC] tabular-nums">
                  {hybridResult.fuzzyScore.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-[#94A3B8]">Neural Network ({Math.round(hybridResult.annWeight * 100)}%)</div>
                <div className="font-mono text-lg font-semibold text-[#F8FAFC] tabular-nums">
                  {hybridResult.annScore.toFixed(1)}
                </div>
              </div>
              <div>
                <div className="text-[#94A3B8]">Contamination Risk</div>
                <div
                  className="font-display text-lg font-semibold"
                  style={{ color: getQualityColor(hybridResult.classification) }}
                >
                  {hybridResult.riskLevel} Risk
                </div>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setActiveModule('simulator')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.07] border border-[var(--theme-border-strong)] text-xs font-semibold text-[#F8FAFC] hover:bg-white/[0.12] transition-colors whitespace-nowrap"
                >
                  Adjust Parameters
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--theme-accent)]" />
                </button>
              </div>
            </div>
          </div>

          <div className="self-center lg:self-auto pointer-events-auto">
            <QualityGauge
              score={hybridResult.hybridScore}
              classification={hybridResult.classification}
              isAnalyzing={isAnalyzing}
            />
          </div>
        </div>
      </section>

      {/* FIVE INTERACTIVE WATER PARAMETER CARDS */}
      <section aria-label="Water quality parameter monitors">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Physicochemical Parameter Telemetry (Simulated Inputs)
          </h2>
          <button
            type="button"
            onClick={() => setActiveModule('simulator')}
            className="text-xs text-[var(--theme-accent)] hover:opacity-85 transition-opacity whitespace-nowrap"
          >
            Open Water Simulator
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          {PARAMETER_ORDER.map((key) => {
            const meta = PARAMETER_META[key];
            const Icon = PARAM_ICONS[key];
            const risk = hybridResult.parameterRisks.find((r) => r.parameter === key)!;
            const sev = getSeverityStyle(risk.severity);
            const value = params[key];

            const sparkData = chronologicalHistory.map((rec, i) => ({
              idx: i,
              val: rec.params[key],
            }));

            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveModule('simulator')}
                className="aqua-panel rounded-xl p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--theme-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#94A3B8] truncate">
                    {meta.label}
                  </span>
                  <Icon className="w-4 h-4 text-[var(--theme-accent-2)] shrink-0" />
                </div>

                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-bold text-[#F8FAFC] tabular-nums">
                    {key === 'conductivity' ? Math.round(value) : value.toFixed(1)}
                  </span>
                  <span className="text-xs font-mono text-[#64748B]">{meta.unit}</span>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className={`font-medium ${sev.text}`}>{sev.label}</span>
                  <span className="font-mono text-[#64748B] tabular-nums">
                    Ref {meta.optimalMin}–{meta.optimalMax}
                  </span>
                </div>

                {/* Mini Sparkline from real experiment history */}
                <div className="mt-3 h-10 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                      <Area
                        type="monotone"
                        dataKey="val"
                        stroke={sev.bar}
                        strokeWidth={1.6}
                        fill={sev.bar}
                        fillOpacity={0.14}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* RISK ASSESSMENT + ANALYTICS PREVIEW */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Risk Assessment & Recommendations */}
        <section className="xl:col-span-5 aqua-panel rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1A3954]">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Risk Assessment & Recommendations
              </h2>
              <span
                className="text-xs font-mono font-semibold"
                style={{ color: getQualityColor(hybridResult.classification) }}
              >
                {hybridResult.riskLevel} Risk
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {hybridResult.parameterRisks
                .filter((r) => r.severity !== 'normal')
                .map((r) => (
                  <div
                    key={r.parameter}
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-[#071321]/70 border border-[#1E3B55]"
                  >
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        r.severity === 'critical' ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                      }`}
                    />
                    <div className="text-xs leading-relaxed">
                      <span className="font-semibold text-[#F8FAFC]">
                        {r.label} ({r.value} {r.unit}):
                      </span>{' '}
                      <span className="text-[#94A3B8]">{r.message}</span>
                    </div>
                  </div>
                ))}

              {hybridResult.parameterRisks.every((r) => r.severity === 'normal') && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#071321]/70 border border-[#10B981]/25">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#10B981]" />
                  <div className="text-xs text-[#CBD5E1] leading-relaxed">
                    All five monitored physicochemical parameters currently lie inside nominal
                    freshwater demonstration ranges.
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-semibold text-[#94A3B8] mb-2">
                Actionable Guidance
              </h3>
              <ul className="space-y-2 text-xs text-[#CBD5E1] leading-relaxed">
                {hybridResult.recommendations.slice(0, 3).map((rec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#00D4FF] font-mono shrink-0">{i + 1}.</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-3 border-t border-[#1A3954] flex items-start gap-2 text-[11px] text-[#94A3B8] leading-relaxed">
            <Info className="w-3.5 h-3.5 text-[#22B8CF] shrink-0 mt-0.5" />
            <span>{hybridResult.scientificLimitationNote}</span>
          </div>
        </section>

        {/* Analytics Preview: Trend + Radar */}
        <section className="xl:col-span-7 aqua-panel rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1A3954]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Assessment History & Parameter Balance
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Computed across {experimentHistory.length} recorded local experiment runs
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('analytics')}
              className="text-xs text-[#00D4FF] hover:text-[#66E5FF] transition-colors whitespace-nowrap"
            >
              Full Analytics
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-7 h-56">
              <div className="text-xs text-[#94A3B8] mb-1.5">
                Hybrid vs Fuzzy vs ANN Trend (Recent Runs)
              </div>
              <ResponsiveContainer width="100%" height="90%">
                <AreaChart data={trendChartData} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="run" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.accent}`,
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="hybrid"
                    name="Hybrid WQI"
                    stroke={theme.accent}
                    strokeWidth={2.2}
                    fill={theme.accent}
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="fuzzy"
                    name="Fuzzy"
                    stroke={theme.accent2}
                    strokeWidth={1.7}
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="ann"
                    name="ANN"
                    stroke="#10E5A5"
                    strokeWidth={1.7}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="md:col-span-5 h-56">
              <div className="text-xs text-[#94A3B8] mb-1.5">
                Current Parameter Health Index
              </div>
              <ResponsiveContainer width="100%" height="90%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(148,163,184,0.18)" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                  <Radar
                    name="Health"
                    dataKey="score"
                    stroke={theme.accent2}
                    fill={theme.accent}
                    fillOpacity={0.24}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme.surface,
                      border: `1px solid ${theme.accent2}`,
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      {/* SOFT COMPUTING ALGORITHM STATUS STRIP */}
      <section aria-label="Soft Computing engine statuses">
        <h2 className="font-display text-base font-semibold text-[#F8FAFC] mb-3">
          Soft Computing Engine Status
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setActiveModule('fuzzy')}
            className="aqua-panel-subtle rounded-xl p-4 text-left hover:border-[var(--theme-border-strong)] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Mamdani Fuzzy Logic</span>
              <span className="font-mono text-[var(--theme-accent)]">Active</span>
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-[#F8FAFC] tabular-nums">
              {fuzzyResult.score.toFixed(1)}
              <span className="text-xs font-normal text-[#64748B] ml-1.5">/ 100</span>
            </div>
            <div className="mt-1 text-xs text-[#94A3B8]">
              {activeRuleCount} of 18 rules firing · {useOptimizedMF ? 'GA MFs' : 'Baseline MFs'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('neural')}
            className="aqua-panel-subtle rounded-xl p-4 text-left hover:border-[var(--theme-border-strong)] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Artificial Neural Net</span>
              <span className="font-mono text-[#10E5A5]">5-8-1 Trained</span>
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-[#F8FAFC] tabular-nums">
              {annForwardPass.predictedScore.toFixed(1)}
              <span className="text-xs font-normal text-[#64748B] ml-1.5">/ 100</span>
            </div>
            <div className="mt-1 text-xs text-[#94A3B8] font-mono tabular-nums">
              Epoch {annEpoch} · Test RMSE {annTestMetrics.rmse.toFixed(2)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('genetic')}
            className="aqua-panel-subtle rounded-xl p-4 text-left hover:border-[var(--theme-border-strong)] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Genetic Optimizer</span>
              <span className="font-mono text-[var(--theme-accent-2)] capitalize">{gaStatus}</span>
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-[#F8FAFC] tabular-nums">
              Gen {gaGeneration}
            </div>
            <div className="mt-1 text-xs text-[#94A3B8]">
              {useOptimizedMF ? 'Optimized MFs active' : 'Ready to tune 14 MF genes'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('hybrid')}
            className="aqua-panel-subtle rounded-xl p-4 text-left hover:border-[var(--theme-border-strong)] transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Hybrid Fusion Engine</span>
              <Gauge className="w-4 h-4 text-[var(--theme-accent)]" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-[#F8FAFC] tabular-nums">
              {hybridResult.hybridScore.toFixed(1)}
              <span className="text-xs font-normal text-[#64748B] ml-1.5">/ 100</span>
            </div>
            <div className="mt-1 text-xs text-[#94A3B8] font-mono tabular-nums">
              {hybridResult.fuzzyWeight.toFixed(2)}·Fuzzy + {hybridResult.annWeight.toFixed(2)}·ANN
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
