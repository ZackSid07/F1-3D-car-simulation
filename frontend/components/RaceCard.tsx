"use client";

import Link from "next/link";
import type { RaceSummary } from "@/lib/types";

interface Props {
  race: RaceSummary;
  index: number;
}

const FLAG_MAP: Record<string, string> = {
  monaco: "🇲🇨", silverstone: "🇬🇧", monza: "🇮🇹", spa: "🇧🇪",
  suzuka: "🇯🇵", bahrain: "🇧🇭", albert_park: "🇦🇺", baku: "🇦🇿",
  miami: "🇺🇸", las_vegas: "🇺🇸", singapore: "🇸🇬", hungaroring: "🇭🇺",
  zandvoort: "🇳🇱", barcelona: "🇪🇸", red_bull_ring: "🇦🇹", imola: "🇮🇹",
  sao_paulo: "🇧🇷", mexico: "🇲🇽", austin: "🇺🇸", abu_dhabi: "🇦🇪",
  jeddah: "🇸🇦", qatar: "🇶🇦", shanghai: "🇨🇳", nurburgring: "🇩🇪",
  hockenheim: "🇩🇪", istanbul: "🇹🇷", portimao: "🇵🇹", mugello: "🇮🇹",
};

function getFlag(circuitId: string) {
  return FLAG_MAP[circuitId.toLowerCase()] ?? "🏁";
}

function formatDate(dateStr: string) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return dateStr;
  }
}

export default function RaceCard({ race, index }: Props) {
  return (
    <div className="race-card bg-[#12121a] border border-[#1e1e2e] rounded-2xl p-5 hover:border-[#2d2d3d] transition-all duration-200 hover:shadow-xl hover:shadow-black/40 group">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{getFlag(race.circuit_id)}</span>
          <div>
            <h3 className="font-bold text-white text-base leading-tight">{race.race_name}</h3>
            <p className="text-[#6b7280] text-xs mt-0.5">
              {race.circuit_name} · {formatDate(race.date)}
            </p>
          </div>
        </div>
        <span className="text-xs text-[#6b7280] bg-[#0a0a0f] px-2 py-1 rounded-lg border border-[#1e1e2e] flex-shrink-0">
          {race.year}
        </span>
      </div>

      {/* Podium */}
      {race.podium.length > 0 && (
        <div className="flex gap-2 mb-3">
          {["🥇", "🥈", "🥉"].map((medal, i) => (
            race.podium[i] && (
              <span key={i} className="text-xs bg-[#0a0a0f] border border-[#1e1e2e] px-2.5 py-1 rounded-lg text-[#d1d5db] font-mono">
                {medal} {race.podium[i]}
              </span>
            )
          ))}
        </div>
      )}

      {/* AI Summary */}
      <p className="text-sm text-[#9ca3af] leading-relaxed mb-4 line-clamp-3">
        {race.ai_summary}
      </p>

      {/* Footer */}
      <div className="flex items-center gap-2">
        {race.has_telemetry ? (
          <Link
            href={`/race/${race.year}/${race.round}`}
            className="flex items-center gap-2 bg-[#e10600] hover:bg-[#c00500] text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors shadow-lg shadow-red-900/20"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Watch 3D Simulation
          </Link>
        ) : (
          <span
            className="flex items-center gap-2 bg-[#1a1a2e] text-[#4b5563] text-xs font-semibold px-4 py-2 rounded-xl cursor-not-allowed"
            title="3D simulation requires telemetry data, available from 2018 onwards"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            3D unavailable (pre-2018)
          </span>
        )}
      </div>
    </div>
  );
}
