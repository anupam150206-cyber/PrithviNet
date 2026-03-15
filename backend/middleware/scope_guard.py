"""PrithviNet scope guard for FastAPI.

This adapts the portal scope rules to the current Python backend.
Auth integration can later replace header-based role context.
"""
from typing import Optional, Dict, Any, List
from fastapi import Header


def _parse_station_ids(raw: Optional[str]) -> List[str]:
    if not raw:
        return []
    return [x.strip() for x in raw.split(',') if x.strip()]


async def get_scope_context(
    x_role: Optional[str] = Header(default="SUPER_ADMIN"),
    x_district: Optional[str] = Header(default=None),
    x_industry_id: Optional[str] = Header(default=None),
    x_station_ids: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """Returns scoped context from request headers.

    Expected values:
    - x-role: SUPER_ADMIN | REGIONAL_OFFICER | MONITORING_TEAM | INDUSTRY_USER | CITIZEN
    - x-district: district name for officer/monitoring
    - x-industry-id: linked industry id for industry users
    - x-station-ids: comma-separated station ids for monitoring teams
    """
    role = (x_role or "SUPER_ADMIN").upper()
    return {
        "role": role,
        "district": x_district,
        "industry_id": x_industry_id,
        "station_ids": _parse_station_ids(x_station_ids),
    }


def apply_district_scope(records: List[Dict[str, Any]], scope: Dict[str, Any]) -> List[Dict[str, Any]]:
    role = scope.get("role")
    district = scope.get("district")
    if role in {"REGIONAL_OFFICER", "MONITORING_TEAM"} and district:
        return [r for r in records if r.get("district") == district]
    return records


def enforce_industry_scope(record: Dict[str, Any], scope: Dict[str, Any]) -> bool:
    role = scope.get("role")
    if role != "INDUSTRY_USER":
        return True
    return str(record.get("industry_id")) == str(scope.get("industry_id"))
