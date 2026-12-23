# Working on Harmony Key Finder

An offline, single-file page that finds the private key of an address from the user's own BIP39 phrase. Read README.md and ROADMAP.md first.

## Rules
- No network code, analytics, storage, remote fonts or remote scripts. Do not loosen the CSP.
- Do not write cryptography by hand. Use the files in `vendor/`, unmodified. Record tag and commit in `vendor/VERSIONS.txt` when updating them.
- Real phrases stay locked while online or when the page is served over http(s).
- Show a key only when its address equals the address the user typed.
- Never log secrets. Tests use public vectors only. Never commit a real phrase, key or a user's address.
- Do not claim that the tool is guaranteed safe, official or audited.
- Do not host it as a live website. Ship it as a downloaded file.
- Every new network needs a test vector from an official source.

## Commands
- `bun test`
- `bun build.js` rewrites `harmony-key-finder.html` and `SHA256SUMS`. Commit both. CI fails if they are stale. Use Bun 1.4.5.

## Style
- `src/core.js`: pure functions, no DOM. `src/app.js`: page only.
- Every text exists in Persian and English. The page is phone-first and right-to-left by default.
