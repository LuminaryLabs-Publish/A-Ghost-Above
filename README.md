# A Ghost Above · Planetfall

[Play on GitHub Pages](https://luminarylabs-publish.github.io/A-Ghost-Above/)

## Lark · The journal

Open New Game in the journal, choose Begin expedition and select an empty slot. Pocket the orange and stand up. Drag to look and walk with WASD. Move right from the desk through the automatic door. Press M for the map. Explore either bank, then catch the hill tram just outside your home to reach the observatory. Save and return to the menu to resume your walk later.

## Awakening · Kestrel

The first four decisions of The Signal take place in the cargo hold. Pick up and release the orange, pull along the rail, follow the recording and restore gravity. Approach moves you into reach. Use the hatch and pilot seat to continue the same saved campaign via the CosmoScope at Lark.

| Device | Cargo hold controls |
| --- | --- |
| Keyboard and mouse | Drag to look. WASD drifts, Space rises, Ctrl lowers, X brakes. F uses the prompt, Q cycles responses. |
| Touch | Drag to look, tap the action to approach or use the next object. Tap Other response to change a decision. |
| Standard gamepad | Left stick moves, right stick looks, A/B rise or lower. X or right trigger uses, Y cycles. |
| WebXR | Start the game on a secure origin, then choose Enter VR on a compatible device. Point the controller at a target or reach for it. Hold grip or trigger for the orange and release to throw. Pinch is supported when joint tracking is available. The left stick moves, the primary face button cycles responses. In flight the right stick steers and trigger confirms the displayed action. |

The game uses a seated, local reference space. Opening the headset session releases carried objects. In-game story prompts are mirrored to the headset, while title, storage and advanced flight menus use the browser display. End the session with the headset system controls to return to the same save. Headset ergonomics and controller profiles need hardware verification.

## Fly Kestrel

After Awakening, take the pilot seat. Point at a control or tap it, then press **F** or tap **Use**. The prompt changes with the selected instrument. Tap E to use the current action or hold E to roll. **Tab** or the upper-right button opens the full flight controls. **Esc** closes the current view before pausing.

| Control | Action |
| --- | --- |
| H | Inspect the dashboard. Drag left or right or use A and D. Press H again to fly. |
| B | Walk the cabin with WASD and drag to look. Use the pilot seat or press B to sit. When parked, choose Face airlock in Controls, open it and step outside. |
| C | Raise or lower the CosmoScope. Scroll to change focus and use the prompt to pin a sighting. |
| V | Switch between first and third person in flight or on foot. |
| F | Use the focused control. When flying with no other target, follow the prompts to descend, land, exit and board. |

The [Kestrel producer](content/kestrel.nexus) binds the universe seed and detail level to the crew station. Shifting reality keeps this ship. The pilot grips, gauges, lighting, gear and central display respond to the existing flight state. The speed dial shows percentage of a 6,500 m/s scale. The centre display gives speed in metres per second.

The Signal continues automatically from the cargo hold into the cockpit. Use the CosmoScope to find Orra and mark Threadwater. J opens Story, C raises the CosmoScope and V switches perspective. Use Guide me to find Lark and Face landmark to set a ground bearing, then walk to the brass ring. Return to Rain before boarding Kestrel. After the decision, return to S2714 for the last assignment. Load game lists the protected decision checkpoint.

New Game begins in Reality A. Expand Customize explorer to change the name, seed, background or difficulty. Older survey and story saves retain their existing progress. **Continue** resumes your most recent save. **Load game** lists checkpoints. Use **Menu** to save, change settings, manage equipment, return to your ship or leave for the title screen. Saves belong to this browser and origin. Export a copy before clearing site data.

## Your first expedition

1. Accept the transmission. Choose **Descend to surface** for a guided approach or hold Ctrl to descend manually. Space climbs, WASD moves, Shift boosts, X brakes and R levels the ship. Drag to steer. Manual input cancels guidance.
2. Below 55 metres, choose **Land here** on clear level ground and **Exit ship** after touchdown. Walk with WASD, run with Shift, jump with Space and use E or the named interaction. **Face objective** aims toward the next task.
3. Decode the beacon, speak with the keeper and follow the biological trail. Watch how the guardian reacts as you approach. Retrieve a sample, then choose how the habitat will change. Level two takes 1,000 XP. Later levels compound by 15 percent, rounded to the nearest whole point. Spend points in **Character & inventory**.
4. Choose **Routes** to explore other settlements. Approach the centre of the landing ring above the rooftops. Meet a surveyor, visit the marked field station and return to report your findings. Spend local credits on supplies.
5. **Find ship** sets a bearing to your parked craft. Board within eight metres, take off and climb above one kilometre. M opens the star chart. Select a destination or choose **Free cruise** to steer yourself. Follow the echo to the same star in a different reality and return to reconcile the timelines.

The worlds are compact stylized spheres. Long voyages use compressed stellar distances. The original beacon survey is still available before accepting a campaign.

## Rebuild

Use the sibling NexusEngine and NexusFactory-Kits revisions in .github/workflows/deploy.yml. Use Kits with src/continuum.js. Run npm ci, npm test and npm run build in the game checkout with Node 22. The generated index.html embeds game assets and scripts. The journey test expects Python Playwright and BROWSER_PATH pointing to a WebGL2-capable Chromium executable. Run `python tests/threshold.py index.html ../campaign-evidence` for the continuous opening through the first reality crossing and reload. Run `python tests/journey.py index.html` for imported legacy survey saves and `python tests/awakening.py index.html ../awakening-evidence flight`. Append `touch` to the second command for portrait emulation. Only index.html and the Three.js license go into the Pages artifact.

## Play evidence

Run `python tests/campaign.py index.html evidence/campaign` for the legacy survey quest regression. The survey tests import a ghost/1 file through Load game to keep existing save coverage independent of the campaign. For supervised exploration use `python -u tests/expedition_player.py index.html evidence/flight01` and enter JSON arrays of player goals on stdin. The harness samples only the visible HUD and controls, records input decisions and captures screenshots. Each direct key hold lasts up to eight seconds. Menu time, waits, unchanged observations and generated regression checks do not count toward active play. Review the log and images for ineffective movement before accepting a session.

Run `python tests/kestrel.py index.html evidence/kestrel` on a fresh evidence path for pilot, touch, optics, transfer and save checks. Set `BROWSER_PATH` to a WebGL2 Chromium executable.

### Controller-only WebXR
Use the headset browser pointer to select **Enter VR** on the main menu and approve the browser prompt. In VR, flick either stick up or down to change selection, or use A/X for next. Tap the trigger to confirm. Y pages through text. Select Customize explorer to edit fields with the controller. File exchange and browser permissions still use the browser.

During play use the trigger for the displayed action and B for the full action list, including Menu, saves, inventory, travel and interactions. Press B again to close the list. Hold Y for available subtitles. Use A/X to cycle cabin responses. The left stick moves or thrusts and the right stick turns in flight and on foot. Use grip for aimed pickup in the hold. In flight the left grip lowers and the right grip climbs. Right grip jumps on land. Click and hold the left stick for sprint or boost, or the right stick for braking.

Run the optional simulated controller route from the game root with Playwright for Python and Chromium. Install iwer@2.9.2 in an isolated test directory, bundle tests/xr-emulator.js using esbuild with that dependency on NODE_PATH and set XR_EMULATOR to the output path. Set BROWSER_PATH to Chromium. After building, run `python -u tests/xr-route.py` for local acceptance or append `live` to compare Pages with the build and play the public copy. Only the initial browser permission gesture uses a click. The emulator is excluded from the game bundle.
