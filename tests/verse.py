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
    one = page.screenshot()
    page.wait_for_timeout(1200)
    two = page.screenshot()
    assert one != two, 'Static home screen'
    if os.getenv('VERSE_CAPTURE'):
        Path(os.environ['VERSE_CAPTURE']).write_bytes(two)
    page.mouse.move(65,210)
    page.mouse.down()
    page.mouse.move(589,210,steps=4)
    page.mouse.up()
    page.locator('#panel.looking').wait_for()
    page.keyboard.press('Escape')
    action(page,'New Game')
    page.keyboard.press('ArrowLeft')
    page.locator('#recenter').click()
    page.mouse.click(730,480)
    page.wait_for_function("document.querySelector('#panel').style.getPropertyValue('--offset')==='-14.5'")
    page.keyboard.press('Home')
    print('Look, recenter and zoom passed')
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
