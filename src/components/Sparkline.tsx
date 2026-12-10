import React from 'react';

export interface SparklinePoint {
  value: number;
  flagged?: boolean; // e.g., POOR_SIGNAL reading
}

interface SparklineProps {
  points: SparklinePoint[];
  min: number;
  max: number;
  strokeColor?: string;
  fillColor?: string;
  thresholdValue?: number;
  thresholdLabel?: string;
  thresholdColor?: string;
  height?: number;
  unit?: string;
  emptyLabel?: string;
}

export const Sparkline: React.FC<SparklineProps> = ({
  points,
  min,
  max,
  strokeColor = '#0E7490',
  fillColor = 'rgba(14, 116, 144, 0.10)',
  thresholdValue,
  thresholdLabel,
  thresholdColor = '#DC2626',
  height = 76,
  unit = '',
  emptyLabel = 'Start simulation to stream sensor history',
}) => {
  const width = 420;
  const padLeft = 36;
  const padRight = 10;
  const padTop = 10;
  const padBottom = 14;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const safeSpan = Math.max(1, max - min);
  const toY = (val: number) => {
    const clamped = Math.min(max, Math.max(min, val));
    return padTop + plotH - ((clamped - min) / safeSpan) * plotH;
  };

  if (points.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-xs text-slate-400"
      >
        {emptyLabel}
      </div>
    );
  }

  const maxVisible = 60;
  const visible = points.slice(-maxVisible);
  const denom = Math.max(1, visible.length - 1);

  const coords = visible.map((pt, idx) => ({
    x: padLeft + (visible.length === 1 ? plotW / 2 : (idx / denom) * plotW),
    y: toY(pt.value),
    flagged: pt.flagged,
    value: pt.value,
  }));

  // Connect valid points in sequence for the main curve
  const validCoords = coords.filter((c) => !c.flagged);
  const linePath =
    validCoords.length > 0
      ? validCoords
          .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
          .join(' ')
      : '';

  const areaPath =
    validCoords.length > 1
      ? `${linePath} L ${validCoords[validCoords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${validCoords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const thresholdY = thresholdValue !== undefined ? toY(thresholdValue) : null;
  const lastValid = validCoords[validCoords.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      preserveAspectRatio="none"
      role="img"
      aria-label="Sensor trend sparkline"
    >
      {/* Subtle horizontal gridlines */}
      <line
        x1={padLeft}
        y1={padTop}
        x2={width - padRight}
        y2={padTop}
        stroke="#E2E8F0"
        strokeWidth="1"
      />
      <line
        x1={padLeft}
        y1={padTop + plotH}
        x2={width - padRight}
        y2={padTop + plotH}
        stroke="#E2E8F0"
        strokeWidth="1"
      />

      {/* Y-axis bounds */}
      <text
        x={padLeft - 6}
        y={padTop + 4}
        textAnchor="end"
        className="fill-slate-400 font-mono text-[9px] tabular-nums"
      >
        {max}
        {unit}
      </text>
      <text
        x={padLeft - 6}
        y={padTop + plotH}
        textAnchor="end"
        className="fill-slate-400 font-mono text-[9px] tabular-nums"
      >
        {min}
        {unit}
      </text>

      {/* Optional clinical threshold line */}
      {thresholdY !== null && (
        <g>
          <line
            x1={padLeft}
            y1={thresholdY}
            x2={width - padRight}
            y2={thresholdY}
            stroke={thresholdColor}
            strokeWidth="1.25"
            strokeDasharray="4 3"
            opacity="0.8"
          />
          {thresholdLabel && (
            <text
              x={width - padRight}
              y={Math.max(padTop + 9, thresholdY - 3)}
              textAnchor="end"
              fill={thresholdColor}
              className="font-mono text-[9px] font-medium"
            >
              {thresholdLabel}
            </text>
          )}
        </g>
      )}

      {/* Soft area under curve */}
      {areaPath && <path d={areaPath} fill={fillColor} />}

      {/* Main valid signal line */}
      {linePath && (
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}

      {/* Flagged / dropped poor-signal markers */}
      {coords
        .filter((c) => c.flagged)
        .map((c, idx) => (
          <g key={`flagged-${idx}`}>
            <line
              x1={c.x - 3}
              y1={c.y - 3}
              x2={c.x + 3}
              y2={c.y + 3}
              stroke="#DC2626"
              strokeWidth="1.5"
            />
            <line
              x1={c.x + 3}
              y1={c.y - 3}
              x2={c.x - 3}
              y2={c.y + 3}
              stroke="#DC2626"
              strokeWidth="1.5"
            />
          </g>
        ))}

      {/* Latest valid sample dot */}
      {lastValid && (
        <circle
          cx={lastValid.x}
          cy={lastValid.y}
          r="3.2"
          fill="#FFFFFF"
          stroke={strokeColor}
          strokeWidth="2"
        />
      )}
    </svg>
  );
};
