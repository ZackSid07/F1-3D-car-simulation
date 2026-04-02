"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { getTelemetry } from "@/lib/api";
import type { TelemetryData } from "@/lib/types";

const RaceViewer = dynamic(() => import("@/components/RaceViewer"), { ssr: false });

export default function RacePage() {
  const params = useParams();
  const year = parseInt(params.year as string, 10);
  const round = parseInt(params.round as string, 10);

  const [data, setData] = useState<TelemetryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [loadMessage, setLoadMessage] = useState("Loading session data…");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      // Show progressive messages since FastF1 can take 30-90s on first load
      const msgs = [
        "Connecting to F1 data servers…",
        "Downloading telemetry data… (this may take up to 60 seconds on first load)",
        "Processing car position data…",
        "Building 3D track geometry…",
        "Almost ready…",
      ];
      let idx = 0;
      const interval = setInterval(() => {
        if (idx < msgs.length - 1) idx++;
        if (!cancelled) setLoadMessage(msgs[idx]);
      }, 8000);

      try {
        const telemetry = await getTelemetry(year, round);
        if (!cancelled) {
          setData(telemetry);
          setLoading(false);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message ?? "Failed to load telemetry data");
          setLoading(false);
        }
      } finally {
        clearInterval(interval);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [year, round]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <header className="bg-[#0a0a0f]/90 backdrop-blur-md border-b border-[#1e1e2e] px-4 py-3 flex items-center gap-4">
        <Link href="/" className="w-8 h-8 bg-[#e10600] rounded-lg flex items-center justify-center text-white font-black text-sm">
          F1
        </Link>
        <div className="flex-1">
          {data ? (
            <div>
              <h1 className="text-sm font-bold text-white">{data.race_name}</h1>
              <p className="text-xs text-[#6b7280]">{year} · Round {round} · {data.drivers.length} drivers</p>
            </div>
          ) : (
            <div className="h-4 w-48 bg-[#1e1e2e] rounded animate-pulse" />
          )}
        </div>
        <Link
          href={`/search?q=${encodeURIComponent(`race ${year} round ${round}`)}`}
          className="text-xs text-[#6b7280] hover:text-white transition-colors"
        >
          ← Back to results
        </Link>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col lg:flex-row">
        {/* 3D Viewer */}
        <div className="flex-1 relative min-h-[60vh] lg:min-h-0">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#080810]">
              <div className="w-14 h-14 border-4 border-[#e10600] border-t-transparent rounded-full spin-slow" />
              <p className="text-[#9ca3af] text-sm text-center max-w-xs px-4">{loadMessage}</p>
              <p className="text-[#4b5563] text-xs text-center max-w-xs px-4">
                FastF1 downloads real telemetry data from F1 servers. Subsequent loads are instant thanks to caching.
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#080810] px-4">
              <div className="text-4xl">⚠️</div>
              <p className="text-red-400 text-center text-sm">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="text-xs text-[#e10600] hover:text-white transition-colors"
              >
                Retry
              </button>
            </div>
          )}

          {data && !loading && (
            <div className="w-full h-full" style={{ minHeight: "60vh" }}>
              <RaceViewer data={data} />
            </div>
          )}
        </div>

        {/* Sidebar: Driver list */}
        {data && !loading && (
          <aside className="lg:w-72 border-t lg:border-t-0 lg:border-l border-[#1e1e2e] bg-[#0a0a0f] p-4 overflow-y-auto">
            <h3 className="text-sm font-bold text-white mb-3">Drivers ({data.drivers.length})</h3>
            <div className="space-y-2">
              {data.drivers.map((driver) => (
                <div
                  key={driver.code}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#12121a] border border-[#1e1e2e] hover:border-[#2d2d3d] transition-colors"
                >
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ background: driver.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono font-bold text-white">{driver.code}</div>
                    <div className="text-xs text-[#6b7280] truncate">{driver.name}</div>
                  </div>
                  <div className="text-xs text-[#4b5563] text-right flex-shrink-0">
                    {driver.team.split(" ").slice(-1)[0]}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3 rounded-xl bg-[#12121a] border border-[#1e1e2e]">
              <p className="text-xs text-[#6b7280]">
                <strong className="text-white">Camera:</strong> Drag to orbit · Scroll to zoom · Right-click to pan
              </p>
              <p className="text-xs text-[#6b7280] mt-2">
                <strong className="text-white">Follow cam:</strong> Select a driver in the controls below the 3D view
              </p>
            </div>
          </aside>
        )}
      </main>
    </div>
  );
}
