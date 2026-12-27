"""Download original WFS layers to .cache (run from project root)."""

import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

layers = {
    "play": "gruenanlagen:spielplaetze",
    "water": "trinkwasserbrunnen:trinkwasserbrunnen",
    "network": "fussgaengernetz:b_strassenelemente",
    "districts": "alkis_bezirke:bezirksgrenzen",
    "parks": "ua_klimaanalyse_2022:pc_ua_pet_grfrei_2022",
    "residential": "ua_klimaanalyse_2022:pa_ua_pet_siedlg_2022",
    "streets": "strnetz:uebergeordnetes_strnetz",
    "land": "ua_stadtstruktur_2020:ua_stadtstruktur_2020",
}


def fetch(key):
    layer = "mss_2025:mss2025_indizes_542" if key == "mss" else layers[key]
    base = "https://gdi.berlin.de/services/wfs/" + layer.split(":")[0]
    url = f"{base}?service=WFS&version=2.0.0&request=GetFeature&typeNames={layer}&outputFormat=application/json&srsName=EPSG:25833"
    file = Path(".cache", key + ".json")
    tmp = file.with_suffix(".tmp")
    if not file.exists():
        subprocess.run(
            ["curl", "-fsSL", "--retry", "3", "--compressed", url, "-o", str(tmp)],
            check=True,
        )
        with tmp.open("rb") as f:
            if b"FeatureCollection" not in f.read(300):
                raise ValueError(tmp.read_text()[:1000])
        tmp.rename(file)
    print(key, file.stat().st_size, flush=True)


if __name__ == "__main__":
    Path(".cache").mkdir(exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(fetch, sys.argv[1:] or layers))
