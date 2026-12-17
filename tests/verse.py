"""Exercise the desktop console and compare the live page with the built file."""
import hashlib
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from controls import action

live = 'live' in sys.argv
url = 'https://luminarylabs-publish.github.io/A-Ghost-Above/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv('BROWSER_PATH'),
        proxy={'server': os.environ['HTTPS_PROXY']} if live and os.getenv('HTTPS_PROXY') else None,
        args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width': 1200, 'height': 780})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(90000)
    if not live:
        page.route(url, lambda route: route.fulfill(path='index.html'))
    data = page.goto(url).body()
    assert data == Path('index.html').read_bytes()
    print(hashlib.sha256(data).hexdigest())
    action(page, 'New Game')
    page.wait_for_timeout(800)
    from playwright.sync_api import expect
    expect(page.get_by_role("button", name="New Game", exact=True)).to_have_count(1)
    if os.getenv('VERSE_CAPTURE'):
        page.screenshot(path=os.environ['VERSE_CAPTURE'])
    for name in ['Credits', 'Back', 'Settings', 'Apply', 'Load game', 'Back',
                 'New Game', 'Begin expedition', 'Empty slot 1', 'Menu',
                 'Ship applications', 'Engineering', 'Back', 'Back', 'Resume',
                 'Menu', 'Save and return to main menu', 'Continue']:
        if name=='Empty slot 1':
            from controls import play_opening
            action(page, name).click()
            play_opening(page)
        else:
            action(page, name).click()
        print(name)
    action(page, 'Descend to surface')
    assert not errors, errors
    print('PASS')
