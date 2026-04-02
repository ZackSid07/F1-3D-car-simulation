from fastapi import APIRouter, HTTPException
from models.schemas import SearchRequest, RaceSummary
from services import ai_service, jolpica_service, cache_service

router = APIRouter()


@router.post("/search", response_model=list[RaceSummary])
async def search(req: SearchRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    # Check cache first
    cache_key = f"search:{req.query.lower().strip()}"
    cached = await cache_service.cache_get(cache_key)
    if cached:
        return cached

    # Parse query with Gemini
    try:
        parsed = await ai_service.parse_query(req.query)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI parsing failed: {e}")

    drivers = parsed.get("drivers", [])
    circuits = parsed.get("circuits", [])
    years = parsed.get("years", [])
    summary_hint = parsed.get("summary_hint", req.query)

    # Fetch matching races from Jolpica
    try:
        races_raw = await jolpica_service.get_races_for_drivers(drivers, circuits, years)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Data fetch failed: {e}")

    if not races_raw:
        return []

    # Extract structured data for up to 12 races
    race_data_list = [jolpica_service.extract_race_summary_data(r) for r in races_raw[:12]]

    # Generate ALL summaries in a SINGLE batched API call (conserves rate limit)
    try:
        summaries = await ai_service.generate_race_summaries_batch(race_data_list, summary_hint)
    except Exception:
        # Fallback: use placeholder summaries
        summaries = [
            f"{rd['race_name']} {rd['year']} — {rd.get('winner', 'result available')} won."
            for rd in race_data_list
        ]

    results = []
    for rd, summary_text in zip(race_data_list, summaries):
        year = rd["year"]
        results.append(RaceSummary(
            year=year,
            round=rd["round"],
            race_name=rd["race_name"],
            circuit_name=rd["circuit_name"],
            circuit_id=rd["circuit_id"],
            date=rd["date"],
            winner=rd["winner"],
            winner_team=rd["winner_team"],
            podium=rd["podium"],
            ai_summary=summary_text,
            has_telemetry=year >= 2018,
        ))

    results_list = [r.model_dump() for r in results]
    await cache_service.cache_set(cache_key, results_list, ttl=3600)
    return results
