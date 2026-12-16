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
