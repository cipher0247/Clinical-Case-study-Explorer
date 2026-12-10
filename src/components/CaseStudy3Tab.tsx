import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  Case3State,
  HeatRiskLevel,
  PatientHeatSnapshot,
  PatientViewMode,
} from '../types/simulations';
import { HEAT_RISK_LABELS, getBaseHeatRiskLevel } from '../utils/clinicalMath';
import { GaugeZone, RadialGauge } from './RadialGauge';
import { Sparkline } from './Sparkline';

interface CaseStudy3TabProps {
  state: Case3State;
  onToggleRun: () => void;
  onReset: () => void;
  onChangeViewMode: (mode: PatientViewMode) => void;
}

const HEAT_ZONES: GaugeZone[] = [
  { from: 70, to: 80, color: '#0D9488', label: 'Normal' },
  { from: 80, to: 90, color: '#CA8A04', label: 'Caution' },
  { from: 90, to: 103, color: '#EA580C', label: 'Extreme Caution' },
  { from: 103, to: 125, color: '#DC2626', label: 'Danger' },
  { from: 125, to: 138, color: '#991B1B', label: 'Extreme Danger' },
];

function getHeatTierStyle(level: HeatRiskLevel): {
  colorHex: string;
  chipClass: string;
} {
  switch (level) {
    case 4:
      return {
        colorHex: '#991B1B',
        chipClass: 'bg-red-100 text-red-950 border-red-300',
      };
    case 3:
      return {
        colorHex: '#DC2626',
        chipClass: 'bg-red-50 text-red-800 border-red-200',
      };
    case 2:
      return {
        colorHex: '#EA580C',
        chipClass: 'bg-orange-50 text-orange-900 border-orange-200',
      };
    case 1:
      return {
        colorHex: '#B45309',
        chipClass: 'bg-amber-50 text-amber-900 border-amber-200',
      };
    default:
      return {
        colorHex: '#0F766E',
        chipClass: 'bg-teal-50 text-teal-800 border-teal-200',
      };
  }
}

function formatExposureTime(ticks: number): string {
  const totalMinutes = ticks * 15;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

const PatientHeatCard: React.FC<{
  patient: PatientHeatSnapshot;
  heatIndexF: number;
}> = ({ patient, heatIndexF }) => {
  const effectiveLabel = HEAT_RISK_LABELS[patient.effectiveRiskLevel];
  const baseLabel = HEAT_RISK_LABELS[patient.baseRiskLevel];
  const tierStyle = getHeatTierStyle(patient.effectiveRiskLevel);

  const weightLossTriggered = patient.weightLossPct >= 2.0;
  const bodyWaterTriggered = patient.currentBodyWaterPct < 50.0;
  const bmiTriggered = patient.bmi >= 30.0;

  const weightLossPoints = patient.weightLossHistory.map((v) => ({ value: v }));

  return (
    <article className="rounded-xl border border-[#DCE5EE] bg-white p-6">
      {/* Patient Header + Status Chip */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Patient {patient.id}
            </h2>
            <span className="text-xs text-slate-500">{patient.name}</span>
          </div>
          <p className="mt-0.5 font-mono text-xs text-slate-500">
            Baseline {patient.baselineWeightKg.toFixed(1)} kg · {patient.heightMeters.toFixed(2)} m ·{' '}
            {patient.profileSummary}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tierStyle.chipClass}`}
          >
            {patient.effectiveRiskLevel >= 3 ? (
              <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
            ) : patient.effectiveRiskLevel >= 1 ? (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{effectiveLabel}</span>
          </span>
          {patient.escalated ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
              <ArrowUpCircle className="h-3 w-3" aria-hidden="true" />
              Escalated +1 from {baseLabel}
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              Matches ambient tier ({baseLabel})
            </span>
          )}
        </div>
      </div>

      {/* Heat Index Gauge */}
      <div className="mt-4 flex flex-col items-center">
        <RadialGauge
          value={heatIndexF}
          min={70}
          max={138}
          zones={HEAT_ZONES}
          displayValue={`${heatIndexF.toFixed(1)}°`}
          unit="Heat Index (°F)"
          caption={`${patient.id} Effective: ${effectiveLabel}`}
          subCaption={
            patient.escalated
              ? `Personal risk bump active (+1 tier)`
              : `No personal escalation active`
          }
          tickValues={[70, 80, 90, 103, 125]}
          highlightColor={tierStyle.colorHex}
          size={236}
        />
      </div>

      {/* Personal Biometrics & Escalation Rules */}
      <div className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-100 pt-4">
        <div>
          <div className="text-xs text-slate-500">Weight Loss</div>
          <div
            className={`mt-0.5 font-mono text-2xl font-semibold tabular-nums ${
              weightLossTriggered ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {patient.weightLossPct.toFixed(2)}
            <span className="ml-0.5 text-xs font-normal text-slate-400">%</span>
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
            {patient.currentWeightKg.toFixed(2)} kg
          </div>
          <div
            className={`mt-1 text-[11px] font-medium ${
              weightLossTriggered ? 'text-red-700' : 'text-slate-400'
            }`}
          >
            {weightLossTriggered ? '▲ Triggered (≥ 2%)' : 'Rule: ≥ 2.0%'}
          </div>
        </div>

        <div className="border-l border-slate-100 pl-4">
          <div className="text-xs text-slate-500">Body Water</div>
          <div
            className={`mt-0.5 font-mono text-2xl font-semibold tabular-nums ${
              bodyWaterTriggered ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {patient.currentBodyWaterPct.toFixed(1)}
            <span className="ml-0.5 text-xs font-normal text-slate-400">%</span>
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
            Start {patient.baselineBodyWaterPct.toFixed(1)}%
          </div>
          <div
            className={`mt-1 text-[11px] font-medium ${
              bodyWaterTriggered ? 'text-red-700' : 'text-slate-400'
            }`}
          >
            {bodyWaterTriggered ? '▲ Triggered (< 50%)' : 'Rule: < 50.0%'}
          </div>
        </div>

        <div className="border-l border-slate-100 pl-4">
          <div className="text-xs text-slate-500">Stored BMI</div>
          <div
            className={`mt-0.5 font-mono text-2xl font-semibold tabular-nums ${
              bmiTriggered ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {patient.bmi.toFixed(1)}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">kg/m²</div>
          <div
            className={`mt-1 text-[11px] font-medium ${
              bmiTriggered ? 'text-red-700' : 'text-slate-400'
            }`}
          >
            {bmiTriggered ? '▲ Triggered (≥ 30)' : 'Rule: ≥ 30.0'}
          </div>
        </div>
      </div>

      {/* Weight Loss Sparkline */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">Dehydration Weight-Loss Trend</span>
          <span className="font-mono text-[11px] text-slate-500">
            Escalates at ≥ 2.0% loss
          </span>
        </div>
        <Sparkline
          points={weightLossPoints}
          min={0}
          max={4}
          strokeColor={weightLossTriggered ? '#DC2626' : '#0E7490'}
          fillColor={
            weightLossTriggered
              ? 'rgba(220, 38, 38, 0.08)'
              : 'rgba(14, 116, 144, 0.08)'
          }
          thresholdValue={2.0}
          thresholdLabel="2.0% Limit"
          thresholdColor="#DC2626"
          height={68}
          unit="%"
          emptyLabel="Start simulation to track body-water and weight loss"
        />
      </div>
    </article>
  );
};

export const CaseStudy3Tab: React.FC<CaseStudy3TabProps> = ({
  state,
  onToggleRun,
  onReset,
  onChangeViewMode,
}) => {
  const baseAmbientLevel = getBaseHeatRiskLevel(state.heatIndexF);
  const baseAmbientLabel = HEAT_RISK_LABELS[baseAmbientLevel];

  const showP001 = state.viewMode === 'both' || state.viewMode === 'P001';
  const showP002 = state.viewMode === 'both' || state.viewMode === 'P002';

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Case Study III · Body Composition Scale (Heat Index Risk)
          </p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Personalized Heat-Stress Stratification
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Patient Selector Segmented Control */}
          <div
            role="group"
            aria-label="Patient comparison view"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-1"
          >
            {(
              [
                { id: 'both', label: 'Split View (P001 & P002)' },
                { id: 'P001', label: 'P001' },
                { id: 'P002', label: 'P002' },
              ] as { id: PatientViewMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeViewMode(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.viewMode === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleRun}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
              state.running
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-[#0E7490] text-white hover:bg-[#0B5E75]'
            }`}
          >
            {state.running ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{state.tick === 0 ? 'Start Simulation' : 'Resume'}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Shared Ambient Environment Strip */}
      <section className="rounded-xl border border-[#DCE5EE] bg-white px-6 py-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:divide-x sm:divide-slate-200/80">
          <div>
            <div className="text-xs text-slate-500">Ambient Room Temp</div>
            <div className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {state.temperatureF.toFixed(1)}
              <span className="ml-1 text-xs font-normal text-slate-400">°F</span>
            </div>
          </div>

          <div className="sm:pl-5">
            <div className="text-xs text-slate-500">Relative Humidity</div>
            <div className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {state.humidityPct.toFixed(0)}
              <span className="ml-1 text-xs font-normal text-slate-400">%</span>
            </div>
          </div>

          <div className="sm:pl-5">
            <div className="text-xs text-slate-500">NWS Rothfusz Heat Index</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {state.heatIndexF.toFixed(1)}°F
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                <Flame className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
                {baseAmbientLabel}
              </span>
            </div>
          </div>

          <div className="sm:pl-5">
            <div className="text-xs text-slate-500">Simulated Exposure</div>
            <div className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {formatExposureTime(state.tick)}
            </div>
            <div className="font-mono text-[11px] text-slate-400">1 tick = 15 min</div>
          </div>
        </div>
      </section>

      {/* Patient Gauge Comparison Area */}
      <div
        className={
          state.viewMode === 'both'
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-2'
            : 'mx-auto max-w-2xl'
        }
      >
        {showP001 && (
          <PatientHeatCard
            patient={state.patients.P001}
            heatIndexF={state.heatIndexF}
          />
        )}
        {showP002 && (
          <PatientHeatCard
            patient={state.patients.P002}
            heatIndexF={state.heatIndexF}
          />
        )}
      </div>

      {/* Educational Note */}
      <section className="rounded-xl border border-sky-200/80 bg-[#F0F7FA] px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">
          What is edge computing doing here?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
          Two people standing in the exact same warm room face very different heat-illness risks.
          By running the NWS Rothfusz heat index equation locally on the smart body composition
          scale and fusing it with each person&apos;s stored BMI, total body water percentage, and
          real-time sweat weight loss, the device escalates alerts for higher-risk individuals
          (such as P002) automatically. Keeping this biometric fusion at the edge delivers instant,
          personalized safety guidance while avoiding the need to transmit sensitive body
          composition profiles to an external cloud.
        </p>
      </section>
    </div>
  );
};
