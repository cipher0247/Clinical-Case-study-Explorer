import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { Case2State, HypotensionStatus } from '../types/simulations';
import {
  BP_ROLLING_WINDOW,
  HYPOTENSION_RISK_THRESHOLD,
  MAP_HYPOTENSION_FLOOR,
} from '../utils/clinicalMath';
import { GaugeZone, RadialGauge } from './RadialGauge';
import { Sparkline } from './Sparkline';

interface CaseStudy2TabProps {
  state: Case2State;
  onToggleRun: () => void;
  onReset: () => void;
}

const MAP_ZONES: GaugeZone[] = [
  { from: 45, to: 65, color: '#DC2626', label: 'Hypotension' },
  { from: 65, to: 75, color: '#D97706', label: 'Watch' },
  { from: 75, to: 115, color: '#0D9488', label: 'Stable' },
];

function getStatusMeta(status: HypotensionStatus): {
  label: string;
  title: string;
  description: string;
  colorHex: string;
  chipClass: string;
} {
  switch (status) {
    case 'HYPOTENSION_NOW':
      return {
        label: 'HYPOTENSION_NOW',
        title: 'Active Hypotension Detected',
        description:
          'MAP is currently below 65 mmHg. Immediate hemodynamic assessment is indicated.',
        colorHex: '#DC2626',
        chipClass: 'bg-red-50 text-red-800 border-red-200',
      };
    case 'RISK_NEXT_5_MIN':
      return {
        label: 'RISK_NEXT_5_MIN',
        title: 'Elevated 5-Minute Risk',
        description:
          'MAP remains ≥ 65 mmHg, but the rolling edge model predicts high probability of a drop within 5 minutes.',
        colorHex: '#B45309',
        chipClass: 'bg-amber-50 text-amber-900 border-amber-200',
      };
    default:
      return {
        label: 'STABLE',
        title: 'Hemodynamically Stable',
        description:
          'MAP is safely above 65 mmHg with low short-term predicted risk of hypotension.',
        colorHex: '#0F766E',
        chipClass: 'bg-teal-50 text-teal-800 border-teal-200',
      };
  }
}

export const CaseStudy2Tab: React.FC<CaseStudy2TabProps> = ({
  state,
  onToggleRun,
  onReset,
}) => {
  const statusMeta = getStatusMeta(state.status);
  const riskPct = Math.round(state.riskProbability * 100);
  const thresholdPct = Math.round(HYPOTENSION_RISK_THRESHOLD * 100);

  const mapPoints = state.readings.map((r) => ({ value: r.map }));

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Case Study II · Blood Pressure Monitor (Hypotension Prediction)
          </p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Mean Arterial Pressure & 5-Minute Risk Forecast
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="font-mono text-xs text-slate-600 tabular-nums">
            Session <span className="font-semibold text-slate-900">{state.patientId}</span>
            <span className="mx-2 text-slate-300">/</span>
            Min <span className="font-semibold text-slate-900">{state.minute}</span>
            <span className="ml-1 text-slate-400">(1s = 1 min)</span>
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
                <span>{state.minute === 0 ? 'Start Simulation' : 'Resume'}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset / New Patient</span>
          </button>
        </div>
      </div>

      {/* Main 2-column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: MAP Radial Gauge + SBP/DBP + Sparkline */}
        <section className="rounded-xl border border-[#DCE5EE] bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Arterial Pressure Telemetry
            </h2>
            <span className="font-mono text-xs text-slate-500">
              MAP = (SBP + 2 × DBP) ÷ 3
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            {/* MAP Gauge with Red Zone < 65 */}
            <div className="flex flex-col items-center sm:col-span-6">
              <RadialGauge
                value={state.currentMap}
                min={45}
                max={115}
                zones={MAP_ZONES}
                displayValue={state.currentMap.toFixed(1)}
                unit="mmHg"
                caption="Mean Arterial Pressure"
                subCaption={
                  state.currentMap < MAP_HYPOTENSION_FLOOR
                    ? 'Below 65 mmHg Floor'
                    : 'Red zone < 65 mmHg'
                }
                tickValues={[45, 65, 75, 95, 115]}
                highlightColor={statusMeta.colorHex}
                size={248}
              />
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#DC2626]" />
                  Hypotension &lt;65
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#D97706]" />
                  Watch 65–75
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#0D9488]" />
                  Normal &gt;75
                </span>
              </div>
            </div>

            {/* SBP / DBP Readouts */}
            <div className="space-y-5 sm:col-span-6 sm:border-l sm:border-slate-100 sm:pl-6">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  Blood Pressure (SBP / DBP)
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-semibold text-slate-900 tabular-nums tracking-tight">
                    {Math.round(state.currentSbp)}
                  </span>
                  <span className="font-mono text-2xl text-slate-400">/</span>
                  <span className="font-mono text-4xl font-semibold text-slate-700 tabular-nums tracking-tight">
                    {Math.round(state.currentDbp)}
                  </span>
                  <span className="ml-1 font-mono text-xs text-slate-500">mmHg</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Simulated trajectory is randomly assigned per session. Click{' '}
                  <span className="font-medium text-slate-700">Reset / New Patient</span> to draw a
                  fresh clinical pattern.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <div className="text-xs text-slate-500">Pulse Pressure</div>
                  <div className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {Math.round(state.currentSbp - state.currentDbp)}
                    <span className="ml-1 text-xs font-normal text-slate-400">mmHg</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Margin to 65 Floor</div>
                  <div
                    className={`mt-0.5 font-mono text-2xl font-semibold tabular-nums ${
                      state.currentMap < 65
                        ? 'text-red-600'
                        : state.currentMap < 75
                          ? 'text-amber-700'
                          : 'text-teal-700'
                    }`}
                  >
                    {state.currentMap - MAP_HYPOTENSION_FLOOR >= 0 ? '+' : ''}
                    {(state.currentMap - MAP_HYPOTENSION_FLOOR).toFixed(1)}
                    <span className="ml-1 text-xs font-normal text-slate-400">mmHg</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MAP Sparkline */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">MAP History (1-Minute Steps)</span>
              <span className="font-mono text-[11px] text-slate-500">
                Red dashed line marks 65 mmHg hypotension threshold
              </span>
            </div>
            <Sparkline
              points={mapPoints}
              min={45}
              max={115}
              strokeColor="#1D4ED8"
              fillColor="rgba(29, 78, 216, 0.08)"
              thresholdValue={MAP_HYPOTENSION_FLOOR}
              thresholdLabel="65 mmHg Floor"
              thresholdColor="#DC2626"
              height={84}
            />
          </div>
        </section>

        {/* Right: Status Chip, Risk Probability Bar, and 10-Min Features */}
        <section className="flex flex-col justify-between rounded-xl border border-[#DCE5EE] bg-white p-6 lg:col-span-5">
          <div className="space-y-6">
            {/* Status Classification Chip */}
            <div>
              <div className="text-xs font-medium text-slate-500">Edge Classification</div>
              <div className="mt-2 flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs font-semibold tracking-wide whitespace-nowrap ${statusMeta.chipClass}`}
                >
                  {state.status === 'HYPOTENSION_NOW' ? (
                    <AlertOctagon className="h-4 w-4" aria-hidden="true" />
                  ) : state.status === 'RISK_NEXT_5_MIN' ? (
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{statusMeta.label}</span>
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {statusMeta.description}
              </p>
            </div>

            {/* Risk Probability Bar */}
            <div className="border-t border-slate-100 pt-5">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Predicted Risk (Next 5 Min)
                </span>
                <span
                  className="font-mono text-2xl font-semibold tabular-nums"
                  style={{ color: statusMeta.colorHex }}
                >
                  {riskPct}%
                </span>
              </div>

              <div className="relative mt-2.5 h-3.5 w-full rounded-md bg-slate-100">
                <div
                  className={`h-full rounded-md transition-all duration-300 ${
                    state.status === 'HYPOTENSION_NOW'
                      ? 'bg-red-600'
                      : state.riskProbability >= HYPOTENSION_RISK_THRESHOLD
                        ? 'bg-amber-500'
                        : 'bg-teal-600'
                  }`}
                  style={{ width: `${Math.max(2, riskPct)}%` }}
                />
                {/* Threshold vertical marker */}
                <div
                  className="absolute -top-1 -bottom-1 w-0.5 bg-slate-900"
                  style={{ left: `${thresholdPct}%` }}
                  aria-hidden="true"
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                <span>0%</span>
                <span className="font-medium text-slate-700">
                  Alert threshold: {thresholdPct}%
                </span>
                <span>100%</span>
              </div>
            </div>

            {/* 6 Rolling Window Features */}
            <div className="border-t border-slate-100 pt-5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-slate-700">
                  Rolling {BP_ROLLING_WINDOW}-Reading Feature Vector
                </h3>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  n = {state.features.count}/{BP_ROLLING_WINDOW}
                </span>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3.5 text-sm">
                <div className="border-b border-slate-100 pb-2">
                  <dt className="text-xs text-slate-500">Latest MAP</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {state.features.latest.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-slate-400">mmHg</span>
                  </dd>
                </div>

                <div className="border-b border-slate-100 pb-2">
                  <dt className="text-xs text-slate-500">Window Mean</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {state.features.mean.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-slate-400">mmHg</span>
                  </dd>
                </div>

                <div className="border-b border-slate-100 pb-2">
                  <dt className="text-xs text-slate-500">Window Minimum</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {state.features.min.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-slate-400">mmHg</span>
                  </dd>
                </div>

                <div className="border-b border-slate-100 pb-2">
                  <dt className="text-xs text-slate-500">Spread (Max − Min)</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {state.features.spread.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-slate-400">mmHg</span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Linear Slope</dt>
                  <dd
                    className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                      state.features.slope < -0.5 ? 'text-red-600' : 'text-slate-900'
                    }`}
                  >
                    {state.features.slope > 0 ? '+' : ''}
                    {state.features.slope.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-slate-400">/min</span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Most Recent Δ</dt>
                  <dd
                    className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                      state.features.recentChange < -1.0 ? 'text-red-600' : 'text-slate-900'
                    }`}
                  >
                    {state.features.recentChange > 0 ? '+' : ''}
                    {state.features.recentChange.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-slate-400">mmHg</span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      </div>

      {/* Educational Note */}
      <section className="rounded-xl border border-sky-200/80 bg-[#F0F7FA] px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">
          What is edge computing doing here?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
          Rather than waiting until blood pressure crosses a reactive alarm threshold, the bedside
          monitor keeps a tiny sliding buffer of the last 10 MAP readings, extracts six summary
          features (latest value, mean, minimum, spread, slope, and 1-minute delta), and evaluates
          a lightweight logistic scoring equation directly on the monitor&apos;s processor. Because
          this inference requires only a handful of floating-point operations per minute, it
          delivers a 5-minute early warning of impending hypotension locally with near-zero latency
          and minimal power draw.
        </p>
      </section>
    </div>
  );
};
