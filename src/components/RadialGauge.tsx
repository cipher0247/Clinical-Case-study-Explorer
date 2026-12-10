import React from 'react';
import { clamp } from '../utils/clinicalMath';

export interface GaugeZone {
  from: number;
  to: number;
  color: string;
  label?: string;
}

interface RadialGaugeProps {
  value: number | null;
  min: number;
  max: number;
  zones: GaugeZone[];
  displayValue: string;
  unit?: string;
  caption: string;
  subCaption?: string;
  tickValues?: number[];
  highlightColor?: string;
  size?: number;
}

const START_DEG = -130;
const END_DEG = 130;
const TOTAL_DEG = END_DEG - START_DEG;

function polarToCartesian(cx: number, cy: number, radius: number, gaugeDeg: number) {
  const rad = ((gaugeDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number
): string {
  const start = polarToCartesian(cx, cy, radius, startDeg);
  const end = polarToCartesian(cx, cy, radius, endDeg);
  const largeArcFlag = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  value,
  min,
  max,
  zones,
  displayValue,
  unit,
  caption,
  subCaption,
  tickValues,
  highlightColor = '#0F172A',
  size = 248,
}) => {
  const viewBoxSize = 260;
  const cx = 130;
  const cy = 134;
  const radius = 94;
  const strokeWidth = 16;

  const valueToDeg = (v: number) => {
    const frac = clamp((v - min) / (max - min), 0, 1);
    return START_DEG + frac * TOTAL_DEG;
  };

  const pointerDeg = value !== null ? valueToDeg(value) : null;
  const pointerOnArc = pointerDeg !== null ? polarToCartesian(cx, cy, radius, pointerDeg) : null;
  const pointerInner =
    pointerDeg !== null ? polarToCartesian(cx, cy, radius - 18, pointerDeg) : null;
  const pointerOuter =
    pointerDeg !== null ? polarToCartesian(cx, cy, radius + 11, pointerDeg) : null;

  const ticks = tickValues ?? [min, Math.round((min + max) / 2), max];

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <svg
        width={size}
        height={Math.round(size * 0.86)}
        viewBox={`0 0 ${viewBoxSize} ${Math.round(viewBoxSize * 0.86)}`}
        className="overflow-visible"
        role="img"
        aria-label={`${caption}: ${displayValue}${unit ? ` ${unit}` : ''}`}
      >
        {/* Subtle outer calibration ring */}
        <path
          d={describeArc(cx, cy, radius + 12, START_DEG, END_DEG)}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="1"
          strokeDasharray="2 4"
        />

        {/* Base track */}
        <path
          d={describeArc(cx, cy, radius, START_DEG, END_DEG)}
          fill="none"
          stroke="#E8EEF4"
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
        />

        {/* Colored clinical severity zones */}
        {zones.map((zone, idx) => {
          const zStart = valueToDeg(Math.max(min, zone.from));
          const zEnd = valueToDeg(Math.min(max, zone.to));
          if (zEnd <= zStart) return null;
          return (
            <path
              key={`${zone.from}-${zone.to}-${idx}`}
              d={describeArc(cx, cy, radius, zStart, zEnd)}
              fill="none"
              stroke={zone.color}
              strokeWidth={strokeWidth}
              strokeLinecap="butt"
              opacity={0.9}
            />
          );
        })}

        {/* Zone separator hairlines and numeric calibration ticks */}
        {ticks.map((tick) => {
          const deg = valueToDeg(tick);
          const innerPt = polarToCartesian(cx, cy, radius - strokeWidth / 2 - 2, deg);
          const outerPt = polarToCartesian(cx, cy, radius + strokeWidth / 2 + 2, deg);
          const labelPt = polarToCartesian(cx, cy, radius + strokeWidth / 2 + 16, deg);
          return (
            <g key={tick}>
              <line
                x1={innerPt.x}
                y1={innerPt.y}
                x2={outerPt.x}
                y2={outerPt.y}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-500 font-mono text-[10px] tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Calibrated rim pointer (never overlaps central numeric readout) */}
        {pointerOnArc && pointerInner && pointerOuter && (
          <g className="transition-all duration-300 ease-out">
            <line
              x1={pointerInner.x}
              y1={pointerInner.y}
              x2={pointerOuter.x}
              y2={pointerOuter.y}
              stroke="#0F172A"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle
              cx={pointerOnArc.x}
              cy={pointerOnArc.y}
              r="6"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="3"
            />
          </g>
        )}

        {/* Center crisp tabular numeric readout */}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          className="fill-slate-500 text-[11px] font-medium tracking-wide"
        >
          {caption}
        </text>
        <text
          x={cx}
          y={cy + 16}
          textAnchor="middle"
          fill={highlightColor}
          className="font-mono text-[34px] font-semibold tabular-nums tracking-tight"
        >
          {displayValue}
        </text>
        {unit && (
          <text
            x={cx}
            y={cy + 36}
            textAnchor="middle"
            className="fill-slate-500 font-mono text-[12px] font-medium"
          >
            {unit}
          </text>
        )}
        {subCaption && (
          <text
            x={cx}
            y={cy + 56}
            textAnchor="middle"
            className="fill-slate-500 text-[11px]"
          >
            {subCaption}
          </text>
        )}
      </svg>
    </div>
  );
};
