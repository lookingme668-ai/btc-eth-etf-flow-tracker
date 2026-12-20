import json, re, sys
from datetime import datetime, timezone
from pathlib import Path
from io import StringIO
import pandas as pd
import cloudscraper

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "flows.json"
URLS = {"BTC": "https://farside.co.uk/btc/", "ETH": "https://farside.co.uk/eth/"}

def clean_num(v):
    if pd.isna(v): return None
    s = str(v).strip()
    if not s or s in {"-", "–", "—", "N/A", "nan"}: return None
    neg = s.startswith("(") and s.endswith(")")
    s = s.replace("$", "").replace(",", "").replace("(", "").replace(")", "").replace("−", "-")
    s = re.sub(r"[^0-9.\\-]", "", s)
    if not s or s in {"-", ".", "-."}: return None
    try:
        n = float(s)
        return -abs(n) if neg else n
    except ValueError:
        return None

def parse_date(v):
    s = str(v).strip()
    for fmt in ("%d %b %Y", "%d %B %Y", "%d/%m/%Y", "%Y-%m-%d", "%d-%b-%y"):
        try: return datetime.strptime(s, fmt).date().isoformat()
        except ValueError: pass
    return None

def fetch_asset(asset, scraper):
    response = scraper.get(URLS[asset], timeout=45)
    response.raise_for_status()
    tables = pd.read_html(StringIO(response.text))
    candidates = []
    for df in tables:
        df.columns = [str(c).strip().replace("\\n", " ") for c in df.columns]
        cols = [str(c).strip().lower() for c in df.columns]
        if any("date" in c for c in cols):
            candidates.append(df)
    if not candidates:
        raise RuntimeError(f"{asset}: Farside 页面未找到数据表")
    df = max(candidates, key=len).copy()
    date_col = next(c for c in df.columns if "date" in str(c).lower())
    total_col = next((c for c in df.columns if str(c).strip().lower() in {"total", "total net flow"}), None)
    if total_col is None:
        raise RuntimeError(f"{asset}: 数据表没有 Total 列")
    rows=[]
    for _, row in df.iterrows():
        date = parse_date(row[date_col])
        if not date: continue
        funds={}
        for col in df.columns:
            name=str(col).strip()
            if col in (date_col,total_col) or name.lower() in {"date","total"}: continue
            val=clean_num(row[col])
            if re.fullmatch(r"[A-Z0-9]{2,8}", name): funds[name]=val
        total=clean_num(row[total_col])
        if total is not None:
            rows.append({"date":date,"total":round(total,3),"fund_total":round(sum(v for v in funds.values() if v is not None),3) if any(v is not None for v in funds.values()) else None,"funds":funds})
    if not rows: raise RuntimeError(f"{asset}: 没有解析到有效的每日 Total")
    dedup={r["date"]:r for r in rows}
    return {"source":URLS[asset],"rows":[dedup[k] for k in sorted(dedup)]}

def main():
    scraper=cloudscraper.create_scraper(browser={"browser":"chrome","platform":"windows","desktop":True})
    previous={"assets":{}}
    if OUT.exists():
        try: previous=json.loads(OUT.read_text(encoding="utf-8"))
        except Exception: pass
    result={"updated_at":datetime.now(timezone.utc).isoformat(timespec="seconds"),"source":"Farside Investors","assets":previous.get("assets",{})}
    errors=[]
    for asset in URLS:
        try:
            result["assets"][asset]=fetch_asset(asset,scraper)
            print(f"{asset}: parsed {len(result['assets'][asset]['rows'])} rows")
        except Exception as e:
            errors.append(f"{asset}: {e}")
            print(f"WARNING {asset}: {e}",file=sys.stderr)
    if not result["assets"]:
        raise RuntimeError("BTC 和 ETH 数据均不可用")
    if errors:
        result["warning"]="；".join(errors)
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"Wrote {OUT}")

if __name__=="__main__": main()