"use client";

import { useRef, useEffect, useMemo } from "react";
import type { TelemetryData } from "@/lib/types";

interface Props {
  data: TelemetryData;
  currentTime: number;
  followDriver: string | null;
}

function interpolateXY(frames: { t: number; x: number; y: number }[], t: number) {
  if (frames.length === 0) return null;
  if (t <= frames[0].t) return { x: frames[0].x, y: frames[0].y };
  if (t >= frames[frames.length - 1].t) {
    const last = frames[frames.length - 1];
    return { x: last.x, y: last.y };
  }
  let lo = 0, hi = frames.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid; else hi = mid;
  }
  const f0 = frames[lo], f1 = frames[hi];
  const alpha = (t - f0.t) / (f1.t - f0.t);
  return { x: f0.x + (f1.x - f0.x) * alpha, y: f0.y + (f1.y - f0.y) * alpha };
}

export default function Minimap({ data, currentTime, followDriver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const SIZE = 190;

  const { scale, offX, offY } = useMemo(() => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of data.track_points) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const pad = 0.88;
    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;
    const sc = (SIZE * pad) / Math.max(rangeX, rangeY);
    const ox = (SIZE - rangeX * sc) / 2 - minX * sc;
    const oy = (SIZE - rangeY * sc) / 2 - minY * sc;
    return { scale: sc, offX: ox, offY: oy };
  }, [data.track_points]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const toC = (x: number, y: number): [number, number] => [
      offX + x * scale,
      SIZE - (offY + y * scale), // flip Y axis
    ];

    ctx.clearRect(0, 0, SIZE, SIZE);

    // Track outline (wide ribbon for visibility)
    ctx.beginPath();
    let first = true;
    for (const [x, y] of data.track_points) {
      const [cx, cy] = toC(x, y);
      if (first) { ctx.moveTo(cx, cy); first = false; }
      else ctx.lineTo(cx, cy);
    }
    ctx.closePath();
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 6;
    ctx.stroke();
    // Inner fill
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Kerb hint
    ctx.strokeStyle = "#cc0000";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Car dots
    for (const driver of data.drivers) {
      const pos = interpolateXY(driver.frames, currentTime);
      if (!pos) continue;
      const [cx, cy] = toC(pos.x, pos.y);
      const isFollowed = followDriver === driver.code;

      ctx.beginPath();
      ctx.arc(cx, cy, isFollowed ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = driver.color || "#ffffff";
      ctx.fill();

      if (isFollowed) {
        // Highlight ring
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.strokeStyle = driver.color || "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Driver code label
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 8px monospace";
        ctx.fillText(driver.code, cx + 8, cy + 3);
      }
    }
  });

  return (
    <div
      className="absolute bottom-20 right-3 rounded-xl overflow-hidden border border-[#2d2d3d]"
      style={{ background: "rgba(8, 8, 20, 0.88)", width: SIZE, height: SIZE }}
    >
      <canvas ref={canvasRef} width={SIZE} height={SIZE} />
      <div className="absolute top-1 left-2 text-[9px] text-[#555] font-mono uppercase tracking-widest">
        minimap
      </div>
    </div>
  );
}
