import base64
import json
import os
import time
from datetime import datetime

import pandas as pd
import requests


URL = "https://rtdms.cpcb.gov.in/OCEMS/public/v1/fetch_industry_details"
PAYLOAD = {"state": "Chhattisgarh"}
HEADERS = {"Content-Type": "application/json"}
MAX_RETRIES = 5
INITIAL_DELAY_SECONDS = 2


def _decode_jwt_payload(jwt_token: str) -> dict:
    parts = jwt_token.split(".")
    if len(parts) < 2:
        return {}

    payload_part = parts[1]
    payload_part += "=" * (-len(payload_part) % 4)
    decoded = base64.urlsafe_b64decode(payload_part).decode("utf-8", errors="ignore")
    return json.loads(decoded)


def _parse_response_text(raw_text: str) -> dict:
    """Handle CPCB response variants: JSON, base64(JSON), and base64(JSON with JWT in data)."""
    raw_text = raw_text.strip()

    # Variant 1: direct JSON
    try:
        return json.loads(raw_text)
    except json.JSONDecodeError:
        pass

    # Variant 2: base64 encoded JSON
    decoded_text = base64.b64decode(raw_text).decode("utf-8", errors="ignore")
    decoded_obj = json.loads(decoded_text)

    # Variant 3: wrapped JWT under "data"
    token = decoded_obj.get("data")
    if isinstance(token, str) and token.count(".") >= 2:
        jwt_payload = _decode_jwt_payload(token)
        return jwt_payload

    return decoded_obj


def _write_failure_log(
    *,
    attempt: int,
    status_code: int,
    content_type: str,
    raw_text: str,
    parsed_data: object,
    note: str,
) -> str:
    os.makedirs("logs", exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    out_path = os.path.join("logs", f"cpcb_failure_{stamp}_attempt{attempt}.json")

    payload = {
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "attempt": attempt,
        "status_code": status_code,
        "content_type": content_type,
        "note": note,
        "parsed_data": parsed_data,
        "raw_response": raw_text,
    }

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    return out_path


def main() -> None:
    delay = INITIAL_DELAY_SECONDS

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = requests.post(URL, json=PAYLOAD, headers=HEADERS, timeout=30)
        except requests.RequestException as exc:
            print(f"Attempt {attempt}/{MAX_RETRIES} request failed: {exc}")
            if attempt < MAX_RETRIES:
                print(f"Retrying in {delay}s...")
                time.sleep(delay)
                delay *= 2
            continue

        content_type = response.headers.get("content-type", "")
        print(
            f"Attempt {attempt}/{MAX_RETRIES} -> HTTP {response.status_code} | content-type: {content_type}"
        )

        try:
            data = _parse_response_text(response.text)
        except Exception as exc:
            print(f"Could not parse response body on attempt {attempt}: {exc}")
            log_path = _write_failure_log(
                attempt=attempt,
                status_code=response.status_code,
                content_type=content_type,
                raw_text=response.text,
                parsed_data=None,
                note=f"parse_error: {exc}",
            )
            print(f"Failure log saved: {log_path}")
            if attempt < MAX_RETRIES:
                print(f"Retrying in {delay}s...")
                time.sleep(delay)
                delay *= 2
            continue

        # API-level failure with message, usually transient
        if isinstance(data, dict) and str(data.get("status", "")).lower() == "failed":
            message = data.get("message", "Unknown error")
            print(f"CPCB API returned failure on attempt {attempt}: {message}")
            log_path = _write_failure_log(
                attempt=attempt,
                status_code=response.status_code,
                content_type=content_type,
                raw_text=response.text,
                parsed_data=data,
                note="api_status_failed",
            )
            print(f"Failure log saved: {log_path}")
            if attempt < MAX_RETRIES:
                print(f"Retrying in {delay}s...")
                time.sleep(delay)
                delay *= 2
            continue

        # Normalize list-like payloads into tabular rows
        rows = data if isinstance(data, list) else data.get("data", data)
        if isinstance(rows, dict):
            rows = [rows]

        df = pd.json_normalize(rows)
        if df.empty:
            print("No industry records returned by API.")
            log_path = _write_failure_log(
                attempt=attempt,
                status_code=response.status_code,
                content_type=content_type,
                raw_text=response.text,
                parsed_data=data,
                note="empty_dataframe",
            )
            print(f"Failure log saved: {log_path}")
            if attempt < MAX_RETRIES:
                print(f"Retrying in {delay}s...")
                time.sleep(delay)
                delay *= 2
            continue

        out_file = "cpcb_industries_chhattisgarh.csv"
        df.to_csv(out_file, index=False)
        print(f"CSV saved: {out_file} ({len(df)} rows)")
        return

    print("All retries exhausted. Check logs/ for detailed CPCB failure responses.")


if __name__ == "__main__":
    main()