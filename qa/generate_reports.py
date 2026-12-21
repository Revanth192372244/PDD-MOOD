"""Generate 4 formatted Excel (.xlsx) QA reports + GitHub Actions Step Summary Markdown."""

import json
import os
from datetime import datetime, timezone
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parents[1]
RESULTS_DIR = ROOT / "qa" / "results"
REPORTS_DIR = ROOT / "qa" / "reports"

# SerenePulse palette for Excel styling
HEADER_FILL = PatternFill("solid", fgColor="8B7CF6")
SUB_FILL = PatternFill("solid", fgColor="F1EEFE")
PASS_FILL = PatternFill("solid", fgColor="E9F8F1")
FAIL_FILL = PatternFill("solid", fgColor="FDEEEF")
ZEBRA_FILL = PatternFill("solid", fgColor="FAFAFD")
WHITE_FONT = Font(color="FFFFFF", bold=True, size=10, name="Calibri")
BOLD_FONT = Font(color="292A3A", bold=True, size=10, name="Calibri")
TITLE_FONT = Font(color="292A3A", bold=True, size=15, name="Calibri")
PASS_FONT = Font(color="1F7A52", bold=True, size=10, name="Calibri")
FAIL_FONT = Font(color="B43844", bold=True, size=10, name="Calibri")
REG_FONT = Font(color="292A3A", size=9.5, name="Calibri")
THIN_BORDER = Border(
    left=Side(style="thin", color="E2E0F0"),
    right=Side(style="thin", color="E2E0F0"),
    top=Side(style="thin", color="E2E0F0"),
    bottom=Side(style="thin", color="E2E0F0"),
)


def style_sheet_table(ws, start_row: int, headers: list[str], rows: list[list], status_col: int | None = None):
    for c_idx, h in enumerate(headers, start=1):
        cell = ws.cell(row=start_row, column=c_idx, value=h)
        cell.fill = HEADER_FILL
        cell.font = WHITE_FONT
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        cell.border = THIN_BORDER
    ws.row_dimensions[start_row].height = 22

    for r_offset, row_vals in enumerate(rows, start=1):
        r = start_row + r_offset
        for c_idx, val in enumerate(row_vals, start=1):
            cell = ws.cell(row=r, column=c_idx, value=val)
            cell.font = REG_FONT
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
            if r_offset % 2 == 0:
                cell.fill = ZEBRA_FILL
            if status_col and c_idx == status_col:
                s = str(val).upper()
                if "PASS" in s or "READY" in s or "DEPLOYABLE" in s:
                    cell.fill = PASS_FILL
                    cell.font = PASS_FONT
                    cell.alignment = Alignment(horizontal="center", vertical="center")
                elif "FAIL" in s or "BLOCK" in s:
                    cell.fill = FAIL_FILL
                    cell.font = FAIL_FONT
                    cell.alignment = Alignment(horizontal="center", vertical="center")

    for c_idx, h in enumerate(headers, start=1):
        max_len = len(str(h))
        for row_vals in rows[:80]:
            if c_idx - 1 < len(row_vals):
                max_len = max(max_len, min(58, len(str(row_vals[c_idx - 1]))))
        ws.column_dimensions[get_column_letter(c_idx)].width = max(12, max_len + 4)

    ws.freeze_panes = ws.cell(row=start_row + 1, column=1)
    ws.auto_filter.ref = f"A{start_row}:{get_column_letter(len(headers))}{start_row + len(rows)}"


def add_banner(ws, title: str, subtitle: str):
    ws.merge_cells("A1:G1")
    t = ws["A1"]
    t.value = title
    t.font = TITLE_FONT
    t.fill = SUB_FILL
    t.alignment = Alignment(horizontal="left", vertical="center")
    ws.row_dimensions[1].height = 28

    ws.merge_cells("A2:G2")
    s = ws["A2"]
    s.value = subtitle
    s.font = Font(color="666982", italic=True, size=9.5, name="Calibri")
    s.fill = SUB_FILL
    ws.row_dimensions[2].height = 18


def _missing_suite(suite_name: str, case_id: str, module: str, reason: str) -> dict:
    return {
        "suite": suite_name,
        "total": 1,
        "passed": 0,
        "failed": 1,
        "cases": [
            {
                "id": case_id,
                "suite": suite_name,
                "category": "Functional Testing",
                "name": f"Suite result file unavailable ({module})",
                "module": module,
                "status": "FAIL",
                "duration_ms": 0.0,
                "details": reason[:300],
            }
        ],
    }


def load_suite_safe(path: Path, suite_name: str, case_id: str) -> dict:
    if not path.exists():
        return _missing_suite(suite_name, case_id, path.name, f"Missing result file: {path.name} (suite crashed or was skipped)")
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or "cases" not in data:
            return _missing_suite(suite_name, case_id, path.name, f"Invalid JSON structure in {path.name}")
        return data
    except Exception as exc:
        return _missing_suite(suite_name, case_id, path.name, f"Failed to parse {path.name}: {exc}")


def load_vitest_json(path: Path) -> dict:
    if not path.exists():
        return _missing_suite("Frontend Unit (Vitest)", "FE-MISSING", path.name, f"Missing result file: {path.name} (suite crashed or was skipped)")
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        return _missing_suite("Frontend Unit (Vitest)", "FE-MISSING", path.name, f"Failed to parse {path.name}: {exc}")
    cases = []
    idx = 0
    for file_res in raw.get("testResults", []):
        mod = Path(file_res.get("name", "")).name
        for a in file_res.get("assertionResults", []):
            idx += 1
            title = a.get("fullName") or a.get("title") or f"Test {idx}"
            lower = title.lower()
            if any(k in lower for k in ("password", "validat", "redirect", "confirm")):
                cat = "Validation & Security"
            elif any(k in lower for k in ("render", "logo", "modal", "dialog", "navbar", "footer", "card", "spinner", "empty", "moodpicker")):
                cat = "UI/UX Testing"
            elif any(k in lower for k in ("util", "format", "date", "initial", "truncat", "greeting", "defines all 10", "fallback", "suggest")):
                cat = "Unit Testing"
            else:
                cat = "Functional Testing"
            cases.append(
                {
                    "id": f"FE-{idx:03d}",
                    "suite": "Frontend Unit (Vitest)",
                    "category": cat,
                    "name": title,
                    "module": f"frontend/src/test/{mod}",
                    "status": "PASS" if a.get("status") == "passed" else "FAIL",
                    "duration_ms": round(float(a.get("duration") or 0.0), 1),
                    "details": "; ".join(a.get("failureMessages", []))[:300] or "Assertion passed",
                }
            )
    passed = sum(1 for c in cases if c["status"] == "PASS")
    failed = len(cases) - passed
    return {
        "suite": "Frontend Unit (Vitest)",
        "total": len(cases),
        "passed": passed,
        "failed": failed,
        "cases": cases,
    }


def make_master_workbook(all_suites: list[dict], all_cases: list[dict], load_data: dict, cat_rows: list[list], deploy_status: str, generated_at: str):
    wb = Workbook()
    ws = wb.active
    ws.title = "Executive Summary"
    total = len(all_cases)
    passed = sum(1 for c in all_cases if c["status"] == "PASS")
    failed = total - passed
    pct = round((passed / total) * 100.0, 2) if total else 0.0

    add_banner(ws, "SerenePulse — Master Consolidated QA Report", f"Generated: {generated_at} UTC  |  Total Unique Executed Cases: {total}  |  Pass Rate: {pct}%  |  Deployable Status: {deploy_status}")

    style_sheet_table(
        ws,
        4,
        ["Automated Suite", "Total Cases", "Passed", "Failed", "Pass Rate", "Status"],
        [
            [s["suite"], s["total"], s["passed"], s["failed"], f"{round((s['passed']/s['total'])*100,1) if s['total'] else 0}%", "PASS" if s["failed"] == 0 else "FAIL"]
            for s in all_suites
        ] + [["TOTAL EXECUTED", total, passed, failed, f"{pct}%", "PASS" if failed == 0 else "FAIL"]],
        status_col=6,
    )

    ws_cat = wb.create_sheet("Category Breakdown")
    add_banner(ws_cat, "QA Category Breakdown", "Distribution across Unit, Validation & Security, Functional, UI/UX, and Baseline Load Testing")
    style_sheet_table(ws_cat, 4, ["Test Category", "Total", "Passed", "Failed", "Pass Rate", "Status"], cat_rows, status_col=6)

    ws_dep = wb.create_sheet("Deployable Status")
    add_banner(ws_dep, "Deployment Readiness Gate", f"Overall Decision: {deploy_status}")
    gates = [
        ["Backend Unit, API & Security Suite", "Pytest (FastAPI + Mongo Layer)", f"{all_suites[0]['passed']}/{all_suites[0]['total']}", "PASS" if all_suites[0]["failed"] == 0 else "FAIL"],
        ["Frontend Unit & Component Suite", "Vitest + Testing Library", f"{all_suites[1]['passed']}/{all_suites[1]['total']}", "PASS" if all_suites[1]["failed"] == 0 else "FAIL"],
        ["Web End-to-End & UI/UX Suite", "Selenium Headless Chrome", f"{all_suites[2]['passed']}/{all_suites[2]['total']}", "PASS" if all_suites[2]["failed"] == 0 else "FAIL"],
        ["Mobile E2E & Appium Contract Suite", "Node.js + Appium/WDIO", f"{all_suites[3]['passed']}/{all_suites[3]['total']}", "PASS" if all_suites[3]["failed"] == 0 else "FAIL"],
        ["Baseline Load SLA (300 VUs / 60s)", f"{load_data['rps']} req/sec, {load_data['error_rate']}% errors", f"{load_data['passed']}/{load_data['total']}", "PASS" if load_data["failed"] == 0 else "FAIL"],
        ["FINAL DEPLOYABLE STATUS", "All CI quality gates evaluated", f"{passed}/{total} ({pct}%)", deploy_status],
    ]
    style_sheet_table(ws_dep, 4, ["Quality Gate", "Runner / Metric", "Result", "Status"], gates, status_col=4)

    ws_all = wb.create_sheet("All Test Cases")
    add_banner(ws_all, f"Complete Executed Test Matrix ({total} Unique Cases)", "Every test case executed live with result and duration")
    style_sheet_table(
        ws_all,
        4,
        ["Test ID", "Suite", "Category", "Test Case Name", "Module / Source", "Status", "Duration (ms)", "Details"],
        [[c["id"], c["suite"], c["category"], c["name"], c["module"], c["status"], c["duration_ms"], c["details"]] for c in all_cases],
        status_col=6,
    )

    ws_load = wb.create_sheet("Load Telemetry")
    add_banner(ws_load, "Baseline Load Test Telemetry (300 VUs · 60s)", f"{load_data['total_requests']:,} total HTTP requests at {load_data['rps']} req/sec")
    lat = load_data["latency_ms"]
    style_sheet_table(
        ws_load,
        4,
        ["Metric", "Value"],
        [
            ["Concurrent Virtual Users", load_data["virtual_users"]],
            ["Duration (seconds)", load_data["duration_seconds"]],
            ["Total HTTP Requests", load_data["total_requests"]],
            ["Throughput (RPS)", f"{load_data['rps']} req/sec"],
            ["Min Latency (ms)", lat["min"]],
            ["Average Latency (ms)", lat["avg"]],
            ["P50 Median Latency (ms)", lat["p50"]],
            ["P95 Latency (ms)", lat["p95"]],
            ["P99 Latency (ms)", lat["p99"]],
            ["Max Latency (ms)", lat["max"]],
            ["Success Rate", f"{load_data['success_rate']}%"],
            ["Error Rate", f"{load_data['error_rate']}% ({load_data['errors']} errors)"],
        ],
    )

    out = REPORTS_DIR / "SerenePulse_Master_QA_Report.xlsx"
    wb.save(out)
    return out


def make_suite_workbook(filename: str, title: str, suite_data: dict, generated_at: str):
    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"
    pct = round((suite_data["passed"] / suite_data["total"]) * 100.0, 2) if suite_data["total"] else 0.0
    add_banner(ws, title, f"Generated: {generated_at} UTC  |  Passed: {suite_data['passed']}/{suite_data['total']} ({pct}%)")
    style_sheet_table(
        ws,
        4,
        ["Suite", "Total", "Passed", "Failed", "Pass Rate", "Status"],
        [[suite_data["suite"], suite_data["total"], suite_data["passed"], suite_data["failed"], f"{pct}%", "PASS" if suite_data["failed"] == 0 else "FAIL"]],
        status_col=6,
    )

    ws_cases = wb.create_sheet("Executed Cases")
    add_banner(ws_cases, f"{suite_data['suite']} — Detailed Cases", "Full trace of executed assertions")
    style_sheet_table(
        ws_cases,
        4,
        ["Test ID", "Category", "Test Case Name", "Source", "Status", "Duration (ms)", "Details"],
        [[c["id"], c["category"], c["name"], c["module"], c["status"], c["duration_ms"], c["details"]] for c in suite_data["cases"]],
        status_col=5,
    )

    out = REPORTS_DIR / filename
    wb.save(out)
    return out


def make_load_workbook(load_data: dict, generated_at: str):
    wb = Workbook()
    ws = wb.active
    ws.title = "Telemetry Summary"
    lat = load_data["latency_ms"]
    add_banner(ws, "SerenePulse — Baseline Load Test Report (300 VUs · 60s)", f"Generated: {generated_at} UTC  |  {load_data['total_requests']:,} Requests  |  {load_data['rps']} req/sec")
    style_sheet_table(
        ws,
        4,
        ["Telemetry Metric", "Measured Result"],
        [
            ["Concurrent Virtual Users", load_data["virtual_users"]],
            ["Test Duration", f"{load_data['duration_seconds']}s"],
            ["Total HTTP Requests", f"{load_data['total_requests']:,}"],
            ["Throughput (RPS)", f"{load_data['rps']} req/sec"],
            ["Fastest Response (Min)", f"{lat['min']}ms"],
            ["Average Response Time", f"{lat['avg']}ms"],
            ["P50 Median Latency", f"{lat['p50']}ms"],
            ["P95 Latency", f"{lat['p95']}ms"],
            ["P99 Latency", f"{lat['p99']}ms"],
            ["Slowest Response (Max)", f"{lat['max']}ms"],
            ["Success Rate", f"{load_data['success_rate']}%"],
            ["Error Rate", f"{load_data['error_rate']}% ({load_data['errors']} errors)"],
        ],
    )

    ws_ep = wb.create_sheet("Per-Endpoint Latency")
    add_banner(ws_ep, "Per-Endpoint Performance Breakdown", "Latency and error metrics per REST endpoint under 300 concurrent VUs")
    style_sheet_table(
        ws_ep,
        4,
        ["Endpoint", "Requests", "Errors", "Min (ms)", "Avg (ms)", "P95 (ms)", "Max (ms)"],
        [[e["endpoint"], e["requests"], e["errors"], e["min_ms"], e["avg_ms"], e["p95_ms"], e["max_ms"]] for e in load_data["endpoints"]],
    )

    ws_sla = wb.create_sheet("15 SLA Checks")
    add_banner(ws_sla, "Baseline Load SLA Assertions", f"Passed: {load_data['passed']}/{load_data['total']}")
    style_sheet_table(
        ws_sla,
        4,
        ["Test ID", "SLA Assertion", "Status", "Measured Value"],
        [[c["id"], c["name"], c["status"], c["details"]] for c in load_data["cases"]],
        status_col=3,
    )

    out = REPORTS_DIR / "SerenePulse_Baseline_Load_Report.xlsx"
    wb.save(out)
    return out


def load_load_safe(path: Path) -> dict:
    vus = int(os.environ.get("LOAD_VUS", "300"))
    dur = int(os.environ.get("LOAD_DURATION_SECONDS", "60"))
    suite_name = f"Load Test ({vus} VUs / {dur}s)"
    fallback = {
        "suite": suite_name,
        "virtual_users": vus,
        "duration_seconds": 0.0,
        "total_requests": 0,
        "errors": 1,
        "success_rate": 0.0,
        "error_rate": 100.0,
        "rps": 0.0,
        "latency_ms": {"min": 0.0, "avg": 0.0, "p50": 0.0, "p95": 0.0, "p99": 0.0, "max": 0.0},
        "endpoints": [],
        "total": 1,
        "passed": 0,
        "failed": 1,
        "cases": [
            {
                "id": "LOAD-MISSING",
                "suite": suite_name,
                "category": "Baseline / Load Testing",
                "name": "Load test telemetry unavailable",
                "module": "qa/load/baseline_load_test.py",
                "status": "FAIL",
                "duration_ms": 0.0,
                "details": "",
            }
        ],
    }
    if not path.exists():
        fallback["cases"][0]["details"] = f"Missing result file: {path.name} (suite crashed or was skipped)"
        return fallback
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict) or "latency_ms" not in data or "cases" not in data:
            fallback["cases"][0]["details"] = f"Invalid JSON structure in {path.name}"
            return fallback
        return data
    except Exception as exc:
        fallback["cases"][0]["details"] = f"Failed to parse {path.name}: {exc}"
        return fallback


def render_details_block(heading: str, cases: list[dict]) -> str:
    lines = [
        f"<details><summary><strong>{heading}</strong></summary>",
        "",
        "| ID | Category | Test Case | Status | Time |",
        "| --- | --- | --- | :---: | ---: |",
    ]
    for c in cases:
        badge = "✅ PASS" if c["status"] == "PASS" else "❌ FAIL"
        safe_name = str(c["name"]).replace("|", "/")
        if c["status"] != "PASS" and c.get("details"):
            safe_detail = str(c["details"]).replace("|", "/").replace("\n", " ")[:180]
            safe_name = f"{safe_name} — _{safe_detail}_"
        lines.append(f"| `{c['id']}` | {c['category']} | {safe_name} | {badge} | {c['duration_ms']}ms |")
    lines.append("")
    lines.append("</details>")
    lines.append("")
    return "\n".join(lines)


def _pct(passed: int, total: int) -> int:
    return round((passed / total) * 100) if total else 0


def main() -> int:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    be = load_suite_safe(RESULTS_DIR / "backend_pytest.json", "Backend (Pytest + FastAPI)", "BE-MISSING")
    fe = load_vitest_json(RESULTS_DIR / "frontend_vitest.json")
    web = load_suite_safe(RESULTS_DIR / "web_selenium.json", "Web E2E (Selenium Chrome)", "WEB-MISSING")
    mob = load_suite_safe(RESULTS_DIR / "mobile_appium.json", "Mobile E2E & Appium (Node.js)", "MOB-MISSING")
    load_data = load_load_safe(RESULTS_DIR / "load_test.json")

    all_suites = [be, fe, web, mob, load_data]
    all_cases = be["cases"] + fe["cases"] + web["cases"] + mob["cases"] + load_data["cases"]

    total = len(all_cases)
    passed = sum(1 for c in all_cases if c["status"] == "PASS")
    failed = total - passed
    deploy_status = "DEPLOYABLE ✅" if failed == 0 else "BLOCKED ❌"
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")

    cat_order = [
        "Unit Testing",
        "Validation & Security",
        "Functional Testing",
        "UI/UX Testing",
        "Baseline / Load Testing",
    ]
    cat_rows = []
    for cat in cat_order:
        subset = [c for c in all_cases if c["category"] == cat]
        cp = sum(1 for c in subset if c["status"] == "PASS")
        cf = len(subset) - cp
        cpct = f"{round((cp/len(subset))*100,1)}%" if subset else "0%"
        cat_rows.append([cat, len(subset), cp, cf, cpct, "PASS" if cf == 0 else "FAIL"])
    cat_rows.append(["Total Live Executed", total, passed, failed, f"{round((passed/total)*100,1) if total else 0}%", "PASS" if failed == 0 else "FAIL"])

    make_master_workbook(all_suites, all_cases, load_data, cat_rows, deploy_status, generated_at)
    make_suite_workbook("SerenePulse_Web_E2E_Analysis_Report.xlsx", "SerenePulse — Web Selenium E2E Analysis Report", web, generated_at)
    make_suite_workbook("SerenePulse_Mobile_Appium_Report.xlsx", "SerenePulse — Mobile Appium & API E2E Report", mob, generated_at)
    make_load_workbook(load_data, generated_at)

    failed_cases = [c for c in all_cases if c["status"] != "PASS"]
    lat = load_data["latency_ms"]
    md = [
        "# SerenePulse — Automated QA & 4 Separate Deliverable Reports",
        "",
        f"**Deployable Status:** **`{deploy_status}`** &nbsp;|&nbsp; **Total Executed:** `{total}` &nbsp;|&nbsp; **Passed:** `{passed}` &nbsp;|&nbsp; **Failed:** `{failed}`",
        "",
    ]
    if failed_cases:
        md += [
            "## Failed Test Diagnostics",
            "",
            "| ID | Suite | Test Case | Error Details |",
            "| --- | --- | --- | --- |",
        ]
        for c in failed_cases[:50]:
            sname = str(c["name"]).replace("|", "/").replace("\n", " ")
            sdet = str(c.get("details", "")).replace("|", "/").replace("\n", " ")[:240]
            md.append(f"| `{c['id']}` | {c['suite']} | {sname} | {sdet} |")
        md.append("")

    md += [
        "## 4 Separate Reports Generated (Downloadable Individually Below in Artifacts)",
        "",
        "| # | Report Name | Artifact / File | Total | Passed | Failed | Pass Rate |",
        "| :---: | --- | --- | :---: | :---: | :---: | :---: |",
        f"| 1 | **Master Consolidated QA Report** | `1-SerenePulse-Master-QA-Report` (`SerenePulse_Master_QA_Report.xlsx`) | {total} | {passed} | {failed} | {'✅' if failed==0 else '❌'} {_pct(passed, total)}% |",
        f"| 2 | **Web Selenium E2E Analysis Report** | `2-SerenePulse-Web-E2E-Report` (`SerenePulse_Web_E2E_Analysis_Report.xlsx`) | {web['total']} | {web['passed']} | {web['failed']} | {'✅' if web['failed']==0 else '❌'} {_pct(web['passed'], web['total'])}% |",
        f"| 3 | **Mobile Appium & API E2E Report** | `3-SerenePulse-Mobile-Appium-Report` (`SerenePulse_Mobile_Appium_Report.xlsx`) | {mob['total']} | {mob['passed']} | {mob['failed']} | {'✅' if mob['failed']==0 else '❌'} {_pct(mob['passed'], mob['total'])}% |",
        f"| 4 | **Baseline Load Test Report (300 VUs · 60s)** | `4-SerenePulse-Baseline-Load-Report` (`SerenePulse_Baseline_Load_Report.xlsx`) | {load_data['total']} | {load_data['passed']} | {load_data['failed']} | {'✅' if load_data['failed']==0 else '❌'} {_pct(load_data['passed'], load_data['total'])}% |",
        "",
        "## Category Breakdown",
        "",
        "| Test Category | Total | Passed | Failed | Status |",
        "| --- | :---: | :---: | :---: | :---: |",
    ]
    for cat_name, t, p, f, _cat_pct, st in cat_rows:
        md.append(f"| **{cat_name}** | {t} | {p} | {f} | {'✅' if st=='PASS' else '❌'} {st} |")

    md += [
        "",
        "## Suite Breakdown",
        "",
        "| Automated Suite | Total | Passed | Failed | Status |",
        "| --- | :---: | :---: | :---: | :---: |",
    ]
    for s in all_suites:
        st = "✅ PASS" if s["failed"] == 0 else "❌ FAIL"
        md.append(f"| {s['suite']} | {s['total']} | {s['passed']} | {s['failed']} | {st} |")

    md += [
        "",
        "## Baseline / Load Test Telemetry (300 Concurrent VUs · 60s)",
        "",
        "| Metric | Result |",
        "| --- | --- |",
        f"| Total HTTP Requests | **{load_data['total_requests']:,}** |",
        f"| Duration | **{load_data['duration_seconds']}s** |",
        f"| Throughput (RPS) | **{load_data['rps']} req/sec** |",
        f"| Response Times (Min / Avg / P50 / P95 / Max) | `{lat['min']}ms` / `{lat['avg']}ms` / `{lat['p50']}ms` / `{lat['p95']}ms` / `{lat['max']}ms` |",
        f"| Success / Error Rate | **{load_data['success_rate']}%** ({load_data['errors']} errors, {load_data['error_rate']}%) |",
        "",
        render_details_block(f"Report 1A — Core Backend Pytest & FastAPI Cases ({be['passed']}/{be['total']} Passed)", be["cases"]),
        render_details_block(f"Report 1B — Frontend Unit & Component Contracts ({fe['passed']}/{fe['total']} Passed)", fe["cases"]),
        render_details_block(f"Report 2 — Selenium Headless Chrome Web E2E & UI/UX Cases ({web['passed']}/{web['total']} Passed)", web["cases"]),
        render_details_block(f"Report 3 — Mobile Appium & API E2E Cases ({mob['passed']}/{mob['total']} Passed)", mob["cases"]),
        render_details_block(f"Report 4 — Baseline Load & Endpoint SLA Checks (300 VUs · 60s) ({load_data['passed']}/{load_data['total']} Passed)", load_data["cases"]),
        "_Job summary generated at run-time._",
    ]

    summary_md = "\n".join(md)
    (REPORTS_DIR / "github_step_summary.md").write_text(summary_md, encoding="utf-8")

    gh_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if gh_summary:
        with open(gh_summary, "a", encoding="utf-8") as f:
            f.write(summary_md + "\n")

    print(f"Generated 4 Excel reports in {REPORTS_DIR}")
    print(f"TOTAL: {total} | PASSED: {passed} | FAILED: {failed} | STATUS: {deploy_status}")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
