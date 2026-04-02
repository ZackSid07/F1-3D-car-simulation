from fastapi import APIRouter, HTTPException
from services import fastf1_service, cache_service

router = APIRouter()


@router.get("/telemetry/{year}/{round_number}")
async def get_telemetry(year: int, round_number: int):
    if year < 2018:
        raise HTTPException(
            status_code=400,
            detail="Telemetry data is only available from 2018 onwards"
        )

    cache_key = f"telemetry:{year}:{round_number}"
    cached = await cache_service.cache_get(cache_key)
    if cached:
        return cached

    try:
        data = await fastf1_service.get_race_telemetry(year, round_number)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load telemetry: {e}")

    # Cache for 7 days (race data doesn't change)
    await cache_service.cache_set(cache_key, data, ttl=604800)
    return data
