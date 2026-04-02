"use client";

import { useMemo } from "react";
import * as THREE from "three";

interface Props {
  trackPoints: [number, number, number][];
}

/**
 * Build a flat ribbon geometry along an array of 3D points.
 * halfWidth: distance from centerline to each edge.
 * yOffset: height above y=0.
 * segmentPredicate: if provided, skip segments where it returns false (for kerb stripes).
 */
function buildRibbon(
  pts: THREE.Vector3[],
  halfWidth: number,
  yOffset: number,
  segmentPredicate?: (i: number) => boolean
): THREE.BufferGeometry {
  const n = pts.length;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  // Pre-compute perpendicular direction at each point (in XZ plane)
  const perps: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const dx = next.x - curr.x;
    const dz = next.z - curr.z;
    const len = Math.sqrt(dx * dx + dz * dz) || 1;
    // 90° rotation: (dx,dz) → (dz, -dx)
    perps.push([dz / len, -dx / len]);
  }

  // Two vertices per point: left edge and right edge
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const [px, pz] = perps[i];
    positions.push(
      p.x - px * halfWidth, p.y + yOffset, p.z - pz * halfWidth,  // left
      p.x + px * halfWidth, p.y + yOffset, p.z + pz * halfWidth   // right
    );
    normals.push(0, 1, 0, 0, 1, 0);
  }

  // Triangles connecting consecutive pairs
  for (let i = 0; i < n; i++) {
    if (segmentPredicate && !segmentPredicate(i)) continue;
    const ni = (i + 1) % n;
    const a = i * 2, b = i * 2 + 1;
    const c = ni * 2, d = ni * 2 + 1;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export default function Track({ trackPoints }: Props) {
  const geoms = useMemo(() => {
    if (trackPoints.length < 4) return null;

    // FastF1: X→Three.js X, Y→Three.js Z, Z(elevation)→Three.js Y
    const rawPts = trackPoints.map(([x, y, elev]) => new THREE.Vector3(x, elev ?? 0, y));
    const curve = new THREE.CatmullRomCurve3(rawPts, true, "catmullrom", 0.3);

    // Resample to ~1200 evenly-spaced points (≈5m per segment for a 6km circuit)
    const nSamples = 1200;
    const pts = curve.getSpacedPoints(nSamples);

    // Layout widths (FastF1 coords are in meters)
    // TRACK_HALF=25 → 50m total. Real F1 track is ~15m; 25m gives a safety margin so
    // cars going to the kerb edge still appear within the ribbon, while cars on
    // opposite racing lines (5-15m apart) are visibly spread across the track width.
    const TRACK_HALF  = 25;   // 50 m total asphalt
    const KERB_HALF   = 33;   // 8 m kerb each side
    const RUNOFF_HALF = 50;   // 17 m runoff / concrete surrounds
    const STRIPE      = 3;    // segments per kerb stripe (≈15 m per stripe)

    // Flat asphalt track surface (sits highest so it occludes kerb center)
    const trackGeo   = buildRibbon(pts, TRACK_HALF,  0.20);

    // Kerb alternating stripes — red and white (sit below track surface height)
    const kerbRedGeo = buildRibbon(pts, KERB_HALF, 0.12, (i) => Math.floor(i / STRIPE) % 2 === 0);
    const kerbWhtGeo = buildRibbon(pts, KERB_HALF, 0.12, (i) => Math.floor(i / STRIPE) % 2 === 1);

    // Grey run-off zone around the track
    const runoffGeo  = buildRibbon(pts, RUNOFF_HALF, 0.06);

    // White start/finish line (a narrow band near the origin, ~10 segments long)
    // Find the point closest to (0,0) and add a white stripe there
    let minDist = Infinity, sfIdx = 0;
    for (let i = 0; i < pts.length; i++) {
      const d = pts[i].x * pts[i].x + pts[i].z * pts[i].z;
      if (d < minDist) { minDist = d; sfIdx = i; }
    }
    const sfGeo = buildRibbon(pts, TRACK_HALF, 0.25, (i) => {
      const diff = ((i - sfIdx) + nSamples) % nSamples;
      return diff < 5 || diff > nSamples - 5;
    });

    return { trackGeo, kerbRedGeo, kerbWhtGeo, runoffGeo, sfGeo };
  }, [trackPoints]);

  if (!geoms) return null;
  const { trackGeo, kerbRedGeo, kerbWhtGeo, runoffGeo, sfGeo } = geoms;

  return (
    <group>
      {/* Run-off zone (grey asphalt surrounds) */}
      <mesh geometry={runoffGeo} receiveShadow>
        <meshLambertMaterial color="#2a2a2a" side={THREE.DoubleSide} />
      </mesh>

      {/* Kerb — white base layer */}
      <mesh geometry={kerbWhtGeo} receiveShadow>
        <meshLambertMaterial color="#e8e8e8" side={THREE.DoubleSide} />
      </mesh>

      {/* Kerb — red stripes on top of white */}
      <mesh geometry={kerbRedGeo} receiveShadow>
        <meshLambertMaterial color="#cc0000" side={THREE.DoubleSide} />
      </mesh>

      {/* Main asphalt surface */}
      <mesh geometry={trackGeo} receiveShadow>
        <meshLambertMaterial color="#505050" side={THREE.DoubleSide} />
      </mesh>

      {/* Start/finish line (white stripe) */}
      <mesh geometry={sfGeo}>
        <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
