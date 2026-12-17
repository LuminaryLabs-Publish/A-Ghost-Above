"""Use the visible player menu, modal or secondary Controls drawer."""
CLOSED = 'body:not(:has(dialog[open])) #controls[aria-expanded="false"]:visible'


def reveal(page):
    """Expose the flight HUD for reading or steering, leaving dialogs alone."""
    toggle = page.locator(CLOSED)
    if toggle.is_visible():
        toggle.click()
        page.locator('#controls[aria-expanded="true"]').wait_for()


def action(page, label, timeout=None):
    """Wait through loading and modal transitions, then return the exact action."""
    controls = page.locator("dialog[open], #actions, #nav")
    target = controls.get_by_role("button", name=label, exact=True)
    if not target.is_visible():
        # Wait for this action to exist. Don't open Controls over a pending story scene.
        item = page.locator("body:not(:has(dialog[open])) #actions").get_by_text(label, exact=True)
        target.or_(item).first.wait_for(state="attached", timeout=timeout)
        if not target.is_visible():
            reveal(page)
    target.wait_for(timeout=timeout)
    return target


def new_campaign(page):
    """The only fresh start must be the playable hold, on the selected slot."""
    from playwright.sync_api import expect
    menu = page.locator('#contents')
    expect(menu.get_by_role('button', name='New Game', exact=True)).to_have_count(1)
    expect(menu).not_to_contain_text('Awakening · Kestrel')
    expect(menu).not_to_contain_text('New journey')
    expect(menu.get_by_role('button',name='Continue',exact=True)).to_have_count(0)
    for name in ['New Game', 'Begin expedition', 'Empty slot 1']:
        action(page, name, 90000).click()


def play_opening(page):
    """Play through the physical hold and the first signal without game hooks."""
    from playwright.sync_api import expect
    use = page.locator('#use')
    for name in ['Pocket the orange','Stand up']:
        expect(use).to_contain_text(name,timeout=90000)
        use.click()
    page.keyboard.down('d')
    try:
        expect(use).to_contain_text('Catch the hill tram',timeout=90000)
    finally:
        page.keyboard.up('d')
    use.click()
    finish_opening(page)

def finish_opening(page):
    from playwright.sync_api import expect
    use=page.locator('#use')
    for text in ['Wind the clock', 'Align the telescope',
                 'Turn the brass dial', 'Answer the receiver', 'Reach for Iona', 'Call out for Iona',
                 'Measure the tracks', 'Follow the footprints', 'Touch the hatch', 'Step inside',
                 'Take orange', 'Release orange', 'Pull along rail', 'Pull the yellow loop',
                 'Heat the glass', 'Restore gravity', 'Lift out the hammer', 'Call for help',
                 'Open flight hatch', 'Pilot seat', 'Ignite engines', 'CosmoScope']:
        expect(use).to_be_visible(timeout=90000)
        import re
        expect(use).to_contain_text(re.compile('Approach|'+re.escape(text)),timeout=60000)
        if use.inner_text().startswith('Approach'):
            use.click()
        expect(use).to_contain_text(text, timeout=60000)
        use.click()
        print(text, flush=True)
    page.mouse.move(512,360);page.mouse.down();page.mouse.move(530,388,steps=6);page.mouse.up()
    page.keyboard.press('j')
    expect(page.get_by_text('Look for the three arches',exact=False)).to_be_visible(timeout=15000)
    assert not page.get_by_role('button',name='Mark Threadwater',exact=True).is_visible()
    print('PASS wrong aim blocks the story',flush=True)
    action(page, 'Guide me').click()
    expect(use).to_contain_text('Orra',timeout=15000)
    page.keyboard.press('j')
    action(page, 'Mark Threadwater').click()
    print('PASS aligned aim advances Threadwater',flush=True)
    action(page, 'Resume exploration').click()


def survey_save(page, seed='Aster-17', slot=1):
    """Exercise old survey-only gameplay via the supported ghost/1 importer."""
    import json
    action(page, 'Load game').click()
    data = dict(schema='ghost/1', seed=seed, id=2713, reality=0, logs={}, cargo=None, year=0)
    page.locator('#contents input[type=file]').set_input_files({
        'name': 'survey.json', 'mimeType': 'application/json', 'buffer': json.dumps(data).encode()})
    action(page, 'Empty slot '+str(slot)).click()
