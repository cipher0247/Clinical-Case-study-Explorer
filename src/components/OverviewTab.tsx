import React from 'react';
import { ArrowRight } from 'lucide-react';
import { TabId } from '../types/simulations';

interface OverviewTabProps {
  onSelectTab: (tab: TabId) => void;
  runningStatus: {
    case1: boolean;
    case2: boolean;
    case3: boolean;
  };
}

const PulseOximeterIcon: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    className="h-12 w-12"
    fill="none"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="56" height="56" rx="12" fill="#ECFEFF" stroke="#BAE6FD" strokeWidth="1.5" />
    <path
      d="M12 35H21L25.5 21L31.5 43L36 28L39.5 35H52"
      stroke="#0E7490"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="46" cy="20" r="4" fill="#0284C7" fillOpacity="0.18" stroke="#0284C7" strokeWidth="1.75" />
    <path d="M46 18V22M44 20H48" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const BloodPressureIcon: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    className="h-12 w-12"
    fill="none"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="56" height="56" rx="12" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1.5" />
    <path
      d="M18 40A16 16 0 1 1 46 40"
      stroke="#1D4ED8"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M18 40A16 16 0 0 1 21 25"
      stroke="#DC2626"
      strokeWidth="2.75"
      strokeLinecap="round"
    />
    <line x1="32" y1="34" x2="41" y2="25" stroke="#0F172A" strokeWidth="2.25" strokeLinecap="round" />
    <circle cx="32" cy="34" r="3" fill="#0F172A" />
    <path d="M22 47H42" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const BodyScaleIcon: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    className="h-12 w-12"
    fill="none"
    aria-hidden="true"
  >
    <rect x="4" y="4" width="56" height="56" rx="12" fill="#F0FDFA" stroke="#99F6E4" strokeWidth="1.5" />
    <rect x="14" y="16" width="36" height="32" rx="6" stroke="#0F766E" strokeWidth="2.25" />
    <path d="M22 25C25 21.5 39 21.5 42 25" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
    <line x1="32" y1="28" x2="36" y2="22" stroke="#D97706" strokeWidth="2.25" strokeLinecap="round" />
    <path d="M22 38H28M36 38H42" stroke="#14B8A6" strokeWidth="2.25" strokeLinecap="round" />
  </svg>
);

export const OverviewTab: React.FC<OverviewTabProps> = ({ onSelectTab, runningStatus }) => {
  const cases = [
    {
      id: 'case1' as TabId,
      index: 'Case Study I',
      device: 'Pulse Oximeter',
      subtitle: 'ARDS Screening via S/F Ratio',
      teaser:
        'Filters noisy optical readings on-device and smooths S/F oxygenation ratios over a 30-sample rolling median to flag acute respiratory distress early.',
      meta: 'SpO2 · FiO2 0.40 · 30-sample median',
      running: runningStatus.case1,
      icon: <PulseOximeterIcon />,
    },
    {
      id: 'case2' as TabId,
      index: 'Case Study II',
      device: 'Blood Pressure Monitor',
      subtitle: '5-Minute Hypotension Prediction',
      teaser:
        'Extracts six rolling 10-minute Mean Arterial Pressure features at the bedside to estimate impending hypotension risk five minutes ahead.',
      meta: 'MAP · 10-min rolling window · Logistic score',
      running: runningStatus.case2,
      icon: <BloodPressureIcon />,
    },
    {
      id: 'case3' as TabId,
      index: 'Case Study III',
      device: 'Body Composition Scale',
      subtitle: 'Personalized Heat Index Risk',
      teaser:
        'Fuses NWS Rothfusz ambient heat index math with local weight-loss, body-water, and BMI thresholds to personalize heat-stress warnings side-by-side.',
      meta: 'Rothfusz HI · Hydration & BMI · P001 vs P002',
      running: runningStatus.case3,
      icon: <BodyScaleIcon />,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Concise introductory header */}
      <section className="max-w-3xl space-y-2">
        <p className="text-sm font-medium text-teal-700">
          On-Device Clinical Analytics Sandbox
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Explore How Bedside Medical Devices Compute Real-Time Alerts at the Edge
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-[15px]">
          Each virtual device below generates live physiological sensor streams directly in your
          browser and runs local signal filtering, feature extraction, or risk classification with
          zero cloud round-trips. Launch any case study—each runs independently.
        </p>
      </section>

      {/* 3-Column Case Study Grid */}
      <section
        aria-label="Clinical Case Studies"
        className="grid grid-cols-1 gap-6 md:grid-cols-3"
      >
        {cases.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-[#DCE5EE] bg-white p-6 transition-colors duration-150 hover:border-teal-300"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                {item.icon}
                <span className="font-mono text-xs font-medium text-slate-500">
                  {item.index}
                  {item.running ? ' · Active' : ''}
                </span>
              </div>

              <h2 className="mt-5 text-lg font-semibold tracking-tight text-slate-900">
                {item.device}
              </h2>
              <p className="mt-0.5 text-sm font-medium text-teal-700">{item.subtitle}</p>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.teaser}</p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4">
              <p className="font-mono text-xs text-slate-500">{item.meta}</p>
              <button
                type="button"
                onClick={() => onSelectTab(item.id)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0B5E75] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap cursor-pointer"
              >
                <span>View Simulation</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </section>

      {/* Brief Educational Summary Band */}
      <section className="rounded-xl border border-[#DCE5EE] bg-white px-6 py-5">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:divide-x md:divide-slate-200/80">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">Signal Hygiene First</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Edge nodes reject motion artifacts and weak perfusion signals locally before noisy
              samples pollute downstream clinical ratios.
            </p>
          </div>
          <div className="space-y-1 md:pl-6">
            <h3 className="text-sm font-semibold text-slate-900">Low-Latency Forecasting</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Lightweight rolling statistics and linear/logistic scoring run in milliseconds on
              microcontrollers without waiting for network connectivity.
            </p>
          </div>
          <div className="space-y-1 md:pl-6">
            <h3 className="text-sm font-semibold text-slate-900">Privacy-Preserving Context</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Stored personal biometrics stay on the device while fusing with live environmental
              sensors to tailor alerts to each individual.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
