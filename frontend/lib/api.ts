import type { RaceSummary, RaceDetail, TelemetryData } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function searchRaces(query: string): Promise<RaceSummary[]> {
  return apiFetch<RaceSummary[]>("/api/search", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

export async function getRace(year: number, round: number): Promise<RaceDetail> {
  return apiFetch<RaceDetail>(`/api/race/${year}/${round}`);
}

export async function getTelemetry(year: number, round: number): Promise<TelemetryData> {
  return apiFetch<TelemetryData>(`/api/telemetry/${year}/${round}`);
}

export async function getDrivers(): Promise<{ code: string; name: string; id: string }[]> {
  return apiFetch("/api/drivers");
}

export async function getCircuits(): Promise<{ id: string; name: string }[]> {
  return apiFetch("/api/circuits");
}
