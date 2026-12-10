import {
  ArdsSeverity,
  BpWindowFeatures,
  HeatRiskLabel,
  HeatRiskLevel,
  HypotensionStatus,
} from '../types/simulations';

// ── Shared numeric helpers ──────────────────────────────────────────────────

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// ── Case Study I: Pulse Oximeter (ARDS Screening) ───────────────────────────

export const POOR_SIGNAL_THRESHOLD = 0.4;
export const SF_ALERT_THRESHOLD = 315;
export const SF_ROLLING_WINDOW = 30;

/**
 * Computes the SpO2 / FiO2 oxygenation ratio (expressed as (SpO2 / 100) / FiO2 * 100 = SpO2 / FiO2).
 * Only valid clinically when SpO2 <= 97% (below the flat upper oxyhemoglobin plateau).
 */
export function computeSfRatio(spo2Pct: number, fio2Fraction: number): number | null {
  if (spo2Pct > 97 || fio2Fraction <= 0) {
    return null;
  }
  const spo2Fraction = spo2Pct / 100;
  return roundTo((spo2Fraction / fio2Fraction) * 100, 1);
}

/**
 * Computes the median of a numeric window to reject transient spikes on-device.
 */
export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return roundTo((sorted[mid - 1] + sorted[mid]) / 2, 1);
  }
  return roundTo(sorted[mid], 1);
}

/**
 * Maps smoothed S/F ratio to Berlin-adapted ARDS severity bands:
 * - Severe:   S/F <= 148
 * - Moderate: 148 < S/F <= 235
 * - Mild:     235 < S/F <= 315
 * - Normal:   S/F > 315
 */
export function classifyArdsSeverity(smoothedSf: number | null): {
  severity: ArdsSeverity;
  alertTriggered: boolean;
} {
  if (smoothedSf === null) {
    return { severity: 'AWAITING', alertTriggered: false };
  }
  if (smoothedSf <= 148) {
    return { severity: 'SEVERE', alertTriggered: true };
  }
  if (smoothedSf <= 235) {
    return { severity: 'MODERATE', alertTriggered: true };
  }
  if (smoothedSf <= 315) {
    return { severity: 'MILD', alertTriggered: true };
  }
  return { severity: 'NORMAL', alertTriggered: false };
}

// ── Case Study II: Blood Pressure Monitor (Hypotension Prediction) ──────────

export const MAP_HYPOTENSION_FLOOR = 65;
export const HYPOTENSION_RISK_THRESHOLD = 0.5;
export const BP_ROLLING_WINDOW = 10;

/**
 * Mean Arterial Pressure: MAP = (SBP + 2 * DBP) / 3
 */
export function computeMap(sbp: number, dbp: number): number {
  return roundTo((sbp + 2 * dbp) / 3, 1);
}

/**
 * Extracts rolling 10-minute summary features from recent MAP readings.
 */
export function extractBpWindowFeatures(mapHistory: number[]): BpWindowFeatures {
  const window = mapHistory.slice(-BP_ROLLING_WINDOW);
  const count = window.length;

  if (count === 0) {
    return {
      count: 0,
      latest: 0,
      mean: 0,
      min: 0,
      spread: 0,
      slope: 0,
      recentChange: 0,
    };
  }

  const latest = window[count - 1];
  const previous = count >= 2 ? window[count - 2] : latest;
  const sum = window.reduce((acc, v) => acc + v, 0);
  const mean = sum / count;
  const min = Math.min(...window);
  const max = Math.max(...window);
  const spread = max - min;
  const recentChange = latest - previous;

  // Ordinary least-squares linear slope over time index (mmHg / min)
  let slope = 0;
  if (count >= 2) {
    const xMean = (count - 1) / 2;
    let numerator = 0;
    let denominator = 0;
    for (let i = 0; i < count; i++) {
      const dx = i - xMean;
      numerator += dx * (window[i] - mean);
      denominator += dx * dx;
    }
    slope = denominator > 0 ? numerator / denominator : 0;
  }

  return {
    count,
    latest: roundTo(latest, 1),
    mean: roundTo(mean, 1),
    min: roundTo(min, 1),
    spread: roundTo(spread, 1),
    slope: roundTo(slope, 2),
    recentChange: roundTo(recentChange, 1),
  };
}

/**
 * Hand-coded edge scoring function that approximates the logistic-regression
 * hypotension prediction model from the course material, since a trained model
 * artifact isn't available in-browser.
 *
 * Uses the 6 rolling-window features (latest, mean, min, spread, slope, and
 * most recent 1-minute change) inside a sigmoid logit to estimate the
 * probability of MAP dropping below 65 mmHg within the next 5 minutes.
 */
export function predictHypotensionRisk(features: BpWindowFeatures): number {
  if (features.count === 0) return 0;

  const { latest, mean, min, spread, slope, recentChange } = features;

  const logit =
    -2.8 +
    0.16 * (78 - latest) +
    0.08 * (78 - mean) +
    0.12 * (75 - min) +
    0.06 * spread +
    -1.35 * slope +
    -0.25 * recentChange;

  const probability = 1 / (1 + Math.exp(-logit));
  return roundTo(clamp(probability, 0.001, 0.999), 3);
}

/**
 * Classifies hemodynamic state into HYPOTENSION_NOW, RISK_NEXT_5_MIN, or STABLE.
 */
export function classifyHypotensionStatus(
  currentMap: number,
  riskProbability: number
): HypotensionStatus {
  if (currentMap < MAP_HYPOTENSION_FLOOR) {
    return 'HYPOTENSION_NOW';
  }
  if (riskProbability >= HYPOTENSION_RISK_THRESHOLD) {
    return 'RISK_NEXT_5_MIN';
  }
  return 'STABLE';
}

// ── Case Study III: Body Composition Scale (Heat Index Risk) ────────────────

export const HEAT_RISK_LABELS: Record<HeatRiskLevel, HeatRiskLabel> = {
  0: 'Normal',
  1: 'Caution',
  2: 'Extreme Caution',
  3: 'Danger',
  4: 'Extreme Danger',
};

/**
 * Computes Heat Index (°F) using the National Weather Service (NWS) Rothfusz
 * regression equation with standard Steadman low-temperature fallback and
 * extreme-humidity adjustments.
 */
export function computeRothfuszHeatIndex(tempF: number, rhPct: number): number {
  const T = tempF;
  const R = clamp(rhPct, 0, 100);

  // NWS Steadman simple formula check
  const simpleHi = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + R * 0.094);
  if ((simpleHi + T) / 2 < 80) {
    return roundTo(simpleHi, 1);
  }

  // Full NWS Rothfusz multiple regression equation
  let hi =
    -42.379 +
    2.04901523 * T +
    10.14333127 * R -
    0.22475541 * T * R -
    0.00683783 * T * T -
    0.05481717 * R * R +
    0.00122874 * T * T * R +
    0.00085282 * T * R * R -
    0.00000199 * T * T * R * R;

  // Low-humidity adjustment
  if (R < 13 && T >= 80 && T <= 112) {
    hi -= ((13 - R) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
  }

  // High-humidity adjustment
  if (R > 85 && T >= 80 && T <= 87) {
    hi += ((R - 85) / 10) * ((87 - T) / 5);
  }

  return roundTo(hi, 1);
}

/**
 * Buckets NWS Heat Index (°F):
 * - Normal:          < 80°F   (0)
 * - Caution:         >= 80°F  (1)
 * - Extreme Caution: >= 90°F  (2)
 * - Danger:          >= 103°F (3)
 * - Extreme Danger:  >= 125°F (4)
 */
export function getBaseHeatRiskLevel(heatIndexF: number): HeatRiskLevel {
  if (heatIndexF >= 125) return 4;
  if (heatIndexF >= 103) return 3;
  if (heatIndexF >= 90) return 2;
  if (heatIndexF >= 80) return 1;
  return 0;
}

/**
 * Evaluates personal vulnerability factors on the smart scale and escalates
 * the heat risk tier by +1 level (capped at Extreme Danger) if any trigger holds:
 * - Weight loss >= 2% of baseline
 * - Body water < 50%
 * - BMI >= 30
 */
export function evaluatePersonalHeatRisk(
  heatIndexF: number,
  weightLossPct: number,
  bodyWaterPct: number,
  bmi: number
): {
  baseRiskLevel: HeatRiskLevel;
  effectiveRiskLevel: HeatRiskLevel;
  escalated: boolean;
  escalationReasons: string[];
} {
  const baseRiskLevel = getBaseHeatRiskLevel(heatIndexF);
  const reasons: string[] = [];

  if (weightLossPct >= 2.0) {
    reasons.push('Weight loss ≥ 2%');
  }
  if (bodyWaterPct < 50.0) {
    reasons.push('Body water < 50%');
  }
  if (bmi >= 30.0) {
    reasons.push('BMI ≥ 30');
  }

  const shouldBump = reasons.length > 0 && baseRiskLevel < 4;
  const effectiveRiskLevel = (shouldBump ? baseRiskLevel + 1 : baseRiskLevel) as HeatRiskLevel;

  return {
    baseRiskLevel,
    effectiveRiskLevel,
    escalated: shouldBump,
    escalationReasons: reasons,
  };
}
