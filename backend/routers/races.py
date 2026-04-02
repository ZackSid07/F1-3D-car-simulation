from fastapi import APIRouter, HTTPException
from services import jolpica_service, cache_service

router = APIRouter()


@router.get("/drivers")
async def get_drivers():
    cached = await cache_service.cache_get("drivers_list")
    if cached:
        return cached
    drivers = await jolpica_service.get_drivers_list()
    await cache_service.cache_set("drivers_list", drivers, ttl=86400)
    return drivers


@router.get("/circuits")
async def get_circuits():
    cached = await cache_service.cache_get("circuits_list")
    if cached:
        return cached
    circuits = await jolpica_service.get_circuits_list()
    await cache_service.cache_set("circuits_list", circuits, ttl=86400)
    return circuits


@router.get("/race/{year}/{round_number}")
async def get_race(year: int, round_number: int):
    cache_key = f"race:{year}:{round_number}"
    cached = await cache_service.cache_get(cache_key)
    if cached:
        return cached

    import httpx
    url = f"https://api.jolpi.ca/ergast/f1/{year}/{round_number}/results.json"
    async with httpx.AsyncClient(timeout=15) as client:
        resp = await client.get(url)
    if resp.status_code != 200:
        raise HTTPException(status_code=404, detail="Race not found")

    data = resp.json()
    races = data.get("MRData", {}).get("RaceTable", {}).get("Races", [])
    if not races:
        raise HTTPException(status_code=404, detail="Race not found")

    race_data = jolpica_service.extract_race_summary_data(races[0])
    await cache_service.cache_set(cache_key, race_data, ttl=86400)
    return race_data
