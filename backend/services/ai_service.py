import json
import os
import re
import asyncio
import time
from google import genai
from google.genai import types
from google.genai import errors as genai_errors

_client: genai.Client | None = None

# Model to use — configurable via env var. Defaults to gemini-2.5-flash.
# Set GEMINI_MODEL=gemini-3-flash-preview to use the preview model (20 req/day free tier).
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

# Rate limiting: conservative 12s gap between calls (5 req/min safe zone)
_last_call_time = 0.0
_MIN_CALL_GAP = 12.0


def get_client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
    return _client


def _call_with_retry(fn, max_retries: int = 3):
    """Call fn(), retrying on 429 with backoff. Runs synchronously (inside executor)."""
    global _last_call_time
    for attempt in range(max_retries):
        # Enforce minimum gap between calls
        now = time.time()
        wait = _MIN_CALL_GAP - (now - _last_call_time)
        if wait > 0:
            time.sleep(wait)
        _last_call_time = time.time()
        try:
            return fn()
        except genai_errors.ClientError as e:
            if e.code == 429 and attempt < max_retries - 1:
                retry_wait = 60 + (attempt * 30)  # 60s, 90s
                time.sleep(retry_wait)
                continue
            raise
    raise RuntimeError("Max retries exceeded")


PARSE_SYSTEM_PROMPT = """You are an F1 data query parser. Extract structured information from natural language F1 queries.

Return ONLY valid JSON with these fields:
- drivers: array of 3-letter F1 driver codes (e.g. ["VER", "PER"]). Empty array if no specific drivers.
- circuits: array of circuit IDs in Ergast/Jolpica format (e.g. ["monaco", "silverstone", "bahrain"]). Empty array if no specific circuit.
- years: array of specific years (e.g. [2023]) or year range (e.g. [2020, 2021, 2022, 2023]). Empty array for all-time.
- type: one of "head-to-head", "driver-history", "circuit-history", "general"
- summary_hint: brief description of what the user wants (1 short sentence)

Driver code reference: VER=Verstappen, HAM=Hamilton, LEC=Leclerc, NOR=Norris, PIA=Piastri, SAI=Sainz, RUS=Russell, ALO=Alonso, PER=Perez, VET=Vettel, RAI=Raikkonen, MSC=Schumacher, SEN=Senna, PRO=Prost, HIL=Hill, MAN=Mansell, LAU=Lauda, TSU=Tsunoda, HUL=Hulkenberg, ZHO=Zhou, LAW=Lawson, BEA=Bearman, HAD=Hadjar, BOR=Bortoleto

Circuit ID reference: monaco, silverstone, monza, spa, suzuka, bahrain, albert_park, baku, miami, las_vegas, singapore, hungaroring, zandvoort, barcelona, red_bull_ring, imola, sao_paulo, mexico, austin, abu_dhabi, jeddah, qatar, shanghai, nurburgring, hockenheim, istanbul, portimao, mugello

Examples:
"Verstappen vs Perez 2023" → {"drivers":["VER","PER"],"circuits":[],"years":[2023],"type":"head-to-head","summary_hint":"Head-to-head comparison between Verstappen and Perez in 2023"}
"Leclerc in Monaco" → {"drivers":["LEC"],"circuits":["monaco"],"years":[],"type":"driver-history","summary_hint":"Leclerc's race history at Monaco"}
"Senna vs Prost" → {"drivers":["SEN","PRO"],"circuits":[],"years":[],"type":"head-to-head","summary_hint":"All-time head-to-head between Senna and Prost"}

Return ONLY the JSON object, no markdown, no explanation."""


async def parse_query(query: str) -> dict:
    client = get_client()
    loop = asyncio.get_event_loop()

    def _call():
        return client.models.generate_content(
            model=GEMINI_MODEL,
            contents=query,
            config=types.GenerateContentConfig(
                system_instruction=PARSE_SYSTEM_PROMPT,
                max_output_tokens=512,
                temperature=0.1,
            ),
        ).text

    text = await loop.run_in_executor(None, lambda: _call_with_retry(_call))
    text = text.strip()
    match = re.search(r'\{.*\}', text, re.DOTALL)
    if match:
        return json.loads(match.group())
    return json.loads(text)


async def generate_race_summaries_batch(
    race_data_list: list[dict], query_hint: str
) -> list[str]:
    """Generate summaries for ALL races in a single API call to conserve rate limits."""
    if not race_data_list:
        return []

    client = get_client()

    # Format all races compactly
    races_text = ""
    for i, rd in enumerate(race_data_list):
        podium = ", ".join(rd.get("podium", [])[:3])
        winner = rd.get("winner", "Unknown")
        results_preview = ", ".join(
            f"P{r['position']} {r['code']}" for r in rd.get("results", [])[:5] if r.get("position")
        )
        races_text += f"""
RACE {i+1}: {rd['year']} {rd['race_name']} ({rd['circuit_name']}, {rd['date']})
Winner: {winner} ({rd.get('winner_team','')})
Top results: {results_preview}
"""

    prompt = f"""You are an F1 commentator. Write a 2-sentence engaging narrative summary for each race below.
Context for the user's query: "{query_hint}"
Focus on key battles, drama, and strategy relevant to the query.

{races_text}

Return ONLY a JSON array of exactly {len(race_data_list)} strings, one summary per race, in order.
Example format: ["Summary for race 1.", "Summary for race 2."]
No markdown, no explanation, just the JSON array."""

    loop = asyncio.get_event_loop()

    def _call():
        return client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                max_output_tokens=2048,
                temperature=0.6,
            ),
        ).text

    text = await loop.run_in_executor(None, lambda: _call_with_retry(_call))
    text = text.strip()

    # Extract JSON array
    match = re.search(r'\[.*\]', text, re.DOTALL)
    if match:
        summaries = json.loads(match.group())
        if isinstance(summaries, list):
            # Pad if Gemini returned fewer than expected
            while len(summaries) < len(race_data_list):
                summaries.append(f"{race_data_list[len(summaries)]['race_name']} — data available.")
            return summaries[:len(race_data_list)]

    # Fallback: return placeholder summaries
    return [
        f"{rd['race_name']} {rd['year']} — {rd.get('winner', 'results available')}."
        for rd in race_data_list
    ]
