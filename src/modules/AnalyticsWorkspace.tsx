import React, { useMemo, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAqua } from '../context/AquaContext';
import { DATASETS, PARAMETER_META, SCENARIO_PRESETS } from '../engine/datasets';
import { DEFAULT_FUZZY_MF_CONFIG, evaluateFuzzyDataset } from '../engine/fuzzyLogic';
import { runHybridAssessment } from '../engine/hybridEngine';
import { ParameterKey, QualityClass } from '../engine/types';
import { getQualityColor } from '../components/qualityTheme';

export const AnalyticsWorkspace: React.FC = () => {
  const {
    experimentHistory,
    clearExperimentHistory,
    activeFuzzyConfig,
    optimizedMFConfig,
    useOptimizedMF,
    annWeights,
    annActivation,
    annDatasetId,
    annTestMetrics,
    fuzzyWeight,
    gaSummary,
    theme,
  } = useAqua();

  const [sourceFilter, setSourceFilter] = useState<'all' | 'user' | 'seeded'>('all');
  const [selectedParam, setSelectedParam] = useState<ParameterKey>('dissolvedOxygen');

  const filteredHistory = useMemo(() => {
    return experimentHistory.filter((item) => {
      if (sourceFilter === 'user') return !item.isSeededSample;
      if (sourceFilter === 'seeded') return Boolean(item.isSeededSample);
      return true;
    });
  }, [experimentHistory, sourceFilter]);

  const chronological = useMemo(() => [...filteredHistory].reverse(), [filteredHistory]);

  const historyChartData = useMemo(
    () =>
      chronological.map((rec, i) => ({
        run: `R${i + 1}`,
        scenario: rec.scenarioName,
        hybrid: rec.hybridScore,
        fuzzy: rec.fuzzyScore,
        ann: rec.annScore,
        paramVal: rec.params[selectedParam],
      })),
    [chronological, selectedParam]
  );

  // All 6 benchmark scenarios evaluated live with current models
  const scenarioBenchmarks = useMemo(() => {
    return SCENARIO_PRESETS.slice(0, 6).map((preset) => {
      const res = runHybridAssessment({
        params: preset.params,
        activeFuzzyConfig,
        usedOptimizedMF: useOptimizedMF && Boolean(optimizedMFConfig),
        annWeights,
        annActivation,
        fuzzyWeight,
        annWeight: Number((1 - fuzzyWeight).toFixed(2)),
      });
      return {
        name: preset.name.replace(' Condition', '').replace(' Contamination', ''),
        fuzzy: res.fuzzyScore,
        ann: res.annScore,
        hybrid: res.hybridScore,
      };
    });
  }, [activeFuzzyConfig, useOptimizedMF, optimizedMFConfig, annWeights, annActivation, fuzzyWeight]);

  // Classification / risk distribution across filtered history
  const classDistribution = useMemo(() => {
    const counts: Record<QualityClass, number> = {
      Excellent: 0,
      Good: 0,
      Moderate: 0,
      Poor: 0,
      Critical: 0,
    };
    for (const r of filteredHistory) {
      counts[r.classification] += 1;
    }
    return (Object.keys(counts) as QualityClass[])
      .map((cls) => ({ name: cls, value: counts[cls], color: getQualityColor(cls) }))
      .filter((d) => d.value > 0);
  }, [filteredHistory]);

  // Baseline Fuzzy test metrics for honest model comparison table
  const baselineFuzzyTestMetrics = useMemo(
    () => evaluateFuzzyDataset(DATASETS[annDatasetId].test, DEFAULT_FUZZY_MF_CONFIG),
    [annDatasetId]
  );

  const exportCSV = () => {
    if (filteredHistory.length === 0) return;
    const headers = [
      'ID',
      'Timestamp',
      'Scenario',
      'DataType',
      'pH',
      'Turbidity_NTU',
      'DO_mg_L',
      'Temp_C',
      'Conductivity_uS_cm',
      'Fuzzy_Score',
      'ANN_Score',
      'Hybrid_Score',
      'Classification',
      'Used_GA_Optimized_MF',
    ];
    const rows = filteredHistory.map((r) => [
      r.id,
      r.timestamp,
      `"${r.scenarioName.replace(/"/g, '""')}"`,
      r.isSeededSample ? 'Seeded_Sample' : 'User_Run',
      r.params.ph,
      r.params.turbidity,
      r.params.dissolvedOxygen,
      r.params.temperature,
      r.params.conductivity,
      r.fuzzyScore,
      r.annScore,
      r.hybridScore,
      r.classification,
      r.usedOptimizedMF ? 'Yes' : 'No',
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aquasentinel-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="aqua-panel rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold aqua-title-gradient">
            Analytics & Model Performance Workspace
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            All charts reflect live browser-side experiment history and held-out synthetic benchmark
            evaluations. Seeded demonstration runs are explicitly tagged.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-1 rounded-lg bg-[var(--theme-bg)]/75 border border-[var(--theme-border)] text-xs">
            {(
              [
                { id: 'all', label: 'All Runs' },
                { id: 'user', label: 'User Runs' },
                { id: 'seeded', label: 'Seeded Samples' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSourceFilter(f.id)}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                  sourceFilter === f.id
                    ? 'bg-white/[0.1] text-[var(--theme-accent)] font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={exportCSV}
            disabled={filteredHistory.length === 0}
            className="aqua-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold disabled:opacity-45 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={clearExperimentHistory}
            disabled={experimentHistory.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#071321] border border-[#1E3B55] text-[#94A3B8] hover:text-[#EF4444] hover:border-[#EF4444]/40 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </section>

      {/* Row 1: Water Quality History & Parameter Trends */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 aqua-panel rounded-xl p-5 space-y-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Hybrid vs. Fuzzy vs. ANN Assessment History
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Showing {filteredHistory.length} chronological experiment records
            </p>
          </div>
          <div className="h-64">
            {historyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historyChartData} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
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
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="hybrid" name="Hybrid WQI" stroke={theme.accent} strokeWidth={2.3} />
                  <Line type="monotone" dataKey="fuzzy" name="Fuzzy Logic" stroke={theme.accent2} strokeWidth={1.8} />
                  <Line type="monotone" dataKey="ann" name="Neural Net" stroke="#10E5A5" strokeWidth={1.8} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#64748B] border border-dashed border-[#1E3B55] rounded-lg">
                No records match this filter. Click &ldquo;Run Analysis&rdquo; to record an experiment.
              </div>
            )}
          </div>
        </section>

        <section className="xl:col-span-5 aqua-panel rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Parameter Trend Across Runs
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Inspect individual physicochemical input trajectory
              </p>
            </div>
            <select
              aria-label="Select parameter trend"
              value={selectedParam}
              onChange={(e) => setSelectedParam(e.target.value as ParameterKey)}
              className="px-2.5 py-1.5 rounded-lg bg-[#071321] border border-[#1E3B55] text-xs text-[#F8FAFC]"
            >
              {(Object.keys(PARAMETER_META) as ParameterKey[]).map((k) => (
                <option key={k} value={k}>
                  {PARAMETER_META[k].label} ({PARAMETER_META[k].unit})
                </option>
              ))}
            </select>
          </div>

          <div className="h-64">
            {historyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historyChartData} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="run" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1F33',
                      border: '1px solid #1E3F5C',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="paramVal"
                    name={`${PARAMETER_META[selectedParam].label} (${PARAMETER_META[selectedParam].unit})`}
                    stroke="#F59E0B"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#64748B]">
                No history data available.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Row 2: Scenario Comparison + Risk Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-8 aqua-panel rounded-xl p-5 space-y-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              6-Scenario Model Benchmark Comparison
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Live comparison of Fuzzy Logic, 5-8-1 ANN, and Hybrid Fusion across all reproducible
              water scenarios
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scenarioBenchmarks} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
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
                <Bar dataKey="fuzzy" name="Fuzzy Logic" fill={theme.accent2} radius={[4, 4, 0, 0]} />
                <Bar dataKey="ann" name="Neural Network" fill="#10E5A5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="hybrid" name="Hybrid Engine" fill={theme.accent} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-4 aqua-panel rounded-xl p-5 space-y-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Quality & Risk Distribution
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Classification breakdown across filtered runs
            </p>
          </div>
          <div className="h-52">
            {classDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={classDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {classDistribution.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1F33',
                      border: '1px solid #1E3F5C',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#64748B]">
                No records to classify.
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
            {classDistribution.map((d) => (
              <span key={d.name} className="font-mono" style={{ color: d.color }}>
                {d.name}: {d.value}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Row 3: Model Evaluation Metrics + History Table */}
      <section className="aqua-panel rounded-xl p-5 space-y-4">
        <div className="pb-3 border-b border-[#1A3954]">
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Held-Out Test Benchmark Metrics (40 Unseen Synthetic Samples)
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Dataset: {DATASETS[annDatasetId].name}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1A3954] text-[#94A3B8] text-left">
                <th className="py-2 pr-4">Model</th>
                <th className="py-2 px-3 text-right">Test MAE</th>
                <th className="py-2 px-3 text-right">Test RMSE</th>
                <th className="py-2 pl-3 text-right">Test R²</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#16324A] font-mono tabular-nums">
              <tr>
                <td className="py-2.5 pr-4 font-sans text-[#CBD5E1]">Mamdani Fuzzy (Baseline MFs)</td>
                <td className="py-2.5 px-3 text-right text-[#F8FAFC]">
                  {baselineFuzzyTestMetrics.mae.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-right text-[#F8FAFC]">
                  {baselineFuzzyTestMetrics.rmse.toFixed(2)}
                </td>
                <td className="py-2.5 pl-3 text-right text-[#F8FAFC]">
                  {baselineFuzzyTestMetrics.r2.toFixed(3)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-[#CBD5E1]">
                  Mamdani Fuzzy (GA-Optimized MFs)
                </td>
                <td className="py-2.5 px-3 text-right text-[#22B8CF]">
                  {gaSummary ? gaSummary.optimizedTestMetrics.mae.toFixed(2) : 'Not run yet'}
                </td>
                <td className="py-2.5 px-3 text-right text-[#22B8CF]">
                  {gaSummary ? gaSummary.optimizedTestMetrics.rmse.toFixed(2) : 'Not run yet'}
                </td>
                <td className="py-2.5 pl-3 text-right text-[#22B8CF]">
                  {gaSummary ? gaSummary.optimizedTestMetrics.r2.toFixed(3) : 'Not run yet'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-[#CBD5E1]">
                  Artificial Neural Network (5 → 8 → 1)
                </td>
                <td className="py-2.5 px-3 text-right text-[#10B981]">
                  {annTestMetrics.mae.toFixed(2)}
                </td>
                <td className="py-2.5 px-3 text-right text-[#10B981]">
                  {annTestMetrics.rmse.toFixed(2)}
                </td>
                <td className="py-2.5 pl-3 text-right text-[#10B981]">
                  {annTestMetrics.r2.toFixed(3)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Experiment Log Table */}
      <section className="aqua-panel rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            Experiment History Log
          </h2>
          <span className="text-xs font-mono text-[#64748B]">
            Persisted locally in browser storage
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1A3954] text-[#94A3B8] text-left">
                <th className="py-2 pr-3">Scenario</th>
                <th className="py-2 px-2">Origin</th>
                <th className="py-2 px-2 text-right">pH</th>
                <th className="py-2 px-2 text-right">Turb</th>
                <th className="py-2 px-2 text-right">DO</th>
                <th className="py-2 px-2 text-right">Fuzzy</th>
                <th className="py-2 px-2 text-right">ANN</th>
                <th className="py-2 px-2 text-right">Hybrid</th>
                <th className="py-2 pl-2 text-right">Class</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#16324A] font-mono tabular-nums">
              {filteredHistory.slice(0, 15).map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3 font-sans text-[#F8FAFC]">{r.scenarioName}</td>
                  <td className="py-2 px-2 font-sans text-[#64748B]">
                    {r.isSeededSample ? 'Seeded Sample' : 'User Run'}
                  </td>
                  <td className="py-2 px-2 text-right text-[#CBD5E1]">{r.params.ph.toFixed(1)}</td>
                  <td className="py-2 px-2 text-right text-[#CBD5E1]">
                    {r.params.turbidity.toFixed(1)}
                  </td>
                  <td className="py-2 px-2 text-right text-[#CBD5E1]">
                    {r.params.dissolvedOxygen.toFixed(1)}
                  </td>
                  <td className="py-2 px-2 text-right text-[#22B8CF]">{r.fuzzyScore.toFixed(1)}</td>
                  <td className="py-2 px-2 text-right text-[#10B981]">{r.annScore.toFixed(1)}</td>
                  <td className="py-2 px-2 text-right text-[#00D4FF] font-semibold">
                    {r.hybridScore.toFixed(1)}
                  </td>
                  <td
                    className="py-2 pl-2 text-right font-sans font-medium"
                    style={{ color: getQualityColor(r.classification) }}
                  >
                    {r.classification}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
