# backend/workers/imd_sync_worker.py
from __future__ import annotations

import logging

from celery import Celery
from sqlalchemy import text

from backend.integrations.imd_client import IMDClient
from backend.db import AsyncSessionLocal  # type: ignore

logger = logging.getLogger(__name__)

celery_app = Celery('prithvinet', broker='redis://localhost:6379/0')
celery_app.conf.beat_schedule = {
    'imd-sync-every-hour': {
        'task': 'backend.workers.imd_sync_worker.sync_imd_hourly',
        'schedule': 3600.0,
    }
}


@celery_app.task(name='backend.workers.imd_sync_worker.sync_imd_hourly')
def sync_imd_hourly() -> int:
    import asyncio

    async def _run() -> int:
        client = IMDClient()
        synced = 0
        async with AsyncSessionLocal() as db:
            zones = (await db.execute(text(
                "SELECT id, imd_station_id FROM monitoring_zones WHERE imd_station_id IS NOT NULL"
            ))).all()
            for zone_id, station_id in zones:
                try:
                    met = await client.get_current_weather(station_id, db)
                    await db.execute(text(
                        "INSERT INTO met_data (time, zone_id, wind_speed_kmh, wind_dir_deg, temp_c, humidity_pct, source) "
                        "VALUES (NOW(), :z, :ws, :wd, :tc, :h, 'imd') "
                        "ON CONFLICT (time, zone_id) DO UPDATE SET wind_speed_kmh = EXCLUDED.wind_speed_kmh, "
                        "wind_dir_deg = EXCLUDED.wind_dir_deg, temp_c = EXCLUDED.temp_c, humidity_pct = EXCLUDED.humidity_pct"
                    ), {
                        'z': zone_id,
                        'ws': met.wind_speed_kmh,
                        'wd': met.wind_dir_deg,
                        'tc': met.temp_c,
                        'h': met.humidity_pct,
                    })
                    synced += 1
                except Exception as exc:  # noqa: BLE001
                    logger.exception('IMD sync failed for zone', extra={'zone_id': str(zone_id), 'error': str(exc)})
            await db.commit()
        logger.info('IMD sync complete', extra={'synced': synced})
        return synced

    return asyncio.run(_run())
