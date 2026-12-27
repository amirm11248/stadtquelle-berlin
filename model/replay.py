"""Isolated replay, refresh or export. Always creates a NEW directory."""

from pathlib import Path
import subprocess, sys, shutil, hashlib, tarfile, json
from evidence import verify

mode, target = sys.argv[1:]
assert mode in ["freeze", "replay", "refresh"]
root = Path(target).resolve()
root.mkdir(parents=True, exist_ok=False)
if mode != "refresh":
    verify()
pins = [
    Path(row.split()[1]) for row in Path("model/sha256.txt").read_text().splitlines()
]
if mode == "freeze":
    with tarfile.open(root / "stadtquelle-inputs.tar.gz", "w:gz") as tar:
        for p in pins + [
            Path("model/sha256.txt"),
            Path("licenses/sources.txt"),
            Path("reports/manifest.json"),
            Path("reports/catalogue.json"),
        ]:
            tar.add(p)
    sys.exit()
for folder in ["model", "licenses", "reports", "public"]:
    shutil.copytree(
        folder,
        root / folder,
        ignore=shutil.ignore_patterns(
            "__pycache__", "wegepruefung*", "*.zip", "evidence", "tests", "baseline"
        ),
    )
(root / ".cache").mkdir()


def run(script, *args):
    subprocess.run(
        [sys.executable, "model/" + script + ".py", *args], cwd=root, check=True
    )


if mode == "refresh":
    run("download")
    run("download", "mss")
    run("census")
    changes = {}
    for p in (root / ".cache").glob("*"):
        if p.suffix not in (".json", ".zip"):
            continue

        def digest(f):
            return hashlib.sha256(f.read_bytes()).hexdigest() if f.exists() else None

        changes[p.name] = [digest(Path(".cache") / p.name), digest(p)]
    (root / "changes.json").write_text(json.dumps(changes, indent=2))
    sys.exit()
for p in pins:
    if p.parts[0] == ".cache":
        shutil.copyfile(p, root / p)
for task in [
    "census",
    "paths",
    "cellmap",
    "solve",
    "check",
    "validate",
    "map",
    "evidence",
    "scenarios",
    "benchmark",
]:
    run(task)
run("fieldwork", "--desktop")
run("paths", "--expand")
run("audit")
run("desktop")
for p in Path("public/data").rglob("*.json"):
    assert json.loads(p.read_bytes()) == json.loads((root / p).read_bytes()), p
print("Full frozen replay matched all JSON data")
