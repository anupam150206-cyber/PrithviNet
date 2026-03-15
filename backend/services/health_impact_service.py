# backend/services/health_impact_service.py
from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import timedelta
from pathlib import Path
from typing import Dict
from uuid import UUID

from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass
class HealthImpactResult:
    daly_per_1000: float
    life_years_lost: float
    dominant_pollutant: str
    population_estimate: int


class HealthImpactService:
    def __init__(self, redis: Redis) -> None:
        self.redis = redis
        fp = Path(__file__).resolve().parents[2] / 'data' / 'who_daly_coefficients.json'
        self.coeffs: Dict[str, Dict[str, float]] = json.loads(fp.read_text(encoding='utf-8'))

    async def compute(self, zone_id: UUID, period: str, db: AsyncSession) -> HealthImpactResult:
        cache_key = f'prithvinet:health:{zone_id}:{period}'
        cached = await self.redis.get(cache_key)
        if cached:
            payload = json.loads(cached)
            return HealthImpactResult(**payload)

        days_map = {'month': 30, 'quarter': 90, 'year': 365}
        days_in_period = days_map.get(period, 30)

        pop_row = (await db.execute(text('SELECT population FROM monitoring_zones WHERE id = :id'), {'id': str(zone_id)})).first()
        population = int(pop_row[0] if pop_row else 100000)

        rows = (await db.execute(text(
            "SELECT parameter, AVG(value) FROM monitoring_readings "
            "WHERE zone_id = :id AND time >= NOW() - (:days || ' days')::interval "
            "GROUP BY parameter"
        ), {'id': str(zone_id), 'days': days_in_period})).all()

        contrib: Dict[str, float] = {}
        for parameter, avg_value in rows:
            coeff = self.coeffs.get(parameter, {}).get('coefficient', 0.0)
            contrib[parameter] = float(avg_value or 0.0) * coeff

        total = sum(contrib.values())
        daly_per_1000 = total * (population / 1000.0) * (days_in_period / 365.0)
        dominant = max(contrib, key=contrib.get) if contrib else 'PM2.5'

        result = HealthImpactResult(
            daly_per_1000=daly_per_1000,
            life_years_lost=daly_per_1000 / 365.0,
            dominant_pollutant=dominant,
            population_estimate=population,
        )

        await self.redis.set(cache_key, json.dumps(result.__dict__), ex=21600)
        return result
