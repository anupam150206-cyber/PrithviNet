# backend/services/anomaly_service.py
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import List


@dataclass
class AnomalyAlert:
    zone_id: str
    parameter: str
    value: float
    limit_value: float
    severity: str
    probable_source: str
    triggered_at: datetime


class AnomalyService:
    def detect(self, zone_id: str, readings: dict[str, float], zone_type: str, now: datetime | None = None) -> List[AnomalyAlert]:
        now = now or datetime.utcnow()
        alerts: List[AnomalyAlert] = []

        pH = readings.get('ph')
        if pH is not None and (pH < 6.0 or pH > 9.0):
            alerts.append(AnomalyAlert(zone_id, 'WATER_PH_CRITICAL', pH, 6.0 if pH < 6.0 else 9.0, 'critical', 'water chemistry shift', now))

        bod = readings.get('bod')
        if bod is not None and bod > 50.0:
            alerts.append(AnomalyAlert(zone_id, 'WATER_BOD_HIGH', bod, 50.0, 'high', 'organic load', now))

        do = readings.get('do')
        if do is not None and do < 3.0:
            alerts.append(AnomalyAlert(zone_id, 'WATER_DO_LOW', do, 3.0, 'high', 'oxygen depletion', now))

        laeq = readings.get('laeq')
        hour = now.hour
        is_day = 6 <= hour < 22
        if laeq is not None:
            if zone_type == 'industrial':
                limit = 75.0 if is_day else 70.0
                if laeq > limit:
                    alerts.append(AnomalyAlert(zone_id, 'NOISE_INDUSTRIAL_BREACH', laeq, limit, 'high', 'industrial activity', now))
            if zone_type == 'residential':
                limit = 55.0 if is_day else 45.0
                if laeq > limit:
                    alerts.append(AnomalyAlert(zone_id, 'NOISE_RESIDENTIAL_BREACH', laeq, limit, 'medium', 'community noise', now))

        return alerts
