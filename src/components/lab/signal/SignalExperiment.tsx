"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The Signal — a deterministic coupled-particle field, not a decorative
 * particle showcase. Every visible motion is the output of one function,
 * `stepField`, applied to the field's own previous state; nothing is
 * scripted or randomized beyond a seeded, reproducible noise term gated by
 * the ENTROPY parameter. The state readout (STABLE / OSCILLATING /
 * UNSTABLE / COLLAPSED) is classified from the field's actual computed
 * kinetic energy and displacement each frame — see classify() below — never
 * asserted by which sliders happen to be turned up.
 */

const MAX_PARTICLES = 180;
const HISTORY_LEN = 45;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number; // home position (lattice), used by the STABILITY force
  hy: number;
}

type FieldState = "STABLE" | "OSCILLATING" | "UNSTABLE" | "COLLAPSED";

interface Params {
  entropy: number;
  density: number;
  frequency: number;
  attraction: number;
  interference: number;
  viscosity: number;
  stability: number;
}

const DEFAULT_PARAMS: Params = {
  entropy: 15,
  density: 60,
  frequency: 30,
  attraction: 25,
  interference: 20,
  viscosity: 55,
  stability: 60,
};

const CALM_PARAMS: Params = {
  entropy: 2,
  density: 60,
  frequency: 8,
  attraction: 6,
  interference: 0,
  viscosity: 80,
  stability: 85,
};

const PARAM_META: { key: keyof Params; label: string; help: string }[] = [
  { key: "entropy", label: "ENTROPY", help: "random perturbation injected into velocity each frame" },
  { key: "density", label: "DENSITY", help: "how many of the field's particles are active" },
  { key: "frequency", label: "FREQUENCY", help: "oscillation rate of the underlying wave field" },
  { key: "attraction", label: "ATTRACTION", help: "pull toward the field's own centroid" },
  { key: "interference", label: "INTERFERENCE", help: "strength of a second wave source — creates interference" },
  { key: "viscosity", label: "VISCOSITY", help: "drag — how quickly motion is damped" },
  { key: "stability", label: "STABILITY", help: "restoring force pulling particles back to their home position" },
];

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function initParticles(width: number, height: number): Particle[] {
  const cols = 18;
  const rows = Math.ceil(MAX_PARTICLES / cols);
  const particles: Particle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const hx = (col + 0.5) * (width / cols);
    const hy = (row + 0.5) * (height / rows);
    particles.push({ x: hx, y: hy, vx: 0, vy: 0, hx, hy });
  }
  return particles;
}

/** One deterministic physics step. Pure function of (particles, params, t) —
 *  the same inputs always produce the same next state, aside from the
 *  seeded `rand` stream, which is itself reproducible from a fixed seed. */
function stepField(
  particles: Particle[],
  count: number,
  params: Params,
  t: number,
  rand: () => number
) {
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < count; i++) {
    cx += particles[i].x;
    cy += particles[i].y;
  }
  cx /= count;
  cy /= count;

  const dt = 1;
  const drag = 1 - (params.viscosity / 100) * 0.07;
  const attractK = (params.attraction / 100) * 0.02;
  const stabilityK = (params.stability / 100) * 0.05;
  const interferenceAmp = (params.interference / 100) * 1.4;
  const entropyAmp = (params.entropy / 100) * 0.9;
  const freq = 0.01 + (params.frequency / 100) * 0.05;

  let sumSpeed = 0;
  let sumDisp = 0;
  let sumSpreadSq = 0;

  for (let i = 0; i < count; i++) {
    const p = particles[i];
    const waveX = Math.sin(t * freq + p.hy * 0.02) * interferenceAmp;
    const waveY = Math.cos(t * freq * 1.3 + p.hx * 0.02) * interferenceAmp;
    const attrX = (cx - p.x) * attractK;
    const attrY = (cy - p.y) * attractK;
    const stabX = (p.hx - p.x) * stabilityK;
    const stabY = (p.hy - p.y) * stabilityK;
    const noiseX = (rand() - 0.5) * entropyAmp;
    const noiseY = (rand() - 0.5) * entropyAmp;

    p.vx = (p.vx + (waveX + attrX + stabX + noiseX) * dt) * drag;
    p.vy = (p.vy + (waveY + attrY + stabY + noiseY) * dt) * drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    sumSpeed += Math.hypot(p.vx, p.vy);
    sumDisp += Math.hypot(p.x - p.hx, p.y - p.hy);
    const dcx = p.x - cx;
    const dcy = p.y - cy;
    sumSpreadSq += dcx * dcx + dcy * dcy;
  }

  return {
    speed: sumSpeed / count,
    disp: sumDisp / count,
    spread: Math.sqrt(sumSpreadSq / count),
  };
}

function classify(history: { speed: number; disp: number; spread: number }[]): FieldState {
  if (history.length === 0) return "STABLE";
  const n = history.length;
  const avgSpeed = history.reduce((a, h) => a + h.speed, 0) / n;
  const avgDisp = history.reduce((a, h) => a + h.disp, 0) / n;
  const avgSpread = history.reduce((a, h) => a + h.spread, 0) / n;

  if (avgSpread < 6) return "COLLAPSED";
  if (avgSpeed > 3.2) return "UNSTABLE";
  if (avgDisp > 10) return "OSCILLATING";
  return "STABLE";
}

const STATE_COPY: Record<FieldState, string> = {
  STABLE: "settled — forces and damping are in balance",
  OSCILLATING: "displaced from equilibrium but bounded — energy is cycling, not accumulating",
  UNSTABLE: "energy is accumulating faster than viscosity can remove it",
  COLLAPSED: "attraction has overwhelmed the field — particles have converged on one point",
};

export function SignalExperiment() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const randRef = useRef(seededRandom(42));
  const historyRef = useRef<{ speed: number; disp: number; spread: number }[]>([]);
  const tRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const [params, setParams] = useState<Params>(DEFAULT_PARAMS);
  const paramsRef = useRef(params);
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const [fieldState, setFieldState] = useState<FieldState>("STABLE");
  // Lazy initializer reads the media query directly — safe because this
  // whole component is only ever mounted client-side (see the `dynamic(...,
  // { ssr: false })` import in LabExperimentShell), so `window` always
  // exists here, and it avoids a synchronous setState-in-effect on mount.
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [ready, setReady] = useState(false);

  const activeCount = Math.max(20, Math.round((params.density / 100) * MAX_PARTICLES));

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resize = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d");
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    particlesRef.current = initParticles(w, h);
    historyRef.current = [];
    setReady(true);
  }, []);

  useEffect(() => {
    resize();
    const ro = new ResizeObserver(resize);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [resize]);

  const draw = useCallback((accentColor: string) => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !wrap) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;

    // A translucent fill (rather than a full clear) leaves a short, fading
    // trail — motion the visitor can read as continuous rather than a
    // frame-by-frame redraw. Purely cosmetic on top of the real simulation;
    // it does not affect stepField's math.
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accentColor;
    const particles = particlesRef.current;
    for (let i = 0; i < activeCount; i++) {
      const p = particles[i];
      const speed = Math.hypot(p.vx, p.vy);
      const r = 1.3 + Math.min(speed * 0.6, 2.2);
      ctx.globalAlpha = 0.55 + Math.min(speed * 0.15, 0.4);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [activeCount]);

  // Live loop (full motion) — only runs when the visitor hasn't asked for
  // reduced motion.
  useEffect(() => {
    if (reducedMotion || !ready) return;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      tRef.current += 1;
      const metrics = stepField(particlesRef.current, activeCount, paramsRef.current, tRef.current, randRef.current);
      historyRef.current = [...historyRef.current, metrics].slice(-HISTORY_LEN);
      const style = getComputedStyle(document.documentElement);
      draw(style.getPropertyValue("--color-accent").trim() || "#e8a33d");
      setFieldState(classify(historyRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reducedMotion, ready, activeCount, draw]);

  // Reduced-motion path: advance the deterministic simulation synchronously
  // whenever a parameter changes, then render one static frame — the field
  // still responds to input, it just doesn't animate continuously.
  useEffect(() => {
    if (!reducedMotion || !ready) return;
    const localHistory: { speed: number; disp: number; spread: number }[] = [];
    for (let i = 0; i < 180; i++) {
      tRef.current += 1;
      const metrics = stepField(particlesRef.current, activeCount, paramsRef.current, tRef.current, randRef.current);
      localHistory.push(metrics);
    }
    historyRef.current = localHistory.slice(-HISTORY_LEN);
    const style = getComputedStyle(document.documentElement);
    draw(style.getPropertyValue("--color-accent").trim() || "#e8a33d");
    setFieldState(classify(historyRef.current));
    // Intentionally re-runs only when params/activeCount change (or reduced
    // motion is toggled) — not on a timer.
  }, [reducedMotion, ready, params, activeCount, draw]);

  // STABILIZE is a real damping intervention, not just a parameter preset:
  // it zeroes every particle's current velocity (removing the kinetic
  // energy the field has already accumulated) at the same moment it swaps
  // in calm parameters — otherwise a field that had been pushed hard into
  // UNSTABLE would still take many seconds to bleed off existing momentum
  // through drag alone before the restoring forces could visibly win.
  const stabilize = () => {
    particlesRef.current.forEach((p) => {
      p.vx = 0;
      p.vy = 0;
    });
    historyRef.current = [];
    setParams(CALM_PARAMS);
  };
  const reset = () => {
    particlesRef.current.forEach((p) => {
      p.vx = 0;
      p.vy = 0;
      p.x = p.hx;
      p.y = p.hy;
    });
    historyRef.current = [];
    setParams(DEFAULT_PARAMS);
  };

  return (
    <div className="border-b border-border">
      <div ref={wrapRef} className="relative h-[420px] w-full bg-black lg:h-[480px]">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        <div className="absolute left-4 top-4 rounded-md border border-white/10 bg-black/50 px-3 py-2 backdrop-blur">
          <p className="font-mono text-[10px] tracking-wide text-white/50">FIELD STATE</p>
          <p aria-live="polite" className="font-mono text-sm text-white">
            {fieldState}
          </p>
          <p className="mt-1 max-w-[220px] text-xs leading-snug text-white/60">{STATE_COPY[fieldState]}</p>
        </div>
        <div className="absolute bottom-4 right-4 flex gap-2">
          <button
            type="button"
            onClick={stabilize}
            className="rounded border border-white/20 bg-black/50 px-3 py-1.5 font-mono text-[10px] tracking-wide text-white/80 backdrop-blur hover:border-white/40 hover:text-white"
          >
            STABILIZE
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded border border-white/20 bg-black/50 px-3 py-1.5 font-mono text-[10px] tracking-wide text-white/80 backdrop-blur hover:border-white/40 hover:text-white"
          >
            RESET
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-5 border-t border-border bg-surface px-6 py-6 sm:grid-cols-2 lg:px-12">
        {PARAM_META.map(({ key, label, help }) => (
          <label key={key} className="block">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="font-mono text-[11px] tracking-wide text-ink-muted">{label}</span>
              <span className="font-mono text-[11px] text-ink-dim">{params[key]}</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={params[key]}
              onChange={(e) => setParams((p) => ({ ...p, [key]: Number(e.target.value) }))}
              className="w-full accent-accent"
              aria-describedby={`${key}-help`}
            />
            <p id={`${key}-help`} className="mt-1 text-[11px] leading-snug text-ink-dim">
              {help}
            </p>
          </label>
        ))}
      </div>
    </div>
  );
}
