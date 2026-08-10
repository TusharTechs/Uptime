"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Perception — a real hand-landmark model (MediaPipe Tasks Vision,
 * WASM, running entirely client-side) tracking 21 points on one hand and
 * driving a fingertip-led trail. Two hard rules, both enforced in code
 * below, not just in copy: (1) the camera is never requested until this
 * component's "ENABLE CAMERA" button is clicked — no permission prompt on
 * page load, no prompt just from opening /lab/perception; (2) the model and
 * its WASM runtime are only ever imported inside that same click handler,
 * so nobody who never opens this experiment — or opens it and declines —
 * pays for the download. A pointer/touch-driven version of the identical
 * interaction is always available and is not a downgraded apology screen;
 * it's the same trail, the same canvas, just driven by a different input.
 */

type Mode = "idle" | "loading" | "camera" | "pointer" | "error";

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

interface LandmarkerResult {
  landmarks: { x: number; y: number; z: number }[][];
  handednesses: { score: number; categoryName: string }[][];
}

interface Landmarker {
  detectForVideo: (video: HTMLVideoElement, t: number) => LandmarkerResult;
  close: () => void;
}

export function PerceptionExperiment() {
  const [mode, setMode] = useState<Mode>("idle");
  const [error, setError] = useState<string | null>(null);
  const [detected, setDetected] = useState(false);
  const [confidence, setConfidence] = useState(0);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<Landmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const trailRef = useRef<{ x: number; y: number }[]>([]);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  const resizeCanvas = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = wrap.clientWidth * dpr;
    canvas.height = wrap.clientHeight * dpr;
    canvas.style.width = `${wrap.clientWidth}px`;
    canvas.style.height = `${wrap.clientHeight}px`;
    canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, []);

  useEffect(() => {
    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [resizeCanvas]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const drawFrame = useCallback((point: { x: number; y: number } | null, landmarks?: { x: number; y: number }[]) => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !wrap) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    const style = getComputedStyle(document.documentElement);
    const accent = style.getPropertyValue("--color-accent").trim() || "#e8a33d";

    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(0, 0, w, h);

    if (landmarks) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.5;
      for (const [a, b] of HAND_CONNECTIONS) {
        const pa = landmarks[a];
        const pb = landmarks[b];
        if (!pa || !pb) continue;
        ctx.beginPath();
        ctx.moveTo((1 - pa.x) * w, pa.y * h);
        ctx.lineTo((1 - pb.x) * w, pb.y * h);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      for (const p of landmarks) {
        ctx.beginPath();
        ctx.arc((1 - p.x) * w, p.y * h, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (point) {
      trailRef.current = [...trailRef.current, point].slice(-40);
    }
    trailRef.current.forEach((p, i) => {
      ctx.fillStyle = accent;
      ctx.globalAlpha = (i / trailRef.current.length) * 0.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + (i / trailRef.current.length) * 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }, []);

  const startCamera = async () => {
    setError(null);
    setMode("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("video element missing");
      video.srcObject = stream;
      await video.play();

      const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 1,
      });
      landmarkerRef.current = landmarker as unknown as Landmarker;
      setMode("camera");

      const loop = () => {
        const v = videoRef.current;
        const lm = landmarkerRef.current;
        if (v && lm && v.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = v.currentTime;
          const result = lm.detectForVideo(v, performance.now());
          const hand = result.landmarks[0];
          const score = result.handednesses[0]?.[0]?.score ?? 0;
          setDetected(!!hand);
          setConfidence(score);
          if (hand) {
            const tip = hand[8];
            const wrap = wrapRef.current;
            const point = wrap ? { x: (1 - tip.x) * wrap.clientWidth, y: tip.y * wrap.clientHeight } : null;
            drawFrame(point, hand);
          } else {
            drawFrame(null);
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      stopCamera();
      setError(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Camera access was declined."
          : "Couldn't start the camera or load the vision model — this can happen offline or on some devices."
      );
      setMode("error");
    }
  };

  const startPointer = () => {
    setMode("pointer");
  };

  useEffect(() => {
    if (mode !== "pointer") return;
    let frame: number;
    const loop = () => {
      drawFrame(pointerRef.current);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [mode, drawFrame]);

  const onPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  return (
    <div className="border-b border-border">
      <div
        ref={wrapRef}
        onPointerMove={mode === "pointer" ? onPointerMove : undefined}
        className="relative h-[420px] w-full overflow-hidden bg-black lg:h-[480px]"
      >
        <video ref={videoRef} className="hidden" playsInline muted />
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {(mode === "idle" || mode === "error") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/70 px-6 text-center">
            <p className="font-mono text-xs tracking-wide text-accent">PERCEPTION</p>
            <p className="max-w-sm text-lg text-white">Teach the system to see.</p>
            <p className="max-w-sm text-sm leading-relaxed text-white/60">
              A real hand-landmark model runs entirely in this browser tab. Frames are analyzed
              locally and are never uploaded or recorded. You can decline and use a pointer-driven
              version of the same interaction instead.
            </p>
            {error && <p className="max-w-sm text-sm text-red-400">{error}</p>}
            <div className="mt-2 flex gap-3">
              <button
                type="button"
                onClick={startCamera}
                className="rounded-md bg-accent px-4 py-2 font-mono text-xs font-semibold text-bg hover:bg-accent/90"
              >
                ENABLE CAMERA
              </button>
              <button
                type="button"
                onClick={startPointer}
                className="rounded-md border border-white/25 px-4 py-2 font-mono text-xs text-white/80 hover:border-white/50 hover:text-white"
              >
                USE POINTER INSTEAD
              </button>
            </div>
          </div>
        )}

        {mode === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70 font-mono text-xs text-white/70">
            loading vision model…
          </div>
        )}

        {mode === "camera" && (
          <div className="absolute left-4 top-4 rounded-md border border-white/10 bg-black/50 px-3 py-2 font-mono text-[11px] text-white backdrop-blur">
            <p className="text-white/50">HAND {detected ? "DETECTED" : "NOT DETECTED"}</p>
            {detected && (
              <>
                <p className="text-white/50">21 LANDMARKS</p>
                <p className="text-white/50">CONFIDENCE {Math.round(confidence * 100)}%</p>
              </>
            )}
            <p className="mt-1 text-white/40">local inference — nothing uploaded</p>
          </div>
        )}

        {mode === "pointer" && (
          <div className="absolute left-4 top-4 rounded-md border border-white/10 bg-black/50 px-3 py-2 font-mono text-[11px] text-white/50 backdrop-blur">
            POINTER MODE — camera not in use
          </div>
        )}

        {(mode === "camera" || mode === "pointer") && (
          <button
            type="button"
            onClick={() => {
              stopCamera();
              trailRef.current = [];
              setMode("idle");
            }}
            className="absolute bottom-4 right-4 rounded border border-white/20 bg-black/50 px-3 py-1.5 font-mono text-[10px] tracking-wide text-white/80 backdrop-blur hover:border-white/40 hover:text-white"
          >
            {mode === "camera" ? "STOP CAMERA" : "EXIT POINTER MODE"}
          </button>
        )}
      </div>
    </div>
  );
}
