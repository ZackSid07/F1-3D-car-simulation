"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { TelemetryData } from "@/lib/types";
import PlaybackControls from "./PlaybackControls";
import Minimap from "./Minimap";

// Lazy-load the 3D scene (requires browser WebGL)
const Scene = dynamic(() => import("./Scene"), { ssr: false });

interface Props {
  data: TelemetryData;
}

export default function RaceViewer({ data }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [followDriver, setFollowDriver] = useState<string | null>(null);

  const startTimeRef = useRef<number | null>(null);
  const pausedAtRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const totalDuration = data.total_duration;

  // Start from first frame's time
  const firstTime = data.drivers[0]?.frames[0]?.t ?? 0;

  useEffect(() => {
    setCurrentTime(firstTime);
    pausedAtRef.current = firstTime;
  }, [data]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    const tick = (now: number) => {
      if (startTimeRef.current === null) {
        startTimeRef.current = now - (pausedAtRef.current - firstTime) * 1000 / playbackSpeed;
      }
      const elapsed = ((now - startTimeRef.current) * playbackSpeed) / 1000;
      const t = firstTime + elapsed;
      const lastTime = data.drivers[0]?.frames[data.drivers[0].frames.length - 1]?.t ?? totalDuration;

      if (t >= lastTime) {
        setCurrentTime(lastTime);
        setIsPlaying(false);
        return;
      }
      setCurrentTime(t);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [isPlaying, playbackSpeed, firstTime, data, totalDuration]);

  const handlePlayPause = () => {
    if (isPlaying) {
      pausedAtRef.current = currentTime;
      startTimeRef.current = null;
    } else {
      startTimeRef.current = null;
      pausedAtRef.current = currentTime;
    }
    setIsPlaying((p) => !p);
  };

  const handleRewind = () => {
    setIsPlaying(false);
    setCurrentTime(firstTime);
    pausedAtRef.current = firstTime;
    startTimeRef.current = null;
  };

  const handleScrub = (t: number) => {
    setCurrentTime(t);
    pausedAtRef.current = t;
    startTimeRef.current = null;
  };

  const handleSpeedChange = (s: number) => {
    pausedAtRef.current = currentTime;
    startTimeRef.current = null;
    setPlaybackSpeed(s);
  };

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-2xl overflow-hidden bg-[#080810]">
      <Scene data={data} currentTime={currentTime} followDriver={followDriver} />
      <Minimap data={data} currentTime={currentTime} followDriver={followDriver} />
      <PlaybackControls
        isPlaying={isPlaying}
        currentTime={currentTime - firstTime}
        totalDuration={totalDuration}
        playbackSpeed={playbackSpeed}
        drivers={data.drivers}
        followDriver={followDriver}
        onPlayPause={handlePlayPause}
        onRewind={handleRewind}
        onSpeedChange={handleSpeedChange}
        onScrub={(t) => handleScrub(t + firstTime)}
        onFollowDriver={setFollowDriver}
      />
    </div>
  );
}
