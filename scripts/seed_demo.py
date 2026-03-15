"""
Idempotent demo data seeder for current JSON-based PrithviNet prototype.
Usage:
    python scripts/seed_demo.py
    python scripts/seed_demo.py --wipe

Runtime target: < 60s.
"""
import argparse
import json
from datetime import datetime, timedelta
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
DEMO_PATH = DATA_DIR / "demo_seed.json"


USERS = [
    {"email": "admin@prithvinet.in", "password": "Demo@2026!", "role": "super_admin", "scope": "all"},
    {"email": "officer@prithvinet.in", "password": "Demo@2026!", "role": "regional_officer", "scope": "Raipur"},
    {"email": "monitor@prithvinet.in", "password": "Demo@2026!", "role": "monitoring_team", "scope": "MU-RIP-01"},
    {"email": "industry@prithvinet.in", "password": "Demo@2026!", "role": "industry_user", "scope": "Bhilai Steel Plant"},
    {"email": "citizen@prithvinet.in", "password": "Demo@2026!", "role": "citizen", "scope": "Bhilai"},
]


def generate_readings(days: int = 30):
    out = []
    base = datetime.utcnow() - timedelta(days=days)
    for i in range(days * 24):
        ts = base + timedelta(hours=i)
        hour = ts.hour
        peak = 1.5 if hour in range(7, 10) or hour in range(18, 21) else 1.0
        value = max(8.0, 85 * peak)
        out.append({"id": f"demo_r_{i}", "timestamp": ts.isoformat(), "parameter": "pm25", "value": round(value, 1), "unit": "ug/m3"})
    return out


def seed():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    payload = {
        "generated_at": datetime.utcnow().isoformat(),
        "users": USERS,
        "violations": [
            {"id": "demo_vio_001", "industry": "Bhilai Steel Plant", "parameter": "pm25", "status": "escalated"},
            {"id": "demo_vio_002", "industry": "NTPC Korba", "parameter": "so2", "status": "acknowledged"},
            {"id": "demo_vio_003", "industry": "Raipur Cement", "parameter": "pm10", "status": "open"},
        ],
        "complaints": [
            {"id": "demo_cmp_001", "complaint_token": "TOKEN_0001", "status": "resolved"},
            {"id": "demo_cmp_002", "complaint_token": "TOKEN_0002", "status": "verified"},
            {"id": "demo_cmp_003", "complaint_token": "TOKEN_0003", "status": "submitted"},
            {"id": "demo_cmp_004", "complaint_token": "TOKEN_0004", "status": "submitted"},
            {"id": "demo_cmp_005", "complaint_token": "TOKEN_0005", "status": "verified"},
        ],
        "green_scores": [
            {"id": "demo_gs_001", "industry": "Bhilai Steel Plant", "score": 34, "status": "non_compliant"},
            {"id": "demo_gs_002", "industry": "NTPC Korba", "score": 51, "status": "at_risk"},
            {"id": "demo_gs_003", "industry": "ACC Raipur Cement", "score": 72, "status": "compliant"},
        ],
        "sensor_readings": generate_readings(30),
    }
    DEMO_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"[seed] demo data saved to {DEMO_PATH}")


def wipe():
    if DEMO_PATH.exists():
        DEMO_PATH.unlink()
        print("[seed] wiped demo_seed.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--wipe", action="store_true")
    args = parser.parse_args()
    if args.wipe:
        wipe()
    seed()
