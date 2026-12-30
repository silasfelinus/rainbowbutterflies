# Malaria social preview covers

Each public pitch has a 1200 × 630 JPEG in `public/share/against-malaria/`, addressed by its known public slug. To intentionally replace a cover, use that filename and ordinary public-only artwork. Do not put invite-only, private, or gated artwork in this public directory. Regeneration only fills missing covers.

To rebuild a missing default, install Playwright locally (`npm install --no-save playwright@1.56.1` and `npx playwright install chromium`), then run `node utils/scripts/renderMalariaShareCards.mjs`. Platform emoji/typography can vary when regenerating; inspect the rendered JPEG before committing it. The production server doesn't run the generator or Playwright.

For the public direct-link pitches in the second and third gallery stages, the covers live in `public/share/against-malaria/v1/`. Run `npx tsx utils/scripts/renderMalariaShareCards.mjs --later-public` to fill only missing files from the fixed ordinary stage roster. The generator does not read account state, copy aliases, or include the Club. In the future, use a new directory version and update metadata when reissuing covers for existing links.
