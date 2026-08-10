"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Failure Lab — a five-stage request pipeline (Traffic → Checkout → Payment
 * → Orders → Fulfillment) with a real, ticking simulation underneath it.
 * Every number on screen — queue depth, latency, throughput, circuit state,
 * every log line, every outcome field — is computed from `tick()` below,
 * which is a pure function of the previous state plus the current
 * parameters. Nothing here is a scripted animation; an incident scenario
 * only overrides one parameter's value on a timeline, exactly the way a
 * real fault injection would, and the visitor is free to use the other four
 * levers to respond to it in real time.
 *
 * The shape of this pipeline — and the instinct for where backpressure and
 * circuit breaking need to sit — comes directly from debugging real
 * production Shopify checkout/payment infrastructure (see /history), not
 * from a textbook diagram. Nothing below references any real incident,
 * merchant, or proprietary detail; the stages are generic on purpose.
 */

const TICK_MS = 450;
const LOG_LIMIT = 9;

type StageKey = "checkout" | "payment" | "orders" | "fulfillment";

interface Params {
  trafficLoad: number;
  paymentFailureRate: number;
  databasePressure: number;
  networkLatency: number;
  serviceAvailability: number;
}

const DEFAULT_PARAMS: Params = {
  trafficLoad: 35,
  paymentFailureRate: 5,
  databasePressure: 15,
  networkLatency: 10,
  serviceAvailability: 100,
};

const PARAM_META: { key: keyof Params; label: string; min: number; max: number; unit: string }[] = [
  { key: "trafficLoad", label: "TRAFFIC LOAD", min: 0, max: 100, unit: "%" },
  { key: "paymentFailureRate", label: "PAYMENT FAILURE", min: 0, max: 100, unit: "%" },
  { key: "databasePressure", label: "DATABASE PRESSURE", min: 0, max: 100, unit: "%" },
  { key: "networkLatency", label: "NETWORK LATENCY", min: 0, max: 100, unit: "%" },
  { key: "serviceAvailability", label: "SERVICE AVAILABILITY", min: 0, max: 100, unit: "%" },
];

interface StageConfig {
  key: StageKey;
  label: string;
  baseCapacity: number;
  baseLatency: number;
  errorThreshold: number;
  latencyThreshold: number;
  latencyPerQueue: number;
}

const STAGES: StageConfig[] = [
  { key: "checkout", label: "CHECKOUT", baseCapacity: 140, baseLatency: 40, errorThreshold: 0.15, latencyThreshold: 250, latencyPerQueue: 1.6 },
  { key: "payment", label: "PAYMENT", baseCapacity: 100, baseLatency: 90, errorThreshold: 0.12, latencyThreshold: 400, latencyPerQueue: 2.2 },
  { key: "orders", label: "ORDERS", baseCapacity: 110, baseLatency: 60, errorThreshold: 0.15, latencyThreshold: 300, latencyPerQueue: 1.8 },
  { key: "fulfillment", label: "FULFILLMENT", baseCapacity: 90, baseLatency: 70, errorThreshold: 0.18, latencyThreshold: 350, latencyPerQueue: 2.0 },
];

interface StageState {
  queue: number;
  latency: number;
  throughput: number;
  errorRate: number;
  circuit: "closed" | "open" | "half-open";
  badStreak: number;
  goodStreak: number;
  circuitTimer: number;
  peakQueue: number;
  peakLatency: number;
}

function initStage(): StageState {
  return {
    queue: 0,
    latency: 0,
    throughput: 0,
    errorRate: 0,
    circuit: "closed",
    badStreak: 0,
    goodStreak: 0,
    circuitTimer: 0,
    peakQueue: 0,
    peakLatency: 0,
  };
}

interface LogEntry {
  id: number;
  time: string;
  text: string;
}

interface Scenario {
  id: string;
  label: string;
  faultKey: keyof Params;
  baseline: number;
  peak: number;
  rampUp: number;
  hold: number;
  rampDown: number;
  primaryFailure: string;
}

const SCENARIOS: Scenario[] = [
  {
    id: "001",
    label: "Payment provider degradation",
    faultKey: "paymentFailureRate",
    baseline: 5,
    peak: 68,
    rampUp: 6,
    hold: 16,
    rampDown: 6,
    primaryFailure: "Elevated error rate from the payment provider",
  },
  {
    id: "002",
    label: "Traffic spike",
    faultKey: "trafficLoad",
    baseline: 35,
    peak: 96,
    rampUp: 5,
    hold: 18,
    rampDown: 6,
    primaryFailure: "Arrival rate exceeded checkout's steady-state capacity",
  },
  {
    id: "003",
    label: "Database saturation",
    faultKey: "databasePressure",
    baseline: 15,
    peak: 92,
    rampUp: 8,
    hold: 16,
    rampDown: 8,
    primaryFailure: "Orders-stage capacity collapsed under database contention",
  },
  {
    id: "004",
    label: "Downstream service failure",
    faultKey: "serviceAvailability",
    baseline: 100,
    peak: 12,
    rampUp: 4,
    hold: 14,
    rampDown: 8,
    primaryFailure: "Fulfillment service availability dropped sharply",
  },
];

function timelineValue(scenario: Scenario, elapsed: number): number {
  const { rampUp, hold, rampDown, baseline, peak } = scenario;
  if (elapsed < 0) return baseline;
  if (elapsed < rampUp) return baseline + (peak - baseline) * (elapsed / rampUp);
  if (elapsed < rampUp + hold) return peak;
  if (elapsed < rampUp + hold + rampDown) {
    const t = (elapsed - rampUp - hold) / rampDown;
    return peak + (baseline - peak) * t;
  }
  return baseline;
}

function duration(s: Scenario) {
  return s.rampUp + s.hold + s.rampDown;
}

/** Which stage each fault most directly hits — used only to exclude that
 *  stage when looking for a genuine *secondary* (propagated) effect.
 *  trafficLoad has no single owner since it's the arrival rate into the
 *  whole pipeline. */
const FAULT_PRIMARY_STAGE: Record<keyof Params, StageKey | null> = {
  trafficLoad: null,
  paymentFailureRate: "payment",
  databasePressure: "orders",
  networkLatency: null,
  serviceAvailability: "fulfillment",
};

function fmtTime(ms: number) {
  const d = new Date(ms);
  return d.toLocaleTimeString("en-GB", { hour12: false });
}

export function FailureLabExperiment() {
  const [params, setParams] = useState<Params>(DEFAULT_PARAMS);
  const [stages, setStages] = useState<Record<StageKey, StageState>>(() => ({
    checkout: initStage(),
    payment: initStage(),
    orders: initStage(),
    fulfillment: initStage(),
  }));
  const [trafficArrival, setTrafficArrival] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [running, setRunning] = useState(true);
  const [activeScenario, setActiveScenario] = useState<Scenario | null>(null);
  const [scenarioElapsed, setScenarioElapsed] = useState(0);
  const [outcome, setOutcome] = useState<null | {
    resolved: "RESOLVED" | "PARTIALLY DEGRADED" | "SYSTEM FAILURE";
    timeToRecovery: string;
    primaryFailure: string;
    secondaryEffect: string;
    keyDecision: string;
  }>(null);

  const tickRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const logIdRef = useRef(0);
  const paramsRef = useRef(params);
  const stagesRef = useRef(stages);
  const activeScenarioRef = useRef(activeScenario);
  const scenarioElapsedRef = useRef(0);
  const manualFlagRef = useRef(false);
  const recoveredAtRef = useRef<number | null>(null);

  // Mirror the latest state into refs for the setInterval loop below to read
  // without becoming a dependency of that effect (which would restart the
  // interval — and lose the running simulation — on every keystroke/slider
  // move). Assigning refs happens here, after render, never during it.
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    stagesRef.current = stages;
  }, [stages]);
  useEffect(() => {
    activeScenarioRef.current = activeScenario;
  }, [activeScenario]);

  useEffect(() => {
    if (startRef.current === null) startRef.current = Date.now();
  }, []);

  const pushLog = (text: string) => {
    logIdRef.current += 1;
    const time = fmtTime((startRef.current ?? Date.now()) + tickRef.current * TICK_MS);
    setLogs((prev) => [{ id: logIdRef.current, time, text }, ...prev].slice(0, LOG_LIMIT));
  };

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      tickRef.current += 1;

      let effectiveParams = paramsRef.current;
      const scenario = activeScenarioRef.current;
      if (scenario) {
        scenarioElapsedRef.current += 1;
        const elapsed = scenarioElapsedRef.current;
        const value = timelineValue(scenario, elapsed);
        effectiveParams = { ...effectiveParams, [scenario.faultKey]: value };
        setScenarioElapsed(elapsed);
      }

      const arrival = 20 + (effectiveParams.trafficLoad / 100) * 190;
      setTrafficArrival(arrival);

      const prevStages = stagesRef.current;
      const nextStages: Record<StageKey, StageState> = { ...prevStages };
      let incoming = arrival;
      const newEvents: string[] = [];

      for (const cfg of STAGES) {
        const prev = prevStages[cfg.key];
        let capacity = cfg.baseCapacity;
        if (cfg.key === "orders") capacity *= 1 - (effectiveParams.databasePressure / 100) * 0.65;
        if (cfg.key === "fulfillment") capacity *= 1 - (100 - effectiveParams.serviceAvailability) / 100 * 0.8;
        capacity = Math.max(capacity, 8);

        let gated = incoming;
        if (prev.circuit === "open") gated = incoming * 0.05;
        else if (prev.circuit === "half-open") gated = incoming * 0.3;

        const queue = Math.max(0, prev.queue + gated - capacity);
        const utilization = gated / capacity;
        const latency =
          cfg.baseLatency + (effectiveParams.networkLatency / 100) * 60 + queue * cfg.latencyPerQueue;

        let errorRate = 0.01;
        if (cfg.key === "payment") errorRate += (effectiveParams.paymentFailureRate / 100) * 0.85;
        if (cfg.key === "fulfillment") errorRate += ((100 - effectiveParams.serviceAvailability) / 100) * 0.5;
        if (utilization > 1) errorRate += (utilization - 1) * 0.3;
        errorRate = Math.min(0.98, errorRate);

        const served = Math.min(gated, capacity);
        const throughput = served * (1 - errorRate);

        let circuit = prev.circuit;
        let badStreak = prev.badStreak;
        let goodStreak = prev.goodStreak;
        let circuitTimer = prev.circuitTimer;
        const isBad = errorRate > cfg.errorThreshold || latency > cfg.latencyThreshold;

        if (circuit === "closed") {
          badStreak = isBad ? badStreak + 1 : 0;
          goodStreak = 0;
          if (badStreak >= 3) {
            circuit = "open";
            circuitTimer = 6;
            badStreak = 0;
            newEvents.push(`CIRCUIT BREAKER → OPEN (${cfg.label})`);
            newEvents.push(`TRAFFIC SHED (${cfg.label})`);
          }
        } else if (circuit === "open") {
          circuitTimer -= 1;
          if (circuitTimer <= 0) {
            circuit = "half-open";
            circuitTimer = 4;
            newEvents.push(`RETRY PROBE STARTED (${cfg.label})`);
          }
        } else if (circuit === "half-open") {
          const stillBad = errorRate > cfg.errorThreshold * 0.6 || latency > cfg.latencyThreshold * 0.75;
          if (stillBad) {
            circuit = "open";
            circuitTimer = 6;
            newEvents.push(`CIRCUIT BREAKER → OPEN, RETRY FAILED (${cfg.label})`);
          } else {
            goodStreak += 1;
            if (goodStreak >= 3) {
              circuit = "closed";
              goodStreak = 0;
              newEvents.push(`CIRCUIT BREAKER → CLOSED, RECOVERED (${cfg.label})`);
            }
          }
        }

        const prevLatencyBand = Math.floor(prev.latency / 100);
        const latencyBand = Math.floor(latency / 100);
        if (latencyBand !== prevLatencyBand && latency > cfg.baseLatency + 50) {
          newEvents.push(`${cfg.label.padEnd(11, " ")} LATENCY ${latency > prev.latency ? "+" : "-"}${Math.abs(Math.round(latency - prev.latency))}ms`);
        }
        const prevQueueBand = Math.floor(prev.queue / 40);
        const queueBand = Math.floor(queue / 40);
        if (queueBand !== prevQueueBand && queue > 20) {
          newEvents.push(`${cfg.label.padEnd(11, " ")} QUEUE ${queue > prev.queue ? "+" : "-"}${Math.abs(Math.round(queue - prev.queue))}`);
        }

        nextStages[cfg.key] = {
          queue,
          latency,
          throughput,
          errorRate,
          circuit,
          badStreak,
          goodStreak,
          circuitTimer,
          peakQueue: Math.max(prev.peakQueue, queue),
          peakLatency: Math.max(prev.peakLatency, latency),
        };

        incoming = throughput;
      }

      setStages(nextStages);
      newEvents.forEach((e) => pushLog(e));

      const allNominal = STAGES.every(
        (cfg) => nextStages[cfg.key].circuit === "closed" && nextStages[cfg.key].queue < 15
      );
      if (scenario) {
        const elapsed = scenarioElapsedRef.current;
        const scenarioDone = elapsed >= duration(scenario);
        if (scenarioDone && allNominal && recoveredAtRef.current === null) {
          recoveredAtRef.current = elapsed;
          pushLog("RECOVERY COMPLETE");
        }
        if (scenarioDone && elapsed >= duration(scenario) + 14) {
          const recoveredAt = recoveredAtRef.current;
          const primaryStageKey = FAULT_PRIMARY_STAGE[scenario.faultKey];
          const secondary = STAGES.filter((c) => c.key !== primaryStageKey).reduce(
            (worst, c) => (nextStages[c.key].peakQueue > (worst ? nextStages[worst.key].peakQueue : -1) ? c : worst),
            null as StageConfig | null
          );
          const resolved: "RESOLVED" | "PARTIALLY DEGRADED" | "SYSTEM FAILURE" = recoveredAt
            ? "RESOLVED"
            : STAGES.some((c) => nextStages[c.key].circuit === "open")
              ? "SYSTEM FAILURE"
              : "PARTIALLY DEGRADED";
          setOutcome({
            resolved,
            timeToRecovery: recoveredAt
              ? `${((recoveredAt - duration(scenario)) * (TICK_MS / 1000)).toFixed(1)}s after the fault cleared`
              : "did not fully recover within the observation window",
            primaryFailure: scenario.primaryFailure,
            secondaryEffect: secondary
              ? `Peak queue pressure propagated into ${secondary.label.toLowerCase()} (${Math.round(nextStages[secondary.key].peakQueue)} requests deep)`
              : "No meaningful secondary propagation recorded",
            keyDecision: manualFlagRef.current
              ? "You adjusted another parameter mid-incident — that manual intervention is reflected in the run above."
              : "No manual intervention — recovery relied entirely on the automatic circuit breakers.",
          });
          setActiveScenario(null);
          scenarioElapsedRef.current = 0;
          recoveredAtRef.current = null;
          manualFlagRef.current = false;
        }
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  const startScenario = (scenario: Scenario) => {
    setOutcome(null);
    setActiveScenario(scenario);
    scenarioElapsedRef.current = 0;
    manualFlagRef.current = false;
    recoveredAtRef.current = null;
    setScenarioElapsed(0);
    pushLog(`INCIDENT ${scenario.id} — ${scenario.label.toUpperCase()}`);
  };

  const updateParam = (key: keyof Params, value: number) => {
    if (activeScenario && activeScenario.faultKey !== key) manualFlagRef.current = true;
    setParams((p) => ({ ...p, [key]: value }));
  };

  const systemStatus = useMemo(() => {
    const anyOpen = STAGES.some((c) => stages[c.key].circuit === "open");
    const anyDegraded = STAGES.some((c) => stages[c.key].queue > 15 || stages[c.key].circuit === "half-open");
    if (anyOpen) return "CRITICAL";
    if (anyDegraded) return "DEGRADED";
    return "NOMINAL";
  }, [stages]);

  return (
    <div className="border-b border-border">
      <div className="border-b border-border bg-black px-6 py-6 lg:px-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <span
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-[11px] tracking-wide",
              systemStatus === "NOMINAL" && "border-emerald-500/40 text-emerald-400",
              systemStatus === "DEGRADED" && "border-amber-500/40 text-amber-400",
              systemStatus === "CRITICAL" && "border-red-500/40 text-red-400"
            )}
          >
            SYSTEM: {systemStatus}
          </span>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="rounded border border-white/20 px-3 py-1 font-mono text-[10px] tracking-wide text-white/70 hover:border-white/40 hover:text-white"
          >
            {running ? "PAUSE SIMULATION" : "RESUME SIMULATION"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
          <PipelineNode label="TRAFFIC" value={`${Math.round(trafficArrival)} req/s`} sub="arrival rate" circuit={null} />
          {STAGES.map((cfg) => {
            const s = stages[cfg.key];
            return (
              <PipelineNode
                key={cfg.key}
                label={cfg.label}
                value={`${Math.round(s.throughput)} req/s`}
                sub={`queue ${Math.round(s.queue)} · p95 ${Math.round(s.latency)}ms`}
                circuit={s.circuit}
              />
            );
          })}
        </div>
      </div>

      <div className="border-b border-border bg-surface-2 px-6 py-3 font-mono text-[11px] text-ink-muted lg:px-12">
        <p className="mb-2 text-ink-dim">LIVE EVENT STREAM</p>
        <div className="max-h-40 space-y-0.5 overflow-y-auto" aria-live="polite">
          {logs.length === 0 && <p className="text-ink-dim">nominal — no events yet</p>}
          {logs.map((l) => (
            <p key={l.id}>
              <span className="text-ink-dim">{l.time}</span> {l.text}
            </p>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-5 border-b border-border bg-surface px-6 py-6 sm:grid-cols-2 lg:grid-cols-3 lg:px-12">
        {PARAM_META.map(({ key, label, min, max }) => {
          const isFaulted = activeScenario?.faultKey === key;
          return (
            <label key={key} className="block">
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="font-mono text-[11px] tracking-wide text-ink-muted">{label}</span>
                <span className="font-mono text-[11px] text-ink-dim">
                  {Math.round(params[key])}
                  {isFaulted && " · FAULT ACTIVE"}
                </span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                value={Math.round(params[key])}
                disabled={isFaulted}
                onChange={(e) => updateParam(key, Number(e.target.value))}
                className="w-full accent-accent disabled:opacity-40"
              />
            </label>
          );
        })}
      </div>

      <div className="border-b border-border px-6 py-6 lg:px-12">
        <p className="mb-3 font-mono text-xs tracking-wide text-ink-dim">OPTIONAL INCIDENT SCENARIOS</p>
        <div className="flex flex-wrap gap-2">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => startScenario(s)}
              disabled={!!activeScenario}
              className="rounded-md border border-border-strong px-3 py-2 text-left font-mono text-[11px] text-ink-muted hover:border-accent/50 hover:text-ink disabled:opacity-40"
            >
              INCIDENT {s.id} — {s.label}
            </button>
          ))}
        </div>
        {activeScenario && (
          <p className="mt-3 font-mono text-[11px] text-accent">
            RUNNING: INCIDENT {activeScenario.id} — tick {scenarioElapsed}/{duration(activeScenario)}
          </p>
        )}
      </div>

      {outcome && (
        <div className="border-b border-border bg-surface px-6 py-6 lg:px-12">
          <p className="mb-3 font-mono text-xs tracking-wide text-accent">INCIDENT OUTCOME</p>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Outcome term="SYSTEM OUTCOME" value={outcome.resolved} />
            <Outcome term="TIME TO RECOVERY" value={outcome.timeToRecovery} />
            <Outcome term="PRIMARY FAILURE" value={outcome.primaryFailure} />
            <Outcome term="SECONDARY EFFECT" value={outcome.secondaryEffect} />
            <Outcome term="KEY DECISION" value={outcome.keyDecision} className="sm:col-span-2" />
          </dl>
        </div>
      )}
    </div>
  );
}

function Outcome({ term, value, className }: { term: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="font-mono text-[10px] tracking-wide text-ink-dim">{term}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-ink">{value}</dd>
    </div>
  );
}

function PipelineNode({
  label,
  value,
  sub,
  circuit,
}: {
  label: string;
  value: string;
  sub: string;
  circuit: StageState["circuit"] | null;
}) {
  return (
    <div className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-wide text-white/50">{label}</span>
        {circuit && (
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              circuit === "closed" && "bg-emerald-400",
              circuit === "half-open" && "bg-amber-400",
              circuit === "open" && "bg-red-500"
            )}
            aria-label={`circuit ${circuit}`}
          />
        )}
      </div>
      <p className="mt-1 font-mono text-sm text-white">{value}</p>
      <p className="mt-0.5 text-[10px] text-white/50">{sub}</p>
    </div>
  );
}
