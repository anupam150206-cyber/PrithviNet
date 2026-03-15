# backend/services/notification_service.py
from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from typing import Sequence

from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.integrations.twilio_client import TwilioClient

logger = logging.getLogger(__name__)


@dataclass
class AnomalyAlert:
    id: str
    zone_id: str
    zone_name: str
    parameter: str
    value: float
    unit: str
    ratio: float
    cigarettes: float


class NotificationService:
    def __init__(self, redis: Redis, twilio: TwilioClient) -> None:
        self.redis = redis
        self.twilio = twilio

    @staticmethod
    def _message(user_lang: str, alert: AnomalyAlert) -> str:
        if user_lang == 'hi':
            return (
                f"⚠️ पृथ्वीनेट सूचना\n{alert.zone_name} में {alert.parameter} {alert.value} {alert.unit} है "
                f"({alert.ratio}× सीमा)।\nआज आप {alert.cigarettes} निष्क्रिय सिगरेट पी रहे हैं।"
            )
        return (
            f"⚠️ PrithviNet Alert\n{alert.zone_name} — {alert.parameter} is {alert.value} {alert.unit} "
            f"({alert.ratio}× limit).\nYou are breathing {alert.cigarettes} passive cigarettes today.\n"
            "View: https://prithvinet.cg.gov.in/live"
        )

    async def dispatch_alert(self, alert: AnomalyAlert, db: AsyncSession) -> None:
        key = f"alert_batch:{alert.zone_id}"
        await self.redis.zadd(key, {alert.id: float(asyncio.get_event_loop().time())})
        await self.redis.expire(key, 60)
        count = await self.redis.zcard(key)
        if count > 5:
            logger.info('Alert batch consolidated', extra={'zone_id': alert.zone_id, 'count': count})

        rows: Sequence = (await db.execute(text(
            "SELECT id, phone, preferred_language FROM users WHERE zone_id = :z AND notification_enabled = true"
        ), {'z': alert.zone_id})).all()

        for uid, phone, lang in rows:
            message = self._message(lang or 'en', alert)
            channel = 'whatsapp'
            status = 'pending'
            sid = None
            try:
                sid = await self.twilio.send_whatsapp(phone, message)
                await asyncio.sleep(1)
                status = 'delivered'
            except Exception:  # noqa: BLE001
                channel = 'sms'
                try:
                    sid = await self.twilio.send_sms(phone, message)
                    status = 'sent'
                except Exception as exc:  # noqa: BLE001
                    status = 'failed'
                    logger.exception('Alert delivery failed', extra={'user_id': uid, 'error': str(exc)})

            await db.execute(text(
                "INSERT INTO alert_deliveries (id, alert_id, recipient_user_id, channel, phone, message_body, status, twilio_sid, sent_at) "
                "VALUES (gen_random_uuid(), :aid, :uid, :ch, :ph, :msg, :st, :sid, NOW())"
            ), {'aid': alert.id, 'uid': uid, 'ch': channel, 'ph': phone, 'msg': message, 'st': status, 'sid': sid})
        await db.commit()
