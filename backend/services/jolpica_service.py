import httpx
from typing import Optional

BASE_URL = "https://api.jolpi.ca/ergast/f1"
TIMEOUT = 20.0

# Map 3-letter driver codes → Jolpica driverIds
CODE_TO_ID: dict[str, str] = {
    "VER": "max_verstappen",
    "HAM": "hamilton",
    "LEC": "leclerc",
    "NOR": "norris",
    "PIA": "piastri",
    "SAI": "sainz",
    "RUS": "russell",
    "ALO": "alonso",
    "PER": "perez",
    "STR": "stroll",
    "ALB": "albon",
    "BOT": "bottas",
    "RIC": "ricciardo",
    "GAS": "gasly",
    "OCO": "ocon",
    "VET": "vettel",
    "RAI": "raikkonen",
    "MSC": "mick_schumacher",
    "SCH": "schumacher",
    "TSU": "tsunoda",
    "HUL": "hulkenberg",
    "ZHO": "zhou",
    "SAR": "sargeant",
    "LAW": "lawson",
    "BEA": "bearman",
    "HAD": "hadjar",
    "BOR": "bortoleto",
    # Historical
    "SEN": "senna",
    "PRO": "prost",
    "HIL": "hill",
    "MAN": "mansell",
    "LAU": "lauda",
    "HUN": "hunt",
    "STE": "stewart",
    "FAN": "fangio",
    "CLA": "clark",
    "MOS": "moss",
    "HAK": "hakkinen",
    "COU": "coulthard",
    "BAR": "barrichello",
    "BUT": "button",
    "WEB": "webber",
    "ROS": "rosberg",
    "MAL": "maldonado",
    "GRO": "grosjean",
    "KVY": "kvyat",
    "MAG": "kevin_magnussen",
    "ERI": "ericsson",
    "SIR": "sirotkin",
    "HAR": "hartley",
}

# Team colors
TEAM_COLORS: dict[str, str] = {
    "red_bull": "#3671C6",
    "ferrari": "#E8002D",
    "mercedes": "#27F4D2",
    "mclaren": "#FF8000",
    "aston_martin": "#229971",
    "alpine": "#FF87BC",
    "williams": "#64C4FF",
    "rb": "#6692FF",
    "kick_sauber": "#52E252",
    "haas": "#B6BABD",
    "renault": "#FFF500",
    "force_india": "#F596C8",
    "racing_point": "#F596C8",
    "toro_rosso": "#469BFF",
    "alphatauri": "#469BFF",
    "lotus_f1": "#FFB800",
    "brawn": "#80FF00",
    "toyota": "#CC0000",
    "bmw_sauber": "#0067FF",
    "honda": "#C0C0C0",
    "jordan": "#FF9900",
    "minardi": "#191919",
    "super_aguri": "#CC3333",
    "spyker": "#FF5F15",
    "hrt": "#B21100",
    "virgin": "#C02400",
    "caterham": "#0F6B37",
    "marussia": "#6E0000",
    "manor": "#323232",
    "sauber": "#9B0000",
    "alfa": "#9B0000",
}


def team_color(constructor_id: str) -> str:
    cid = constructor_id.lower()
    for key in TEAM_COLORS:
        if key in cid:
            return TEAM_COLORS[key]
    return "#AAAAAA"


def code_to_id(code: str) -> str:
    """Convert 3-letter driver code to Jolpica driverId."""
    return CODE_TO_ID.get(code.upper(), code.lower())


async def get_races_for_drivers(
    drivers: list[str],
    circuits: list[str],
    years: list[int],
) -> list[dict]:
    """Fetch races from Jolpica matching the given filters."""
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        if drivers and len(drivers) >= 2:
            return await _head_to_head(client, drivers, circuits, years)
        elif drivers and len(drivers) == 1:
            return await _driver_races(client, drivers[0], circuits, years)
        elif circuits and len(circuits) >= 1:
            return await _circuit_races(client, circuits[0], years)
        else:
            return await _recent_races(client, years)


async def _fetch_race_results(client: httpx.AsyncClient, year: int, round_num: int) -> Optional[dict]:
    """Fetch full race results for a specific year/round."""
    url = f"{BASE_URL}/{year}/{round_num}/results.json?limit=30"
    resp = await client.get(url)
    if resp.status_code != 200:
        return None
    data = resp.json()
    races = data.get("MRData", {}).get("RaceTable", {}).get("Races", [])
    return races[0] if races else None


async def _driver_rounds(client: httpx.AsyncClient, driver_code: str, year: int) -> set[int]:
    """Get set of round numbers where a driver competed in a given year."""
    driver_id = code_to_id(driver_code)
    url = f"{BASE_URL}/{year}/drivers/{driver_id}/results.json?limit=25"
    resp = await client.get(url)
    if resp.status_code != 200:
        return set()
    data = resp.json()
    races = data.get("MRData", {}).get("RaceTable", {}).get("Races", [])
    return {int(r["round"]) for r in races}


async def _head_to_head(
    client: httpx.AsyncClient,
    drivers: list[str],
    circuits: list[str],
    years: list[int],
) -> list[dict]:
    year_range = years if years else list(range(2015, 2026))
    races: list[dict] = []

    for year in year_range[:8]:
        # Get rounds for each driver
        rounds_per_driver = []
        for code in drivers:
            rounds = await _driver_rounds(client, code, year)
            rounds_per_driver.append(rounds)

        if not rounds_per_driver or not rounds_per_driver[0]:
            continue

        # Find common rounds
        common_rounds = rounds_per_driver[0]
        for r in rounds_per_driver[1:]:
            common_rounds = common_rounds & r

        if not common_rounds:
            continue

        # Fetch full race results for each common round
        for round_num in sorted(common_rounds):
            race = await _fetch_race_results(client, year, round_num)
            if race:
                # Filter by circuit if specified
                if circuits:
                    circuit_id = race.get("Circuit", {}).get("circuitId", "")
                    if circuit_id not in circuits:
                        continue
                races.append(race)

    return races[:20]


async def _driver_races(
    client: httpx.AsyncClient,
    driver_code: str,
    circuits: list[str],
    years: list[int],
) -> list[dict]:
    driver_id = code_to_id(driver_code)
    year_range = years if years else list(range(2018, 2026))
    races: list[dict] = []

    for year in year_range[:8]:
        circuit_part = f"circuits/{circuits[0]}/" if circuits else ""
        url = f"{BASE_URL}/{year}/{circuit_part}drivers/{driver_id}/results.json?limit=25"
        resp = await client.get(url)
        if resp.status_code != 200:
            continue
        data = resp.json()
        year_races = data.get("MRData", {}).get("RaceTable", {}).get("Races", [])

        # For each race, fetch full results (not just filtered driver)
        for r in year_races:
            round_num = int(r.get("round", 0))
            if round_num:
                full_race = await _fetch_race_results(client, year, round_num)
                if full_race:
                    races.append(full_race)

    return races[:20]


async def _circuit_races(
    client: httpx.AsyncClient,
    circuit: str,
    years: list[int],
) -> list[dict]:
    year_range = years if years else list(range(2010, 2026))
    races: list[dict] = []

    for year in year_range[:12]:
        url = f"{BASE_URL}/{year}/circuits/{circuit}/results.json?limit=5"
        resp = await client.get(url)
        if resp.status_code != 200:
            continue
        data = resp.json()
        races.extend(data.get("MRData", {}).get("RaceTable", {}).get("Races", []))

    return races[:15]


async def _recent_races(
    client: httpx.AsyncClient,
    years: list[int],
) -> list[dict]:
    year = years[0] if years else "current"
    url = f"{BASE_URL}/{year}/results.json?limit=30"
    resp = await client.get(url)
    if resp.status_code != 200:
        return []
    data = resp.json()
    return data.get("MRData", {}).get("RaceTable", {}).get("Races", [])[:15]


def extract_race_summary_data(race: dict) -> dict:
    """Extract fields needed for AI summary and display."""
    results = race.get("Results", [])
    podium = []
    winner = ""
    winner_team = ""
    driver_results = []

    for r in results:
        drv = r.get("Driver", {})
        con = r.get("Constructor", {})
        pos = r.get("position")
        code = drv.get("code") or drv.get("driverId", "???").upper()[:3]
        name = f"{drv.get('givenName', '')} {drv.get('familyName', '')}".strip()
        team = con.get("name", "")
        team_id = con.get("constructorId", "")
        status = r.get("status", "Finished")
        grid = r.get("grid")
        points = r.get("points")

        driver_results.append({
            "position": int(pos) if pos else None,
            "code": code,
            "name": name,
            "team": team,
            "team_id": team_id,
            "team_color": team_color(team_id),
            "grid": int(grid) if grid else None,
            "points": float(points) if points else 0.0,
            "status": status,
        })
        if pos == "1":
            winner = name
            winner_team = team
        if pos in ("1", "2", "3"):
            podium.append(code)

    return {
        "year": int(race.get("season", 0)),
        "round": int(race.get("round", 0)),
        "race_name": race.get("raceName", ""),
        "circuit_name": race.get("Circuit", {}).get("circuitName", ""),
        "circuit_id": race.get("Circuit", {}).get("circuitId", ""),
        "date": race.get("date", ""),
        "winner": winner,
        "winner_team": winner_team,
        "podium": podium,
        "results": driver_results,
    }


async def get_drivers_list() -> list[dict]:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.get(f"{BASE_URL}/current/drivers.json?limit=100")
        if resp.status_code != 200:
            return []
        data = resp.json()
        drivers = data.get("MRData", {}).get("DriverTable", {}).get("Drivers", [])
        return [
            {
                "code": d.get("code", d["driverId"].upper()[:3]),
                "name": f"{d['givenName']} {d['familyName']}",
                "id": d["driverId"],
            }
            for d in drivers
        ]


async def get_circuits_list() -> list[dict]:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.get(f"{BASE_URL}/circuits.json?limit=200")
        if resp.status_code != 200:
            return []
        data = resp.json()
        circuits = data.get("MRData", {}).get("CircuitTable", {}).get("Circuits", [])
        return [
            {"id": c["circuitId"], "name": c["circuitName"]}
            for c in circuits
        ]
