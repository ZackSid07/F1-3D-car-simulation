"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { DriverTelemetry } from "@/lib/types";

interface Props {
  drivers: DriverTelemetry[];
  currentTime: number;
  fps: number;
  followDriver: string | null;
}

function interpolatePosition(frames: { t: number; x: number; y: number; z: number }[], t: number) {
  if (frames.length === 0) return { x: 0, y: 0, z: 0 };
  if (t <= frames[0].t) return { x: frames[0].x, y: frames[0].y, z: frames[0].z };
  if (t >= frames[frames.length - 1].t) {
    const last = frames[frames.length - 1];
    return { x: last.x, y: last.y, z: last.z };
  }
  let lo = 0, hi = frames.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid; else hi = mid;
  }
  const f0 = frames[lo], f1 = frames[hi];
  const alpha = (t - f0.t) / (f1.t - f0.t);
  return {
    x: f0.x + (f1.x - f0.x) * alpha,
    y: f0.y + (f1.y - f0.y) * alpha,
    z: f0.z + (f1.z - f0.z) * alpha,
  };
}

interface SingleCarProps {
  driver: DriverTelemetry;
  currentTime: number;
  isFollowed: boolean;
  color: THREE.Color;
}

/**
 * F1 car model proportional to the 50m-wide track ribbon (TRACK_HALF=25m).
 * Body ~10m wide × 24m long — appears as ~20% of track width, matching
 * the visual proportions seen in Formula Addict YouTube videos.
 */
function CarDetail({ color }: { color: string }) {
  const mat = <meshLambertMaterial color={color} />;
  const dark = <meshLambertMaterial color="#111111" />;
  const tire = <meshLambertMaterial color="#1a1a1a" />;
  const carbon = <meshLambertMaterial color="#222233" />;

  return (
    <group>
      {/* ── MAIN BODY ── */}
      <mesh castShadow position={[0, 2, 0]}>
        <boxGeometry args={[10, 3, 24]} />
        {mat}
      </mesh>

      {/* Nose cone */}
      <mesh castShadow position={[0, 1.5, 14]}>
        <boxGeometry args={[5, 2, 7]} />
        {mat}
      </mesh>

      {/* Cockpit/halo surround */}
      <mesh castShadow position={[0, 5, -1]}>
        <boxGeometry args={[7, 2, 8]} />
        {mat}
      </mesh>

      {/* Halo */}
      <mesh position={[0, 6.5, -1]}>
        <boxGeometry args={[0.8, 1.5, 7]} />
        {dark}
      </mesh>

      {/* Engine cover */}
      <mesh castShadow position={[0, 5.5, -5]}>
        <boxGeometry args={[4, 2, 6]} />
        {mat}
      </mesh>

      {/* ── FRONT WING ── */}
      <mesh castShadow position={[0, 0.5, 19]}>
        <boxGeometry args={[25, 0.8, 3.5]} />
        {mat}
      </mesh>
      {/* Front wing endplates */}
      <mesh position={[13, 1.5, 18.5]}>
        <boxGeometry args={[0.8, 3, 5]} />
        {mat}
      </mesh>
      <mesh position={[-13, 1.5, 18.5]}>
        <boxGeometry args={[0.8, 3, 5]} />
        {mat}
      </mesh>

      {/* ── REAR WING ── */}
      <mesh castShadow position={[0, 9, -13]}>
        <boxGeometry args={[20, 0.8, 3.2]} />
        {mat}
      </mesh>
      {/* DRS element */}
      <mesh position={[0, 10.5, -13]}>
        <boxGeometry args={[18, 0.6, 2.2]} />
        {mat}
      </mesh>
      {/* Rear wing endplates */}
      <mesh position={[10.5, 6.5, -13]}>
        <boxGeometry args={[0.8, 5, 4.5]} />
        {mat}
      </mesh>
      <mesh position={[-10.5, 6.5, -13]}>
        <boxGeometry args={[0.8, 5, 4.5]} />
        {mat}
      </mesh>

      {/* ── SIDEPODS ── */}
      <mesh castShadow position={[7, 1.8, -2]}>
        <boxGeometry args={[4, 3, 12]} />
        {mat}
      </mesh>
      <mesh castShadow position={[-7, 1.8, -2]}>
        <boxGeometry args={[4, 3, 12]} />
        {mat}
      </mesh>

      {/* ── FLOOR ── */}
      <mesh position={[0, -0.3, -2]}>
        <boxGeometry args={[18, 0.6, 16]} />
        {dark}
      </mesh>

      {/* Diffuser */}
      <mesh castShadow position={[0, 1, -15]}>
        <boxGeometry args={[16, 3, 4]} />
        {dark}
      </mesh>

      {/* ── FRONT WHEELS ── */}
      <mesh castShadow position={[13, 3, 12]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[3.8, 3.8, 5, 16]} />
        {tire}
      </mesh>
      <mesh castShadow position={[-13, 3, 12]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[3.8, 3.8, 5, 16]} />
        {tire}
      </mesh>

      {/* ── REAR WHEELS (wider) ── */}
      <mesh castShadow position={[13, 3.5, -10]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[4.5, 4.5, 6, 16]} />
        {tire}
      </mesh>
      <mesh castShadow position={[-13, 3.5, -10]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[4.5, 4.5, 6, 16]} />
        {tire}
      </mesh>

      {/* Front axle */}
      <mesh position={[0, 3, 12]}>
        <boxGeometry args={[26, 1.2, 1.5]} />
        {dark}
      </mesh>
      {/* Rear axle */}
      <mesh position={[0, 3.5, -10]}>
        <boxGeometry args={[26, 1.2, 1.5]} />
        {dark}
      </mesh>
    </group>
  );
}

function SingleCar({ driver, currentTime, isFollowed, color }: SingleCarProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const glowRef = useRef<THREE.Mesh>(null!);
  const prevPos = useRef<{ x: number; z: number } | null>(null);
  const smoothPos = useRef<{ x: number; z: number; elev: number } | null>(null);
  const { camera } = useThree();

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    // FastF1: pos.x → Three.js X, pos.y → Three.js Z, pos.z → elevation → Three.js Y
    const pos = interpolatePosition(driver.frames, currentTime);

    // Initialise smooth pos on first frame
    if (!smoothPos.current) smoothPos.current = { x: pos.x, z: pos.y, elev: pos.z };

    // Lerp toward target for silky-smooth movement between 10Hz telemetry samples
    const lerpF = Math.min(1, delta * 18);
    smoothPos.current.x += (pos.x - smoothPos.current.x) * lerpF;
    smoothPos.current.z += (pos.y - smoothPos.current.z) * lerpF;
    smoothPos.current.elev += (pos.z - smoothPos.current.elev) * lerpF;

    // Car Y = track elevation + small offset above surface
    const carY = smoothPos.current.elev + 4;
    groupRef.current.position.set(smoothPos.current.x, carY, smoothPos.current.z);

    // Glow sphere: always ~1.4% of camera distance so car is visible at any zoom
    if (glowRef.current) {
      const dist = camera.position.distanceTo(groupRef.current.position);
      const r = Math.max(12, Math.min(55, dist * 0.014));
      glowRef.current.scale.setScalar(r);
    }

    // Smooth rotation to face direction of travel
    if (prevPos.current) {
      const dx = smoothPos.current.x - prevPos.current.x;
      const dz = smoothPos.current.z - prevPos.current.z;
      if (Math.abs(dx) > 0.1 || Math.abs(dz) > 0.1) {
        const targetAngle = Math.atan2(dx, dz);
        let diff = targetAngle - groupRef.current.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        groupRef.current.rotation.y += diff * Math.min(1, delta * 10);
      }
    }
    prevPos.current = { x: smoothPos.current.x, z: smoothPos.current.z };

    // ── Camera follow ── OrbitControls disabled in Scene.tsx when isFollowed=true
    if (isFollowed) {
      const angle = groupRef.current.rotation.y;
      const followDist = 200;  // metres behind car
      const followH = 100;     // metres above car
      const behindX = smoothPos.current.x - Math.sin(angle) * followDist;
      const behindZ = smoothPos.current.z - Math.cos(angle) * followDist;
      camera.position.lerp(
        new THREE.Vector3(behindX, carY + followH, behindZ),
        Math.min(1, delta * 2.5)
      );
      camera.lookAt(smoothPos.current.x, carY + 5, smoothPos.current.z);
    }
  });

  const colorHex = `#${color.getHexString()}`;

  return (
    <group ref={groupRef}>
      {/* Glow sphere — always visible regardless of zoom level */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color={colorHex} transparent opacity={0.88} />
      </mesh>

      {/* Detailed 3D car — visible when following close */}
      <CarDetail color={colorHex} />
    </group>
  );
}

export default function Cars({ drivers, currentTime, fps, followDriver }: Props) {
  return (
    <>
      {drivers.map((driver) => {
        const color = new THREE.Color(driver.color || "#aaaaaa");
        return (
          <SingleCar
            key={driver.code}
            driver={driver}
            currentTime={currentTime}
            isFollowed={followDriver === driver.code}
            color={color}
          />
        );
      })}
    </>
  );
}
