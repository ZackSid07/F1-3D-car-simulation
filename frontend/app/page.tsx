"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";

const EXAMPLE_QUERIES = [
  "Verstappen vs Perez 2023",
  "Hamilton in Monaco all time",
  "Leclerc vs Piastri 2024",
  "Senna vs Prost 1988",
  "Ferrari 2022 season",
  "Alonso Baku 2023",
];

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("f1_recent_searches");
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch {}
  }, []);

  const handleSubmit = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    try {
      const updated = [trimmed, ...recentSearches.filter((r) => r !== trimmed)].slice(0, 8);
      localStorage.setItem("f1_recent_searches", JSON.stringify(updated));
    } catch {}
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-4 relative overflow-hidden">
      {/* Grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(rgba(225,6,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(225,6,0,0.05) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Logo */}
      <div className="flex flex-col items-center gap-3 mb-10 animate-slide-in">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#e10600] rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-red-900/40">
            F1
          </div>
          <h1 className="text-5xl font-black tracking-tight text-white">F1 Search</h1>
        </div>
        <p className="text-[#6b7280] text-sm text-center max-w-md">
          Search 75 years of Formula 1 history. Compare drivers, explore circuits, and watch interactive 3D race simulations.
        </p>
      </div>

      {/* Search bar */}
      <div className="w-full max-w-2xl relative" style={{ animation: "slideIn 0.4s ease-out 0.1s both" }}>
        <div className="search-glow flex items-center gap-3 bg-[#12121a] border border-[#1e1e2e] rounded-2xl px-5 py-4">
          <svg className="w-5 h-5 text-[#6b7280] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShowDropdown(true); }}
            onFocus={() => setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(query); if (e.key === "Escape") setShowDropdown(false); }}
            placeholder='Try "Verstappen vs Perez 2023" or "Senna Monaco"'
            className="flex-1 bg-transparent outline-none text-white placeholder:text-[#4b5563] text-base"
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-[#6b7280] hover:text-white transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <button
            onClick={() => handleSubmit(query)}
            className="bg-[#e10600] hover:bg-[#c00500] text-white px-5 py-2 rounded-xl font-semibold text-sm transition-colors flex-shrink-0 shadow-lg shadow-red-900/30"
          >
            Search
          </button>
        </div>

        {/* Recent searches dropdown */}
        {showDropdown && !query && recentSearches.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-[#12121a] border border-[#1e1e2e] rounded-xl overflow-hidden z-50 shadow-2xl">
            <div className="px-4 py-2 text-xs text-[#6b7280] font-semibold uppercase tracking-wider border-b border-[#1e1e2e]">
              Recent
            </div>
            {recentSearches.map((s) => (
              <button
                key={s}
                onClick={() => handleSubmit(s)}
                className="w-full text-left px-4 py-3 text-sm text-[#d1d5db] hover:bg-[#1a1a2e] hover:text-white transition-colors flex items-center gap-3"
              >
                <svg className="w-4 h-4 text-[#6b7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Example chips */}
      <div className="mt-5 flex flex-wrap gap-2 justify-center max-w-2xl" style={{ animation: "slideIn 0.4s ease-out 0.2s both" }}>
        {EXAMPLE_QUERIES.map((eq) => (
          <button
            key={eq}
            onClick={() => handleSubmit(eq)}
            className="px-3 py-1.5 text-xs bg-[#12121a] border border-[#1e1e2e] text-[#9ca3af] rounded-full hover:border-[#e10600] hover:text-white transition-all"
          >
            {eq}
          </button>
        ))}
      </div>

      {/* Feature cards */}
      <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl w-full" style={{ animation: "slideIn 0.4s ease-out 0.3s both" }}>
        {[
          { icon: "🔍", title: "75 Years of History", desc: "Every F1 race from 1950 to today via Jolpica API" },
          { icon: "🤖", title: "AI-Powered Insights", desc: "Gemini generates narrative summaries for every result" },
          { icon: "🏎️", title: "3D Race Replay", desc: "Interactive Three.js simulation with real telemetry (2018+)" },
        ].map((f) => (
          <div key={f.title} className="bg-[#12121a] border border-[#1e1e2e] rounded-xl p-4 text-center hover:border-[#2d2d3d] transition-colors">
            <div className="text-2xl mb-2">{f.icon}</div>
            <div className="text-sm font-semibold text-white mb-1">{f.title}</div>
            <div className="text-xs text-[#6b7280]">{f.desc}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
