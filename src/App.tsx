import React, { useEffect, useState } from 'react';
import { CaseStudy1Tab } from './components/CaseStudy1Tab';
import { CaseStudy2Tab } from './components/CaseStudy2Tab';
import { CaseStudy3Tab } from './components/CaseStudy3Tab';
import { OverviewTab } from './components/OverviewTab';
import {
  Case1State,
  Case2State,
  Case3State,
  PatientViewMode,
  TabId,
} from './types/simulations';
import {
  createInitialCase1State,
  createInitialCase2State,
  createInitialCase3State,
  stepCase1State,
  stepCase2State,
  stepCase3State,
} from './utils/simulationEngines';

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'case1', label: 'Case Study I' },
  { id: 'case2', label: 'Case Study II' },
  { id: 'case3', label: 'Case Study III' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const [case1, setCase1] = useState<Case1State>(() => createInitialCase1State());
  const [case2, setCase2] = useState<Case2State>(() => createInitialCase2State());
  const [case3, setCase3] = useState<Case3State>(() => createInitialCase3State('both'));

  // Independent 1 Hz timer for Case Study I (Pulse Oximeter)
  useEffect(() => {
    if (!case1.running) return;
    const id = window.setInterval(() => {
      setCase1((prev) => stepCase1State(prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [case1.running]);

  // Independent 1 Hz timer for Case Study II (Blood Pressure Monitor: 1s = 1 min)
  useEffect(() => {
    if (!case2.running) return;
    const id = window.setInterval(() => {
      setCase2((prev) => stepCase2State(prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [case2.running]);

  // Independent 1 Hz timer for Case Study III (Body Composition Scale: 1 tick = 15 min)
  useEffect(() => {
    if (!case3.running) return;
    const id = window.setInterval(() => {
      setCase3((prev) => stepCase3State(prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [case3.running]);

  const handleToggleCase1 = () =>
    setCase1((prev) => ({ ...prev, running: !prev.running }));
  const handleResetCase1 = () => setCase1(createInitialCase1State());

  const handleToggleCase2 = () =>
    setCase2((prev) => ({ ...prev, running: !prev.running }));
  const handleResetCase2 = () => setCase2(createInitialCase2State());

  const handleToggleCase3 = () =>
    setCase3((prev) => ({ ...prev, running: !prev.running }));
  const handleResetCase3 = () =>
    setCase3((prev) => createInitialCase3State(prev.viewMode));
  const handleViewModeCase3 = (viewMode: PatientViewMode) =>
    setCase3((prev) => ({ ...prev, viewMode }));

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F9FC] text-slate-900">
      {/* Top Horizontal Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-[#DCE5EE] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-3.5 sm:px-6">
          {/* Brand Wordmark (single clean line) */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-left text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            AI Edge Computing: Clinical Case Study Explorer
          </button>

          {/* Horizontal Tab Bar: Overview | Case Study I | Case Study II | Case Study III */}
          <nav
            aria-label="Case study tabs"
            role="tablist"
            className="flex items-center gap-1 sm:gap-2"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    isActive
                      ? 'bg-teal-50/90 text-teal-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 -bottom-3.5 h-0.5 bg-[#0E7490]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6">
        {activeTab === 'overview' && (
          <OverviewTab
            onSelectTab={setActiveTab}
            runningStatus={{
              case1: case1.running,
              case2: case2.running,
              case3: case3.running,
            }}
          />
        )}

        {activeTab === 'case1' && (
          <CaseStudy1Tab
            state={case1}
            onToggleRun={handleToggleCase1}
            onReset={handleResetCase1}
          />
        )}

        {activeTab === 'case2' && (
          <CaseStudy2Tab
            state={case2}
            onToggleRun={handleToggleCase2}
            onReset={handleResetCase2}
          />
        )}

        {activeTab === 'case3' && (
          <CaseStudy3Tab
            state={case3}
            onToggleRun={handleToggleCase3}
            onReset={handleResetCase3}
            onChangeViewMode={handleViewModeCase3}
          />
        )}
      </main>

      {/* Required Educational Disclaimer Footer on Every Tab */}
      <footer className="mt-auto border-t border-[#DCE5EE] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6">
          <p className="text-center text-xs font-medium text-slate-600">
            ⚠ Educational simulation using virtual devices — not a real medical device, not for
            clinical use.
          </p>
        </div>
      </footer>
    </div>
  );
}
