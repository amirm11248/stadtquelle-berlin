"""One release check. Run from repository root with the pinned Python on PATH."""

from pathlib import Path
import sys, subprocess, datetime, json, hashlib, time, platform, os

root = Path("reports")
logs = root / "tests"
logs.mkdir(exist_ok=True, parents=True)
Path(".runs").mkdir(exist_ok=True)


def version(*args):
    return subprocess.check_output(args, text=True).strip()


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


tasks = {
    "unit": "npm test",
    "coverage": "python model/test_coverage.py",
    "fixtures": "python model/test_scenarios.py",
    "independent": "python model/audit.py",
    "build": "npm run build",
    "briefings": "node scripts/briefings.mjs",
    "release": "npm run release",
    "assets": "node tests/assets.mjs",
    "browser": "npm run test:browser",
    "matrix": "node tests/competition.mjs",
    "package": "node tests/artifact.mjs",
    "sources": "python scripts/links.py",
}
checks = [dict(id=k, command=v, status="NOT RUN") for k, v in tasks.items()]
record = dict(
    commit=version("git", "rev-parse", "HEAD") if Path(".git").exists() else None,
    os=platform.platform(),
    node=version("node", "-v"),
    npm=version("npm", "-v"),
    python=sys.version,
    checks=checks,
)


def save():
    (root / "acceptance.json").write_text(json.dumps(record, indent=2))


save()
for c in checks:
    name = c["id"]
    log = logs / (name + ".log")
    start = time.monotonic()
    c.update(
        timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat(), log=str(log)
    )
    args = c["command"].split()
    if args[0] == "python":
        args[0] = sys.executable
    print(name, flush=True)
    with open(log, "w") as stream:
        run = subprocess.run(
            args,
            stdout=stream,
            stderr=subprocess.STDOUT,
            env={**os.environ, "LIVE": "1"},
        )
    c.update(
        exitCode=run.returncode,
        seconds=round(time.monotonic() - start, 3),
        status="PASS"
        if not run.returncode
        else "BLOCKED"
        if name == "sources" and run.returncode == 3
        else "FAIL",
    )
    save()
    if c["status"] == "FAIL":
        print(log.read_text()[-1500:])
        sys.exit(1)
record["artifacts"] = {
    str(p): sha(p)
    for p in [Path("StadtQuelle-Berlin-Web.zip"), *Path("dist").rglob("*")]
    if p.is_file()
}
record["decision"] = (
    "HOLD · owner approval, publication and live verification outstanding"
)
save()
print(record["decision"])
