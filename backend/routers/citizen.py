# backend/routers/citizen.py
from __future__ import annotations

import logging
from typing import Dict

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db  # type: ignore

logger = logging.getLogger(__name__)
router = APIRouter(prefix='/citizen', tags=['citizen'])


@router.get('/air-story')
async def air_story(lat: float, lon: float, db: AsyncSession = Depends(get_db)) -> Dict[str, object]:
    row = (await db.execute(text(
        "SELECT z.id, z.name, r.value as aqi FROM monitoring_zones z "
        "JOIN LATERAL (SELECT value FROM monitoring_readings WHERE zone_id=z.id AND parameter='AQI' ORDER BY time DESC LIMIT 1) r ON TRUE "
        "ORDER BY ST_Distance(z.geometry, ST_SetSRID(ST_MakePoint(:lon,:lat),4326)) ASC LIMIT 1"
    ), {'lat': lat, 'lon': lon})).first()

    if not row:
        raise HTTPException(status_code=404, detail={'code': 'ZONE_NOT_FOUND', 'message': 'No nearby zone found'})

    aqi = float(row[2] or 0.0)
    cigs = round(max(aqi / 60.0, 0.1), 1)
    advice = 'Stay indoors and use masks' if aqi > 200 else 'Limit outdoor exposure' if aqi > 100 else 'Air quality acceptable'
    return {
        'zone_id': str(row[0]),
        'zone_name': row[1],
        'aqi': aqi,
        'cigarette_equivalent': cigs,
        'health_advice': advice,
        'nearest_water_quality': {'status': 'moderate'},
        'nearest_noise': {'status': 'elevated'},
    }


@router.post('/reports')
async def citizen_report(
    photo: UploadFile | None = File(default=None),
    gps_lat: float = Form(...),
    gps_lon: float = Form(...),
    description: str = Form(...),
    category: str = Form('air'),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, str]:
    if not description.strip():
        raise HTTPException(status_code=400, detail={'code': 'DESCRIPTION_REQUIRED', 'message': 'description is required'})

    if photo is not None and photo.content_type not in {'image/jpeg', 'image/png'}:
        raise HTTPException(status_code=400, detail={'code': 'INVALID_FILE_TYPE', 'message': 'Only JPEG/PNG uploads are supported'})

    await db.execute(text(
        "INSERT INTO citizen_reports (id, category, gps_lat, gps_lon, description, photo_name, created_at) "
        "VALUES (gen_random_uuid(), :c, :la, :lo, :d, :p, NOW())"
    ), {'c': category, 'la': gps_lat, 'lo': gps_lon, 'd': description, 'p': photo.filename if photo else None})
    await db.commit()

    logger.info('Citizen report submitted', extra={'category': category, 'lat': gps_lat, 'lon': gps_lon})
    return {'status': 'submitted'}
