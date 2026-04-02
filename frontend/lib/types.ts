export interface RaceSummary {
  year: number;
  round: number;
  race_name: string;
  circuit_name: string;
  circuit_id: string;
  date: string;
  winner: string;
  winner_team: string;
  podium: string[];
  ai_summary: string;
  has_telemetry: boolean;
}

export interface DriverResult {
  code: string;
  name: string;
  position: number | null;
  points: number;
  team: string;
  team_id: string;
  team_color: string;
  grid: number | null;
  status: string;
}

export interface RaceDetail {
  year: number;
  round: number;
  race_name: string;
  circuit_name: string;
  date: string;
  results: DriverResult[];
  has_telemetry: boolean;
}

export interface TelemetryFrame {
  t: number;
  x: number;
  y: number;
  z: number;  // elevation in metres (centred at 0)
}

export interface DriverTelemetry {
  code: string;
  name: string;
  team: string;
  color: string;
  frames: TelemetryFrame[];
  total_duration: number;
}

export interface TelemetryData {
  year: number;
  round: number;
  race_name: string;
  track_points: [number, number, number][];  // [x, y, elevation]
  drivers: DriverTelemetry[];
  total_duration: number;
  fps: number;
}
