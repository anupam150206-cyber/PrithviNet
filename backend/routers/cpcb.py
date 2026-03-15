# backend/routers/cpcb.py
from __future__ import annotations

import hashlib
import hmac
import os
from typing import Dict
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.integrations.cpcb_client import CPCBClient, CPCBSubmissionError
from backend.db import get_db  # type: ignore

router = APIRouter(prefix='/cpcb', tags=['cpcb'])


def _require_super_admin() -> None:
    return None


@router.post('/submit')
async def submit_to_cpcb(payload: Dict[str, UUID], db: AsyncSession = Depends(get_db), _: None = Depends(_require_super_admin)) -> Dict[str, str]:
    report_id = payload.get('report_id')
    if not report_id:
        raise HTTPException(status_code=400, detail={'code': 'REPORT_ID_REQUIRED', 'message': 'report_id is required'})

    report = (await db.execute(text('SELECT id, zone_id, period_start, period_end FROM monitoring_reports WHERE id = :id'), {'id': str(report_id)})).mappings().first()
    if not report:
        raise HTTPException(status_code=404, detail={'code': 'REPORT_NOT_FOUND', 'message': 'Monitoring report not found'})

    client = CPCBClient()
    try:
        result = await client.submit_report(dict(report), db)
    except CPCBSubmissionError as exc:
        raise HTTPException(status_code=502, detail={'code': exc.code, 'message': exc.message}) from exc

    await db.execute(text(
        "UPDATE monitoring_reports SET cpcb_status='submitted', cpcb_submission_id=:sid, cpcb_submitted_at=NOW() WHERE id=:id"
    ), {'sid': result.submission_id, 'id': str(report_id)})
    await db.commit()
    return {'submission_id': result.submission_id, 'status': result.status}


@router.post('/webhook')
async def cpcb_webhook(payload: Dict[str, str], x_cpcb_signature: str | None = Header(default=None), db: AsyncSession = Depends(get_db)) -> Dict[str, str]:
    secret = os.environ.get('CPCB_WEBHOOK_SECRET', '')
    body = str(payload).encode('utf-8')
    expected = hmac.new(secret.encode('utf-8'), body, hashlib.sha256).hexdigest()
    if not x_cpcb_signature or not hmac.compare_digest(expected, x_cpcb_signature):
        raise HTTPException(status_code=401, detail={'code': 'INVALID_SIGNATURE', 'message': 'Invalid CPCB signature'})

    report_id = payload.get('report_id')
    status = payload.get('status', 'rejected')
    if report_id:
        await db.execute(text("UPDATE monitoring_reports SET cpcb_status=:st WHERE id=:id"), {'st': status, 'id': report_id})
        await db.execute(text(
            "INSERT INTO notifications (id, user_id, title, body, created_at) "
            "SELECT gen_random_uuid(), id, 'CPCB Update', :msg, NOW() FROM users WHERE role='super_admin'"
        ), {'msg': f"Report {report_id} status: {status}"})
        await db.commit()
    return {'status': 'ok'}
