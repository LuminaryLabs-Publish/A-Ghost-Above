"""V5 player checks on a supplied single-file build, without game hooks.

BROWSER_PATH=/path/to/chromium python3 tests/kestrel.py index.html out [desktop mobile portrait]
Use a new output directory for each pass. Screenshots need visual review.
"""
import datetime
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
import time

from playwright.sync_api import expect, sync_playwright
from controls import action

URL = "https://luminarylabs-publish.github.io/A-Ghost-Above/"
SIZES = {"desktop": (1280, 800), "mobile": (844, 390), "portrait": (390, 844)}
SEED = "Aster-17"
expect.set_options(timeout=45000)


def play(browser, data, device, out):
    width, height = SIZES[device]
    touch = device != "desktop"
    out.mkdir(parents=True, exist_ok=False)
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=touch, has_touch=touch)
    page.set_default_timeout(90000)
    page.route(URL, lambda r: r.fulfill(body=data, content_type="text/html"))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    use = page.locator("#use")
    toggle = page.locator("#controls")
    drawer = page.locator("#actions")
    modal = page.locator("dialog[open]")
    body = page.locator("body")
    started = time.monotonic()

    def record(event, **fields):
        row = dict(utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                   elapsed=round(time.monotonic() - started, 3), event=event, **fields)
        with (out / "observations.jsonl").open("a", encoding="utf-8") as stream:
            print(json.dumps(row, ensure_ascii=False), file=stream)
        print(device, row["elapsed"], event, flush=True)

    def capture(name, expected):
        page.screenshot(path=out / (name + ".png"))
        record(name, expected=expected, visible=body.inner_text(), view=body.get_attribute("data-view"),
               target=use.get_attribute("data-id") if use.is_visible() else None)
        assert not errors, errors

    def press(target):
        if touch:
            target.tap()
        else:
            target.click()

    def choose(label):
        press(action(page, label))
        record("selected " + label)

    def closed():
        expect(toggle).to_have_attribute("aria-expanded", "false")
        expect(drawer).to_be_hidden()
        expect(modal).to_have_count(0)

    def prompt(target, label):
        closed()
        expect(use).to_have_count(1)
        expect(use).to_be_visible()
        expect(use).to_have_attribute("data-id", target)
        expect(use).to_contain_text(re.compile(label, re.I))
        expect(use).to_be_enabled()
        expect(use).to_be_in_viewport(ratio=0.99)
        expect(toggle).to_be_in_viewport(ratio=0.99)
        assert not page.locator("#actions button:visible").count()
        record("prompt", target=target, label=use.inner_text())

    def camera(view):
        expect(body).to_have_attribute("data-view", view)

    def export(name):
        with page.expect_download() as pending:
            choose("Export save")
        file = out / (name + ".json")
        pending.value.save_as(file)
        return json.loads(file.read_text(encoding="utf-8"))

    def panel():
        expect(modal).to_have_count(1)
        expect(use).to_be_hidden()
        expect(drawer).to_be_hidden()

    try:
        record("start", html=hashlib.sha256(data).hexdigest(), browser=browser.version,
               viewport=page.viewport_size, touch=touch, seed=SEED)
        page.goto(URL)
        choose("Settings")
        page.get_by_label("Sound", exact=True).select_option("Off")
        if touch:
            page.get_by_label("Assist", exact=True).select_option("Stabilize")
        record("settings", values={label: page.get_by_label(label, exact=True).input_value()
                for label in ("Sound", "Graphics", "HUD", "Sensitivity", "Assist")})
        choose("Apply")
        choose("New game")
        expect(page.get_by_label("Universe", exact=True)).to_have_value(SEED)
        choose("Begin expedition")
        choose("Empty slot 1")
        prompt("gear", "descend")
        camera("inside")
        capture("cockpit", "Orbit from the pilot seat with just one interaction prompt")
        if touch:
            press(toggle)
        else:
            page.keyboard.press("Tab")
        expect(toggle).to_have_attribute("aria-expanded", "true")
        expect(use).to_be_hidden()
        expect(drawer).to_be_visible()
        expect(page.locator("#phase")).to_have_text("IN SPACE")
        expect(page.locator("#title")).to_contain_text("002714")
        capture("controls", "Readable drawer with current destination, altitude and actions")
        if touch:
            choose("Change view")
        else:
            page.keyboard.press("Tab")
            closed()
            page.keyboard.press("v")
        camera("outside")
        closed()
        capture("outside", "Third person remains available")
        if touch:
            choose("Change view")
        else:
            page.keyboard.press("v")
        camera("inside")
        prompt("gear", "descend")
        # Aim at the visible scope barrel, then use the same prompt as the player.
        x, y = {"desktop": (1056, 468), "mobile": (624, 230), "portrait": (372, 443)}[device]
        if touch:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.move(x, y)
        prompt("scope", "scope")
        capture("focus", "Targeting the eyepiece changes the prompt without operating it")
        if touch:
            press(use)
        else:
            page.keyboard.press("f")
        prompt("scope", "pin")
        horizon = page.get_by_text(re.compile("^Horizon"))
        expect(horizon).to_be_visible()
        capture("scope", "Optics show the targeted planet and a pin action")
        if touch:
            press(use)
            expect(page.locator("#note")).to_contain_text("Marked S2714")
            choose("Lower scope")
            camera("inside")
            closed()
            capture("returned", "Pilot view restored after lowering optics")
            record("PASS", errors=errors)
            return

        page.mouse.move(width // 2, height // 3)
        page.mouse.wheel(0, 120)
        expect(page.get_by_text(re.compile("^Orbit"))).to_be_visible()
        page.mouse.wheel(0, -120)
        expect(horizon).to_be_visible()
        page.keyboard.press("f")
        expect(page.locator("#note")).to_contain_text("Marked S2714")
        page.keyboard.press("Escape")
        expect(horizon).to_be_hidden()
        prompt("gear", "descend")
        camera("inside")
        press(toggle)
        expect(drawer).to_be_visible()
        page.keyboard.press("Escape")
        prompt("gear", "descend")
        page.keyboard.press("h")
        prompt("chart", "return to pilot view")
        capture("panel", "Close inspection of the central panel")
        page.mouse.move(640, 382)
        page.mouse.down()
        try:
            page.mouse.move(446, 392, steps=5)
        finally:
            page.mouse.up()
        capture("panel-drag", "Pan across the physical panel")
        page.keyboard.press("Escape")
        prompt("gear", "descend")
        page.keyboard.press("b")
        camera("cabin")
        prompt("gear", "approach pilot seat")
        capture("aisle", "First-person view of the cabin from behind the pilot seat")
        page.keyboard.down("w")
        try:
            expect(use).to_contain_text(re.compile("pilot seat", re.I))
            expect(use).not_to_contain_text(re.compile("approach", re.I))
        finally:
            page.keyboard.up("w")
        camera("cabin")
        prompt("gear", "pilot seat")
        capture("seat", "Walking up the aisle puts the pilot seat in reach")
        page.keyboard.press("f")
        camera("inside")
        prompt("gear", "descend")
        page.keyboard.press("b")
        camera("cabin")
        page.keyboard.press("b")
        camera("inside")
        prompt("gear", "descend")
        # E is dual-purpose: held for roll, tapped for interaction.
        page.keyboard.down("e")
        try:
            page.wait_for_timeout(800)
        finally:
            page.keyboard.up("e")
        prompt("gear", "descend")
        page.keyboard.press("Escape")
        panel()
        flight = export("manual-flight")
        assert abs(flight["flight"]["roll"]) > 0.01
        assert not flight["flight"]["auto"]
        page.keyboard.press("v")
        page.keyboard.press("f")
        panel()
        camera("inside")
        capture("paused", "No flight interaction leaks through the pause modal")
        choose("Resume")
        prompt("gear", "descend")
        page.keyboard.down("r")
        try:
            page.wait_for_timeout(700)
        finally:
            page.keyboard.up("r")
        page.keyboard.press("f")
        prompt("gear", "stop|cancel")
        page.keyboard.press("f")
        prompt("gear", "descend")
        capture("cancelled", "Cancelling descent leaves manual flight available")
        page.keyboard.press("e")
        prompt("gear", "stop|cancel")
        page.locator("#phase").filter(has_text=re.compile("^ATMOSPHERE$")).wait_for(state="attached")
        capture("atmosphere", "Descent through atmosphere with visible ground")
        prompt("gear", "land")
        capture("hover", "Clear terrain and landing prompt")
        press(use)
        prompt("gear", "exit")
        capture("landed", "Stationary cockpit on the surface")
        page.keyboard.press("e")
        prompt("gear", "board")
        capture("foot", "First-person ground view with the ship in reach")
        page.keyboard.press("v")
        camera("outside")
        page.keyboard.press("v")
        camera("inside")
        page.keyboard.press("Escape")
        panel()
        before = export("on-foot")
        assert before["flight"]["status"] == "foot" and before["seed"] == SEED
        assert before["pin"]["body"] == 2713
        choose("Save and return to main menu")
        action(page, "Continue")
        page.reload()
        choose("Settings")
        expect(page.get_by_label("Sound", exact=True)).to_have_value("Off")
        choose("Apply")
        choose("Continue")
        camera("inside")
        prompt("gear", "board")
        capture("restored", "Reload returns to the same location with boarding available")
        page.keyboard.press("Escape")
        after = export("restored")
        for key in ("seed", "id", "reality", "pin", "view"):
            assert before[key] == after[key], key
        assert before["profile"]["inventory"] == after["profile"]["inventory"]
        for key in ("body", "status"):
            assert before["flight"][key] == after["flight"][key], key
        for key in ("park", "loc"):
            for old, new in zip(before["flight"][key], after["flight"][key], strict=True):
                assert math.dist(old, new) < 1e-6, key
        choose("Resume")
        page.keyboard.press("f")
        prompt("gear", "exit")
        capture("aboard", "Boarding after reload restores cockpit controls")
        record("PASS", errors=errors)
    except Exception as error:
        record("FAIL", exception=str(error), errors=errors)
        if not page.is_closed():
            page.screenshot(path=out / "failure.png")
            record("diagnostic", visible=body.inner_text())
        raise
    finally:
        page.close()
    assert not errors, errors


if __name__ == "__main__":
    html = Path(sys.argv[1]).read_bytes()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("BROWSER_PATH"),
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        try:
            for device in sys.argv[3:] or SIZES:
                play(browser, html, device, Path(sys.argv[2]) / device)
                print("PASS", device, flush=True)
        finally:
            browser.close()
