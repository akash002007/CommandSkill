"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { Dna, Zap, CheckCircle2, Info, AlertCircle, X, ArrowRight } from "lucide-react";
import { CareerDNANodeId, CareerDNANodeItem } from "./CareerDNAData";
import { CareerDNAHelix } from "./CareerDNAHelix";
import { CareerDNACore } from "./CareerDNACore";
import { CareerDNANode } from "./CareerDNANode";
import { CareerDNAInsightPanel } from "./CareerDNAInsightCard";

interface CareerDNAInteractiveGraphProps {
  nodes: CareerDNANodeItem[];
  score?: number | null;
}

export function CareerDNAInteractiveGraph({
  nodes,
  score = null,
}: CareerDNAInteractiveGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const parallaxLayerRef = useRef<HTMLDivElement>(null);
  const rafIdRef = useRef<number | null>(null);

  const [hoveredNodeId, setHoveredNodeId] = useState<CareerDNANodeId | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<CareerDNANodeId | null>(null);
  const [isCenterHovered, setIsCenterHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const nodeMap = useMemo(
    () => new Map<CareerDNANodeId, CareerDNANodeItem>(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const focusedNodeId = activeNodeId || hoveredNodeId;
  const activeNodeItem = useMemo(
    () => (activeNodeId ? nodes.find((n) => n.id === activeNodeId) || null : null),
    [nodes, activeNodeId]
  );

  // Check user preference for reduced motion
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => {
      mediaQuery.removeEventListener("change", handler);
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  // Subtle mouse tracking for gentle identity graph parallax via direct DOM update (zero React re-renders)
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !containerRef.current || !parallaxLayerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const px = (nx * 8).toFixed(1);
    const py = (ny * 5).toFixed(1);

    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = requestAnimationFrame(() => {
      if (parallaxLayerRef.current) {
        parallaxLayerRef.current.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      }
    });
  };

  const handleMouseLeave = () => {
    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    if (parallaxLayerRef.current) {
      parallaxLayerRef.current.style.transform = "translate3d(0px, 0px, 0px)";
    }
    setHoveredNodeId(null);
    setIsCenterHovered(false);
  };

  return (
    <>
      {/* Mobile-First Interactive Constellation Grid (< 640px) — Zero overlaps or node collisions */}
      <div className="sm:hidden relative w-full rounded-2xl border border-border/60 bg-gradient-to-b from-background via-slate-50/50 to-blue-50/20 dark:from-slate-950 dark:via-[#080b16] dark:to-[#060812] p-3.5 space-y-3 select-none">
        {/* Compact Career DNA Core Header */}
        <div className="flex items-center justify-between gap-2.5 pb-2.5 border-b border-border/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 dark:bg-cyan-500/15 text-blue-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Dna className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-black tracking-widest uppercase text-foreground truncate">
                Career DNA
              </div>
              <div className="text-[10px] font-semibold text-sky-600 dark:text-cyan-400 truncate">
                Your Professional Identity
              </div>
            </div>
          </div>

          {typeof score === "number" && (
            <span className="px-2.5 py-1 rounded-full bg-blue-500/10 dark:bg-cyan-500/10 border border-blue-500/25 text-[11px] font-extrabold text-blue-600 dark:text-cyan-300 tabular-nums shrink-0">
              {score}/100
            </span>
          )}
        </div>

        {/* Clean Responsive Pillar Grid */}
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2">
          {nodes.map((node) => {
            const Icon = node.icon;
            const isNodeActive = activeNodeId === node.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() =>
                  setActiveNodeId((prev) => (prev === node.id ? null : node.id))
                }
                aria-pressed={isNodeActive}
                className={`flex flex-col gap-1.5 p-3 rounded-xl border text-left transition-all min-w-0 ${
                  isNodeActive
                    ? "bg-white dark:bg-slate-900 border-sky-500 dark:border-cyan-400 shadow-md ring-1 ring-sky-400/30"
                    : "bg-white/80 dark:bg-slate-950/75 border-border/70 hover:border-sky-400/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-1.5">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isNodeActive
                          ? "text-sky-600 dark:text-cyan-300"
                          : "text-slate-600 dark:text-blue-300/80"
                      }`}
                    />
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        node.verificationStatus === "verified" ? "bg-emerald-500" : "bg-sky-500"
                      }`}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-sky-600 dark:text-cyan-400 flex items-center gap-0.5 tabular-nums shrink-0">
                    <Zap className="w-2.5 h-2.5" />
                    {node.signalStrength}%
                  </span>
                </div>
                <span className="text-xs font-bold text-foreground truncate">
                  {node.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Inline Expanded Pillar Detail Card on Mobile */}
        {activeNodeItem ? (
          <div
            role="region"
            aria-label={`${activeNodeItem.category} Insight`}
            className="p-3.5 rounded-xl border border-sky-500/30 bg-card/95 space-y-2.5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-black tracking-wider text-sky-600 dark:text-cyan-400 uppercase block">
                  {activeNodeItem.category}
                </span>
                <span className="text-[10px] font-semibold text-muted-foreground inline-flex items-center gap-1 mt-0.5">
                  {activeNodeItem.verificationStatus === "verified" ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {activeNodeItem.verificationSource}
                      </span>
                    </>
                  ) : activeNodeItem.verificationStatus === "self-reported" ? (
                    <>
                      <Info className="w-3 h-3 text-blue-500 shrink-0" />
                      <span>{activeNodeItem.verificationSource}</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
                      <span>{activeNodeItem.verificationSource}</span>
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveNodeId(null)}
                className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground shrink-0"
                aria-label="Close insight panel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-bold text-foreground">
                {activeNodeItem.valueTitle}
              </h4>
              <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                {activeNodeItem.valueDescription}
              </p>
            </div>

            {activeNodeItem.tags && activeNodeItem.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {activeNodeItem.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-blue-500/10 dark:bg-cyan-500/10 text-blue-600 dark:text-cyan-300 text-[10px] font-medium border border-blue-500/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-border/50 flex justify-end">
              <Link
                href={activeNodeItem.actionHref}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-cyan-400 hover:underline"
              >
                <span>{activeNodeItem.actionLabel.replace("→", "").trim()}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ) : (
          <p className="text-[10px] text-center text-muted-foreground pt-0.5">
            Tap any pillar to inspect verified career evidence
          </p>
        )}
      </div>

      {/* Tablet & Desktop 2D Interactive Helix Constellation (>= 640px) */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="hidden sm:block relative w-full h-[310px] md:h-[330px] rounded-2xl overflow-visible select-none border border-border/60 bg-gradient-to-b from-background via-slate-50/50 to-blue-50/20 dark:from-slate-950 dark:via-[#080b16] dark:to-[#060812] transition-colors duration-500"
      >
        {/* 1. Ambient Background Glow & Star Dust */}
        <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
          <div
            className={`absolute inset-0 transition-opacity duration-700 ${
              isCenterHovered || focusedNodeId
                ? "opacity-100"
                : "opacity-60 dark:opacity-75"
            }`}
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(59, 130, 246, 0.15) 0%, rgba(99, 102, 241, 0.07) 45%, transparent 75%)",
            }}
          />

          <svg
            className="absolute inset-0 w-full h-full opacity-25 dark:opacity-40"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="12%" cy="22%" r="1" className="fill-sky-400" />
            <circle cx="28%" cy="85%" r="1.2" className="fill-indigo-400" />
            <circle cx="72%" cy="16%" r="1" className="fill-blue-400" />
            <circle cx="88%" cy="78%" r="1.5" className="fill-cyan-400" />
            <circle cx="45%" cy="32%" r="0.8" className="fill-purple-400" />
            <circle cx="65%" cy="80%" r="1" className="fill-sky-300" />
          </svg>
        </div>

        {/* 2. Interactive Parallax Motion Layer */}
        <div
          ref={parallaxLayerRef}
          className="absolute inset-0 transition-transform duration-200 ease-out will-change-transform"
        >
          {/* Horizontal SVG Digital DNA Helix (Flowing Strands, Rungs, Connecting Rays) */}
          <CareerDNAHelix
            nodes={nodes}
            focusedNodeId={focusedNodeId}
            isCenterHovered={isCenterHovered}
            reducedMotion={reducedMotion}
            score={score}
          />

          {/* Central "CAREER DNA" Identity Core */}
          <CareerDNACore
            isHovered={isCenterHovered}
            onHover={setIsCenterHovered}
            onClick={() => setActiveNodeId(null)}
            reducedMotion={reducedMotion}
          />

          {/* Capability Capsules (Arranged above and below the DNA Helix) */}
          {nodes.map((node) => {
            const isNodeActive = activeNodeId === node.id;
            const isNodeHovered = hoveredNodeId === node.id;

            let isDimmed = false;
            if (focusedNodeId !== null && focusedNodeId !== node.id) {
              const focusedItem = nodeMap.get(focusedNodeId);
              const isDirectNeighbor =
                node.connectedTo.includes(focusedNodeId) ||
                Boolean(focusedItem?.connectedTo.includes(node.id));
              if (!isDirectNeighbor) {
                isDimmed = true;
              }
            }

            return (
              <CareerDNANode
                key={node.id}
                node={node}
                isHovered={isNodeHovered}
                isActive={isNodeActive}
                isDimmed={isDimmed}
                onHover={setHoveredNodeId}
                onClick={(id) => {
                  setActiveNodeId((prev) => (prev === id ? null : id));
                }}
                reducedMotion={reducedMotion}
              />
            );
          })}
        </div>

        {/* 3. Bottom Interactive Hint Bar (Hidden while inspecting a node) */}
        {!activeNodeItem && (
          <div className="absolute bottom-2 left-0 right-0 flex items-center justify-center pointer-events-none px-4 z-20">
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 bg-white/75 dark:bg-slate-950/75 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-border/50 shadow-2xs">
              Hover to illuminate DNA helix rungs • Click any pillar to inspect evidence
            </span>
          </div>
        )}

        {/* 4. Unclipped Career DNA Insight Panel */}
        {activeNodeItem && (
          <CareerDNAInsightPanel
            node={activeNodeItem}
            onClose={() => setActiveNodeId(null)}
            reducedMotion={reducedMotion}
          />
        )}
      </div>
    </>
  );
}
