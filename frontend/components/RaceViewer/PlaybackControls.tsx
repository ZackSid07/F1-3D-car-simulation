"use client";

import { useState } from "react";
import type { DriverTelemetry } from "@/lib/types";

interface Props {
  isPlaying: boolean;
  currentTime: number;
  totalDuration: number;
  playbackSpeed: number;
  drivers: DriverTelemetry[];
  followDriver: string | null;
  onPlayPause: () => void;
  onRewind: () => void;
  onSpeedChange: (s: number) => void;
  onScrub: (t: number) => void;
  onFollowDriver: (code: string | null) => void;
}

const SPEEDS = [0.5, 1, 2, 5, 10];

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function PlaybackControls({
  isPlaying, currentTime, totalDuration, playbackSpeed,
  drivers, followDriver,
  onPlayPause, onRewind, onSpeedChange, onScrub, onFollowDriver,
}: Props) {
  const [showDrivers, setShowDrivers] = useState(false);
  const progress = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4">
      {/* Timeline scrubber */}
      <div className="mb-3 px-1">
        <input
          type="range"
          min={0}
          max={totalDuration}
          step={0.1}
          value={currentTime}
          onChange={(e) => onScrub(parseFloat(e.target.value))}
          className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
          style={{
            background: `linear-gradient(to right, #e10600 ${progress}%, #2d2d3d ${progress}%)`,
          }}
        />
        <div className="flex justify-between mt-1 text-xs text-[#6b7280]">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(totalDuration)}</span>
        </div>
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Rewind */}
        <button
          onClick={onRewind}
          className="p-2 rounded-lg bg-[#1a1a2e] hover:bg-[#2d2d3d] text-white transition-colors"
          title="Rewind to start"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
          </svg>
        </button>

        {/* Play/Pause */}
        <button
          onClick={onPlayPause}
          className="p-2.5 rounded-xl bg-[#e10600] hover:bg-[#c00500] text-white transition-colors shadow-lg"
        >
          {isPlaying ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        {/* Speed selector */}
        <div className="flex items-center gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                playbackSpeed === s
                  ? "bg-[#e10600] text-white"
                  : "bg-[#1a1a2e] text-[#9ca3af] hover:text-white"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Driver follow selector */}
        <div className="relative">
          <button
            onClick={() => setShowDrivers(!showDrivers)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1a1a2e] hover:bg-[#2d2d3d] text-xs text-white transition-colors"
          >
            <svg className="w-3.5 h-3.5 text-[#6b7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            {followDriver ?? "Free Camera"}
          </button>

          {showDrivers && (
            <div className="absolute bottom-full right-0 mb-2 bg-[#12121a] border border-[#1e1e2e] rounded-xl overflow-hidden shadow-2xl w-44 max-h-64 overflow-y-auto">
              <button
                onClick={() => { onFollowDriver(null); setShowDrivers(false); }}
                className="w-full text-left px-4 py-2.5 text-xs text-[#9ca3af] hover:bg-[#1a1a2e] hover:text-white transition-colors"
              >
                Free Camera
              </button>
              {drivers.map((d) => (
                <button
                  key={d.code}
                  onClick={() => { onFollowDriver(d.code); setShowDrivers(false); }}
                  className="w-full text-left px-4 py-2.5 text-xs hover:bg-[#1a1a2e] transition-colors flex items-center gap-2"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: d.color }}
                  />
                  <span className="font-mono text-white">{d.code}</span>
                  <span className="text-[#6b7280] truncate">{d.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
