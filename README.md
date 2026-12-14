# A Ghost Above · Planetfall

[Play on GitHub Pages](https://luminarylabs-publish.github.io/A-Ghost-Above/)

Start over Rust 002714 on a clean profile. Descend to surface follows the current radial approach and brakes into hover. For manual descent hold Ctrl or left Shift. Space climbs. Use WASD to steer and drag to look. Stop or override the approach to adjust your course.

Choose Land here over clear level ground. After touchdown choose Exit ship. Walk with WASD, run with Shift, jump with Space and use E to interact. Face signal points you at the beacon. Walk to within six metres, scan it and restore the site. Visit the lab beyond it. Find ship aims you back toward your landing position. Board within eight metres, then take off. The navigation chart and reality shift become available above one kilometre.

Automatic local saves use this browser profile and origin. First Light logs and cargo migrate on first use. Each world is a compact stylized sphere. Flight follows local terrain with altitude assistance. Interstellar paths use accelerated navigation.

## Rebuild

Use the sibling Engine and Kits revisions in .github/workflows/deploy.yml. In a disposable Kits checkout copy integration/continuum.js to ../NexusFactory-Kits/src/continuum.js. Run npm ci, npm test and npm run build in the game checkout with Node 22. The generated index.html embeds game assets and scripts. The journey test expects Python Playwright and BROWSER_PATH pointing to a WebGL2-capable Chromium executable. Run python tests/journey.py index.html. Only index.html and the Three.js license go into the Pages artifact.
