import React, { useMemo, useState } from 'react';
import { ArrowRight, Info, MapPin } from 'lucide-react';
import { useAqua } from '../context/AquaContext';
import { MONITORING_STATIONS, PARAMETER_META, PARAMETER_ORDER } from '../engine/datasets';
import { runHybridAssessment } from '../engine/hybridEngine';
import { getQualityColor } from '../components/qualityTheme';

export const MonitoringMap: React.FC = () => {
  const {
    activeFuzzyConfig,
    optimizedMFConfig,
    useOptimizedMF,
    annWeights,
    annActivation,
    fuzzyWeight,
    loadCustomReading,
    setActiveModule,
    theme,
  } = useAqua();

  const [selectedId, setSelectedId] = useState<string>(MONITORING_STATIONS[0].id);

  // Compute live Hybrid assessment for all 8 fictional demonstration stations
  const evaluatedStations = useMemo(() => {
    return MONITORING_STATIONS.map((station) => {
      const assessment = runHybridAssessment({
        params: station.params,
        activeFuzzyConfig,
        usedOptimizedMF: useOptimizedMF && Boolean(optimizedMFConfig),
        annWeights,
        annActivation,
        fuzzyWeight,
        annWeight: Number((1 - fuzzyWeight).toFixed(2)),
      });
      return { station, assessment };
    });
  }, [activeFuzzyConfig, useOptimizedMF, optimizedMFConfig, annWeights, annActivation, fuzzyWeight]);

  const activeEntry =
    evaluatedStations.find((e) => e.station.id === selectedId) ?? evaluatedStations[0];

  const handleLoadIntoSimulator = () => {
    loadCustomReading(activeEntry.station.params, `${activeEntry.station.code} ${activeEntry.station.name}`);
    setActiveModule('simulator');
  };

  return (
    <div className="space-y-6">
      {/* Header & Clear Simulation Disclaimer */}
      <section className="aqua-panel rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold aqua-title-gradient">
            Hydrological Basin Monitoring Map (Demonstration Watershed)
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Interactive schematic of the fictional Aurelia River Basin with 8 simulated river, lake,
            reservoir, and estuary stations evaluated live by the active Hybrid Soft Computing engine.
          </p>
        </div>
        <div className="flex items-start gap-2 text-[11px] text-[#94A3B8] bg-[#071321]/75 border border-[#1E3B55] rounded-lg px-3 py-2 max-w-sm">
          <Info className="w-3.5 h-3.5 text-[#22B8CF] shrink-0 mt-0.5" />
          <span>
            Fictional demonstration coordinates and simulated sample readings — not connected to
            physical field sensors.
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Interactive SVG Watershed Map */}
        <section className="xl:col-span-8 aqua-panel rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-display font-semibold text-[#F8FAFC]">
              Aurelia Basin Hydrological Network
            </span>
            <div className="flex items-center gap-4 text-[11px] font-mono">
              <span className="text-[#10B981]">Excellent (80+)</span>
              <span className="text-[#00D4FF]">Good (65–79)</span>
              <span className="text-[#F59E0B]">Moderate (45–64)</span>
              <span className="text-[#EF4444]">Poor/Critical (&lt;45)</span>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-[var(--theme-border)] bg-[var(--theme-bg)]">
            <svg
              viewBox="0 0 800 480"
              className="w-full h-auto block"
              role="img"
              aria-label="Interactive hydrological watershed map with 8 demonstration monitoring stations"
            >
              <defs>
                <radialGradient id="lakeGrad" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor={theme.accent} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={theme.surface} stopOpacity="0.9" />
                </radialGradient>
                <linearGradient id="riverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={theme.accent} stopOpacity="0.72" />
                  <stop offset="55%" stopColor={theme.accent3} stopOpacity="0.55" />
                  <stop offset="100%" stopColor={theme.accent2} stopOpacity="0.48" />
                </linearGradient>
              </defs>

              {/* Coordinate grid */}
              {[100, 200, 300, 400, 500, 600, 700].map((gx) => (
                <line
                  key={`gx-${gx}`}
                  x1={gx}
                  y1={0}
                  x2={gx}
                  y2={480}
                  stroke="rgba(148,163,184,0.06)"
                />
              ))}
              {[80, 160, 240, 320, 400].map((gy) => (
                <line
                  key={`gy-${gy}`}
                  x1={0}
                  y1={gy}
                  x2={800}
                  y2={gy}
                  stroke="rgba(148,163,184,0.06)"
                />
              ))}

              {/* Subtle Topographic Elevation Contours */}
              <path
                d="M 20 140 Q 170 60, 340 110 T 680 90"
                fill="none"
                stroke="rgba(148,163,184,0.09)"
                strokeDasharray="6 6"
              />
              <path
                d="M 10 280 Q 210 210, 420 260 T 780 220"
                fill="none"
                stroke="rgba(148,163,184,0.08)"
                strokeDasharray="6 6"
              />
              <path
                d="M 40 430 Q 260 350, 520 390 T 790 360"
                fill="none"
                stroke="rgba(148,163,184,0.08)"
                strokeDasharray="6 6"
              />

              {/* Sapphire Basin Lake */}
              <ellipse
                cx="300"
                cy="148"
                rx="64"
                ry="34"
                fill="url(#lakeGrad)"
                stroke="#22B8CF"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <text
                x="300"
                y="194"
                textAnchor="middle"
                fill="#64748B"
                fontSize="10"
                fontFamily="DM Sans, sans-serif"
              >
                Sapphire Lake (Demo)
              </text>

              {/* Clearwater Reservoir */}
              <path
                d="M 380 278 Q 418 250, 465 274 Q 478 302, 434 316 Q 388 312, 380 278 Z"
                fill="url(#lakeGrad)"
                stroke="#22B8CF"
                strokeOpacity="0.32"
                strokeWidth="1.5"
              />

              {/* Main Aurelia River Channel */}
              <path
                d="M 85 60 C 125 90, 155 125, 240 148 C 280 158, 262 215, 255 260 C 248 310, 320 302, 415 288 C 510 274, 548 305, 600 325 C 655 348, 675 390, 765 445"
                fill="none"
                stroke="url(#riverGrad)"
                strokeWidth="7"
                strokeLinecap="round"
              />

              {/* Eastern Agricultural Tributary */}
              <path
                d="M 610 95 C 570 130, 540 155, 515 182 C 485 215, 455 250, 435 280"
                fill="none"
                stroke="rgba(34, 184, 207, 0.35)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* Western Gorge Tributary */}
              <path
                d="M 80 410 C 125 390, 155 370, 185 345 C 215 318, 240 295, 255 260"
                fill="none"
                stroke="rgba(34, 184, 207, 0.35)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* Coastal Estuary Mouth */}
              <path
                d="M 670 390 Q 730 375, 795 395 L 795 478 L 650 478 Q 665 425, 670 390 Z"
                fill="rgba(0, 212, 255, 0.08)"
              />
              <text
                x="730"
                y="464"
                textAnchor="middle"
                fill="#64748B"
                fontSize="10"
                fontFamily="DM Sans, sans-serif"
              >
                Coastal Outfall
              </text>

              {/* Interactive Monitoring Station Markers */}
              {evaluatedStations.map(({ station, assessment }) => {
                const color = getQualityColor(assessment.classification);
                const selected = station.id === activeEntry.station.id;
                return (
                  <g
                    key={station.id}
                    onClick={() => setSelectedId(station.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Select station ${station.name}, Hybrid WQI ${assessment.hybridScore.toFixed(1)}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(station.id);
                      }
                    }}
                  >
                    {selected && (
                      <circle
                        cx={station.x}
                        cy={station.y}
                        r={20}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.6}
                        strokeOpacity={0.65}
                      />
                    )}
                    <circle
                      cx={station.x}
                      cy={station.y}
                      r={11}
                      fill="#071321"
                      stroke={color}
                      strokeWidth={selected ? 3 : 2}
                    />
                    <circle cx={station.x} cy={station.y} r={4.5} fill={color} />

                    {/* Station Code + Score label */}
                    <g transform={`translate(${station.x + 15}, ${station.y - 8})`}>
                      <rect
                        x={0}
                        y={-11}
                        width={76}
                        height={24}
                        rx={5}
                        fill="rgba(7, 19, 33, 0.88)"
                        stroke={selected ? color : 'rgba(34, 184, 207, 0.25)'}
                        strokeWidth={1}
                      />
                      <text
                        x={6}
                        y={0}
                        fill="#F8FAFC"
                        fontSize="9.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {station.code}
                      </text>
                      <text
                        x={6}
                        y={10}
                        fill={color}
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        WQI {assessment.hybridScore.toFixed(1)}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Quick Station Selector Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {evaluatedStations.map(({ station, assessment }) => {
              const selected = station.id === activeEntry.station.id;
              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => setSelectedId(station.id)}
                  className={`px-3 py-2 rounded-lg text-left text-xs border transition-colors ${
                    selected
                      ? 'bg-[#10283D] border-[#00D4FF]/50 text-[#F8FAFC]'
                      : 'bg-[#071321]/70 border-[#16324A] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span>{station.code}</span>
                    <span style={{ color: getQualityColor(assessment.classification) }}>
                      {assessment.hybridScore.toFixed(0)}
                    </span>
                  </div>
                  <div className="truncate mt-0.5">{station.name}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Station Inspector Sidebar */}
        <section className="xl:col-span-4 aqua-panel rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#1A3954]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#00D4FF]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{activeEntry.station.code}</span>
                <span>·</span>
                <span>{activeEntry.station.waterBodyType}</span>
                <span>·</span>
                <span>{activeEntry.station.elevationM} m</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#F8FAFC] mt-1">
                {activeEntry.station.name}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                {activeEntry.station.description}
              </p>
            </div>

            {/* Hybrid Assessment Summary */}
            <div className="p-4 rounded-xl bg-[#071321]/75 border border-[#1A3954] space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[#94A3B8]">Hybrid WQI Score</span>
                <span
                  className="font-mono text-2xl font-bold tabular-nums"
                  style={{ color: getQualityColor(activeEntry.assessment.classification) }}
                >
                  {activeEntry.assessment.hybridScore.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#94A3B8]">Classification</span>
                <span
                  className="font-semibold"
                  style={{ color: getQualityColor(activeEntry.assessment.classification) }}
                >
                  {activeEntry.assessment.classification} ({activeEntry.assessment.riskLevel} Risk)
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono pt-2 border-t border-[#16324A] text-[#94A3B8]">
                <span>Fuzzy: {activeEntry.assessment.fuzzyScore.toFixed(1)}</span>
                <span>ANN: {activeEntry.assessment.annScore.toFixed(1)}</span>
              </div>
            </div>

            {/* 5 Parameter Readings */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#94A3B8]">
                Simulated Sample Parameters
              </div>
              <div className="divide-y divide-[#16324A] border-y border-[#16324A] text-xs">
                {PARAMETER_ORDER.map((k) => {
                  const meta = PARAMETER_META[k];
                  return (
                    <div key={k} className="py-2 flex items-center justify-between">
                      <span className="text-[#CBD5E1]">{meta.label}</span>
                      <span className="font-mono text-[#F8FAFC] tabular-nums">
                        {k === 'conductivity'
                          ? Math.round(activeEntry.station.params[k])
                          : activeEntry.station.params[k].toFixed(1)}{' '}
                        <span className="text-[#64748B]">{meta.unit}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLoadIntoSimulator}
            className="aqua-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold"
          >
            Load Station into Water Simulator
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>
    </div>
  );
};
