import json, sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
import math

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "flows.json"
BASE = "https://www.coinboss.com/api/etf"

def get_json(path, params):
    url = f"{BASE}/{path}?{urlencode(params)}"
    req = Request(url, headers={"User-Agent": "Mozilla/5.0 ETF-Flow-Tracker/1.0", "Accept": "application/json"})
    with urlopen(req, timeout=30) as response:
        payload = json.loads(response.read().decode("utf-8"))
    if not payload.get("success"):
        raise RuntimeError(f"{path} API returned success=false: {payload}")
    return payload

def fetch_asset(asset):
    # Aggregate endpoint returns the full published history; detail endpoint
    # provides the per-fund matrix for the most recent 120 calendar days.
    totals = get_json("flows", {"asset": asset, "days": "all"})
    details = get_json("detail", {"asset": asset, "days": 120})
    matrix = details.get("data") or {}
    rows = []
    for item in totals.get("data") or []:
        date = item.get("date")
        flow = item.get("flow")
        if not date or flow is None:
            continue
        daily = matrix.get(date) or {}
        funds = {ticker: (None if value is None else round(float(value), 3))
                 for ticker, value in daily.items() if ticker != "TOTAL"}
        known = [value for value in funds.values() if value is not None]
        fund_total = round(sum(known), 3) if known else None
        rows.append({
            "date": date,
            "total": round(float(flow), 3),
            "fund_total": fund_total,
            "funds": funds
        })
    if not rows:
        raise RuntimeError(f"{asset}: API returned no complete daily totals")

    # Reject malformed or regressed upstream responses before publishing.
    seen = set()
    for row in rows:
        try:
            datetime.strptime(row["date"], "%Y-%m-%d")
            total = float(row["total"])
        except (TypeError, ValueError) as exc:
            raise RuntimeError(f"{asset}: invalid date or total in row {row}") from exc
        if not math.isfinite(total):
            raise RuntimeError(f"{asset}: non-finite daily total on {row['date']}")
        if row["date"] in seen:
            raise RuntimeError(f"{asset}: duplicate date {row['date']}")
        seen.add(row["date"])
        for ticker, value in row["funds"].items():
            if value is not None and not math.isfinite(float(value)):
                raise RuntimeError(f"{asset}: non-finite {ticker} value on {row['date']}")
    rows.sort(key=lambda row: row["date"])
    return {
        "source": "CoinBoss public ETF flow API",
        "source_url": f"https://www.coinboss.com/api-docs/reference/etf-flows",
        "detail_source_url": f"https://www.coinboss.com/api-docs/reference/etf-detail",
        "rows": rows
    }

def main():
    previous = {"assets": {}}
    if OUT.exists():
        try:
            previous = json.loads(OUT.read_text(encoding="utf-8"))
        except Exception:
            pass

    assets = {}
    errors = []
    for asset in ("BTC", "ETH"):
        try:
            assets[asset] = fetch_asset(asset)
            print(f"{asset}: loaded {len(assets[asset]['rows'])} daily rows")
        except Exception as exc:
            errors.append(f"{asset}: {exc}")
            print(f"ERROR {asset}: {exc}", file=sys.stderr)

    if len(assets) != 2:
        # Do not publish a mixed/partial refresh as if both assets were updated.
        raise RuntimeError("BTC and ETH must both refresh successfully; " + "; ".join(errors))

    # Guard against an unexpectedly shortened or rolled-back history.
    for asset in ("BTC", "ETH"):
        old_rows = previous.get("assets", {}).get(asset, {}).get("rows", [])
        new_rows = assets[asset]["rows"]
        if old_rows:
            old_latest = max(row["date"] for row in old_rows)
            new_latest = max(row["date"] for row in new_rows)
            if new_latest < old_latest:
                raise RuntimeError(f"{asset}: upstream latest date regressed from {old_latest} to {new_latest}")
            if len(new_rows) < max(1, int(len(old_rows) * 0.98)):
                raise RuntimeError(f"{asset}: history unexpectedly shrank from {len(old_rows)} to {len(new_rows)} rows")

    quality = {}
    for asset in ("BTC", "ETH"):
        mismatches = []
        missing_details = 0
        for row in assets[asset]["rows"]:
            if row["fund_total"] is None:
                missing_details += 1
                continue
            delta = round(row["fund_total"] - row["total"], 3)
            if abs(delta) > 0.11:
                mismatches.append({"date": row["date"], "delta": delta})
        quality[asset] = {
            "checked_rows": len(assets[asset]["rows"]) - missing_details,
            "missing_detail_rows": missing_details,
            "mismatch_count": len(mismatches),
            "recent_mismatches": mismatches[-10:]
        }

    result = {
        "quality": quality,
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "CoinBoss public ETF flow API",
        "source_note": "Daily totals and fund breakdowns are relayed from a public third-party ETF flow dataset. Values may be revised by the upstream provider. The workflow validates dates, duplicate rows, numeric values and history regression; fund-detail differences are flagged, not silently overwritten.",
        "assets": assets
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT}")

if __name__ == "__main__":
    main()
