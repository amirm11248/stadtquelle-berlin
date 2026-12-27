from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json, re, subprocess
from datetime import datetime, timezone


def check(url):
    p = subprocess.run(
        ["curl", "-LsS", "--max-time", "35", "--retry", "1", "-w", "%{http_code}", url],
        stdout=subprocess.PIPE,
    )
    payload = p.stdout[:-3]
    status = int(p.stdout[-3:] or b"0")
    kind = "challenge" if b"bunny-shield" in payload[:2000] else "response"
    return dict(
        url=url,
        http=status,
        kind=kind,
        size=len(payload),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


urls = set(re.findall(r'href="(https://[^"]+)"', Path("src/Dialogs.tsx").read_text()))
urls.update(
    item["url"] for item in json.loads(Path("reports/catalogue.json").read_text())
)
urls.update(
    re.findall(
        r"https://www.berlin.de/[^)\s]+",
        Path("submission/FORM_CHECKLIST.md").read_text(),
    )
)
urls.update(
    "https://gdi.berlin.de/services/wfs/"
    + item["layer"].split(":")[0]
    + "?service=WFS&request=GetCapabilities"
    for item in json.loads(Path("reports/manifest.json").read_text())["wfs"].values()
)
urls.update(
    [
        "https://www.bwb.de/de/trinkbrunnen.php",
        "https://amirm11248.github.io/stadtquelle-berlin/",
        "https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip",
    ]
)
with ThreadPoolExecutor(4) as pool:
    results = list(pool.map(check, sorted(urls)))
Path("reports/links.json").write_text(json.dumps(results, indent=2))
for r in results:
    print(r["http"], r["kind"], r["url"])
blocked = [
    r
    for r in results
    if r["kind"] == "challenge"
    and r["http"] == 403
    and r["url"].startswith("https://daten.berlin.de/datensaetze/")
]
assert all(
    200 <= r["http"] < 300 and r["size"] and r["kind"] == "response"
    for r in results
    if r not in blocked
)
if blocked:
    raise SystemExit(3)
