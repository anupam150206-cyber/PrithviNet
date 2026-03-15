# backend/routers/simulation.py
from __future__ import annotations

import json
import math
from datetime import date
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException
from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db  # type: ignore

router = APIRouter(prefix='/simulation', tags=['simulation'])


@router.post('/festival')
async def festival_simulation(payload: Dict[str, object], db: AsyncSession = Depends(get_db)) -> Dict[str, object]:
    festival_name = str(payload.get('festival_name', 'Custom'))
    start_date = str(payload.get('start_date'))
    end_date = str(payload.get('end_date'))
    unit_ids: List[str] = list(payload.get('unit_ids', []))  # type: ignore

    if not start_date or not end_date:
      raise HTTPException(status_code=400, detail={'code': 'DATE_REQUIRED', 'message': 'start_date and end_date are required'})

    redis = Redis.from_url('redis://localhost:6379/0', decode_responses=True)
    cache_key = f"festival:{festival_name}:{start_date}:{end_date}:{','.join(unit_ids)}"
    cached = await redis.get(cache_key)
    if cached:
        await redis.close()
        return json.loads(cached)

    met = (await db.execute(text(
        "SELECT AVG(wind_speed_kmh), AVG(wind_dir_deg) FROM met_data WHERE time >= NOW() - INTERVAL '24 hours'"
    ))).first()
    wind_speed = float((met[0] or 12.0) if met else 12.0)

    days = max(1, (date.fromisoformat(end_date) - date.fromisoformat(start_date)).days + 1)
    closure_factor = min(len(unit_ids), 10) / 10.0
    dispersion = math.exp(-wind_speed / 25.0)
    aqi_delta = round(-42.0 * closure_factor * dispersion, 1)

    frames = []
    for i in range(days):
        frames.append([
            {'position': [81.63, 21.25], 'value': abs(aqi_delta) * (0.4 + i / max(days, 1))},
            {'position': [82.70, 22.35], 'value': abs(aqi_delta) * (0.2 + i / max(days, 1))},
        ])

    result = {
        'aqi_delta': aqi_delta,
        'confidence_low': aqi_delta - 6,
        'confidence_high': aqi_delta + 6,
        'affected_citizens': int(1800000 * closure_factor),
        'heatmap_frames': frames,
        'zone_improvements': [{'zone': 'Bhilai', 'delta': aqi_delta * 0.9}, {'zone': 'Raipur', 'delta': aqi_delta * 0.6}],
    }
    await redis.set(cache_key, json.dumps(result), ex=600)
    await redis.close()
    return result
