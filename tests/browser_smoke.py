import functools, os, threading, tempfile
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def activity(page):
    click = page.click
    text = page.inner_text
    assert "17.9%" in text("#share")
    click("[data-mode=value]")
    assert "9.6%" in text("#share")
    page.select_option("#year", "2020")
    assert "no entry" in text("#wallet")
    page.fill("#guess", "54")
    click("#play")
    assert "nearest" in text("#answer")
    click("#legend button:nth-child(2)")
    click("#history button:first-child")


def check():
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT / "dist"))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    output = ROOT / "browser-checks"
    output.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.getenv("CHROMIUM_PATH") or None, args=["--no-sandbox"]
        )
        for w in [360, 1280, 320]:
            page = browser.new_page(
                viewport={"width": w, "height": 900}, reduced_motion="reduce"
            )
            page.set_default_timeout(7000)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.route(
                "**/assets/*.js",
                lambda route: route.fulfill(content_type="text/javascript", body=""),
            )
            page.goto("http://127.0.0.1:%s/" % server.server_port)
            page.wait_for_selector("#workspace", state="visible")

            def inspect():
                assert not errors, errors
                measured = page.evaluate("document.documentElement.scrollWidth")
                assert measured <= w + 1, (
                    measured,
                    w,
                    page.evaluate(
                        '[...document.querySelectorAll("*")].filter(x=>x.getBoundingClientRect().right>innerWidth+2).map(n=>n.tagName+"#"+n.id).slice(0,10)'
                    ),
                )

            inspect()
            page.screenshot(path=output / (str(w) + ".png"), full_page=True)
            click, text = page.click, page.inner_text
            url = page.url.split("#")[0]
            click("[data-view=compare]")
            assert "−35.8 percentage points" in text("#receipts")
            assert "+$69" in text("#receipts")
            click("#flip")
            assert "+35.8 percentage points" in text("#receipts")
            page.select_option("#fromYear","2020")
            page.select_option("#against","Credit tap · mobile")
            assert text("#receipts").count("No comparison")==4
            assert page.locator("#history .missing").count()==8
            click("[data-view=diary]")
            click("#sample")
            assert "40.0%" in text("#personal") and "6.1%" in text("#personal")
            page.fill("#amount","0.004")
            click("#addCash")
            assert "positive" in text("#message")
            page.fill("#amount","2,15")
            click("#addCash")
            assert "1 of 1" in text("#running")
            click("#addOther")
            assert "Prices missing" in text("#personal")
            click("#undo")
            page.fill("#amount","7.85")
            click("#addOther")
            assert "50.0%" in text("#personal") and "21.5%" in text("#personal")
            assert "2.15" not in page.url and "7.85" not in page.url
            page.reload()
            page.wait_for_selector("#sample")
            assert page.locator("#slip button").count()==0
            page.goto(url)
            page.reload()
            page.wait_for_selector("#question")
            questions=set()
            page.fill("#guess","101")
            click("#play")
            assert "whole number" in text("#answer")
            for i in range(9):
                questions.add(text("#question"))
                if i==0:
                    page.fill("#guess","54")
                    page.press("#guess","Enter")
                else:
                    click("#skip")
                if i==8:
                    assert "1 out of 9" in text("#rule")
                click("#play")
            assert len(questions)==9 and "round 1 of 9" in text("#round").lower()
            page.goto(url)
            page.reload()
            page.wait_for_selector("#question")
            activity(page)
            inspect()
            original = page.url
            page.reload()
            page.wait_for_selector("#workspace")
            assert page.url == original, (original, page.url)
            page.locator("#source-link").click()
            assert page.url == original
            inspect()
            # A new selection in the same tab must replace the displayed comparison.
            import json

            preset = json.loads((ROOT / "scripts/edition.json").read_text())["presets"][
                1
            ][1]
            if original.split("#")[-1] != preset:
                with page.expect_request("**/series.json"):
                    page.evaluate("(p) => { location.hash = p }", preset)
                page.wait_for_selector("#workspace")
                assert not errors
            page.close()
        browser.close()
    server.shutdown()
    print("Browser checks passed")


if __name__ == "__main__":
    check()
