"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { searchRaces } from "@/lib/api";
import type { RaceSummary } from "@/lib/types";
import RaceCard from "@/components/RaceCard";
import Link from "next/link";

function SearchPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(q);
  const [results, setResults] = useState<RaceSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!q) return;
    setQuery(q);
    doSearch(q);
  }, [q]);

  async function doSearch(searchQuery: string) {
    if (!searchQuery.trim()) return;
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError("");
    setResults([]);
    setSearched(false);

    try {
      const data = await searchRaces(searchQuery);
      setResults(data);
      setSearched(true);
    } catch (e: any) {
      const raw = e.message ?? "";
      // Surface clean user-friendly error messages
      if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED") || raw.includes("quota")) {
        setError("The AI service is temporarily rate-limited. Please wait 30 seconds and try again.");
      } else if (raw.includes("AI parsing failed")) {
        setError("Could not understand your query. Try rephrasing it (e.g. 'Verstappen vs Perez 2023').");
      } else {
        setError("Something went wrong fetching race data. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="min-h-screen">
      {/* Top nav / search bar */}
      <header className="sticky top-0 z-40 bg-[#0a0a0f]/90 backdrop-blur-md border-b border-[#1e1e2e]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 bg-[#e10600] rounded-lg flex items-center justify-center text-white font-black text-sm">F1</div>
          </Link>
          <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2">
            <div className="search-glow flex-1 flex items-center gap-2 bg-[#12121a] border border-[#1e1e2e] rounded-xl px-4 py-2.5">
              <svg className="w-4 h-4 text-[#6b7280] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search races, drivers, circuits..."
                className="flex-1 bg-transparent outline-none text-white placeholder:text-[#4b5563] text-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-[#e10600] hover:bg-[#c00500] text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
            >
              Search
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center gap-4 py-20">
            <div className="w-12 h-12 border-4 border-[#e10600] border-t-transparent rounded-full spin-slow" />
            <p className="text-[#6b7280] text-sm">Searching race history &amp; generating insights…</p>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-6 text-center">
            <p className="text-red-400 mb-3">{error}</p>
            <button
              onClick={() => doSearch(q)}
              className="text-sm text-[#e10600] hover:text-white transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {/* Results */}
        {!loading && !error && searched && (
          <>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {results.length > 0
                    ? `${results.length} race${results.length !== 1 ? "s" : ""} found`
                    : "No races found"}
                </h2>
                <p className="text-[#6b7280] text-sm mt-0.5">
                  Results for &ldquo;{q}&rdquo;
                </p>
              </div>
              {results.length > 0 && (
                <span className="text-xs text-[#6b7280] bg-[#12121a] border border-[#1e1e2e] px-3 py-1.5 rounded-lg">
                  {results.filter((r) => r.has_telemetry).length} with 3D
                </span>
              )}
            </div>

            {results.length === 0 && (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">🏁</div>
                <p className="text-[#6b7280] mb-2">No races matched your search.</p>
                <p className="text-[#4b5563] text-sm">
                  Try being more specific — include driver names, circuits, or years.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.map((race, i) => (
                <RaceCard key={`${race.year}-${race.round}`} race={race} index={i} />
              ))}
            </div>
          </>
        )}

        {/* Empty state before search */}
        {!loading && !error && !searched && !q && (
          <div className="text-center py-20">
            <p className="text-[#6b7280]">Enter a search query above to find races.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#e10600] border-t-transparent rounded-full spin-slow" />
      </div>
    }>
      <SearchPageInner />
    </Suspense>
  );
}
