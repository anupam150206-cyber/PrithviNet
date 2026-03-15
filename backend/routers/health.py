# backend/routers/health.py
from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, Query
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from backend.db import get_db  # type: ignore
from backend.services.health_impact_service import HealthImpactService

router = APIRouter(prefix='/health', tags=['health'])


@router.get('/impact')
async def health_impact(
    zone_id: UUID = Query(...),
    period: str = Query('month'),
    db: AsyncSession = Depends(get_db),
):
    redis = Redis.from_url('redis://localhost:6379/0', decode_responses=True)
    service = HealthImpactService(redis)
    result = await service.compute(zone_id=zone_id, period=period, db=db)
    await redis.close()
    return {
        'zone_id': str(zone_id),
        'period': period,
        'daly_per_1000': result.daly_per_1000,
        'life_years_lost': result.life_years_lost,
        'dominant_pollutant': result.dominant_pollutant,
        'population_estimate': result.population_estimate,
    }
