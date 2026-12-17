import React, { useId } from 'react';
import { motion } from 'motion/react';
import { QualityClass } from '../engine/types';
import { getQualityColor } from './qualityTheme';

interface QualityGaugeProps {
  score: number;
  classification: QualityClass;
  size?: number;
  isAnalyzing?: boolean;
}

export const QualityGauge: React.FC<QualityGaugeProps> = ({
  score,
  classification,
  size = 212,
  isAnalyzing = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const strokeWidth = 12;
  const radius = (size - strokeWidth * 2 - 14) / 2;
  const outerRingR = radius + 11;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 0.78;
  const arcLength = circumference * arcFraction;
  const clamped = Math.max(0, Math.min(100, score));
  const targetOffset = arcLength * (1 - clamped / 100);
  const color = getQualityColor(classification);

  const ticks = Array.from({ length: 17 }, (_, i) => {
    const frac = i / 16;
    const deg = 130 + frac * 280;
    const rad = (deg * Math.PI) / 180;
    const cx = size / 2;
    const cy = size / 2;
    const major = i % 4 === 0;
    const rOuter = radius - 11;
    const rInner = major ? radius - 19 : radius - 15;
    return {
      major,
      x1: cx + Math.cos(rad) * rInner,
      y1: cy + Math.sin(rad) * rInner,
      x2: cx + Math.cos(rad) * rOuter,
      y2: cy + Math.sin(rad) * rOuter,
    };
  });

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Overall Water Quality Score ${clamped.toFixed(1)} out of 100, classified as ${classification}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={`gauge-grad-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--theme-accent-2)" />
            <stop offset="55%" stopColor="var(--theme-accent)" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
          <radialGradient id={`gauge-aura-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={color} stopOpacity="0.16" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
          <filter id={`gauge-glow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ambient inner aura */}
        <circle cx={size / 2} cy={size / 2} r={radius - 6} fill={`url(#gauge-aura-${uid})`} />

        {/* Outer dashed precision ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={outerRingR}
          fill="none"
          stroke="var(--theme-border)"
          strokeWidth={1}
          strokeDasharray="4 6"
        />

        {/* Scale ticks */}
        {ticks.map((tk, idx) => (
          <line
            key={idx}
            x1={tk.x1}
            y1={tk.y1}
            x2={tk.x2}
            y2={tk.y2}
            stroke={tk.major ? 'rgba(248, 250, 252, 0.35)' : 'rgba(148, 163, 184, 0.22)'}
            strokeWidth={tk.major ? 1.8 : 1}
            strokeLinecap="round"
          />
        ))}

        {/* Track arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
          transform={`rotate(130 ${size / 2} ${size / 2})`}
        />

        {/* Animated multi-chromatic gradient arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#gauge-grad-${uid})`}
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
          filter={`url(#gauge-glow-${uid})`}
          transform={`rotate(130 ${size / 2} ${size / 2})`}
          initial={{ strokeDashoffset: arcLength }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pt-2">
        <span className="text-[11px] font-mono tracking-wider text-[#94A3B8]">
          {isAnalyzing ? 'COMPUTING' : 'HYBRID WQI'}
        </span>
        <span className="font-mono font-bold text-4xl tracking-tight text-[#F8FAFC] tabular-nums mt-0.5">
          {clamped.toFixed(1)}
        </span>
        <span className="text-sm font-display font-semibold mt-1" style={{ color }}>
          {classification}
        </span>
        <span className="text-[11px] font-mono text-[#64748B] mt-0.5">0 – 100 Scale</span>
      </div>
    </div>
  );
};
