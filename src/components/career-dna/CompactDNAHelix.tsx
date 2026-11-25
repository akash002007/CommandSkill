"use client";

import React, { useMemo } from "react";

interface CompactDNAHelixProps {
  className?: string;
}

/**
 * Compact, restrained horizontal dual-strand SVG DNA helix for the dedicated
 * Career DNA page hero card. Intentionally avoids particles, glow blobs,
 * or distracting orbital animation.
 */
export function CompactDNAHelix({ className = "" }: CompactDNAHelixProps) {
  const { pathA, pathB, rungs } = useMemo(() => {
    const width = 440;
    const height = 104;
    const centerY = height / 2;
    const amplitude = 30;
    const cycles = 2.75;
    const k = (cycles * 2 * Math.PI) / width;

    const pointsA: [number, number][] = [];
    const pointsB: [number, number][] = [];
    const steps = 96;

    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * width;
      const angle = k * x;
      pointsA.push([x, centerY + amplitude * Math.sin(angle)]);
      pointsB.push([x, centerY - amplitude * Math.sin(angle)]);
    }

    const svgPathA =
      `M ${pointsA[0][0]} ${pointsA[0][1].toFixed(1)} ` +
      pointsA
        .slice(1)
        .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ");

    const svgPathB =
      `M ${pointsB[0][0]} ${pointsB[0][1].toFixed(1)} ` +
      pointsB
        .slice(1)
        .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ");

    const rungList: Array<{
      id: string;
      x: number;
      y1: number;
      y2: number;
      opacity: number;
    }> = [];

    const rungCount = 28;
    for (let i = 2; i < rungCount - 1; i++) {
      const ratio = i / rungCount;
      const x = ratio * width;
      const angle = k * x;
      const y1 = centerY + amplitude * Math.sin(angle);
      const y2 = centerY - amplitude * Math.sin(angle);

      // Gentle edge fade so helix blends naturally into the hero card
      const edgeFade = Math.sin(ratio * Math.PI);
      const depthFade = 0.35 + 0.65 * Math.abs(Math.sin(angle));

      rungList.push({
        id: `compact-rung-${i}`,
        x,
        y1,
        y2,
        opacity: Number((edgeFade * depthFade * 0.55).toFixed(2)),
      });
    }

    return { pathA: svgPathA, pathB: svgPathB, rungs: rungList };
  }, []);

  return (
    <div
      className={`relative w-full h-20 sm:h-24 flex items-center justify-center select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 440 104"
        className="w-full h-full max-w-[440px]"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="compactDnaStrandA" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0" />
            <stop offset="16%" stopColor="#2563eb" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#60a5fa" stopOpacity="1" />
            <stop offset="84%" stopColor="#2563eb" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="compactDnaStrandB" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1e40af" stopOpacity="0" />
            <stop offset="18%" stopColor="#3b82f6" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.9" />
            <stop offset="82%" stopColor="#3b82f6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#1e40af" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Base-pair rungs */}
        <g>
          {rungs.map((r) => (
            <line
              key={r.id}
              x1={r.x.toFixed(1)}
              y1={r.y1.toFixed(1)}
              x2={r.x.toFixed(1)}
              y2={r.y2.toFixed(1)}
              stroke="#3b82f6"
              strokeWidth="1.25"
              strokeOpacity={r.opacity}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Back strand */}
        <path
          d={pathB}
          fill="none"
          stroke="url(#compactDnaStrandB)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Front strand */}
        <path
          d={pathA}
          fill="none"
          stroke="url(#compactDnaStrandA)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

