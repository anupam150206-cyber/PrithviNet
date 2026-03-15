# backend/integrations/imd_client.py
from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from typing import Any

import httpx
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


class IMDAPIError(Exception):
    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


@dataclass
class MetDataSchema:
    station_id: str
    wind_speed_kmh: float
    wind_dir_deg: float
    temp_c: float
    humidity_pct: float


class IMDClient:
    def __init__(self) -> None:
        self.api_key = os.environ.get('IMD_API_KEY')
        self.base_url = os.environ.get('IMD_BASE_URL')
        if not self.api_key or not self.base_url:
            raise RuntimeError('Missing IMD_API_KEY or IMD_BASE_URL environment variables')

    async def get_current_weather(self, station_id: str, db: AsyncSession | None = None) -> MetDataSchema:
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                resp = await client.get(
                    f"{self.base_url}/current-weather",
                    params={'stationId': station_id, 'apiKey': self.api_key},
                )
                if resp.status_code >= 400:
                    raise IMDAPIError(resp.status_code, f'IMD API error: {resp.text}')
                payload: dict[str, Any] = resp.json()
                return MetDataSchema(
                    station_id=station_id,
                    wind_speed_kmh=float(payload.get('wind_speed_kmh', payload.get('windSpeed', 0.0))),
                    wind_dir_deg=float(payload.get('wind_dir_deg', payload.get('windDirection', 0.0))),
                    temp_c=float(payload.get('temp_c', payload.get('temperature', 0.0))),
                    humidity_pct=float(payload.get('humidity_pct', payload.get('humidity', 0.0))),
                )
        except IMDAPIError:
            if db is not None:
                logger.warning('IMD API failed; falling back to DB cache', extra={'station_id': station_id})
                row = (await db.execute(text(
                    "SELECT wind_speed_kmh, wind_dir_deg, temp_c, humidity_pct FROM met_data "
                    "WHERE zone_id = :station_id ORDER BY time DESC LIMIT 1"
                ), {'station_id': station_id})).first()
                if row:
                    return MetDataSchema(
                        station_id=station_id,
                        wind_speed_kmh=float(row[0]),
                        wind_dir_deg=float(row[1]),
                        temp_c=float(row[2]),
                        humidity_pct=float(row[3]),
                    )
            raise
