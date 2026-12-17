import React, { useState } from 'react';
import { triangularMF } from '../engine/fuzzyLogic';
import { sigmoid } from '../engine/neuralNetwork';

type TopicTab = 'fuzzy' | 'ann' | 'ga' | 'hybrid';

export const LearningCenter: React.FC = () => {
  const [topic, setTopic] = useState<TopicTab>('fuzzy');
  const [demoX, setDemoX] = useState<number>(6.8);
  const [demoZ, setDemoZ] = useState<number>(0.8);

  const demoTriMu = triangularMF(demoX, [5.6, 7.2, 8.8]);
  const demoSig = sigmoid(demoZ);
  const demoTanh = Math.tanh(demoZ);
  const demoRelu = demoZ > 0 ? demoZ : 0.01 * demoZ;

  return (
    <div className="space-y-6">
      {/* Header & Topic Tabs */}
      <section className="aqua-panel rounded-xl p-5 space-y-4">
        <div>
          <h1 className="font-display text-xl font-bold aqua-title-gradient">
            Soft Computing Academic Learning Center
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Structured mathematical foundations, architecture flowcharts, interactive formula
            explorers, and scientific scope notes prepared for college demonstrations and viva
            examinations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.08]">
          {(
            [
              { id: 'fuzzy', label: '01. Fuzzy Logic (Mamdani)' },
              { id: 'ann', label: '02. Artificial Neural Networks' },
              { id: 'ga', label: '03. Genetic Algorithms' },
              { id: 'hybrid', label: '04. Hybrid Soft Computing' },
            ] as { id: TopicTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                topic === t.id
                  ? 'bg-[var(--theme-accent)]/15 text-[var(--theme-accent)] border border-[var(--theme-border-strong)]'
                  : 'bg-[var(--theme-bg)]/70 text-[#94A3B8] border border-[var(--theme-border)] hover:text-[#F8FAFC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* TOPIC 1: FUZZY LOGIC */}
      {topic === 'fuzzy' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <article className="lg:col-span-7 aqua-panel rounded-xl p-5 space-y-4 text-sm text-[#CBD5E1] leading-relaxed">
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                Mamdani Fuzzy Inference System
              </h2>
              <p>
                Classical (crisp) set theory forces sharp binary boundaries—for example, declaring
                pH 6.49 &ldquo;acidic&rdquo; and pH 6.50 &ldquo;neutral&rdquo;. Environmental
                systems transition smoothly, so Lotfi Zadeh&apos;s Fuzzy Set Theory allows every
                measurement to hold a partial membership degree{' '}
                <code className="text-[#00D4FF]">μ(x) ∈ [0, 1]</code> across linguistic categories.
              </p>

              {/* Classical vs Fuzzy Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#1A3954] text-[#94A3B8] text-left">
                      <th className="py-2 pr-3">Property</th>
                      <th className="py-2 px-3">Classical Crisp Set</th>
                      <th className="py-2 pl-3">Fuzzy Set</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#16324A]">
                    <tr>
                      <td className="py-2 pr-3 font-medium text-[#F8FAFC]">Membership Value</td>
                      <td className="py-2 px-3 font-mono">Binary {'{0, 1}'}</td>
                      <td className="py-2 pl-3 font-mono text-[#00D4FF]">Continuous [0, 1]</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-medium text-[#F8FAFC]">Boundary Transition</td>
                      <td className="py-2 px-3">Abrupt threshold cutoff</td>
                      <td className="py-2 pl-3">Gradual overlapping transition</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-medium text-[#F8FAFC]">Water Quality Fit</td>
                      <td className="py-2 px-3">Sensitive to tiny sensor noise</td>
                      <td className="py-2 pl-3">Tolerates uncertainty & expert linguistic rules</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Mathematical Formulas */}
              <div className="space-y-2.5 pt-2">
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Core Mathematical Equations Used in AquaSentinel
                </h3>
                <div className="font-mono text-xs bg-[#071321] border border-[#1E3B55] rounded-lg p-3.5 space-y-2 text-[#CBD5E1]">
                  <div>
                    <span className="text-[#00D4FF]">Triangular MF:</span> μ(x; a, b, c) = max(0,
                    min((x - a)/(b - a), (c - x)/(c - b)))
                  </div>
                  <div>
                    <span className="text-[#00D4FF]">Trapezoidal MF:</span> μ(x; a, b, c, d) =
                    max(0, min((x - a)/(b - a), 1, (d - x)/(d - c)))
                  </div>
                  <div>
                    <span className="text-[#22B8CF]">Mamdani Operators:</span> μ(A AND B) =
                    min(μ_A, μ_B) · μ(A OR B) = max(μ_A, μ_B)
                  </div>
                  <div>
                    <span className="text-[#10B981]">Centroid Defuzzification:</span> z* = Σ [ x_i
                    · μ_agg(x_i) ] / Σ [ μ_agg(x_i) ]
                  </div>
                </div>
              </div>
            </article>

            {/* Interactive MF Explorer + Flowchart */}
            <div className="lg:col-span-5 space-y-6">
              <div className="aqua-panel rounded-xl p-5 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Interactive Triangular MF Calculator (pH Neutral)
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  Drag <code className="text-[#00D4FF]">x</code> across parameters a=5.6, b=7.2,
                  c=8.8 to observe exact membership computation.
                </p>
                <div className="flex justify-between text-xs font-mono">
                  <span>Input pH x = {demoX.toFixed(2)}</span>
                  <span className="text-[#10B981] font-bold">
                    μ_neutral(x) = {demoTriMu.toFixed(4)}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Interactive pH neutral test value"
                  min={4.5}
                  max={10.0}
                  step={0.1}
                  value={demoX}
                  onChange={(e) => setDemoX(parseFloat(e.target.value))}
                  className="aqua-slider w-full"
                />
              </div>

              <div className="aqua-panel rounded-xl p-5 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
                  Mamdani Architecture Flowchart
                </h3>
                <svg viewBox="0 0 380 180" className="w-full h-auto">
                  {[
                    { x: 10, y: 20, w: 105, h: 42, title: 'Crisp Inputs', sub: 'pH, NTU, DO, T, EC' },
                    { x: 138, y: 20, w: 105, h: 42, title: 'Fuzzification', sub: 'μ(x) via Tri/Trap' },
                    { x: 266, y: 20, w: 104, h: 42, title: '18-Rule Engine', sub: 'MIN/MAX Firing' },
                    { x: 266, y: 112, w: 104, h: 42, title: 'Aggregation', sub: 'Clipped MAX Area' },
                    { x: 138, y: 112, w: 105, h: 42, title: 'Defuzzification', sub: 'Centroid Σxμ/Σμ' },
                    { x: 10, y: 112, w: 105, h: 42, title: 'Fuzzy Score', sub: '0 – 100 Crisp WQI' },
                  ].map((box, idx) => (
                    <g key={idx}>
                      <rect
                        x={box.x}
                        y={box.y}
                        width={box.w}
                        height={box.h}
                        rx={7}
                        fill="#071321"
                        stroke={idx === 5 ? '#10B981' : '#00D4FF'}
                        strokeOpacity={0.55}
                      />
                      <text
                        x={box.x + box.w / 2}
                        y={box.y + 18}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {box.title}
                      </text>
                      <text
                        x={box.x + box.w / 2}
                        y={box.y + 32}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="8.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {box.sub}
                      </text>
                    </g>
                  ))}
                  {/* Arrows */}
                  <path d="M115 41 L138 41 M243 41 L266 41 M318 62 L318 112 M266 133 L243 133 M138 133 L115 133" stroke="#22B8CF" strokeWidth="1.6" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOPIC 2: NEURAL NETWORKS */}
      {topic === 'ann' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="lg:col-span-7 aqua-panel rounded-xl p-5 space-y-4 text-sm text-[#CBD5E1] leading-relaxed">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Feed-Forward Artificial Neural Network (5 → 8 → 1)
            </h2>
            <p>
              Unlike rule-based fuzzy systems, an Artificial Neural Network learns non-linear
              relationships directly from labeled examples by iteratively adjusting synaptic weights
              through gradient descent and backpropagation.
            </p>
            <div className="font-mono text-xs bg-[#071321] border border-[#1E3B55] rounded-lg p-3.5 space-y-2 text-[#CBD5E1]">
              <div>
                <span className="text-[#00D4FF]">1. Normalization:</span> x_i = (raw_i - min_i) /
                (max_i - min_i) ∈ [0, 1]
              </div>
              <div>
                <span className="text-[#00D4FF]">2. Hidden Neuron h:</span> z_h = Σ (w_hi · x_i) +
                b_h , a_h = tanh(z_h)
              </div>
              <div>
                <span className="text-[#22B8CF]">3. Output Neuron:</span> z_o = Σ (w_oh · a_h) +
                b_o , ŷ = σ(z_o) = 1 / (1 + e^-z_o)
              </div>
              <div>
                <span className="text-[#F59E0B]">4. MSE Loss:</span> L = (1/N) · Σ (ŷ_k - y_k)²
              </div>
              <div>
                <span className="text-[#10B981]">5. Backprop Weight Update:</span> w ← w - η ·
                (∂L / ∂w)
              </div>
            </div>
            <p className="text-xs text-[#94A3B8]">
              <strong>Evaluation Honesty:</strong> AquaSentinel splits its 200-sample synthetic
              reference dataset into 160 training samples and 40 held-out test samples so MAE, RMSE,
              and R² measure generalization rather than memorization.
            </p>
          </article>

          <div className="lg:col-span-5 aqua-panel rounded-xl p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
              Interactive Activation Function Explorer
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Compare bounded Sigmoid (output layer), zero-centered Tanh, and Leaky ReLU (hidden
              layer) at weighted sum <code className="text-[#00D4FF]">z = {demoZ.toFixed(2)}</code>.
            </p>
            <input
              type="range"
              aria-label="Weighted sum z"
              min={-4}
              max={4}
              step={0.1}
              value={demoZ}
              onChange={(e) => setDemoZ(parseFloat(e.target.value))}
              className="aqua-slider w-full"
            />
            <div className="grid grid-cols-3 gap-2 font-mono text-xs text-center">
              <div className="p-2.5 rounded-lg bg-[#071321] border border-[#1E3B55]">
                <div className="text-[#94A3B8] text-[10px]">Sigmoid σ(z)</div>
                <div className="text-[#10B981] font-bold mt-1">{demoSig.toFixed(4)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#071321] border border-[#1E3B55]">
                <div className="text-[#94A3B8] text-[10px]">Tanh(z)</div>
                <div className="text-[#00D4FF] font-bold mt-1">{demoTanh.toFixed(4)}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#071321] border border-[#1E3B55]">
                <div className="text-[#94A3B8] text-[10px]">Leaky ReLU</div>
                <div className="text-[#F59E0B] font-bold mt-1">{demoRelu.toFixed(4)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOPIC 3: GENETIC ALGORITHMS */}
      {topic === 'ga' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="lg:col-span-7 aqua-panel rounded-xl p-5 space-y-4 text-sm text-[#CBD5E1] leading-relaxed">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Genetic Algorithm Optimization of Fuzzy Membership Functions
            </h2>
            <p>
              Manually selecting fuzzy membership-function boundaries relies on human intuition and
              often produces suboptimal accuracy. A Genetic Algorithm treats 14 membership-function
              boundary coordinates as a real-valued chromosome and evolves a population of candidate
              fuzzy systems over successive generations.
            </p>
            <div className="font-mono text-xs bg-[#071321] border border-[#1E3B55] rounded-lg p-3.5 space-y-2 text-[#CBD5E1]">
              <div>
                <span className="text-[#00D4FF]">Chromosome:</span> C = [g_1, g_2, …, g_14] ∈ ℝ¹⁴
                (constrained so a ≤ b ≤ c ≤ d)
              </div>
              <div>
                <span className="text-[#10B981]">Objective Fitness:</span> F(C) = 100 / (1 +
                RMSE_train(C))
              </div>
              <div>
                <span className="text-[#22B8CF]">Operators:</span> Tournament / Roulette / Rank
                Selection → Blend Crossover → Gaussian Mutation → Elitism
              </div>
            </div>
            <p className="text-xs text-[#94A3B8]">
              <strong>Constraint Repair:</strong> After every crossover and mutation, AquaSentinel
              executes deterministic domain clamping and ordering repair so no triangle or trapezoid
              ever inverts or violates physical sensor limits.
            </p>
          </article>

          <div className="lg:col-span-5 aqua-panel rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">
              Evolutionary Optimization Loop
            </h3>
            <svg viewBox="0 0 360 220" className="w-full h-auto">
              {[
                { x: 105, y: 12, label: '1. Initialize Population (N)' },
                { x: 105, y: 54, label: '2. Evaluate RMSE Fitness' },
                { x: 105, y: 96, label: '3. Select Parents + Elites' },
                { x: 105, y: 138, label: '4. Crossover & Mutation' },
                { x: 105, y: 180, label: '5. Repair Bounds & Repeat' },
              ].map((s, i) => (
                <g key={i}>
                  <rect
                    x={s.x}
                    y={s.y}
                    width={190}
                    height={28}
                    rx={6}
                    fill="#071321"
                    stroke={i === 1 ? '#10B981' : '#00D4FF'}
                    strokeOpacity={0.55}
                  />
                  <text
                    x={s.x + 95}
                    y={s.y + 18}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {s.label}
                  </text>
                  {i < 4 && (
                    <line
                      x1={200}
                      y1={s.y + 28}
                      x2={200}
                      y2={s.y + 42}
                      stroke="#22B8CF"
                      strokeWidth={1.5}
                    />
                  )}
                </g>
              ))}
              {/* Loop-back arrow */}
              <path
                d="M105 194 L46 194 L46 68 L105 68"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text x="38" y="136" textAnchor="end" fill="#F59E0B" fontSize="9" fontFamily="JetBrains Mono, monospace">
                Next
              </text>
              <text x="38" y="148" textAnchor="end" fill="#F59E0B" fontSize="9" fontFamily="JetBrains Mono, monospace">
                Gen
              </text>
            </svg>
          </div>
        </div>
      )}

      {/* TOPIC 4: HYBRID SOFT COMPUTING */}
      {topic === 'hybrid' && (
        <div className="space-y-6">
          <div className="aqua-panel rounded-xl p-5 space-y-4 text-sm text-[#CBD5E1] leading-relaxed">
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              Why Hybrid Soft Computing for Environmental Monitoring?
            </h2>
            <p>
              Each Soft Computing paradigm solves a different limitation of the others. Fuzzy Logic
              is human-interpretable and captures domain heuristics, Artificial Neural Networks learn
              smooth multi-parameter non-linearities from data, and Genetic Algorithms perform
              derivative-free global optimization of fuzzy boundaries.
            </p>

            <div className="font-mono text-xs bg-[#071321] border border-[#1E3B55] rounded-lg p-3.5 text-[#00D4FF]">
              Hybrid Score = (w_fuzzy × Fuzzy_GA_Score) + (w_ann × ANN_Score) · Default: w_fuzzy =
              0.40, w_ann = 0.60
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#1A3954] text-[#94A3B8] text-left">
                    <th className="py-2 pr-3">Paradigm</th>
                    <th className="py-2 px-3">Primary Strength</th>
                    <th className="py-2 pl-3">Key Limitation Addressed by Hybrid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#16324A]">
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-[#22B8CF]">Fuzzy Logic</td>
                    <td className="py-2.5 px-3">Explainable IF–THEN linguistic rules</td>
                    <td className="py-2.5 pl-3">Manual MF tuning is coarse → tuned by GA</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-[#10B981]">Neural Network</td>
                    <td className="py-2.5 px-3">Learns complex non-linear parameter interactions</td>
                    <td className="py-2.5 pl-3">Black-box weights → balanced with Fuzzy interpretability</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-[#F59E0B]">Genetic Algorithm</td>
                    <td className="py-2.5 px-3">Derivative-free global parameter search</td>
                    <td className="py-2.5 pl-3">Higher compute cost → runs offline to optimize MF boundaries</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-lg bg-[#071321]/80 border border-[#1E3B55] text-xs space-y-1.5">
              <div className="font-semibold text-[#F8FAFC]">
                Academic Viva Note on Scientific Scope & Limitations
              </div>
              <p className="text-[#94A3B8]">
                Five physicochemical sensors (pH, Turbidity, Dissolved Oxygen, Temperature,
                Conductivity) provide rapid screening of ecological and physical water condition,
                but cannot detect E. coli/coliform bacteria, heavy metals (lead, arsenic, mercury),
                or synthetic organic pesticides. Regulatory potable-water compliance always requires
                accredited laboratory chemical and microbiological testing.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
