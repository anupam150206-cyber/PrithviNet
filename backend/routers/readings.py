# backend/routers/readings.py
from __future__ import annotations

import json
from typing import Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket
from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db  # type: ignore
from backend.services.anomaly_service import AnomalyService

router = APIRouter(prefix='/readings', tags=['readings'])


@router.get('/latest')
async def latest_readings(
    per_zone: bool = False,
    type: str | None = Query(default=None),
    zone_id: UUID | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> List[Dict[str, object]]:
    query = (
        "SELECT DISTINCT ON (zone_id, parameter) zone_id, parameter, value, unit, time "
        "FROM monitoring_readings WHERE (:t IS NULL OR parameter ILIKE :tp) "
        "AND (:z IS NULL OR zone_id = :z) ORDER BY zone_id, parameter, time DESC"
    )
    rows = (await db.execute(text(query), {'t': type, 'tp': f'%{type or ''}%', 'z': str(zone_id) if zone_id else None})).mappings().all()
    if not per_zone:
        return [dict(r) for r in rows]

    grouped: Dict[str, Dict[str, object]] = {}
    for row in rows:
        zid = str(row['zone_id'])
        grouped.setdefault(zid, {'zone_id': zid})
        grouped[zid][str(row['parameter'])] = float(row['value'])
        grouped[zid]['updated_at'] = str(row['time'])
    return list(grouped.values())


@router.get('/{zone_id}/history')
async def history(zone_id: UUID, hours: int = 24, db: AsyncSession = Depends(get_db)) -> List[Dict[str, object]]:
    rows = (await db.execute(text(
        "SELECT time, parameter, value, unit FROM monitoring_readings WHERE zone_id = :z "
        "AND time >= NOW() - (:h || ' hours')::interval ORDER BY time ASC"
    ), {'z': str(zone_id), 'h': hours})).mappings().all()
    return [dict(r) for r in rows]


@router.post('')
async def submit_reading(payload: Dict[str, object], db: AsyncSession = Depends(get_db)) -> Dict[str, str]:
    zone_id = payload.get('zone_id')
    parameter = payload.get('parameter')
    value = payload.get('value')
    unit = payload.get('unit', '')
    if not zone_id or not parameter or value is None:
        raise HTTPException(status_code=400, detail={'code': 'INVALID_READING', 'message': 'zone_id, parameter and value are required'})

    await db.execute(text(
        "INSERT INTO monitoring_readings (time, zone_id, parameter, value, unit, source, quality) "
        "VALUES (NOW(), :z, :p, :v, :u, 'manual', 'verified')"
    ), {'z': str(zone_id), 'p': str(parameter), 'v': float(value), 'u': str(unit)})
    await db.commit()

    service = AnomalyService()
    service.detect(str(zone_id), {str(parameter): float(value)}, 'industrial')
    return {'status': 'accepted'}


@router.websocket('/ws/readings/{zone_id}')
async def ws_readings(zone_id: str, websocket: WebSocket) -> None:
    await websocket.accept()
    redis = Redis.from_url('redis://localhost:6379/0', decode_responses=True)
    pubsub = redis.pubsub()
    await pubsub.subscribe(f'readings:{zone_id}')
    try:
      async for message in pubsub.listen():
          if message.get('type') == 'message':
              await websocket.send_text(message['data'])
    finally:
      await pubsub.unsubscribe(f'readings:{zone_id}')
      await pubsub.close()
      await redis.close()
