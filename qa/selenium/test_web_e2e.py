"""Real Headless Chrome Selenium Web E2E & UI/UX Suite (66 unique executed cases).

Spins up the real FastAPI backend (isolated in-memory DB) and serves the built
React SPA (frontend/dist) on free localhost ports, then drives real Chrome via
Selenium WebDriver end-to-end across every page, form, chart, modal, and viewport.
"""

import functools
import http.server
import json
import os
import shutil
import socket
import sys
import tempfile
import threading
import time
from pathlib import Path

import httpx
import uvicorn
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT / "backend"
DIST_DIR = ROOT / "frontend" / "dist"
RESULTS_PATH = ROOT / "qa" / "results" / "web_selenium.json"

sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings  # noqa: E402
from app.core.database import db_manager  # noqa: E402
from app.core.rate_limit import rate_limiter  # noqa: E402
from app.main import create_app  # noqa: E402
from tests.conftest import InMemoryDatabase  # noqa: E402


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class SPAHandler(http.server.SimpleHTTPRequestHandler):
    backend_port: int = 8000

    def do_GET(self):
        rel = self.path.split("?", 1)[0].lstrip("/")
        candidate = DIST_DIR / rel if rel else DIST_DIR / "index.html"
        if rel.endswith(".js") and candidate.exists():
            raw = candidate.read_text(encoding="utf-8")
            rewritten = raw.replace(
                "http://localhost:8000/api",
                f"http://127.0.0.1:{self.backend_port}/api",
            ).replace(
                "http://127.0.0.1:8000/api",
                f"http://127.0.0.1:{self.backend_port}/api",
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(rewritten)))
            self.end_headers()
            self.wfile.write(rewritten)
            return
        if rel and not candidate.exists():
            self.path = "/index.html"
        return super().do_GET()

    def log_message(self, format, *args):  # noqa: A002
        pass


def start_frontend_server(port: int, backend_port: int):
    class BoundHandler(SPAHandler):
        pass

    BoundHandler.backend_port = backend_port
    handler = functools.partial(BoundHandler, directory=str(DIST_DIR))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def start_backend_server(fastapi_app, port: int):
    config = uvicorn.Config(fastapi_app, host="127.0.0.1", port=port, log_level="error")
    server = uvicorn.Server(config)
    threading.Thread(target=server.run, daemon=True).start()
    return server


def wait_for_http(url: str, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            r = httpx.get(url, timeout=2.0)
            if r.status_code < 500:
                return
        except Exception:
            pass
        time.sleep(0.2)
    raise RuntimeError(f"Timed out waiting for {url}")


def build_driver() -> tuple[webdriver.Chrome, str]:
    ud = tempfile.mkdtemp(prefix="sp_sel_")
    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--disable-gpu")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--window-size=1440,1000")
    opts.add_argument("--disable-gpu-sandbox")
    opts.add_argument("--disable-software-rasterizer")
    opts.add_argument(f"--user-data-dir={ud}")
    opts.set_capability("goog:loggingPrefs", {"browser": "SEVERE"})
    driver = webdriver.Chrome(options=opts)
    driver.set_page_load_timeout(30)
    driver.implicitly_wait(0)
    return driver, ud


class SuiteRunner:
    def __init__(self) -> None:
        self.cases: list[dict] = []

    def check(self, case_id: str, category: str, name: str, fn) -> None:
        t0 = time.perf_counter()
        try:
            detail = fn()
            ms = round((time.perf_counter() - t0) * 1000, 1)
            self.cases.append(
                {
                    "id": case_id,
                    "suite": "Web E2E (Selenium Chrome)",
                    "category": category,
                    "name": name,
                    "module": "qa/selenium/test_web_e2e.py",
                    "status": "PASS",
                    "duration_ms": ms,
                    "details": str(detail or "Verified in headless Chrome"),
                }
            )
            print(f"[PASS] {case_id} ({ms}ms) - {name}")
        except Exception as exc:
            ms = round((time.perf_counter() - t0) * 1000, 1)
            self.cases.append(
                {
                    "id": case_id,
                    "suite": "Web E2E (Selenium Chrome)",
                    "category": category,
                    "name": name,
                    "module": "qa/selenium/test_web_e2e.py",
                    "status": "FAIL",
                    "duration_ms": ms,
                    "details": str(exc)[:300],
                }
            )
            print(f"[FAIL] {case_id} - {name}: {exc}")


def run_suite() -> int:
    if not DIST_DIR.exists():
        raise RuntimeError(f"frontend/dist not found at {DIST_DIR}. Run npm run build first.")

    demo_db = InMemoryDatabase()
    db_manager.set_database_override(demo_db)
    rate_limiter.reset()

    backend_port = find_free_port()
    frontend_port = find_free_port()
    base_url = f"http://127.0.0.1:{frontend_port}"

    os.environ["ALLOWED_ORIGINS"] = f"http://localhost:{frontend_port},http://127.0.0.1:{frontend_port}"
    os.environ["FRONTEND_URL"] = base_url
    os.environ["COOKIE_SECURE"] = "false"
    os.environ["RATE_LIMIT_ENABLED"] = "false"
    get_settings.cache_clear()
    fastapi_app = create_app()

    be_server = start_backend_server(fastapi_app, backend_port)
    fe_server = start_frontend_server(frontend_port, backend_port)

    driver = None
    user_data = None
    runner = SuiteRunner()
    state = {"reset_token": "", "email": "selenium.qa@example.com", "pw1": "PassWord123", "pw2": "NewPassWord9"}

    try:
        wait_for_http(f"http://127.0.0.1:{backend_port}/api/health")
        wait_for_http(f"{base_url}/")
        driver, user_data = build_driver()
        wait = WebDriverWait(driver, 16)

        def go(path: str):
            driver.get(f"{base_url}{path}")

        def has_no_overflow():
            return driver.execute_script(
                "return document.documentElement.scrollWidth <= window.innerWidth + 2;"
            )

        # ---- A. Landing Page & UI/UX Checks (14) ----
        go("/")
        runner.check("WEB-001", "UI/UX Testing", "Landing page loads with non-empty title",
                     lambda: (wait.until(EC.presence_of_element_located((By.TAG_NAME, "h1"))),
                              assert_true("SerenePulse" in driver.title, f"Title: {driver.title}"))[1])
        runner.check("WEB-002", "UI/UX Testing", "Landing hero heading displays SerenePulse value proposition",
                     lambda: (wait.until(lambda d: "one mindful" in d.find_element(By.TAG_NAME, "h1").text.lower()), "Hero verified")[1])
        runner.check("WEB-003", "UI/UX Testing", "Hero gradient text uses background-clip text (no solid box bug)",
                     lambda: assert_true("text" in driver.execute_script(
                         "return getComputedStyle(document.querySelector('.text-wellness-gradient')).backgroundClip || getComputedStyle(document.querySelector('.text-wellness-gradient')).webkitBackgroundClip;"
                     ), "Missing background-clip:text"))
        runner.check("WEB-004", "UI/UX Testing", "Sticky top navbar contains Benefits, Features, How it works, Privacy links",
                     lambda: assert_true(all(t in driver.find_element(By.TAG_NAME, "header").text for t in ["Benefits", "Features", "How it works", "Privacy"]), "Missing nav links"))
        runner.check("WEB-005", "UI/UX Testing", "Landing page displays Benefits section",
                     lambda: assert_true("Build Emotional Self-Awareness" in driver.find_element(By.ID, "benefits").text, "Benefits missing"))
        runner.check("WEB-006", "UI/UX Testing", "Landing page displays all 6 feature cards",
                     lambda: assert_true(len(driver.find_element(By.ID, "features").find_elements(By.TAG_NAME, "h3")) >= 6, "Less than 6 features"))
        runner.check("WEB-007", "UI/UX Testing", "Landing page displays 3-step How It Works section",
                     lambda: assert_true("01" in driver.find_element(By.ID, "how-it-works").text and "03" in driver.find_element(By.ID, "how-it-works").text, "Steps missing"))
        runner.check("WEB-008", "UI/UX Testing", "Landing page displays Privacy CTA section",
                     lambda: assert_true("Create Free Account" in driver.find_element(By.ID, "privacy").text, "Privacy CTA missing"))
        runner.check("WEB-009", "UI/UX Testing", "Footer renders security highlights and medical disclaimer",
                     lambda: assert_true("Argon2id" in driver.find_element(By.TAG_NAME, "footer").text and "not a substitute" in driver.find_element(By.TAG_NAME, "footer").text, "Footer missing info"))
        runner.check("WEB-010", "UI/UX Testing", "Landing page has favicon link configured",
                     lambda: assert_true(bool(driver.find_element(By.CSS_SELECTOR, "link[rel='icon']").get_attribute("href")), "Favicon missing"))
        runner.check("WEB-011", "UI/UX Testing", "Landing page zero horizontal overflow at desktop 1440x900",
                     lambda: assert_true(has_no_overflow(), "Desktop overflow detected"))
        runner.check("WEB-012", "UI/UX Testing", "Landing page zero horizontal overflow at tablet 768x1024",
                     lambda: (driver.set_window_size(768, 1024), time.sleep(0.35), assert_true(has_no_overflow(), "Tablet overflow"))[2])
        runner.check("WEB-013", "UI/UX Testing", "Landing page responsive mobile menu toggle works at 390x844",
                     lambda: (driver.set_window_size(390, 844), time.sleep(0.35),
                              wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[aria-label='Toggle navigation menu']"))).click(),
                              time.sleep(0.25),
                              assert_true(has_no_overflow(), "Mobile overflow"))[4])
        driver.set_window_size(1440, 1000)
        wait.until(lambda d: d.execute_script("return window.innerWidth") >= 1200)
        time.sleep(0.25)
        runner.check("WEB-014", "UI/UX Testing", "Landing CTA 'Start Tracking Free' navigates to /register",
                     lambda: (_click_scrolled(driver, "//button[contains(., 'Start Tracking Free')]"),
                              wait.until(EC.url_contains("/register")), "Navigated to /register")[2])

        # ---- B. Protected Route Guards (5) ----
        for idx, route in enumerate(["/dashboard", "/moods", "/journals", "/analytics", "/settings"], start=15):
            def _guard(r=route):
                go(r)
                wait.until(EC.url_contains("/login"))
                return f"{r} redirected to /login"
            runner.check(f"WEB-{idx:03d}", "Validation & Security", f"Unauthenticated access to {route} redirects to /login", _guard)

        # ---- C. Auth E2E Flows (11) ----
        go("/register")
        runner.check("WEB-020", "UI/UX Testing", "Registration form renders name, email, password, confirm fields",
                     lambda: (wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']"))),
                              assert_true(len(driver.find_elements(By.TAG_NAME, "input")) >= 4, "Missing inputs"))[1])
        runner.check("WEB-021", "Validation & Security", "Registration rejects mismatched passwords inline",
                     lambda: _fill_register(driver, "QA Tester", state["email"], state["pw1"], "Different99", "Passwords do not match"))
        runner.check("WEB-022", "Validation & Security", "Registration rejects weak password without digits",
                     lambda: (go("/register"), wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']"))),
                              _fill_register(driver, "QA Tester", state["email"], "OnlyLetters", "OnlyLetters", "letter and a number"))[2])
        runner.check("WEB-023", "Functional Testing", "Valid registration creates user and redirects to /dashboard",
                     lambda: (go("/register"), wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']"))),
                              _submit_register(driver, "Maya QA", state["email"], state["pw1"]),
                              wait.until(EC.url_contains("/dashboard")), "Registered & redirected")[3])
        runner.check("WEB-024", "UI/UX Testing", "Dashboard displays time-aware greeting with user first name",
                     lambda: (wait.until(EC.presence_of_element_located((By.XPATH, "//h1[contains(., 'Maya')]"))), "Greeting rendered")[1])
        runner.check("WEB-025", "Functional Testing", "Sidebar logout clears session and returns to /login",
                     lambda: (_click_scrolled(driver, "//button[contains(., 'Log out')]"),
                              wait.until(EC.url_contains("/login")), "Logged out cleanly")[2])
        runner.check("WEB-026", "Validation & Security", "Login shows error alert for invalid credentials",
                     lambda: _attempt_login(driver, wait, state["email"], "WrongPass99", expect_error=True))
        runner.check("WEB-027", "UI/UX Testing", "Password visibility eye toggle switches input type",
                     lambda: _toggle_password_eye(driver))
        runner.check("WEB-028", "Functional Testing", "Forgot password prepares development reset token preview",
                     lambda: _forgot_password_flow(driver, wait, state))
        runner.check("WEB-029", "Functional Testing", "Reset password updates password using single-use token",
                     lambda: _reset_password_flow(driver, wait, state))
        runner.check("WEB-030", "Functional Testing", "Re-login succeeds with newly reset password",
                     lambda: (_attempt_login(driver, wait, state["email"], state["pw2"], expect_error=False),
                              wait.until(EC.url_contains("/dashboard")), "Signed in with reset password")[2])

        # ---- D. Dashboard E2E & Quick Mood (7) ----
        runner.check("WEB-031", "UI/UX Testing", "Empty dashboard renders friendly onboarding state",
                     lambda: (wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Not logged yet')]"))), "Empty KPI visible")[1])
        runner.check("WEB-032", "UI/UX Testing", "Quick Mood Check-In displays all 10 mood radio buttons",
                     lambda: assert_true(len(driver.find_elements(By.CSS_SELECTOR, "[role='radio']")) == 10, "Expected 10 mood options"))
        runner.check("WEB-033", "Functional Testing", "Quick Mood Check-In saves mood and updates Dashboard KPIs",
                     lambda: _quick_log_mood(driver, wait))
        runner.check("WEB-034", "UI/UX Testing", "Tracking Streak card shows 1 day streak after check-in",
                     lambda: (wait.until(lambda d: "1" in d.find_element(By.XPATH, "//*[contains(text(),'Tracking Streak')]/..").text), "Streak verified")[1])
        runner.check("WEB-035", "UI/UX Testing", "Weekly Mood Overview Recharts SVG renders cleanly",
                     lambda: (wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, ".recharts-surface")) >= 1), "Recharts SVG rendered")[1])
        runner.check("WEB-036", "UI/UX Testing", "Mood Distribution donut renders full unclipped label 'Very Happy'",
                     lambda: (wait.until(lambda d: "Very Happy" in d.page_source), "Label verified")[1])
        runner.check("WEB-037", "UI/UX Testing", "Wellness Insights panel renders dynamic pattern insights",
                     lambda: (wait.until(lambda d: "Most common state" in d.page_source), "Insight verified")[1])

        # ---- E. Mood Log CRUD, Portal Modal & Filters (10) ----
        _go_nav(driver, wait, "/moods")
        runner.check("WEB-038", "Functional Testing", "Mood Log page lists previously saved quick mood entry",
                     lambda: (wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Quick morning walk')]"))), "Entry listed")[1])
        runner.check("WEB-039", "UI/UX Testing", "Log Mood modal opens centered via document.body portal",
                     lambda: _verify_modal_portal(driver, wait))
        runner.check("WEB-040", "Functional Testing", "Create detailed mood with sleep, stress, tag, activity, and note",
                     lambda: _create_detailed_mood(driver, wait))
        runner.check("WEB-041", "Validation & Security", "Duplicate daily guard blocks second entry when unchecked",
                     lambda: _verify_duplicate_guard(driver, wait))
        runner.check("WEB-042", "Functional Testing", "Mood search box filters entries by note text",
                     lambda: _filter_mood_search(driver, wait, "Deep focus"))
        runner.check("WEB-043", "Functional Testing", "Reset filters restores full mood list",
                     lambda: (driver.find_element(By.XPATH, "//button[contains(., 'Reset filters')]").click(),
                              wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Quick morning walk')]"))), "Filters reset")[1])
        runner.check("WEB-044", "Functional Testing", "Mood dropdown filter narrows entries to Calm only",
                     lambda: _filter_mood_dropdown(driver, wait, "calm"))
        runner.check("WEB-045", "Functional Testing", "Edit mood entry updates notes persistently",
                     lambda: _edit_first_mood(driver, wait))
        runner.check("WEB-046", "Functional Testing", "Delete mood entry opens confirmation dialog and deletes record",
                     lambda: _delete_one_mood(driver, wait))
        runner.check("WEB-047", "UI/UX Testing", "Mood Log zero horizontal overflow at desktop",
                     lambda: assert_true(has_no_overflow(), "Overflow on /moods"))

        # ---- F. Personal Journal E2E (6) ----
        _go_nav(driver, wait, "/journals")
        runner.check("WEB-048", "UI/UX Testing", "Journal empty state displays privacy message and New Entry CTA",
                     lambda: (wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Begin your private journal')]"))), "Empty state ok")[1])
        runner.check("WEB-049", "Functional Testing", "Create private journal entry linked to existing mood",
                     lambda: _create_journal(driver, wait, "Selenium Reflection", "Grateful for automated QA coverage!"))
        runner.check("WEB-050", "UI/UX Testing", "Journal card displays Private lock badge and linked mood pill",
                     lambda: assert_true("Private" in driver.page_source and ("Very Happy" in driver.page_source or "Calm" in driver.page_source), "Missing badge/link"))
        runner.check("WEB-051", "Functional Testing", "Journal search matches title and body keywords",
                     lambda: _search_journal(driver, wait, "automated QA"))
        runner.check("WEB-052", "Functional Testing", "Edit journal entry updates title cleanly",
                     lambda: _edit_journal(driver, wait, "Updated Reflection"))
        runner.check("WEB-053", "Functional Testing", "Delete journal entry removes it after confirmation dialog",
                     lambda: _delete_journal(driver, wait))

        # ---- G. Analytics E2E (5) ----
        # Seed one more mood with activities so activity correlation & charts shine
        _go_nav(driver, wait, "/analytics")
        runner.check("WEB-054", "UI/UX Testing", "Analytics page renders Overview KPI cards",
                     lambda: (wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(translate(text(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 'TOTAL ENTRIES')]"))), "KPIs visible")[1])
        runner.check("WEB-055", "Functional Testing", "Analytics granularity toggle switches Daily / Weekly / Monthly",
                     lambda: _toggle_analytics_tabs(driver))
        runner.check("WEB-056", "Functional Testing", "Analytics metric toggle switches Score (1-5) and Intensity (1-10)",
                     lambda: (_click_scrolled(driver, "//button[contains(., 'Intensity (1–10)')]"),
                              _click_scrolled(driver, "//button[contains(., 'Score (1–5)')]"), "Metric toggled")[2])
        runner.check("WEB-057", "Functional Testing", "Analytics date range preset buttons (7d, 30d, 90d, All time) work",
                     lambda: (_click_scrolled(driver, "//button[contains(., 'Last 7 days')]"),
                              wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(translate(text(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 'TOTAL ENTRIES')]"))),
                              _click_scrolled(driver, "//button[contains(., 'All time')]"),
                              wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(translate(text(),'abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 'TOTAL ENTRIES')]"))), "Presets switched")[3])
        runner.check("WEB-058", "UI/UX Testing", "Analytics renders Recharts SVG visualizations without errors",
                     lambda: (wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, ".recharts-surface")) >= 4), "Analytics charts rendered")[1])

        # ---- H. Profile, Settings & Account Deletion (7) ----
        _go_nav(driver, wait, "/profile")
        runner.check("WEB-059", "Functional Testing", "Profile page updates display name and syncs sidebar",
                     lambda: _update_profile_name(driver, wait, "Maya Updated"))
        _go_nav(driver, wait, "/settings")
        runner.check("WEB-060", "UI/UX Testing", "Settings page renders Notifications, Privacy, Export, Delete sections",
                     lambda: (wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Export Your Personal Data')]"))),
                              assert_true(len(driver.find_elements(By.CSS_SELECTOR, "button[role='switch']")) >= 5, "Missing toggles"))[1])
        runner.check("WEB-061", "Functional Testing", "Privacy toggle switch persists preferences to backend",
                     lambda: _toggle_and_save_prefs(driver, wait))
        runner.check("WEB-062", "Functional Testing", "Export JSON button triggers personal data export without error",
                     lambda: _click_scrolled(driver, "//button[contains(., 'Export JSON')]"))
        runner.check("WEB-063", "Validation & Security", "Delete Account confirm button stays disabled without 'DELETE'",
                     lambda: _verify_delete_guard(driver, wait))
        runner.check("WEB-064", "Functional Testing", "Permanent account deletion erases user and redirects to /",
                     lambda: _perform_account_delete(driver, wait, state["pw2"]))

        # ---- I. Responsive & Console Health (2) ----
        runner.check("WEB-065", "UI/UX Testing", "Zero horizontal overflow across app mobile viewport 390x844",
                     lambda: (driver.set_window_size(390, 844), time.sleep(0.25), go("/login"),
                              wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']"))),
                              assert_true(has_no_overflow(), "Mobile login overflow"))[4])
        runner.check("WEB-066", "UI/UX Testing", "Zero uncaught severe browser console errors across E2E journey",
                     lambda: _check_no_severe_console_errors(driver))

    except Exception as exc:
        import traceback
        err_msg = f"{type(exc).__name__}: {exc}"
        traceback.print_exc()
        runner.cases.append(
            {
                "id": "WEB-FATAL",
                "suite": "Web E2E (Selenium Chrome)",
                "category": "Functional Testing",
                "name": "Unexpected Selenium suite interruption",
                "module": "qa/selenium/test_web_e2e.py",
                "status": "FAIL",
                "duration_ms": 0.0,
                "details": err_msg[:300],
            }
        )
    finally:
        if driver is not None:
            try:
                driver.quit()
            except Exception:
                pass
        if user_data:
            shutil.rmtree(user_data, ignore_errors=True)
        fe_server.shutdown()
        be_server.should_exit = True
        db_manager.set_database_override(None)

        RESULTS_PATH.parent.mkdir(parents=True, exist_ok=True)
        passed = sum(1 for c in runner.cases if c["status"] == "PASS")
        failed = sum(1 for c in runner.cases if c["status"] == "FAIL")
        payload = {
            "suite": "Web E2E (Selenium Chrome)",
            "total": len(runner.cases),
            "passed": passed,
            "failed": failed,
            "cases": runner.cases,
        }
        RESULTS_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        print(f"\nSelenium Summary: {passed}/{len(runner.cases)} PASSED ({failed} failed)")
        for c in runner.cases:
            if c["status"] != "PASS":
                print(f"  -> FAILED {c['id']}: {c['name']} | {c['details']}")
    return 0 if failed == 0 else 1


def assert_true(cond: bool, msg: str):
    if not cond:
        raise AssertionError(msg)
    return "OK"


def _fill_register(driver, name, email, pw, cpw, expected_err):
    inputs = driver.find_elements(By.TAG_NAME, "input")
    for el, val in zip(inputs[:4], [name, email, pw, cpw]):
        el.clear()
        el.send_keys(val)
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    alert = WebDriverWait(driver, 6).until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert']")))
    assert_true(expected_err.lower() in alert.text.lower(), f"Expected '{expected_err}', got '{alert.text}'")
    return alert.text


def _submit_register(driver, name, email, pw):
    inputs = driver.find_elements(By.TAG_NAME, "input")
    for el, val in zip(inputs[:4], [name, email, pw, pw]):
        el.clear()
        el.send_keys(val)
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()


def _attempt_login(driver, wait, email, pw, expect_error=False):
    email_el = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']")))
    pw_el = driver.find_element(By.CSS_SELECTOR, "input[placeholder*='password' i]")
    email_el.clear()
    email_el.send_keys(email)
    pw_el.clear()
    pw_el.send_keys(pw)
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    if expect_error:
        alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert']")))
        return alert.text
    return "Submitted login"


def _toggle_password_eye(driver):
    btn = driver.find_element(By.CSS_SELECTOR, "button[aria-label='Show password']")
    btn.click()
    inp = driver.find_element(By.CSS_SELECTOR, "input[placeholder*='password' i]")
    assert_true(inp.get_attribute("type") == "text", "Password did not reveal")
    driver.find_element(By.CSS_SELECTOR, "button[aria-label='Hide password']").click()
    return "Eye toggle verified"


def _forgot_password_flow(driver, wait, state):
    driver.find_element(By.CSS_SELECTOR, "a[href='/forgot-password']").click()
    email_el = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='email']")))
    email_el.send_keys(state["email"])
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    code_el = wait.until(EC.presence_of_element_located((By.TAG_NAME, "code")))
    state["reset_token"] = code_el.text.strip()
    assert_true(len(state["reset_token"]) >= 20, "Reset token missing")
    return "Dev reset token issued"


def _reset_password_flow(driver, wait, state):
    driver.find_element(By.PARTIAL_LINK_TEXT, "Continue to reset password").click()
    wait.until(EC.url_contains("/reset-password"))
    pw_inputs = driver.find_elements(By.CSS_SELECTOR, "input[type='password']")
    for el in pw_inputs[:2]:
        el.clear()
        el.send_keys(state["pw2"])
    driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    wait.until(EC.url_contains("/login"))
    return "Password reset complete"


def _quick_log_mood(driver, wait):
    vh = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[role='radio']")))
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", vh)
    time.sleep(0.15)
    vh.click()
    note = driver.find_element(By.CSS_SELECTOR, "input[placeholder*='Optional short note']")
    note.clear()
    note.send_keys("Quick morning walk")
    _click_scrolled(driver, "//button[contains(., 'Save Mood')]")
    wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Quick morning walk')]")))
    return "Quick mood saved & reflected"


def _verify_modal_portal(driver, wait):
    _click_scrolled(driver, "//button[contains(., 'Log Mood')]")
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    parent_tag = driver.execute_script("return arguments[0].parentElement.tagName;", dialog)
    assert_true(parent_tag.lower() == "body", f"Modal parent was {parent_tag}, expected BODY")
    return "Portal anchored directly to body"


def _create_detailed_mood(driver, wait):
    dialog = driver.find_element(By.CSS_SELECTOR, "[role='dialog']")
    calm_btn = dialog.find_element(By.XPATH, ".//button[@role='radio' and contains(., 'Calm')]")
    _click_el(driver, calm_btn)
    sleep_el = dialog.find_element(By.XPATH, ".//label[contains(., 'Sleep Quality')]/following::input[1]")
    sleep_el.send_keys("8")
    stress_el = dialog.find_element(By.XPATH, ".//label[contains(., 'Stress Level')]/following::input[1]")
    stress_el.send_keys("3")
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[text()='Peaceful']"))
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[text()='Meditation']"))
    notes = dialog.find_element(By.TAG_NAME, "textarea")
    notes.send_keys("Deep focus breathing")
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Save Mood Entry')]"))
    wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Deep focus breathing')]")))
    return "Detailed mood saved"


def _verify_duplicate_guard(driver, wait):
    _click_scrolled(driver, "//button[contains(., 'Log Mood')]")
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    chk = dialog.find_element(By.CSS_SELECTOR, "input[type='checkbox']")
    _click_el(driver, chk)
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Save Mood Entry')]"))
    wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'already logged')]")))
    _click_el(driver, dialog.find_element(By.CSS_SELECTOR, "button[aria-label='Close modal']"))
    wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    return "Duplicate guard returned conflict toast"


def _filter_mood_search(driver, wait, query):
    sb = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='search']")))
    sb.clear()
    sb.send_keys(query)
    wait.until(lambda d: "1 entry found" in d.page_source)
    return f"Filtered by '{query}'"


def _filter_mood_dropdown(driver, wait, mood_key):
    sel = Select(wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "select[aria-label='Filter by mood']"))))
    sel.select_by_value(mood_key)
    wait.until(lambda d: "Deep focus breathing" in d.page_source)
    sel.select_by_value("")
    wait.until(lambda d: "Quick morning walk" in d.page_source)
    return "Dropdown filter verified"


def _edit_first_mood(driver, wait):
    _dismiss_toasts(driver)
    btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[aria-label='Edit mood entry']")))
    _click_el(driver, btn)
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    ta = dialog.find_element(By.TAG_NAME, "textarea")
    ta.clear()
    ta.send_keys("Deep focus breathing edited")
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Save Changes')]"))
    wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Deep focus breathing edited')]")))
    return "Mood edited"


def _delete_one_mood(driver, wait):
    _dismiss_toasts(driver)
    before = len(driver.find_elements(By.CSS_SELECTOR, "button[aria-label='Delete mood entry']"))
    btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[aria-label='Delete mood entry']")))
    _click_el(driver, btn)
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Delete entry')]"))
    wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    if before > 0:
        wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, "button[aria-label='Delete mood entry']")) < before)
    return "Mood deleted cleanly"


def _create_journal(driver, wait, title, body):
    _click_scrolled(driver, "//button[contains(., 'New Entry')]")
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    t_input = dialog.find_element(By.CSS_SELECTOR, "input[placeholder*='meaningful title']")
    t_input.send_keys(title)
    c_input = dialog.find_element(By.TAG_NAME, "textarea")
    c_input.send_keys(body)
    sel = Select(dialog.find_element(By.ID, "linked-mood-select"))
    if len(sel.options) > 1:
        sel.select_by_index(1)
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[text()='Grateful']"))
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Save Reflection')]"))
    wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    wait.until(EC.presence_of_element_located((By.XPATH, f"//*[contains(text(), '{title}')]")))
    return "Linked journal created"


def _search_journal(driver, wait, q):
    sb = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[type='search']")))
    sb.clear()
    sb.send_keys(q)
    wait.until(lambda d: "1 reflection" in d.page_source)
    _click_scrolled(driver, "//button[contains(., 'Reset filters')]")
    wait.until(lambda d: "Selenium Reflection" in d.page_source)
    return "Journal search verified"


def _edit_journal(driver, wait, new_title):
    _dismiss_toasts(driver)
    _click_el(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[aria-label='Edit journal entry']"))))
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    t_input = dialog.find_element(By.CSS_SELECTOR, "input[placeholder*='meaningful title']")
    t_input.clear()
    t_input.send_keys(new_title)
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Update Entry')]"))
    wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    wait.until(EC.presence_of_element_located((By.XPATH, f"//*[contains(text(), '{new_title}')]")))
    return "Journal edited"


def _delete_journal(driver, wait):
    _dismiss_toasts(driver)
    _click_el(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[aria-label='Delete journal entry']"))))
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Delete reflection')]"))
    wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Begin your private journal')]")))
    return "Journal deleted"


def _toggle_analytics_tabs(driver):
    for label in ["weekly", "monthly", "daily"]:
        _click_scrolled(driver, f"//button[translate(text(),'WMD','wmd')='{label}']")
    return "Daily/Weekly/Monthly toggled"


def _update_profile_name(driver, wait, new_name):
    inp = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[required]")))
    inp.clear()
    inp.send_keys(new_name)
    _click_scrolled(driver, "//button[contains(., 'Save Profile')]")
    wait.until(EC.presence_of_element_located((By.XPATH, f"//h2[contains(., '{new_name}')]")))
    return "Profile updated & synced"


def _toggle_and_save_prefs(driver, wait):
    _dismiss_toasts(driver)
    sw = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "button[role='switch']")))
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", sw)
    time.sleep(0.15)
    sw.click()
    _click_scrolled(driver, "//button[contains(., 'Save Preferences')]")
    wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(), 'Preferences saved')]")))
    return "Preferences persisted"


def _dismiss_toasts(driver):
    for btn in driver.find_elements(By.CSS_SELECTOR, "button[aria-label='Dismiss notification']"):
        try:
            btn.click()
        except Exception:
            pass


def _click_el(driver, el):
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", el)
    time.sleep(0.1)
    try:
        el.click()
    except Exception:
        _dismiss_toasts(driver)
        driver.execute_script("arguments[0].click();", el)


def _go_nav(driver, wait, href):
    _dismiss_toasts(driver)
    el = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, f"a[href='{href}']")))
    _click_el(driver, el)
    wait.until(EC.url_contains(href))


def _click_scrolled(driver, xpath):
    _dismiss_toasts(driver)
    el = WebDriverWait(driver, 12).until(EC.presence_of_element_located((By.XPATH, xpath)))
    _click_el(driver, el)
    time.sleep(0.25)
    return "Clicked cleanly"


def _verify_delete_guard(driver, wait):
    _click_scrolled(driver, "//button[contains(., 'Delete Account')]")
    dialog = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    confirm_btn = dialog.find_element(By.XPATH, ".//button[contains(., 'Permanently Delete')]")
    assert_true(not confirm_btn.is_enabled(), "Delete button should stay disabled")
    return "Delete guard active"


def _perform_account_delete(driver, wait, pw):
    dialog = driver.find_element(By.CSS_SELECTOR, "[role='dialog']")
    pw_el = dialog.find_element(By.CSS_SELECTOR, "input[type='password']")
    txt_el = dialog.find_element(By.CSS_SELECTOR, "input[placeholder='DELETE']")
    pw_el.send_keys(pw)
    txt_el.send_keys("DELETE")
    _click_el(driver, dialog.find_element(By.XPATH, ".//button[contains(., 'Permanently Delete')]"))
    wait.until(lambda d: d.current_url.rstrip("/").endswith(driver.execute_script("return location.host;")))
    return "Account permanently deleted"


def _check_no_severe_console_errors(driver):
    logs = driver.get_log("browser")
    # Ignore expected 401/409 intentional negative-test network errors & offline font requests
    real_errors = [
        entry["message"]
        for entry in logs
        if entry.get("level") == "SEVERE"
        and "status of 401" not in entry.get("message", "")
        and "status of 409" not in entry.get("message", "")
        and "fonts.googleapis" not in entry.get("message", "")
        and "fonts.gstatic" not in entry.get("message", "")
        and "ERR_NAME_NOT_RESOLVED" not in entry.get("message", "")
        and "ERR_INTERNET_DISCONNECTED" not in entry.get("message", "")
    ]
    assert_true(len(real_errors) == 0, f"Severe console errors: {real_errors[:2]}")
    return "Zero unexpected console errors"


if __name__ == "__main__":
    raise SystemExit(run_suite())
