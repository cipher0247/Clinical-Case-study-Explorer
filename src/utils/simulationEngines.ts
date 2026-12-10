import {
  BpReading,
  Case1State,
  Case2State,
  Case3State,
  PatientHeatSnapshot,
  PatientViewMode,
} from '../types/simulations';
import {
  POOR_SIGNAL_THRESHOLD,
  SF_ROLLING_WINDOW,
  clamp,
  classifyArdsSeverity,
  classifyHypotensionStatus,
  computeMap,
  computeMedian,
  computeRothfuszHeatIndex,
  computeSfRatio,
  evaluatePersonalHeatRisk,
  extractBpWindowFeatures,
  predictHypotensionRisk,
  randomRange,
  roundTo,
} from './clinicalMath';

// ── Case Study I Engine: Pulse Oximeter (ARDS Screening) ────────────────────

export function createInitialCase1State(): Case1State {
  const startSpo2 = roundTo(randomRange(97.9, 98.9), 1);
  return {
    running: false,
    tick: 0,
    sessionSeed: Math.floor(Math.random() * 10000),
    baseSpo2: startSpo2,
    driftRate: randomRange(0.48, 0.68),
    poorSignalStreak: 0,
    fio2: 0.4,
    currentSpo2: startSpo2,
    currentSignal: roundTo(randomRange(0.82, 0.94), 2),
    currentPoorSignal: false,
    validSfBuffer: [],
    rollingMedianSf: null,
    severity: 'AWAITING',
    alertTriggered: false,
    readings: [],
  };
}

export function stepCase1State(prev: Case1State): Case1State {
  const nextTick = prev.tick + 1;

  // Determine perfusion / signal strength with occasional motion-artifact dips
  let nextPoorStreak = prev.poorSignalStreak;
  let signalStrength: number;

  if (nextPoorStreak > 0) {
    nextPoorStreak -= 1;
    signalStrength = roundTo(randomRange(0.14, 0.36), 2);
  } else if (nextTick > 2 && Math.random() < 0.16) {
    // Occasional 1-2 second weak perfusion dip
    nextPoorStreak = Math.random() < 0.4 ? 1 : 0;
    signalStrength = roundTo(randomRange(0.15, 0.37), 2);
  } else {
    signalStrength = roundTo(randomRange(0.68, 0.97), 2);
  }

  const isPoorSignal = signalStrength < POOR_SIGNAL_THRESHOLD;

  // Underlying physiological SpO2 gradually declines with realistic small random noise
  // Slows gently at severe levels so it stays in a plausible 52% - 99.5% range
  const progressiveFactor = nextTick < 55 ? 1.0 : 0.35;
  const nextBaseSpo2 = clamp(
    prev.baseSpo2 - prev.driftRate * progressiveFactor + randomRange(-0.18, 0.16),
    53.5,
    99.2
  );

  // Motion artifact readings introduce extra optical noise
  const measurementNoise = isPoorSignal
    ? randomRange(-5.5, 4.5)
    : randomRange(-0.45, 0.45);
  const measuredSpo2 = roundTo(clamp(nextBaseSpo2 + measurementNoise, 50, 100), 1);

  let instantSf: number | null = null;
  let nextValidBuffer = prev.validSfBuffer;

  if (!isPoorSignal) {
    instantSf = computeSfRatio(measuredSpo2, prev.fio2);
    if (instantSf !== null) {
      nextValidBuffer = [...prev.validSfBuffer, instantSf].slice(-SF_ROLLING_WINDOW);
    }
  }

  const rollingMedianSf = computeMedian(nextValidBuffer);
  const { severity, alertTriggered } = classifyArdsSeverity(rollingMedianSf);

  const newReading = {
    id: nextTick,
    tick: nextTick,
    spo2: measuredSpo2,
    fio2: prev.fio2,
    signalStrength,
    isPoorSignal,
    instantSf,
    rollingMedianSf,
  };

  return {
    ...prev,
    tick: nextTick,
    baseSpo2: nextBaseSpo2,
    poorSignalStreak: nextPoorStreak,
    currentSpo2: measuredSpo2,
    currentSignal: signalStrength,
    currentPoorSignal: isPoorSignal,
    validSfBuffer: nextValidBuffer,
    rollingMedianSf,
    severity,
    alertTriggered,
    readings: [...prev.readings, newReading].slice(-120),
  };
}

// ── Case Study II Engine: Blood Pressure Monitor (Hypotension Prediction) ───

let bpSessionCounter = 101;

export function createInitialCase2State(): Case2State {
  // Randomly choose downward-trending (~65%) vs stable (~35%) trajectory per session
  const pattern = Math.random() < 0.65 ? 'DOWNWARD' : 'STABLE';
  const startSbp = roundTo(randomRange(114, 125), 1);
  const startDbp = roundTo(randomRange(70, 78), 1);
  const startMap = computeMap(startSbp, startDbp);

  const features = extractBpWindowFeatures([startMap]);
  const riskProbability = predictHypotensionRisk(features);
  const status = classifyHypotensionStatus(startMap, riskProbability);

  const initialReading: BpReading = {
    id: 0,
    minute: 0,
    sbp: startSbp,
    dbp: startDbp,
    map: startMap,
    riskProbability,
    status,
  };

  const patientId = `ICU-${bpSessionCounter++}`;

  return {
    running: false,
    minute: 0,
    patientId,
    pattern,
    sbpDrift: pattern === 'DOWNWARD' ? randomRange(1.35, 2.05) : 0,
    dbpDrift: pattern === 'DOWNWARD' ? randomRange(0.75, 1.2) : 0,
    baseSbp: startSbp,
    baseDbp: startDbp,
    currentSbp: startSbp,
    currentDbp: startDbp,
    currentMap: startMap,
    features,
    riskProbability,
    status,
    readings: [initialReading],
  };
}

export function stepCase2State(prev: Case2State): Case2State {
  const nextMinute = prev.minute + 1;

  let nextBaseSbp = prev.baseSbp;
  let nextBaseDbp = prev.baseDbp;

  if (prev.pattern === 'DOWNWARD') {
    // Hold steady briefly for the first 2-3 minutes, then progressively trend downward
    const activeFactor = nextMinute <= 2 ? 0.25 : nextBaseSbp > 84 ? 1.0 : 0.35;
    nextBaseSbp = clamp(
      prev.baseSbp - prev.sbpDrift * activeFactor + randomRange(-0.6, 0.5),
      74,
      138
    );
    nextBaseDbp = clamp(
      prev.baseDbp - prev.dbpDrift * activeFactor + randomRange(-0.4, 0.35),
      44,
      88
    );
  } else {
    // Stable patient oscillates gently around baseline
    const wave = Math.sin(nextMinute * 0.4) * 0.5;
    nextBaseSbp = clamp(prev.baseSbp + wave + randomRange(-0.9, 0.9), 108, 128);
    nextBaseDbp = clamp(prev.baseDbp + wave * 0.6 + randomRange(-0.6, 0.6), 67, 81);
  }

  const sbp = roundTo(clamp(nextBaseSbp + randomRange(-2.2, 2.2), 70, 145), 1);
  const dbp = roundTo(clamp(nextBaseDbp + randomRange(-1.5, 1.5), 40, Math.min(92, sbp - 20)), 1);
  const map = computeMap(sbp, dbp);

  const mapHistory = [...prev.readings.map((r) => r.map), map];
  const features = extractBpWindowFeatures(mapHistory);
  const riskProbability = predictHypotensionRisk(features);
  const status = classifyHypotensionStatus(map, riskProbability);

  const newReading: BpReading = {
    id: nextMinute,
    minute: nextMinute,
    sbp,
    dbp,
    map,
    riskProbability,
    status,
  };

  return {
    ...prev,
    minute: nextMinute,
    baseSbp: nextBaseSbp,
    baseDbp: nextBaseDbp,
    currentSbp: sbp,
    currentDbp: dbp,
    currentMap: map,
    features,
    riskProbability,
    status,
    readings: [...prev.readings, newReading].slice(-90),
  };
}

// ── Case Study III Engine: Body Composition Scale (Heat Index Risk) ─────────

function buildPatientSnapshot(
  id: 'P001' | 'P002',
  heatIndexF: number
): PatientHeatSnapshot {
  if (id === 'P001') {
    const heightMeters = 1.75;
    const baselineWeightKg = roundTo(randomRange(70.5, 73.5), 1);
    const baselineBodyWaterPct = roundTo(randomRange(56.8, 58.6), 1);
    const bmi = roundTo(baselineWeightKg / (heightMeters * heightMeters), 1);
    const evalRes = evaluatePersonalHeatRisk(heatIndexF, 0, baselineBodyWaterPct, bmi);

    return {
      id: 'P001',
      name: 'Healthy Baseline Profile',
      profileSummary: 'Normal BMI · Well Hydrated',
      heightMeters,
      baselineWeightKg,
      currentWeightKg: baselineWeightKg,
      weightLossPct: 0,
      baselineBodyWaterPct,
      currentBodyWaterPct: baselineBodyWaterPct,
      bmi,
      ...evalRes,
      weightLossRatePerTick: randomRange(0.11, 0.15),
      waterLossRatePerTick: randomRange(0.13, 0.19),
      weightLossHistory: [0],
      heatIndexHistory: [heatIndexF],
    };
  }

  const heightMeters = 1.73;
  const baselineWeightKg = roundTo(randomRange(95.0, 98.5), 1);
  const baselineBodyWaterPct = roundTo(randomRange(47.6, 49.1), 1);
  const bmi = roundTo(baselineWeightKg / (heightMeters * heightMeters), 1);
  const evalRes = evaluatePersonalHeatRisk(heatIndexF, 0, baselineBodyWaterPct, bmi);

  return {
    id: 'P002',
    name: 'Elevated Vulnerability Profile',
    profileSummary: 'High BMI · Lower Body Water',
    heightMeters,
    baselineWeightKg,
    currentWeightKg: baselineWeightKg,
    weightLossPct: 0,
    baselineBodyWaterPct,
    currentBodyWaterPct: baselineBodyWaterPct,
    bmi,
    ...evalRes,
    weightLossRatePerTick: randomRange(0.12, 0.17),
    waterLossRatePerTick: randomRange(0.14, 0.2),
    weightLossHistory: [0],
    heatIndexHistory: [heatIndexF],
  };
}

export function createInitialCase3State(viewMode: PatientViewMode = 'both'): Case3State {
  const temperatureF = roundTo(randomRange(78.8, 81.2), 1);
  const humidityPct = roundTo(randomRange(52, 62), 0);
  const heatIndexF = computeRothfuszHeatIndex(temperatureF, humidityPct);

  return {
    running: false,
    tick: 0,
    viewMode,
    temperatureF,
    humidityPct,
    heatIndexF,
    tempWarmRate: randomRange(0.65, 0.92),
    humidityPhase: randomRange(0, Math.PI * 2),
    patients: {
      P001: buildPatientSnapshot('P001', heatIndexF),
      P002: buildPatientSnapshot('P002', heatIndexF),
    },
  };
}

function stepPatientHeat(
  patient: PatientHeatSnapshot,
  heatIndexF: number
): PatientHeatSnapshot {
  const heatFactor = heatIndexF >= 95 ? 1.25 : 1.0;
  const nextWeightLossPct = roundTo(
    clamp(
      patient.weightLossPct +
        patient.weightLossRatePerTick * heatFactor +
        randomRange(-0.02, 0.04),
      0,
      4.5
    ),
    2
  );

  const currentWeightKg = roundTo(
    patient.baselineWeightKg * (1 - nextWeightLossPct / 100),
    2
  );

  const currentBodyWaterPct = roundTo(
    clamp(
      patient.currentBodyWaterPct -
        patient.waterLossRatePerTick * heatFactor +
        randomRange(-0.04, 0.03),
      41.0,
      65.0
    ),
    1
  );

  const evalRes = evaluatePersonalHeatRisk(
    heatIndexF,
    nextWeightLossPct,
    currentBodyWaterPct,
    patient.bmi
  );

  return {
    ...patient,
    currentWeightKg,
    weightLossPct: nextWeightLossPct,
    currentBodyWaterPct,
    ...evalRes,
    weightLossHistory: [...patient.weightLossHistory, nextWeightLossPct].slice(-60),
    heatIndexHistory: [...patient.heatIndexHistory, heatIndexF].slice(-60),
  };
}

export function stepCase3State(prev: Case3State): Case3State {
  const nextTick = prev.tick + 1;

  // Slowly warming room + fluctuating humidity
  const nextTemp = roundTo(
    clamp(prev.temperatureF + prev.tempWarmRate + randomRange(-0.2, 0.25), 76, 108),
    1
  );
  const humidityWave = Math.sin(prev.humidityPhase + nextTick * 0.35) * 3.2;
  const nextHumidity = roundTo(
    clamp(prev.humidityPct + humidityWave * 0.35 + randomRange(-2.0, 2.6), 42, 78),
    0
  );
  const nextHeatIndex = computeRothfuszHeatIndex(nextTemp, nextHumidity);

  return {
    ...prev,
    tick: nextTick,
    temperatureF: nextTemp,
    humidityPct: nextHumidity,
    heatIndexF: nextHeatIndex,
    patients: {
      P001: stepPatientHeat(prev.patients.P001, nextHeatIndex),
      P002: stepPatientHeat(prev.patients.P002, nextHeatIndex),
    },
  };
}
