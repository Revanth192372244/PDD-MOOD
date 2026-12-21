"""Starts an isolated FastAPI backend on a free port and runs Node.js mobile QA suite."""

import os
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path

import httpx
import uvicorn

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.config import get_settings  # noqa: E402
from app.core.database import db_manager  # noqa: E402
from app.core.rate_limit import rate_limiter  # noqa: E402
from app.main import create_app  # noqa: E402
from tests.conftest import InMemoryDatabase  # noqa: E402


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def main() -> int:
    demo_db = InMemoryDatabase()
    db_manager.set_database_override(demo_db)
    rate_limiter.reset()
    port = find_free_port()
    os.environ["RATE_LIMIT_ENABLED"] = "false"
    get_settings.cache_clear()
    app = create_app()

    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="error"))
    threading.Thread(target=server.run, daemon=True).start()

    try:
        deadline = time.time() + 15.0
        while time.time() < deadline:
            try:
                if httpx.get(f"http://127.0.0.1:{port}/api/health", timeout=2.0).status_code == 200:
                    break
            except Exception:
                pass
            time.sleep(0.2)

        env = {**os.environ, "MOBILE_API_BASE_URL": f"http://127.0.0.1:{port}/api"}
        res = subprocess.run(["node", str(ROOT / "appium-tests" / "run-mobile-suite.js")], env=env)
        return res.returncode
    finally:
        server.should_exit = True
        db_manager.set_database_override(None)


if __name__ == "__main__":
    raise SystemExit(main())
