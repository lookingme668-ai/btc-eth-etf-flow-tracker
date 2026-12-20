import json, sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode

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

    result = {
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": "CoinBoss public ETF flow API",
        "source_note": "Daily totals and fund breakdowns are relayed from a public third-party ETF flow dataset. Values may be revised by the upstream provider.",
        "assets": assets
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUT}")

if __name__ == "__main__":
    main()
