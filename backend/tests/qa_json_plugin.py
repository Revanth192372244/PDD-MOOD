"""Lightweight pytest plugin exporting structured QA JSON results."""

import json
import os
import time
from pathlib import Path

_RESULTS: list[dict] = []
_START_TIMES: dict[str, float] = {}


def _classify_category(nodeid: str, name: str) -> str:
    fn = name.lower()
    if fn.startswith("test_unit_"):
        return "Unit Testing"
    if fn.startswith("test_validation_"):
        return "Validation & Security"
    if fn.startswith("test_security_"):
        return "Validation & Security"
    if fn.startswith("test_functional_"):
        return "Functional Testing"
    if any(k in fn for k in ("security", "auth", "token", "password", "invalid", "isolation", "leak", "rate_limit", "cors", "header", "validation", "boundary", "schema", "reject", "object_id", "unauthorized")):
        return "Validation & Security"
    if any(k in fn for k in ("unit", "constant", "datetime", "streak", "serialize", "hash", "model", "config", "compute_", "bucket")):
        return "Unit Testing"
    return "Functional Testing"


def pytest_runtest_setup(item):
    _START_TIMES[item.nodeid] = time.perf_counter()


def pytest_runtest_logreport(report):
    if report.when == "call" or (report.when == "setup" and report.failed):
        elapsed_ms = round((time.perf_counter() - _START_TIMES.get(report.nodeid, time.perf_counter())) * 1000, 1)
        status = "PASS" if report.passed else "FAIL" if report.failed else "SKIP"
        _RESULTS.append(
            {
                "id": f"BE-{len(_RESULTS) + 1:03d}",
                "suite": "Backend (Pytest + FastAPI)",
                "category": _classify_category(report.nodeid, report.nodeid.split("::")[-1]),
                "name": report.nodeid.split("::")[-1],
                "module": report.nodeid.split("::")[0],
                "status": status,
                "duration_ms": elapsed_ms,
                "details": str(report.longrepr)[:300] if report.failed else "Assertion passed",
            }
        )


def pytest_sessionfinish(session, exitstatus):
    out_path = os.environ.get("QA_PYTEST_JSON")
    if not out_path:
        return
    target = Path(out_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "suite": "Backend (Pytest + FastAPI)",
        "total": len(_RESULTS),
        "passed": sum(1 for r in _RESULTS if r["status"] == "PASS"),
        "failed": sum(1 for r in _RESULTS if r["status"] == "FAIL"),
        "exit_status": int(exitstatus),
        "cases": _RESULTS,
    }
    target.write_text(json.dumps(payload, indent=2), encoding="utf-8")
