"""Run against index.html or a deployed URL, through visible player inputs only."""
import hashlib, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
src=sys.argv[1]
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
touch='touch' in sys.argv[3:]
url='https://luminarylabs-publish.github.io/A-Ghost-Above/'
expect.set_options(timeout=45000)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH','/usr/bin/chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage'])
    p=browser.new_page(viewport={'width':390,'height':844} if touch else {'width':1280,'height':800},has_touch=touch,is_mobile=touch)
    if not src.startswith('https://'):
        p.route(url,lambda r:r.fulfill(body=Path(src).read_bytes(),content_type='text/html'))
    else:
        url=src
    p.set_default_timeout(120000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    def capture(name):
        p.screenshot(path=out/(name+'.jpg'),quality=91)
    def click(el):
        el.tap() if touch else el.click()
    def choose(name):
        click(p.get_by_role('button',name=name,exact=True))
    use=p.locator('#use')
    def next_step(label):
        expect(use).to_be_visible()
        if use.inner_text().startswith('Approach'):
            click(use)
        expect(use).to_contain_text(label)
        print(label,flush=True)
        click(use)
    try:
        print('Game SHA-256',hashlib.sha256(p.goto(url).body()).hexdigest(),flush=True)
        choose('Awakening · Kestrel')
        choose('Begin expedition')
        choose('Empty slot 1')
        expect(use).to_contain_text('Take orange')
        capture('01-hold')
        next_step('Take orange')
        expect(use).to_contain_text('Release orange')
        capture('02-grip')
        next_step('Release orange')
        next_step('Pull along rail')
        expect(use).to_contain_text('Pull the yellow loop')
        capture('03-loop')
        next_step('Pull the yellow loop')
        expect(use).to_be_visible()
        if use.inner_text().startswith('Approach'):
            click(use)
        expect(use).to_contain_text('Heat the glass')
        choose('Other response')
        next_step('Power the recorder')
        next_step('Restore gravity')
        expect(use).to_be_visible()
        capture('04-power')
        choose('Controls')
        choose('Menu')
        choose('Save and return to main menu')
        expect(p.get_by_role('button',name='Continue',exact=True)).to_be_visible()
        p.reload()
        choose('Continue')
        next_step('Lift out the hammer')
        next_step('Call for help')
        next_step('Open flight hatch')
        expect(use).to_contain_text('Pilot seat')
        p.wait_for_timeout(700)
        capture('05-hatch')
        next_step('Pilot seat')
        expect(p.locator('body')).to_have_attribute('data-view','inside')
        capture('06-bridge')
        next_step('CosmoScope')
        expect(use).to_contain_text('Orra')
        capture('07-scope')
        if 'flight' in sys.argv[3:]:
            next_step('Orra')
            choose('Mark Threadwater')
            choose('Resume exploration')
            next_step('Descend to surface')
            expect(use).to_contain_text('Land here',timeout=120000)
            capture('08-hover')
            next_step('Land here')
            next_step('Exit ship')
            expect(p.locator('#actions')).to_contain_text('Board ship')
            capture('09-foot')
        assert not errors,errors
        print('PASS',touch,flush=True)
    except Exception:
        print(errors,p.locator('body').inner_text()[:500],flush=True)
        capture('failure')
        raise
    finally:
        browser.close()
