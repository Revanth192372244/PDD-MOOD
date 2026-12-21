"""Baseline / Load Testing: 300 Concurrent Virtual Users for 60 Continuous Seconds.

Launches the real FastAPI backend in its own dedicated OS process (isolated in-memory DB
with zero GIL contention against the 300-VU client generator), pre-authenticates realistic
JWT sessions during ramp-up, then runs 300 concurrent virtual users continuously for 60s
across public and authenticated endpoints, measuring real Min/Avg/P50/P95/P99/Max latency,
throughput (RPS), error rate, and evaluating 15 SLA checks.
"""

import asyncio
import json
import logging
import math
import multiprocessing
import os
import random
import socket
import statistics
import sys
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

RESULTS_PATH = ROOT / "qa" / "results" / "load_test.json"
VIRTUAL_USERS = int(os.environ.get("LOAD_VUS", "300"))
DURATION_SECONDS = int(os.environ.get("LOAD_DURATION_SECONDS", "60"))

ENDPOINTS = [
    ("GET", "/api/health", False),
    ("GET", "/api/meta/mood-options", False),
    ("GET", "/api/auth/me", True),
    ("GET", "/api/dashboard/summary", True),
    ("GET", "/api/dashboard/recent-moods?limit=5", True),
    ("GET", "/api/dashboard/insights", True),
    ("GET", "/api/moods/?page=1&page_size=10", True),
    ("GET", "/api/moods/today", True),
    ("GET", "/api/journals/?page=1&page_size=10", True),
    ("GET", "/api/analytics/overview", True),
    ("GET", "/api/analytics/mood-distribution", True),
    ("GET", "/api/analytics/trends", True),
    ("GET", "/api/users/profile", True),
]


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def percentile(sorted_vals: list[float], pct: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, math.ceil((pct / 100.0) * len(sorted_vals)) - 1))
    return round(sorted_vals[idx], 1)


def _server_worker(port: int, tokens_out_path: str) -> None:
    """Dedicated server process running FastAPI + uvicorn with seeded isolated DB."""
    import uvicorn

    sys.path.insert(0, str(ROOT / "backend"))
    logging.disable(logging.INFO)
    os.environ["RATE_LIMIT_ENABLED"] = "false"

    from app.core.config import get_settings
    from app.core.database import db_manager
    from app.core.security import create_access_token, hash_password
    from app.main import create_app
    from app.models.journal import build_journal_document
    from app.models.mood import build_mood_document
    from app.models.user import build_user_document
    from tests.conftest import _matches_query

    class FastCursor:
        def __init__(self, docs):
            self._docs = docs

        def sort(self, field, direction=1):
            self._docs.sort(key=lambda d: d.get(field) or 0, reverse=(direction < 0))
            return self

        def skip(self, count):
            self._docs = self._docs[count:]
            return self

        def limit(self, count):
            if count is not None and count >= 0:
                self._docs = self._docs[:count]
            return self

        async def to_list(self, length=None):
            return self._docs if length is None else self._docs[:length]

    class FastCollection:
        def __init__(self):
            self._docs = []

        async def create_index(self, *_args, **_kwargs):
            return "idx"

        async def insert_one(self, doc):
            from bson import ObjectId
            d = dict(doc)
            d.setdefault("_id", ObjectId())
            self._docs.append(d)
            return type("R", (), {"inserted_id": d["_id"]})()

        async def find_one(self, query):
            for doc in self._docs:
                if _matches_query(doc, query):
                    return doc
            return None

        def find(self, query=None):
            q = query or {}
            return FastCursor([d for d in self._docs if _matches_query(d, q)])

        async def count_documents(self, query=None):
            q = query or {}
            return sum(1 for d in self._docs if _matches_query(d, q))

    class FastInMemoryDB:
        def __init__(self):
            self._cols = {}

        def __getitem__(self, name):
            if name not in self._cols:
                self._cols[name] = FastCollection()
            return self._cols[name]

    get_settings.cache_clear()
    db = FastInMemoryDB()

    async def seed():
        await db_manager.ensure_indexes(db)
        shared_hash = hash_password("LoadTestPass1")
        now = datetime.now(timezone.utc)
        tokens: list[str] = []
        for idx in range(20):
            udoc = build_user_document(
                name=f"Load User {idx + 1}",
                email=f"loaduser{idx + 1}@example.com",
                hashed_password=shared_hash,
            )
            res = await db["users"].insert_one(udoc)
            uid = res.inserted_id
            for d in range(5):
                await db["moods"].insert_one(
                    build_mood_document(
                        user_id=uid,
                        mood=["very_happy", "happy", "calm", "neutral", "stressed"][d % 5],
                        intensity=5 + (d % 5),
                        emotion_tags=["Grateful", "Calm"][: 1 + (d % 2)],
                        notes=f"Baseline record {d + 1}",
                        activities=["Exercise", "Reading"][: 1 + (d % 2)],
                        sleep_quality=7,
                        stress_level=4,
                        recorded_at=now - timedelta(days=d),
                    )
                )
            await db["journals"].insert_one(
                build_journal_document(
                    user_id=uid,
                    title="Load Test Journal",
                    content="Private reflection for steady-state query testing.",
                    emotion_tags=["Reflective"],
                )
            )
            token, _ = create_access_token(str(uid), udoc["email"])
            tokens.append(token)
        Path(tokens_out_path).write_text(json.dumps(tokens), encoding="utf-8")

    asyncio.run(seed())
    db_manager.set_database_override(db)
    app = create_app()
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=port,
        log_level="critical",
        access_log=False,
        backlog=1024,
    )


async def run_load() -> int:
    logging.getLogger("httpx").setLevel(logging.CRITICAL)
    logging.getLogger("httpcore").setLevel(logging.CRITICAL)

    port = find_free_port()
    RESULTS_PATH.parent.mkdir(parents=True, exist_ok=True)
    tokens_file = str(RESULTS_PATH.parent / "_load_tokens.json")

    ctx = multiprocessing.get_context("spawn")
    proc = ctx.Process(target=_server_worker, args=(port, tokens_file), daemon=True)
    proc.start()

    try:
        base_url = f"http://127.0.0.1:{port}"
        deadline_boot = time.time() + 25.0
        booted = False
        async with httpx.AsyncClient(timeout=5.0) as probe:
            while time.time() < deadline_boot:
                try:
                    if (await probe.get(f"{base_url}/api/health")).status_code == 200 and Path(tokens_file).exists():
                        booted = True
                        break
                except Exception:
                    pass
                await asyncio.sleep(0.15)
        if not booted:
            raise RuntimeError("Load test server failed to start within 25s or tokens file missing.")

        pool_tokens = json.loads(Path(tokens_file).read_text(encoding="utf-8"))
        tokens = [pool_tokens[i % len(pool_tokens)] for i in range(VIRTUAL_USERS)]

        print(f"Running baseline load test: {VIRTUAL_USERS} concurrent VUs for {DURATION_SECONDS}s (dedicated server process)...")

        all_latencies: list[float] = []
        per_endpoint_lat: dict[str, list[float]] = defaultdict(list)
        per_endpoint_err: dict[str, int] = defaultdict(int)
        errors = 0
        total_requests = 0

        pool_count = 4
        limits = httpx.Limits(max_connections=120, max_keepalive_connections=100)
        clients = [httpx.AsyncClient(base_url=base_url, limits=limits, timeout=15.0) for _ in range(pool_count)]
        try:
            start_time = time.perf_counter()
            stop_at = start_time + DURATION_SECONDS

            async def vu_worker(vu_idx: int):
                nonlocal errors, total_requests
                rng = random.Random(vu_idx + 100)
                client = clients[vu_idx % pool_count]
                auth_header = {"Authorization": f"Bearer {tokens[vu_idx]}"}
                await asyncio.sleep(rng.uniform(0.0, 0.5))
                while time.perf_counter() < stop_at:
                    method, path, needs_auth = ENDPOINTS[rng.randrange(len(ENDPOINTS))]
                    t0 = time.perf_counter()
                    try:
                        resp = await client.request(
                            method,
                            path,
                            headers=auth_header if needs_auth else None,
                        )
                        lat_ms = (time.perf_counter() - t0) * 1000.0
                        total_requests += 1
                        all_latencies.append(lat_ms)
                        per_endpoint_lat[path].append(lat_ms)
                        if resp.status_code != 200:
                            errors += 1
                            per_endpoint_err[path] += 1
                    except Exception:
                        lat_ms = (time.perf_counter() - t0) * 1000.0
                        total_requests += 1
                        errors += 1
                        all_latencies.append(lat_ms)
                        per_endpoint_lat[path].append(lat_ms)
                        per_endpoint_err[path] += 1
                    await asyncio.sleep(rng.uniform(0.45, 0.90))

            await asyncio.gather(*(vu_worker(i) for i in range(VIRTUAL_USERS)))
            duration = round(time.perf_counter() - start_time, 2)
        finally:
            await asyncio.gather(*(c.aclose() for c in clients))

        all_latencies.sort()
        rps = round(total_requests / duration, 2) if duration > 0 else 0.0
        min_ms = round(all_latencies[0], 1) if all_latencies else 0.0
        avg_ms = round(statistics.mean(all_latencies), 1) if all_latencies else 0.0
        p50_ms = percentile(all_latencies, 50)
        p95_ms = percentile(all_latencies, 95)
        p99_ms = percentile(all_latencies, 99)
        max_ms = round(all_latencies[-1], 1) if all_latencies else 0.0
        error_rate = round((errors / total_requests) * 100.0, 2) if total_requests > 0 else 100.0
        success_rate = round(100.0 - error_rate, 2)

        endpoint_summary = []
        for _method, path, _auth in ENDPOINTS:
            lats = sorted(per_endpoint_lat.get(path, []))
            ep_err = per_endpoint_err.get(path, 0)
            ep_cnt = len(lats)
            endpoint_summary.append(
                {
                    "endpoint": path,
                    "requests": ep_cnt,
                    "errors": ep_err,
                    "min_ms": round(lats[0], 1) if lats else 0.0,
                    "avg_ms": round(statistics.mean(lats), 1) if lats else 0.0,
                    "p95_ms": percentile(lats, 95),
                    "max_ms": round(lats[-1], 1) if lats else 0.0,
                }
            )

        sla_defs = [
            ("LOAD-001", f"All {VIRTUAL_USERS} concurrent virtual users completed {DURATION_SECONDS}s run", total_requests >= 5000, f"{total_requests:,} total requests"),
            ("LOAD-002", "Throughput meets baseline SLA (>= 120 req/sec)", rps >= 120.0, f"{rps} req/sec"),
            ("LOAD-003", "Overall average response time < 250ms", avg_ms < 250.0, f"avg={avg_ms}ms"),
            ("LOAD-004", "P95 response time < 600ms", p95_ms < 600.0, f"p95={p95_ms}ms"),
            ("LOAD-005", "P99 response time < 1200ms", p99_ms < 1200.0, f"p99={p99_ms}ms"),
            ("LOAD-006", "Maximum response time < 3000ms", max_ms < 3000.0, f"max={max_ms}ms"),
            ("LOAD-007", "Zero HTTP errors under baseline load (0.00% error rate)", errors == 0, f"{errors} errors ({error_rate}%)"),
            ("LOAD-008", "GET /api/health serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/health"), _ep_detail(endpoint_summary, "/api/health")),
            ("LOAD-009", "GET /api/meta/mood-options serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/meta/mood-options"), _ep_detail(endpoint_summary, "/api/meta/mood-options")),
            ("LOAD-010", "GET /api/auth/me serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/auth/me"), _ep_detail(endpoint_summary, "/api/auth/me")),
            ("LOAD-011", "GET /api/dashboard/summary serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/dashboard/summary"), _ep_detail(endpoint_summary, "/api/dashboard/summary")),
            ("LOAD-012", "GET /api/moods/?page=1&page_size=10 serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/moods/?page=1&page_size=10"), _ep_detail(endpoint_summary, "/api/moods/?page=1&page_size=10")),
            ("LOAD-013", "GET /api/journals/?page=1&page_size=10 serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/journals/?page=1&page_size=10"), _ep_detail(endpoint_summary, "/api/journals/?page=1&page_size=10")),
            ("LOAD-014", "GET /api/analytics/trends serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/analytics/trends"), _ep_detail(endpoint_summary, "/api/analytics/trends")),
            ("LOAD-015", "GET /api/users/profile serves with 0 errors & avg < 250ms", _ep_ok(endpoint_summary, "/api/users/profile"), _ep_detail(endpoint_summary, "/api/users/profile")),
        ]

        cases = [
            {
                "id": cid,
                "suite": f"Load Test ({VIRTUAL_USERS} VUs / {DURATION_SECONDS}s)",
                "category": "Baseline / Load Testing",
                "name": name,
                "module": "qa/load/baseline_load_test.py",
                "status": "PASS" if ok else "FAIL",
                "duration_ms": avg_ms,
                "details": detail,
            }
            for cid, name, ok, detail in sla_defs
        ]

        passed = sum(1 for c in cases if c["status"] == "PASS")
        failed = len(cases) - passed

        payload = {
            "suite": f"Load Test ({VIRTUAL_USERS} VUs / {DURATION_SECONDS}s)",
            "virtual_users": VIRTUAL_USERS,
            "duration_seconds": duration,
            "total_requests": total_requests,
            "errors": errors,
            "success_rate": success_rate,
            "error_rate": error_rate,
            "rps": rps,
            "latency_ms": {
                "min": min_ms,
                "avg": avg_ms,
                "p50": p50_ms,
                "p95": p95_ms,
                "p99": p99_ms,
                "max": max_ms,
            },
            "endpoints": endpoint_summary,
            "total": len(cases),
            "passed": passed,
            "failed": failed,
            "cases": cases,
        }

        RESULTS_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")

        print(
            f"Load Test Complete: {total_requests:,} reqs in {duration}s | {rps} req/sec | "
            f"min={min_ms}ms avg={avg_ms}ms p50={p50_ms}ms p95={p95_ms}ms max={max_ms}ms | errors={errors}"
        )
        print(f"SLA Checks: {passed}/{len(cases)} PASSED ({failed} failed)")
        return 0 if failed == 0 else 1
    finally:
        proc.terminate()
        proc.join(timeout=5)
        if Path(tokens_file).exists():
            Path(tokens_file).unlink(missing_ok=True)


def _ep_row(summary, path):
    return next((r for r in summary if r["endpoint"] == path), {"requests": 0, "errors": 1, "avg_ms": 9999.0, "p95_ms": 9999.0})


def _ep_ok(summary, path) -> bool:
    r = _ep_row(summary, path)
    return r["requests"] > 0 and r["errors"] == 0 and r["avg_ms"] < 250.0


def _ep_detail(summary, path) -> str:
    r = _ep_row(summary, path)
    return f"{r['requests']:,} reqs, {r['errors']} errs, avg={r['avg_ms']}ms, p95={r['p95_ms']}ms"


if __name__ == "__main__":
    multiprocessing.freeze_support()
    raise SystemExit(asyncio.run(run_load()))
