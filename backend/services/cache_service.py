import json
import os
import redis.asyncio as aioredis
from typing import Optional

REDIS_URL = os.getenv("REDIS_URL", "")

# In-memory fallback when Redis is not configured
_memory_cache: dict = {}

_redis_client: Optional[aioredis.Redis] = None


async def get_redis() -> Optional[aioredis.Redis]:
    global _redis_client
    if not REDIS_URL:
        return None
    if _redis_client is None:
        try:
            _redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)
            await _redis_client.ping()
        except Exception:
            _redis_client = None
    return _redis_client


async def cache_get(key: str) -> Optional[dict]:
    client = await get_redis()
    if client:
        try:
            val = await client.get(key)
            return json.loads(val) if val else None
        except Exception:
            pass
    return _memory_cache.get(key)


async def cache_set(key: str, value: dict, ttl: int = 86400) -> None:
    client = await get_redis()
    if client:
        try:
            await client.setex(key, ttl, json.dumps(value))
            return
        except Exception:
            pass
    _memory_cache[key] = value
