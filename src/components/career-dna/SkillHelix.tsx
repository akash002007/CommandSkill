"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number; depth: number };

// A projected double helix. The three peaks line up with the skill controls.
// Render only on resize, selection and theme change, with no idle animation loop.
function drawHelix(canvas: HTMLCanvasElement, active: number) {
  const ctx = canvas.getContext("2d");
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!ctx || !w || !h) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.scale(scale, scale);

  const dark = document.documentElement.classList.contains("dark");
  const radius = h * 0.217;
  const unit = Math.min(1.1, Math.max(0.65, w / 630));
  const peak = 0.19 + active * 0.31;
  const blue = dark ? "71,143,255" : "29,83,222";
  const cyan = dark ? "76,216,250" : "0,140,188";
  const light = dark ? "217,245,255" : "32,102,239";
  let seed = 37;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const dot = (x: number, y: number, size: number, rgb: string, alpha: number) => {
    ctx.fillStyle = `rgba(${rgb},${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  };
  const project = (t: number, strand: number, spread = 0, phase = 0): Point => {
    const angle = (t - 0.5) * Math.PI / 0.31 + phase + strand * Math.PI;
    const depth = Math.sin(angle);
    const y = (radius + spread) * Math.cos(angle);
    return {
      x: w * t + depth * unit * 9,
      y: h * (0.5 - (t - 0.5) * 0.13) + y,
      depth,
    };
  };
  const fade = (t: number) => Math.min(1, Math.max(0, Math.min(t, 1 - t) * 10));
  const highlight = (t: number) => Math.exp(-Math.pow((t - peak) / 0.14, 2));

  // Diffuse specks give depth around the silhouette without obscuring labels.
  for (let i = 0; i < w * 1.9; i++) {
    const t = rand();
    const p = project(t, i % 2);
    const offset = (rand() - rand()) * radius * 1.25;
    dot(p.x, p.y + offset, unit * (0.35 + rand()), i % 3 ? blue : cyan, fade(t) * rand() * 0.38);
  }

  // Each base pair has a fine shaft, a brighter core, and two spherical ends.
  const pairs = Math.round(w / (13 * unit));
  for (let i = 1; i < pairs; i++) {
    const t = i / pairs;
    const a = project(t, 0), b = project(t, 1);
    const strength = fade(t) * (0.24 + highlight(t) * 0.25);
    const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    grad.addColorStop(0, `rgba(${blue},${strength})`);
    grad.addColorStop(0.5, `rgba(${blue},${strength * 0.45})`);
    grad.addColorStop(1, `rgba(${cyan},${strength})`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = unit * 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    for (let j = 1; j < 13; j++) {
      const r = j / 13;
      dot(a.x + (b.x - a.x) * r, a.y + (b.y - a.y) * r, unit * 1.1, j < 7 ? blue : cyan, strength);
    }
  }

  // Draw the back halves first so the foreground strand crosses over cleanly.
  for (const front of [false, true]) {
    for (const strand of [0, 1]) {
      const color = strand ? cyan : blue;
      for (let layer = -4; layer <= 4; layer++) {
        for (let i = 0; i < w; i += 2) {
          const t = i / w;
          const p = project(t, strand, layer * unit * 2.2, layer * 0.022);
          if ((p.depth > 0) !== front) continue;
          const q = project((i + 2) / w, strand, layer * unit * 2.2, layer * 0.022);
          const intensity = fade(t) * (0.72 + p.depth * 0.27);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(${color},${intensity * (layer === 0 ? 0.9 : 0.25)})`;
          ctx.lineWidth = (layer === 0 ? 2 : 0.8) * unit;
          ctx.stroke();
        }
      }
      for (let i = 0; i < w * 4; i++) {
        const t = rand();
        const p = project(t, strand, (rand() - rand()) * 17 * unit, (rand() - rand()) * 0.2);
        if ((p.depth > 0) !== front) continue;
        const strength = fade(t) * (0.68 + 0.24 * p.depth);
        dot(p.x, p.y, unit * (0.35 + rand() * 1.45), rand() < 0.18 ? light : color, strength * (0.3 + rand() * 0.7));
      }
      for (let i = 1; i < pairs; i++) {
        const t = i / pairs;
        const p = project(t, strand);
        if ((p.depth > 0) !== front) continue;
        const size = (3.2 + p.depth * 1.15) * unit;
        const strength = fade(t) * (0.78 + 0.2 * p.depth);
        dot(p.x, p.y, size * 2.6, color, 0.13 * strength);
        dot(p.x, p.y, size, color, strength);
        dot(p.x - 0.45, p.y - 0.65, size * 0.53, dark ? light : "230,247,255", strength);
      }
    }
  }
}

export function SkillHelix({ active }: { active: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const paint = () => drawHelix(canvas, active);
    const observer = new ResizeObserver(paint);
    const theme = new MutationObserver(paint);
    observer.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    paint();
    return () => {
      observer.disconnect();
      theme.disconnect();
    };
  }, [active]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
