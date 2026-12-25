# Product Update Log

## 2026-12-25
* **Policy**: Added a browser-testing section to the [Flight Combat application](application.md): check for Playwright (binary on `PATH` or resolvable Node/Bun library) before testing; if unavailable, do not install it — skip browser tests and use headless Node or Bun tests instead, reporting the skipped checks.

## 2026-12-17
* **Import**: Moved the Flight Combat application documentation from `apps/flight-combat/FLIGHT-COMBAT-APPLICATION.md` into the bundle as [Flight Combat application](application.md), including its preview screenshot under `assets/` and the `README.md` of each version under its `by-*` directory (documentation only; the implementation code remains under `apps/flight-combat/`). The old file remains as a deprecated stub pointing here.