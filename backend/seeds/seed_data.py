# backend/seeds/seed_data.py
from __future__ import annotations

import asyncio
from datetime import datetime, timedelta
from uuid import uuid4

import bcrypt
from sqlalchemy import text

from backend.db import AsyncSessionLocal  # type: ignore


ZONES = [
    ('Bhilai Industrial', 'air', 21.1938, 81.3509, 'IMD_BHILAI', 720000),
    ('Raipur Central', 'mixed', 21.2514, 81.6296, 'IMD_RAIPUR', 1010000),
    ('Korba Thermal', 'air', 22.3595, 82.7501, 'IMD_KORBA', 610000),
    ('Durg Water Body', 'water', 21.1904, 81.2849, 'IMD_DURG', 560000),
    ('Naya Raipur', 'noise', 21.1612, 81.7862, 'IMD_NAYA', 310000),
]

INDUSTRIES = [
    'Bhilai Steel Plant', 'NTPC Korba', 'Lafarge Cement', 'BALCO', 'Ambuja Cement',
    'Jindal Power', 'Siltara Chemical', 'Monnet Ispat', 'HEG Graphite', 'Prakash Industries',
    'Ultratech Hirmi', 'Godawari Power', 'Shyam Steel', 'SECL Opencast', 'Korba Aluminium'
]


def _pwd(raw: str) -> str:
    return bcrypt.hashpw(raw.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


async def run() -> None:
    async with AsyncSessionLocal() as db:
        zone_ids = []
        for name, zone_type, lat, lon, imd_station_id, population in ZONES:
            zid = str(uuid4())
            zone_ids.append(zid)
            await db.execute(text(
                "INSERT INTO monitoring_zones (id, name, zone_type, geometry, imd_station_id, population, created_at) "
                "VALUES (:id, :name, :zt, ST_SetSRID(ST_MakePoint(:lon,:lat),4326), :imd, :pop, NOW())"
            ), {'id': zid, 'name': name, 'zt': zone_type, 'lon': lon, 'lat': lat, 'imd': imd_station_id, 'pop': population})

        for idx, industry in enumerate(INDUSTRIES):
            await db.execute(text(
                "INSERT INTO industries (id, name, category, zone_id, contact_email, green_score, cpcb_id, created_at) "
                "VALUES (:id, :name, :cat, :zone_id, :email, :score, :cpcb, NOW())"
            ), {
                'id': str(uuid4()),
                'name': industry,
                'cat': 'Heavy Industry',
                'zone_id': zone_ids[idx % len(zone_ids)],
                'email': f"compliance{idx+1}@industry.in",
                'score': 48 + (idx % 20),
                'cpcb': f"CPCB-{idx+1000}",
            })

        limits = [
            ('AQI', 'air', 100, 0, 'index', 'CPCB-NAAQS'), ('PM2.5', 'air', 60, 0, 'µg/m³', 'CPCB-NAAQS'),
            ('PM10', 'air', 100, 0, 'µg/m³', 'CPCB-NAAQS'), ('NO2', 'air', 80, 0, 'µg/m³', 'CPCB-NAAQS'),
            ('SO2', 'air', 80, 0, 'µg/m³', 'CPCB-NAAQS'), ('O3', 'air', 100, 0, 'µg/m³', 'CPCB-NAAQS'),
            ('pH', 'water', 8.5, 6.5, 'pH', 'CPCB-WQ'), ('BOD', 'water', 30, 0, 'mg/L', 'CPCB-WQ'),
            ('DO', 'water', 99, 4, 'mg/L', 'CPCB-WQ'), ('LAeq', 'noise', 75, 0, 'dB', 'CPCB-Noise'),
        ]
        for p, zt, up, low, unit, std in limits:
            await db.execute(text(
                "INSERT INTO prescribed_limits (id, parameter, zone_type, upper_limit, lower_limit, unit, cpcb_standard, created_at) "
                "VALUES (gen_random_uuid(), :p, :zt, :up, :low, :u, :s, NOW())"
            ), {'p': p, 'zt': zt, 'up': up, 'low': low, 'u': unit, 's': std})

        now = datetime.utcnow()
        for h in range(24):
            ts = now - timedelta(hours=23 - h)
            for idx, zid in enumerate(zone_ids):
                base_pm25 = 50 + (idx * 8)
                if idx == 0 and h == 14:
                    base_pm25 = 290
                await db.execute(text(
                    "INSERT INTO monitoring_readings (time, zone_id, parameter, value, unit, source, quality) "
                    "VALUES (:t, :z, 'PM2.5', :v, 'µg/m³', 'seed', 'verified')"
                ), {'t': ts, 'z': zid, 'v': base_pm25})
                await db.execute(text(
                    "INSERT INTO monitoring_readings (time, zone_id, parameter, value, unit, source, quality) "
                    "VALUES (:t, :z, 'AQI', :v, 'index', 'seed', 'verified')"
                ), {'t': ts, 'z': zid, 'v': min(500, base_pm25 * 2)})

        await db.execute(text(
            "INSERT INTO users (id, name, email, phone, role, zone_id, preferred_language, notification_enabled, created_at) VALUES "
            "(:a, 'Super Admin', 'admin@prithvinet.in', '+919999000001', 'super_admin', NULL, 'en', true, NOW()),"
            "(:b, 'Regional Officer', 'officer@prithvinet.in', '+919999000002', 'regional_officer', :z, 'en', true, NOW()),"
            "(:c, 'Citizen User', 'citizen@prithvinet.in', '+919999000003', 'citizen', :z, 'hi', true, NOW())"
        ), {'a': str(uuid4()), 'b': str(uuid4()), 'c': str(uuid4()), 'z': zone_ids[0]})

        await db.execute(text(
            "INSERT INTO user_credentials (user_email, password_hash) VALUES (:a,:pa),(:b,:pb),(:c,:pc)"
        ), {
            'a': 'admin@prithvinet.in', 'pa': _pwd('prithvinet2024'),
            'b': 'officer@prithvinet.in', 'pb': _pwd('prithvinet2024'),
            'c': 'citizen@prithvinet.in', 'pc': _pwd('prithvinet2024'),
        })

        await db.commit()


if __name__ == '__main__':
    asyncio.run(run())
