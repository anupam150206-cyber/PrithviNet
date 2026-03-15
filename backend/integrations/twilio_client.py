# backend/integrations/twilio_client.py
from __future__ import annotations

import asyncio
import logging
import os
from typing import Final

import requests

logger = logging.getLogger(__name__)


class TwilioClient:
    def __init__(self) -> None:
        self.account_sid = os.environ.get('TWILIO_ACCOUNT_SID')
        self.auth_token = os.environ.get('TWILIO_AUTH_TOKEN')
        self.whatsapp_from = os.environ.get('TWILIO_WHATSAPP_FROM')
        self.sms_from = os.environ.get('TWILIO_SMS_FROM')
        self.messaging_service_sid = os.environ.get('TWILIO_MESSAGING_SERVICE_SID')

        missing = [k for k, v in {
            'TWILIO_ACCOUNT_SID': self.account_sid,
            'TWILIO_AUTH_TOKEN': self.auth_token,
        }.items() if not v]
        if missing:
            raise RuntimeError(f"Missing required Twilio environment variables: {', '.join(missing)}")

        self.base_url: Final[str] = f"https://api.twilio.com/2010-04-01/Accounts/{self.account_sid}"

    async def _send_with_retry(self, to: str, body: str, from_value: str = '', messaging_service_sid: str = '') -> str:
        backoff = 2.0
        last_exc: Exception | None = None
        for attempt in range(1, 4):
            try:
                data = {"To": to, "Body": body}
                if messaging_service_sid:
                    data["MessagingServiceSid"] = messaging_service_sid
                elif from_value:
                    data["From"] = from_value
                else:
                    raise RuntimeError('No Twilio sender configured. Provide From number or MessagingServiceSid.')

                def _post() -> requests.Response:
                    return requests.post(
                        f"{self.base_url}/Messages.json",
                        auth=(self.account_sid or '', self.auth_token or ''),
                        data=data,
                        timeout=20,
                    )

                resp = await asyncio.to_thread(_post)
                resp.raise_for_status()
                sid = resp.json().get('sid', '')
                logger.info('Twilio message sent', extra={'to': to, 'sid': sid, 'attempt': attempt})
                return sid
            except Exception as exc:  # noqa: BLE001
                logger.warning('Twilio send failed', extra={'to': to, 'attempt': attempt, 'error': str(exc)})
                last_exc = exc
                if attempt < 3:
                    await asyncio.sleep(backoff)
                    backoff *= 2
        raise RuntimeError(f'Failed to deliver Twilio message after retries: {last_exc}')

    async def send_whatsapp(self, phone: str, message: str) -> str:
        if not self.whatsapp_from:
            raise RuntimeError('TWILIO_WHATSAPP_FROM is not configured for WhatsApp delivery.')
        return await self._send_with_retry(to=f'whatsapp:{phone}', body=message, from_value=self.whatsapp_from or '')

    async def send_sms(self, phone: str, message: str) -> str:
        if not self.sms_from and not self.messaging_service_sid:
            raise RuntimeError('TWILIO_SMS_FROM or TWILIO_MESSAGING_SERVICE_SID must be configured for SMS delivery.')
        return await self._send_with_retry(
            to=phone,
            body=message,
            from_value=self.sms_from or '',
            messaging_service_sid=self.messaging_service_sid or '',
        )
