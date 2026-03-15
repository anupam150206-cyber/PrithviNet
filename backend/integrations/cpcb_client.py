# backend/integrations/cpcb_client.py
from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from typing import Any

import httpx
from lxml import etree
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)


class CPCBSubmissionError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class CPCBSubmissionResult:
    submission_id: str
    status: str


class CPCBClient:
    def __init__(self) -> None:
        self.api_key = os.environ.get('CPCB_API_KEY')
        self.endpoint = os.environ.get('CPCB_ENDPOINT')
        if not self.api_key or not self.endpoint:
            raise RuntimeError('Missing CPCB_API_KEY or CPCB_ENDPOINT environment variables')

    def _to_xml(self, report: dict[str, Any]) -> str:
        root = etree.Element('CPCBReport')
        for k, v in report.items():
            node = etree.SubElement(root, str(k))
            node.text = str(v)
        return etree.tostring(root, encoding='unicode')

    async def submit_report(self, report: dict[str, Any], db: AsyncSession) -> CPCBSubmissionResult:
        request_xml = self._to_xml(report)
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{self.endpoint}/submit",
                headers={'Authorization': f'Bearer {self.api_key}', 'Content-Type': 'application/xml'},
                content=request_xml,
            )

        response_xml = resp.text
        await db.execute(text(
            "INSERT INTO cpcb_audit_log (id, report_id, action, request_payload, response_payload, http_status, created_at) "
            "VALUES (gen_random_uuid(), :report_id, :action, :req, :resp, :status, NOW())"
        ), {
            'report_id': report.get('id'),
            'action': 'submit',
            'req': request_xml,
            'resp': response_xml,
            'status': resp.status_code,
        })
        await db.commit()

        if resp.status_code >= 400:
            raise CPCBSubmissionError('CPCB_HTTP_ERROR', f'CPCB submission failed: {resp.status_code}')

        try:
            xml = etree.fromstring(response_xml.encode('utf-8'))
            submission_id = xml.findtext('.//submission_id') or 'unknown'
        except Exception as exc:  # noqa: BLE001
            raise CPCBSubmissionError('CPCB_PARSE_ERROR', f'Failed to parse CPCB response: {exc}') from exc

        return CPCBSubmissionResult(submission_id=submission_id, status='submitted')
