# Experience Bank to Portfolio Pipeline

This public portfolio (`CollinHQ.github.io`) is updated through a two-gate human-approval workflow backed by a private `experience-bank` repository.

## How Updates Flow

1. **Always-on private scan (Stage 1):** A local `launchd` schedule scans private work logs and git repositories (100% Slack-DM-free) and stages deduplicated, sanitized candidate wins in a local queue, delivering a phone-sized digest via iMessage.
2. **Gate 1 (Private Experience Bank Approval):** Replying `exp approve all` (or specific numbers) validates and commits approved wins into the private Experience Bank (`bank/EXPERIENCE.md`), then filters them through a strict public-portfolio privacy gate.
3. **Stealth and Privacy Guard:** While stealth mode is active for a current employer, those wins stay private in the Experience Bank and are automatically held back from public portfolio staging.
4. **Gate 2 (Public Portfolio Approval):** Any public-safe wins are staged for review via `portfolio list` / `portfolio approve`. Applying approved wins updates `src/data/wins.json` (`source: "experience-bank"`), runs `node scripts/check-public-privacy.mjs` and `npm run build` (which scans both source and compiled `dist/`), and commits to a feature branch for review before deploying to GitHub Pages.
