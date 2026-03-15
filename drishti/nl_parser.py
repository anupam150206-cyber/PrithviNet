import json
import os
import re
from typing import Dict

try:
    import anthropic  # optional at runtime
except Exception:  # pragma: no cover
    anthropic = None


SYSTEM = """
You are an intent parser for an environmental monitoring system.
Extract structured parameters from natural language queries.
Respond ONLY with valid JSON.
Schema:
{
  "industry_id": string | null,
  "emission_reduction_pct": number between 0 and 100,
  "duration_days": number,
  "action": "reduce" | "shutdown" | "increase"
}
"""


def _rule_based(text: str) -> Dict:
    t = text.lower()

    if "shutdown" in t or "shut down" in t:
        action = "shutdown"
        pct = 100
    elif "increase" in t:
        action = "increase"
        m = re.search(r"(\d{1,3})\s*%", t)
        pct = float(m.group(1)) if m else 10
    else:
        action = "reduce"
        m = re.search(r"(\d{1,3})\s*%", t)
        pct = float(m.group(1)) if m else 30

    days = 1
    if "week" in t or "7 day" in t:
        days = 7
    elif "month" in t or "30 day" in t:
        days = 30

    industry_id = None
    if "bhilai" in t and "steel" in t:
        industry_id = "demo_bhilai_steel"
    elif "korba" in t:
        industry_id = "demo_korba_power"

    return {
        "industry_id": industry_id,
        "emission_reduction_pct": max(0, min(100, pct)),
        "duration_days": days,
        "action": action,
    }


def parse_query(text: str) -> Dict:
    key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    if anthropic is None or not key:
        return _rule_based(text)

    try:
        client = anthropic.Anthropic(api_key=key)
        resp = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=256,
            system=SYSTEM,
            messages=[{"role": "user", "content": text}],
        )
        return json.loads(resp.content[0].text)
    except Exception:
        # Always fallback to deterministic parsing for reliability in demos
        return _rule_based(text)
