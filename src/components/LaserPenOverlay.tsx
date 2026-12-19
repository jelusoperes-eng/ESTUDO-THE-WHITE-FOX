import React, { useCallback, useEffect, useRef } from 'react';

export type LaserColorId = 'azul' | 'vermelho' | 'rosa' | 'verde' | 'amarelo';

export interface LaserColorOption {
  id: LaserColorId;
  label: string;
  stroke: string;
  glow: string;
  core: string;
}

export const LASER_COLOR_OPTIONS: LaserColorOption[] = [
  {
    id: 'azul',
    label: 'Azul',
    stroke: '#3B82F6',
    glow: 'rgba(59, 130, 246, 0.9)',
    core: '#DBEAFE',
  },
  {
    id: 'vermelho',
    label: 'Vermelho',
    stroke: '#EF4444',
    glow: 'rgba(239, 68, 68, 0.9)',
    core: '#FEE2E2',
  },
  {
    id: 'rosa',
    label: 'Rosa',
    stroke: '#EC4899',
    glow: 'rgba(236, 72, 153, 0.9)',
    core: '#FCE7F3',
  },
  {
    id: 'verde',
    label: 'Verde',
    stroke: '#22C55E',
    glow: 'rgba(34, 197, 94, 0.9)',
    core: '#DCFCE7',
  },
  {
    id: 'amarelo',
    label: 'Amarelo',
    stroke: '#FACC15',
    glow: 'rgba(250, 204, 21, 0.92)',
    core: '#FEF9C3',
  },
];

export const DEFAULT_LASER_COLOR: LaserColorId = 'vermelho';
export const LASER_COLOR_STORAGE_KEY = 'tutor_fox_laser_color_v1';

export function getLaserColorConfig(id: LaserColorId): LaserColorOption {
  return LASER_COLOR_OPTIONS.find((c) => c.id === id) || LASER_COLOR_OPTIONS[1];
}

export function loadSavedLaserColor(): LaserColorId {
  try {
    const raw = window.localStorage.getItem(LASER_COLOR_STORAGE_KEY);
    if (raw && LASER_COLOR_OPTIONS.some((c) => c.id === raw)) {
      return raw as LaserColorId;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_LASER_COLOR;
}

export function saveLaserColor(color: LaserColorId): void {
  try {
    window.localStorage.setItem(LASER_COLOR_STORAGE_KEY, color);
  } catch {
    // Ignore storage access errors
  }
}

interface LaserPoint {
  x: number;
  y: number;
  t: number;
  color: LaserColorOption;
}

interface LaserStroke {
  points: LaserPoint[];
}

const STROKE_TTL_MS = 5000;
const FADE_START_RATIO = 0.25; // Keep full intensity briefly, then fade smoothly until 5s

interface LaserPenOverlayProps {
  enabled: boolean;
  color: LaserColorId;
  onRequestDisable?: () => void;
}

export const LaserPenOverlay: React.FC<LaserPenOverlayProps> = ({
  enabled,
  color,
  onRequestDisable,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<LaserStroke[]>([]);
  const activeStrokeByPointerRef = useRef<Map<number, LaserStroke>>(new Map());
  const activeTipRef = useRef<{ x: number; y: number; color: LaserColorOption } | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const colorRef = useRef<LaserColorOption>(getLaserColorConfig(color));
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 0, h: 0, dpr: 1 });

  useEffect(() => {
    colorRef.current = getLaserColorConfig(color);
  }, [color]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    sizeRef.current = { w, h, dpr };
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }, []);

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      rafIdRef.current = null;
      return;
    }

    const now = performance.now();
    const { w, h } = sizeRef.current;
    ctx.clearRect(0, 0, w, h);

    // Prune expired points and strokes
    const survivingStrokes: LaserStroke[] = [];
    for (const stroke of strokesRef.current) {
      const alive = stroke.points.filter((pt) => now - pt.t < STROKE_TTL_MS);
      if (alive.length > 0) {
        stroke.points = alive;
        survivingStrokes.push(stroke);
      }
    }
    strokesRef.current = survivingStrokes;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const stroke of survivingStrokes) {
      const pts = stroke.points;
      if (pts.length === 1) {
        const pt = pts[0];
        const ageRatio = Math.min(1, Math.max(0, (now - pt.t) / STROKE_TTL_MS));
        const fadeProgress =
          ageRatio <= FADE_START_RATIO
            ? 0
            : (ageRatio - FADE_START_RATIO) / (1 - FADE_START_RATIO);
        const alpha = Math.pow(1 - fadeProgress, 1.4);
        if (alpha <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = pt.color.glow;
        ctx.shadowBlur = 16;
        ctx.fillStyle = pt.color.stroke;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 4;
        ctx.fillStyle = pt.color.core;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const ageRatio = Math.min(1, Math.max(0, (now - p1.t) / STROKE_TTL_MS));
        const fadeProgress =
          ageRatio <= FADE_START_RATIO
            ? 0
            : (ageRatio - FADE_START_RATIO) / (1 - FADE_START_RATIO);
        const alpha = Math.pow(1 - fadeProgress, 1.45);
        if (alpha <= 0.01) continue;

        const segColor = p1.color;
        const glowWidth = 7.5 * (0.45 + 0.55 * alpha);
        const mainWidth = 4.2 * (0.5 + 0.5 * alpha);
        const coreWidth = 1.9 * (0.5 + 0.5 * alpha);

        // Outer laser glow halo
        ctx.save();
        ctx.globalAlpha = alpha * 0.45;
        ctx.strokeStyle = segColor.stroke;
        ctx.shadowColor = segColor.glow;
        ctx.shadowBlur = 18;
        ctx.lineWidth = glowWidth;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();

        // Main laser beam
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        ctx.strokeStyle = segColor.stroke;
        ctx.shadowColor = segColor.glow;
        ctx.shadowBlur = 10;
        ctx.lineWidth = mainWidth;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();

        // Bright white-tinted laser core
        ctx.save();
        ctx.globalAlpha = alpha * 0.95;
        ctx.strokeStyle = segColor.core;
        ctx.lineWidth = coreWidth;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Active pointer tip glow dot while pressing/dragging
    const tip = activeTipRef.current;
    if (tip) {
      ctx.save();
      ctx.shadowColor = tip.color.glow;
      ctx.shadowBlur = 22;
      ctx.fillStyle = tip.color.stroke;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const hasMore = survivingStrokes.length > 0 || activeTipRef.current !== null;
    if (hasMore) {
      rafIdRef.current = window.requestAnimationFrame(renderFrame);
    } else {
      rafIdRef.current = null;
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafIdRef.current === null) {
      rafIdRef.current = window.requestAnimationFrame(renderFrame);
    }
  }, [renderFrame]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [resizeCanvas]);

  useEffect(() => {
    if (!enabled) {
      activeStrokeByPointerRef.current.clear();
      activeTipRef.current = null;
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onRequestDisable?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onRequestDisable]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!enabled) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    const currentColor = colorRef.current;
    const stroke: LaserStroke = {
      points: [{ x: e.clientX, y: e.clientY, t: performance.now(), color: currentColor }],
    };
    strokesRef.current.push(stroke);
    activeStrokeByPointerRef.current.set(e.pointerId, stroke);
    activeTipRef.current = { x: e.clientX, y: e.clientY, color: currentColor };
    ensureLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!enabled) return;
    const stroke = activeStrokeByPointerRef.current.get(e.pointerId);
    if (!stroke) return;
    e.preventDefault();

    const now = performance.now();
    const currentColor = colorRef.current;
    const coalesced =
      typeof e.nativeEvent.getCoalescedEvents === 'function'
        ? e.nativeEvent.getCoalescedEvents()
        : null;

    if (coalesced && coalesced.length > 0) {
      for (const ev of coalesced) {
        const last = stroke.points[stroke.points.length - 1];
        if (!last || Math.hypot(ev.clientX - last.x, ev.clientY - last.y) >= 1.2) {
          stroke.points.push({ x: ev.clientX, y: ev.clientY, t: now, color: currentColor });
        }
      }
    } else {
      const last = stroke.points[stroke.points.length - 1];
      if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) >= 1.2) {
        stroke.points.push({ x: e.clientX, y: e.clientY, t: now, color: currentColor });
      }
    }

    activeTipRef.current = { x: e.clientX, y: e.clientY, color: currentColor };
    ensureLoop();
  };

  const endPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeStrokeByPointerRef.current.has(e.pointerId)) {
      activeStrokeByPointerRef.current.delete(e.pointerId);
      if (activeStrokeByPointerRef.current.size === 0) {
        activeTipRef.current = null;
      }
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      ensureLoop();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      className={
        enabled
          ? 'fixed inset-0 z-[35] pointer-events-auto touch-none cursor-crosshair select-none'
          : 'fixed inset-0 z-[35] pointer-events-none select-none'
      }
    />
  );
};
