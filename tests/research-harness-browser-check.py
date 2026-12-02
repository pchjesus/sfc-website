"""Review-only Research Harness UI smoke test; synthetic data and local HTTP only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT)))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
url = f"http://127.0.0.1:{server.server_port}/preview/research-harness/"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        errors, requests = [], []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: requests.append(req.url))
        response = page.goto(url, wait_until="load")
        assert response and response.status == 200
        assert page.locator(".sfc-rich-metric").count() == 2
        assert page.locator(".sfc-rich-table").count() == 1
        assert page.locator(".sfc-rich-bar-row").count() == 3
        assert "금리" in page.locator(".sfc-rich-bars figcaption").inner_text()
        assert page.locator("#finance").get_attribute("aria-pressed") == "true"
        page.locator("#qualitative").click()
        assert page.locator(".sfc-rich-bar-row").count() == 0
        assert page.locator(".sfc-rich-quote").count() == 1
        assert page.locator(".sfc-rich-table").count() == 1
        assert page.locator("#qualitative").get_attribute("aria-pressed") == "true"
        invalid_case = page.evaluate("""() => {
            const host = document.getElementById('article');
            const result = window.SFC_RESEARCH_RICH.render(host, ':::bars Invalid data\\nA | NaN\\n:::end');
            return {count: result.issues.length, issue: host.querySelector('[role=alert]')?.textContent || '', raw: host.textContent};
        }""")
        assert invalid_case["count"] > 0, invalid_case
        assert "검토" in invalid_case["issue"], invalid_case
        assert "A | NaN" in invalid_case["raw"], invalid_case
        page.locator("#qualitative").click()

        for width in (360, 390, 768, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), f"overflow {width}px"
        assert not errors, errors
        assert all(x.startswith(f"http://127.0.0.1:{server.server_port}/") for x in requests), requests
        browser.close()
    print("PASS research harness synthetic UI: metric/table/chart, qualitative fallback, responsive and no external requests")
finally:
    server.shutdown()
    server.server_close()
