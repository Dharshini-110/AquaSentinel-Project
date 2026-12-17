/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AquaProvider, useAqua } from './context/AquaContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CommandCenter } from './modules/CommandCenter';
import { WaterSimulator } from './modules/WaterSimulator';
import { FuzzyLogicLab } from './modules/FuzzyLogicLab';
import { NeuralNetworkLab } from './modules/NeuralNetworkLab';
import { GeneticAlgorithmStudio } from './modules/GeneticAlgorithmStudio';
import { HybridIntelligence } from './modules/HybridIntelligence';
import { AnalyticsWorkspace } from './modules/AnalyticsWorkspace';
import { MonitoringMap } from './modules/MonitoringMap';
import { LearningCenter } from './modules/LearningCenter';

function AquaWorkspace() {
  const { activeModule } = useAqua();

  const renderModule = () => {
    switch (activeModule) {
      case 'command':
        return <CommandCenter />;
      case 'simulator':
        return <WaterSimulator />;
      case 'fuzzy':
        return <FuzzyLogicLab />;
      case 'neural':
        return <NeuralNetworkLab />;
      case 'genetic':
        return <GeneticAlgorithmStudio />;
      case 'hybrid':
        return <HybridIntelligence />;
      case 'analytics':
        return <AnalyticsWorkspace />;
      case 'map':
        return <MonitoringMap />;
      case 'learning':
        return <LearningCenter />;
    }
  };

  return (
    <div className="min-h-screen flex aqua-atmosphere text-[#F8FAFC]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
          {renderModule()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AquaProvider>
      <AquaWorkspace />
    </AquaProvider>
  );
}
