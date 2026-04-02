import os
import asyncio
import numpy as np
from pathlib import Path
from typing import Optional

import fastf1

# Enable caching
CACHE_DIR = Path(os.getenv("FASTF1_CACHE", "./f1_cache"))
CACHE_DIR.mkdir(parents=True, exist_ok=True)
fastf1.Cache.enable_cache(str(CACHE_DIR))

# Team colors aligned with FastF1 / Jolpica
TEAM_COLORS: dict[str, str] = {
    "Red Bull Racing": "#3671C6",
    "Ferrari": "#E8002D",
    "Mercedes": "#27F4D2",
    "McLaren": "#FF8000",
    "Aston Martin": "#229971",
    "Alpine": "#FF87BC",
    "Williams": "#64C4FF",
    "RB": "#6692FF",
    "Kick Sauber": "#52E252",
    "Haas F1 Team": "#B6BABD",
    # older
    "Renault": "#FFF500",
    "Racing Point": "#F596C8",
    "Force India": "#F596C8",
    "Toro Rosso": "#469BFF",
    "AlphaTauri": "#469BFF",
    "Alfa Romeo": "#9B0000",
    "Lotus F1 Team": "#FFB800",
}

DEFAULT_COLOR = "#AAAAAA"

TARGET_FPS = 10.0  # Downsample to 10 Hz for browser performance


def _load_session(year: int, round_number: int):
    """Synchronous FastF1 session loader — runs in thread pool."""
    session = fastf1.get_session(year, round_number, "R")
    session.load(telemetry=True, laps=True, weather=False, messages=False)
    return session


def _process_session(session) -> dict:
    """Extract track outline + per-driver position frames."""
    # --- Track outline: use fastest lap from the race ---
    fastest_lap = session.laps.pick_fastest()
    pos_data = fastest_lap.get_pos_data(pad=1)
    pos_data = pos_data.dropna(subset=["X", "Y"])
    # Downsample track points — include Z elevation where available
    step = max(1, len(pos_data) // 500)
    has_z = "Z" in pos_data.columns
    if has_z:
        pos_data = pos_data.dropna(subset=["X", "Y", "Z"])
        track_pts = pos_data[["X", "Y", "Z"]].iloc[::step].values.tolist()
    else:
        track_pts = [[row[0], row[1], 0.0] for row in pos_data[["X", "Y"]].iloc[::step].values.tolist()]

    # --- Per-driver telemetry ---
    drivers_data = []
    race_laps = session.laps

    for driver_num in session.drivers:
        try:
            driver_laps = race_laps.pick_driver(driver_num)
            if driver_laps.empty:
                continue

            drv_info = session.get_driver(driver_num)
            code = drv_info.get("Abbreviation", driver_num)
            name = f"{drv_info.get('FirstName', '')} {drv_info.get('LastName', '')}".strip()
            team = drv_info.get("TeamName", "")
            color = TEAM_COLORS.get(team, DEFAULT_COLOR)

            # Collect all laps' position data
            all_frames = []
            t_offset = 0.0

            for _, lap in driver_laps.iterlaps():
                try:
                    pos = lap.get_pos_data(pad=0)
                    pos = pos.dropna(subset=["X", "Y"])
                    if pos.empty:
                        continue
                    # Convert SessionTime to float seconds
                    times = pos["SessionTime"].dt.total_seconds().values
                    xs = pos["X"].values.astype(float)
                    ys = pos["Y"].values.astype(float)
                    has_z_pos = "Z" in pos.columns
                    zs = pos["Z"].values.astype(float) if has_z_pos else np.zeros(len(xs))

                    for i, (t, x, y) in enumerate(zip(times, xs, ys)):
                        all_frames.append({"t": float(t), "x": float(x), "y": float(y), "z": float(zs[i])})
                except Exception:
                    continue

            if not all_frames:
                continue

            # Sort by time and deduplicate
            all_frames.sort(key=lambda f: f["t"])

            # Downsample to TARGET_FPS
            if len(all_frames) > 2:
                times_arr = np.array([f["t"] for f in all_frames])
                xs_arr = np.array([f["x"] for f in all_frames])
                ys_arr = np.array([f["y"] for f in all_frames])
                zs_arr = np.array([f.get("z", 0.0) for f in all_frames])
                t_start = times_arr[0]
                t_end = times_arr[-1]
                duration = t_end - t_start
                n_samples = max(100, int(duration * TARGET_FPS))
                new_times = np.linspace(t_start, t_end, n_samples)
                new_xs = np.interp(new_times, times_arr, xs_arr)
                new_ys = np.interp(new_times, times_arr, ys_arr)
                new_zs = np.interp(new_times, times_arr, zs_arr)
                sampled_frames = [
                    {"t": float(new_times[i]), "x": float(new_xs[i]), "y": float(new_ys[i]), "z": float(new_zs[i])}
                    for i in range(n_samples)
                ]
            else:
                sampled_frames = all_frames

            total_duration = sampled_frames[-1]["t"] - sampled_frames[0]["t"] if sampled_frames else 0

            drivers_data.append({
                "code": code,
                "name": name,
                "team": team,
                "color": color,
                "frames": sampled_frames,
                "total_duration": total_duration,
            })
        except Exception:
            continue

    if not drivers_data:
        raise ValueError("No telemetry data available for this session")

    # Center all coordinates at origin — also center Z so average track elevation = 0
    track_arr = np.array(track_pts)
    cx = float(track_arr[:, 0].mean())
    cy = float(track_arr[:, 1].mean())
    cz = float(track_arr[:, 2].mean())
    track_pts = [[float(p[0] - cx), float(p[1] - cy), float(p[2] - cz)] for p in track_pts]
    for driver in drivers_data:
        for f in driver["frames"]:
            f["x"] -= cx
            f["y"] -= cy
            f["z"] -= cz

    total_duration = max(d["total_duration"] for d in drivers_data)

    return {
        "track_points": track_pts,
        "drivers": drivers_data,
        "total_duration": total_duration,
        "fps": TARGET_FPS,
    }


async def get_race_telemetry(year: int, round_number: int) -> dict:
    """Load session and extract telemetry, running blocking I/O in thread pool."""
    loop = asyncio.get_event_loop()
    session = await loop.run_in_executor(None, _load_session, year, round_number)
    result = await loop.run_in_executor(None, _process_session, session)
    result["year"] = year
    result["round"] = round_number
    result["race_name"] = session.event["EventName"]
    return result
