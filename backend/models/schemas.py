from pydantic import BaseModel
from typing import Optional


class SearchRequest(BaseModel):
    query: str


class ParsedQuery(BaseModel):
    drivers: list[str]
    circuits: list[str]
    years: list[int]
    type: str  # "head-to-head", "driver-history", "race-history", "general"
    summary_hint: str


class DriverResult(BaseModel):
    code: str
    name: str
    position: Optional[int]
    points: Optional[float]
    team: str
    grid: Optional[int]
    status: str


class RaceSummary(BaseModel):
    year: int
    round: int
    race_name: str
    circuit_name: str
    circuit_id: str
    date: str
    winner: str
    winner_team: str
    podium: list[str]
    ai_summary: str
    has_telemetry: bool  # True if year >= 2018


class RaceDetail(BaseModel):
    year: int
    round: int
    race_name: str
    circuit_name: str
    date: str
    results: list[DriverResult]
    ai_summary: str
    has_telemetry: bool


class TelemetryFrame(BaseModel):
    t: float   # seconds from race start
    x: float
    y: float


class DriverTelemetry(BaseModel):
    code: str
    name: str
    team: str
    color: str
    frames: list[TelemetryFrame]


class TelemetryResponse(BaseModel):
    year: int
    round: int
    race_name: str
    track_points: list[list[float]]  # [[x, y], ...]
    drivers: list[DriverTelemetry]
    total_duration: float  # seconds
    fps: float
