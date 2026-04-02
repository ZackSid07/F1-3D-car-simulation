"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import { Suspense } from "react";
import Track from "./Track";
import Cars from "./Cars";
import type { TelemetryData } from "@/lib/types";

interface Props {
  data: TelemetryData;
  currentTime: number;
  followDriver: string | null;
}

export default function Scene({ data, currentTime, followDriver }: Props) {
  return (
    <Canvas
      // Slight angle overhead — same framing as Formula Addict videos
      camera={{ position: [0, 2600, 700], fov: 62, near: 1, far: 100000 }}
      gl={{ antialias: true, alpha: false }}
      style={{ background: "#08080f" }}
      shadows
    >
      <color attach="background" args={["#08080f"]} />
      {/* Fog starts far away so the full track is always visible */}
      <fog attach="fog" args={["#08080f", 15000, 50000]} />

      {/* ── LIGHTING ── */}
      {/* Bright ambient so dark asphalt is still legible */}
      <ambientLight intensity={1.8} />
      {/* Main overhead sun-like light for shadows */}
      <directionalLight
        position={[1500, 5000, 2000]}
        intensity={3}
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-near={1}
        shadow-camera-far={25000}
        shadow-camera-left={-6000}
        shadow-camera-right={6000}
        shadow-camera-top={6000}
        shadow-camera-bottom={-6000}
      />
      {/* Cool fill from opposite direction */}
      <hemisphereLight args={["#445566", "#000000", 0.8]} />

      {/* Stars outside the track */}
      <Stars radius={40000} depth={500} count={5000} factor={10} saturation={0} fade />

      {/* Large ground plane — dark desert for Bahrain atmosphere */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow>
        <planeGeometry args={[100000, 100000]} />
        <meshLambertMaterial color="#080810" />
      </mesh>

      <Suspense fallback={null}>
        <Track trackPoints={data.track_points} />
        <Cars
          drivers={data.drivers}
          currentTime={currentTime}
          fps={data.fps}
          followDriver={followDriver}
        />
      </Suspense>

      {/*
        OrbitControls:
        • Enabled in Free Camera mode (followDriver = null)
        • Disabled when following a car — Cars.tsx takes over the camera via useFrame
      */}
      <OrbitControls
        makeDefault
        enabled={!followDriver}
        enableDamping
        dampingFactor={0.04}
        minDistance={300}
        maxDistance={25000}
        maxPolarAngle={Math.PI / 2.05}
        target={[0, 0, 0]}
      />
    </Canvas>
  );
}
