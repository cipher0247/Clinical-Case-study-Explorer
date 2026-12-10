export type TabId = 'overview' | 'case1' | 'case2' | 'case3';

// ── Case Study I: Pulse Oximeter (ARDS Screening) ──────────────────────────

export type ArdsSeverity = 'AWAITING' | 'NORMAL' | 'MILD' | 'MODERATE' | 'SEVERE';

export interface OximeterReading {
  id: number;
  tick: number; // seconds elapsed
  spo2: number; // %
  fio2: number; // fixed 0.40
  signalStrength: number; // 0.00 - 1.00
  isPoorSignal: boolean;
  instantSf: number | null; // computed only when valid signal & SpO2 <= 97
  rollingMedianSf: number | null;
}

export interface Case1State {
  running: boolean;
  tick: number;
  sessionSeed: number;
  baseSpo2: number;
  driftRate: number;
  poorSignalStreak: number;
  fio2: number;
  currentSpo2: number;
  currentSignal: number;
  currentPoorSignal: boolean;
  validSfBuffer: number[]; // last 30 valid S/F values
  rollingMedianSf: number | null;
  severity: ArdsSeverity;
  alertTriggered: boolean;
  readings: OximeterReading[];
}

// ── Case Study II: Blood Pressure Monitor (Hypotension Prediction) ─────────

export type BpTrendPattern = 'DOWNWARD' | 'STABLE';
export type HypotensionStatus = 'STABLE' | 'RISK_NEXT_5_MIN' | 'HYPOTENSION_NOW';

export interface BpReading {
  id: number;
  minute: number;
  sbp: number;
  dbp: number;
  map: number;
  riskProbability: number;
  status: HypotensionStatus;
}

export interface BpWindowFeatures {
  count: number;
  latest: number;
  mean: number;
  min: number;
  spread: number;
  slope: number; // mmHg per minute
  recentChange: number; // latest - previous
}

export interface Case2State {
  running: boolean;
  minute: number;
  patientId: string;
  pattern: BpTrendPattern;
  sbpDrift: number;
  dbpDrift: number;
  baseSbp: number;
  baseDbp: number;
  currentSbp: number;
  currentDbp: number;
  currentMap: number;
  features: BpWindowFeatures;
  riskProbability: number;
  status: HypotensionStatus;
  readings: BpReading[];
}

// ── Case Study III: Body Composition Scale (Heat Index Risk) ───────────────

export type HeatRiskLevel = 0 | 1 | 2 | 3 | 4;
export type HeatRiskLabel =
  | 'Normal'
  | 'Caution'
  | 'Extreme Caution'
  | 'Danger'
  | 'Extreme Danger';

export type PatientViewMode = 'both' | 'P001' | 'P002';

export interface PatientHeatSnapshot {
  id: 'P001' | 'P002';
  name: string;
  profileSummary: string;
  heightMeters: number;
  baselineWeightKg: number;
  currentWeightKg: number;
  weightLossPct: number;
  baselineBodyWaterPct: number;
  currentBodyWaterPct: number;
  bmi: number;
  baseRiskLevel: HeatRiskLevel;
  effectiveRiskLevel: HeatRiskLevel;
  escalated: boolean;
  escalationReasons: string[];
  weightLossRatePerTick: number;
  waterLossRatePerTick: number;
  weightLossHistory: number[];
  heatIndexHistory: number[];
}

export interface Case3State {
  running: boolean;
  tick: number; // each tick = 15 simulated minutes
  viewMode: PatientViewMode;
  temperatureF: number;
  humidityPct: number;
  heatIndexF: number;
  tempWarmRate: number;
  humidityPhase: number;
  patients: {
    P001: PatientHeatSnapshot;
    P002: PatientHeatSnapshot;
  };
}
