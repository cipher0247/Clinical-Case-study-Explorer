import React from 'react';
import { AlertTriangle, CheckCircle2, Pause, Play, RotateCcw, ShieldAlert } from 'lucide-react';
import { ArdsSeverity, Case1State } from '../types/simulations';
import { POOR_SIGNAL_THRESHOLD, SF_ROLLING_WINDOW } from '../utils/clinicalMath';
import { GaugeZone, RadialGauge } from './RadialGauge';
import { Sparkline } from './Sparkline';

interface CaseStudy1TabProps {
  state: Case1State;
  onToggleRun: () => void;
  onReset: () => void;
}

const SF_ZONES: GaugeZone[] = [
  { from: 100, to: 148, color: '#DC2626', label: 'Severe' },
  { from: 148, to: 235, color: '#EA580C', label: 'Moderate' },
  { from: 235, to: 315, color: '#D97706', label: 'Mild' },
  { from: 315, to: 360, color: '#0D9488', label: 'Normal' },
];

function getSeverityDisplay(severity: ArdsSeverity): {
  label: string;
  colorHex: string;
  chipClass: string;
  description: string;
} {
  switch (severity) {
    case 'SEVERE':
      return {
        label: 'Severe ARDS Risk',
        colorHex: '#DC2626',
        chipClass: 'bg-red-50 text-red-800 border-red-200',
        description: 'Smoothed S/F ≤ 148 — urgent respiratory intervention threshold crossed.',
      };
    case 'MODERATE':
      return {
        label: 'Moderate ARDS Risk',
        colorHex: '#EA580C',
        chipClass: 'bg-orange-50 text-orange-800 border-orange-200',
        description: 'Smoothed S/F between 149 and 235 — progressive oxygenation impairment.',
      };
    case 'MILD':
      return {
        label: 'Mild ARDS Risk',
        colorHex: '#B45309',
        chipClass: 'bg-amber-50 text-amber-900 border-amber-200',
        description: 'Smoothed S/F between 236 and 315 — ARDS screening alert triggered.',
      };
    case 'NORMAL':
      return {
        label: 'Normal Oxygenation',
        colorHex: '#0F766E',
        chipClass: 'bg-teal-50 text-teal-800 border-teal-200',
        description: 'Smoothed S/F above 315 — no ARDS alert triggered.',
      };
    default:
      return {
        label: 'Awaiting SpO2 ≤ 97%',
        colorHex: '#334155',
        chipClass: 'bg-slate-100 text-slate-700 border-slate-200',
        description: 'S/F calculation begins once valid SpO2 falls to 97% or below.',
      };
  }
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CaseStudy1Tab: React.FC<CaseStudy1TabProps> = ({
  state,
  onToggleRun,
  onReset,
}) => {
  const sev = getSeverityDisplay(state.severity);
  const poorCount = state.readings.filter((r) => r.isPoorSignal).length;

  const spo2SparkPoints = state.readings.map((r) => ({
    value: r.spo2,
    flagged: r.isPoorSignal,
  }));

  return (
    <div className="space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-700">
            Case Study I · Pulse Oximeter (ARDS Screening)
          </p>
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            SpO2 / FiO2 Ratio & Signal-Quality Edge Filter
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="font-mono text-xs text-slate-600 tabular-nums">
            Elapsed <span className="font-semibold text-slate-900">{formatSeconds(state.tick)}</span>
            <span className="mx-2 text-slate-300">/</span>
            1 Hz stream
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

      {/* Main 2-column Instrument Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Primary Gauge, Numeric Readouts, Sparkline */}
        <section className="rounded-xl border border-[#DCE5EE] bg-white p-6 lg:col-span-7">
          {/* Alert / Status Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${sev.chipClass}`}
              >
                {state.alertTriggered ? (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{sev.label}</span>
              </span>
              {state.alertTriggered && (
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-red-700">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  ALERT: S/F ≤ 315
                </span>
              )}
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Median Window: {state.validSfBuffer.length} / {SF_ROLLING_WINDOW} valid
            </span>
          </div>

          {/* Center Gauge + Key Biometrics */}
          <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            <div className="flex flex-col items-center sm:col-span-6">
              <RadialGauge
                value={state.rollingMedianSf}
                min={100}
                max={360}
                zones={SF_ZONES}
                displayValue={
                  state.rollingMedianSf !== null ? state.rollingMedianSf.toFixed(1) : '--'
                }
                unit="S/F Ratio"
                caption="30-Sample Median"
                subCaption={
                  state.rollingMedianSf !== null
                    ? sev.label
                    : 'Waiting for SpO2 ≤ 97%'
                }
                tickValues={[100, 148, 235, 315, 360]}
                highlightColor={sev.colorHex}
                size={248}
              />

              {/* Compact zone legend */}
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#DC2626]" />
                  Severe ≤148
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#EA580C]" />
                  Mod 149–235
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-xs bg-[#D97706]" />
                  Mild 236–315
                </span>
              </div>
            </div>

            {/* Big Numeric Readouts */}
            <div className="space-y-5 sm:col-span-6 sm:border-l sm:border-slate-100 sm:pl-6">
              <div>
                <div className="text-xs font-medium text-slate-500">Current SpO2</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span
                    className={`font-mono text-4xl font-semibold tabular-nums tracking-tight ${
                      state.currentPoorSignal ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {state.currentSpo2.toFixed(1)}
                  </span>
                  <span className="font-mono text-sm text-slate-500">%</span>
                  {state.currentPoorSignal && (
                    <span className="font-mono text-xs font-semibold text-red-600">
                      POOR_SIGNAL
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">{sev.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <div className="text-xs text-slate-500">Fixed FiO2</div>
                  <div className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {state.fio2.toFixed(2)}
                  </div>
                  <div className="font-mono text-[11px] text-slate-400">40% O2 mask</div>
                </div>

                <div>
                  <div className="text-xs text-slate-500">Signal Perfusion</div>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span
                      className={`font-mono text-2xl font-semibold tabular-nums ${
                        state.currentPoorSignal ? 'text-red-600' : 'text-teal-700'
                      }`}
                    >
                      {state.currentSignal.toFixed(2)}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">/ 1.00</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full transition-all duration-200 ${
                        state.currentPoorSignal ? 'bg-red-500' : 'bg-teal-600'
                      }`}
                      style={{ width: `${Math.round(state.currentSignal * 100)}%` }}
                    />
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    Valid ≥ {POOR_SIGNAL_THRESHOLD.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SpO2 Sparkline */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">SpO2 Trend History</span>
              <span className="font-mono text-[11px] text-slate-500">
                Blue line: valid samples · Red ×: dropped POOR_SIGNAL
              </span>
            </div>
            <Sparkline
              points={spo2SparkPoints}
              min={50}
              max={100}
              strokeColor="#0E7490"
              fillColor="rgba(14, 116, 144, 0.08)"
              thresholdValue={97}
              thresholdLabel="S/F active ≤ 97%"
              thresholdColor="#D97706"
              height={84}
              unit="%"
            />
          </div>
        </section>

        {/* Right: Live Readings Feed with Struck-Through POOR_SIGNAL */}
        <section className="flex flex-col rounded-xl border border-[#DCE5EE] bg-white p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">On-Device Readings Feed</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Weak perfusion samples are struck through and dropped from S/F calculations.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
              {state.readings.length} total · {poorCount} dropped
            </span>
          </div>

          <div className="mt-3 flex-1 overflow-hidden">
            <div className="grid grid-cols-12 border-b border-slate-100 pb-2 font-mono text-[11px] font-medium text-slate-500">
              <span className="col-span-2">Time</span>
              <span className="col-span-2 text-right">SpO2</span>
              <span className="col-span-2 text-right">Sig</span>
              <span className="col-span-3 text-right">Inst S/F</span>
              <span className="col-span-3 text-right">Tag</span>
            </div>

            {state.readings.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-xs text-slate-400">
                Press Start Simulation to stream optical pulse readings.
              </div>
            ) : (
              <div className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto pr-1">
                {[...state.readings]
                  .reverse()
                  .slice(0, 45)
                  .map((r) => (
                    <div
                      key={r.id}
                      className={`grid grid-cols-12 items-center py-2 font-mono text-xs tabular-nums ${
                        r.isPoorSignal ? 'bg-red-50/40 text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      <span className="col-span-2 text-slate-500">{r.tick}s</span>
                      <span
                        className={`col-span-2 text-right ${
                          r.isPoorSignal ? 'line-through decoration-red-400' : 'font-medium'
                        }`}
                      >
                        {r.spo2.toFixed(1)}%
                      </span>
                      <span
                        className={`col-span-2 text-right ${
                          r.isPoorSignal
                            ? 'font-medium text-red-600 line-through decoration-red-400'
                            : 'text-slate-600'
                        }`}
                      >
                        {r.signalStrength.toFixed(2)}
                      </span>
                      <span
                        className={`col-span-3 text-right ${
                          r.isPoorSignal ? 'line-through decoration-red-400' : ''
                        }`}
                      >
                        {r.isPoorSignal
                          ? 'dropped'
                          : r.instantSf !== null
                            ? r.instantSf.toFixed(1)
                            : '>97%'}
                      </span>
                      <span className="col-span-3 text-right text-[11px]">
                        {r.isPoorSignal ? (
                          <span className="font-semibold text-red-600">POOR_SIGNAL</span>
                        ) : r.instantSf !== null ? (
                          <span className="text-teal-700">VALID</span>
                        ) : (
                          <span className="text-slate-400">HIGH_O2</span>
                        )}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Educational Note */}
      <section className="rounded-xl border border-sky-200/80 bg-[#F0F7FA] px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-900">
          What is edge computing doing here?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
          Instead of streaming raw optical pulse readings to a remote hospital server every second,
          the pulse oximeter runs a two-stage edge pipeline right on the sensor microcontroller.
          First, it checks perfusion quality on every reading and discards{' '}
          <span className="font-mono text-xs font-medium text-slate-900">POOR_SIGNAL</span> motion
          artifacts before they can trigger false alarms. Second, once SpO2 enters the clinically
          informative range (≤ 97%), it computes the S/F ratio locally and smooths it with a
          30-sample rolling median so clinicians receive a stable, noise-resistant ARDS severity
          alert immediately—even if Wi-Fi drops.
        </p>
      </section>
    </div>
  );
};
