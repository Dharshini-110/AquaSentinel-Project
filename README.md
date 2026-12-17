# AquaSentinel — Intelligent Water Quality Monitoring and Prediction System Using Hybrid Soft Computing Techniques

AquaSentinel is a browser-based academic Soft Computing laboratory built with React, TypeScript, Tailwind CSS, Recharts, and HTML5 Canvas/SVG visualizations. All Soft Computing algorithms—**Mamdani Fuzzy Inference**, **5 → 8 → 1 Artificial Neural Network with Backpropagation**, and **Real-Valued Genetic Algorithm Optimization**—execute genuinely inside the browser without any backend or external APIs.

---

## Core Modules

1. **Command Center**: Live animated environmental water visualization (`WaterCanvas`) dynamically reflecting water quality states, circular WQI gauge (0–100), 5 interactive physicochemical cards with history sparklines, risk assessment, and live Soft Computing engine statuses.
2. **Water Quality Simulator**: Interactive sliders and validated numeric inputs for pH (`0–14`), Turbidity (`0–100 NTU`), Dissolved Oxygen (`0–14 mg/L`), Temperature (`0–50 °C`), and Electrical Conductivity (`0–2000 µS/cm`), 7 reproducible preset scenarios, and side-by-side scenario comparison.
3. **Fuzzy Logic Laboratory**: Full Mamdani Fuzzy Inference System featuring Triangular and Trapezoidal membership functions, 18 documented rules (`MIN` for AND, `MAX` for OR), step-by-step execution mode (Fuzzification → Rule Evaluation → Aggregation → Centroid Defuzzification), and live interactive SVG plots.
4. **Neural Network Laboratory**: Genuine `5 → 8 → 1` feed-forward Artificial Neural Network with configurable `tanh` / Leaky ReLU hidden activation, Sigmoid output mapped to `0–100`, interactive neuron/weight SVG inspector, live mini-batch backpropagation training, and honest evaluation on a held-out 40-sample unseen test dataset (MAE, RMSE, R²).
5. **Genetic Algorithm Studio**: Evolves 14 real-valued fuzzy membership-function boundary genes with strict ordering and domain constraint repair. Supports Tournament, Roulette Wheel, and Rank selection, blend crossover, Gaussian mutation, elitism, live operator tracing, and honest Before vs. After test-set comparison.
6. **Hybrid Intelligence Engine**: Transparent configurable weighted fusion (`Hybrid = 0.40 × Fuzzy + 0.60 × ANN` by default), synchronized 6-stage execution animation, and side-by-side model comparison.
7. **Analytics Workspace**: Chronological assessment history, parameter trends, 6-scenario benchmark comparison, quality classification distribution, model test-set comparison table, and functional RFC-4180 CSV export.
8. **Monitoring Map**: Interactive SVG schematic of the fictional *Aurelia Watershed Demonstration Basin* with 8 simulated river, lake, reservoir, and estuary stations evaluated live by the Hybrid Engine.
9. **Learning Center**: Viva-ready academic reference covering Fuzzy Logic, Neural Networks, Genetic Algorithms, and Hybrid Soft Computing with formulas, SVG flowcharts, and interactive formula calculators.

---

## Installation & Execution

```bash
# 1. Install dependencies
npm install

# 2. Start the local development server (http://localhost:3000)
npm run dev

# 3. Build production bundle
npm run build
```

---

## Running Mathematical Unit Tests

Run the Soft Computing engine unit tests (verifying input validation, Triangular/Trapezoidal membership degrees, Mamdani inference, ANN backpropagation & held-out R², GA chromosome repair & elitism, and Hybrid weighted fusion):

```bash
npx tsx src/engine/softComputing.test.ts
```

Run TypeScript static type checking:

```bash
npm run lint
```

---

## Scientific Scope & Academic Disclosure

- **Simulated & Synthetic Data**: Monitoring stations and benchmark datasets are deterministic, documented synthetic demonstrations built for educational Soft Computing experiments. No live physical sensors are connected.
- **Physicochemical Scope**: pH, Turbidity, Dissolved Oxygen, Temperature, and Electrical Conductivity provide rapid ecological screening, but **cannot** detect microbial pathogens, heavy metals, or trace synthetic chemicals. Certified laboratory testing is required to determine drinking-water safety or regulatory compliance.
