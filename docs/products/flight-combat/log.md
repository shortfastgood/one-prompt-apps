# Product Update Log

## 2026-12-26
* **Split**: Replaced the embedded prompts in the [Flight Combat application](application.md) with dedicated [generation](generation-prompt.md) and [verification](verification-prompt.md) prompt plans, following the Pac-Man bundle approach.
* **Generation**: Extracted the frontier-model requirements into the generation prompt, omitted its fixed Codex destination, discarded the enhancement prompt, merged its graphics-quality, detailed-plan, and approval-before-implementation requirements, and required generated production JavaScript under `src/`.
* **Reference use**: Added the Tetris-derived constraint to the [Flight Combat generation prompt](generation-prompt.md): existing implementations may inform layout and code structure only; implementation and verification models must write their own code and tests.
* **STE review**: Rewrote the [Flight Combat generation prompt](generation-prompt.md) with ASD-STE100 Issue 9 sentence, command, terminology, and vertical-list rules while keeping the requirements unchanged.
* **Verification**: Initialized the verification matrix from the Codex reference renderer and simulation `.cjs` tests, added browser-test availability guidance, required every test and support file to remain under the delivered application's `test/` subfolder, and required the complete suite to be executed in a different session from implementation.
* **Verification retarget**: Replaced the earlier test-file initialization with a direct, target-specific matrix for `apps/flight-combat/by-codex-gpt-6-astra-max/`. The new plan covers all eight source modules, the approved persistent radar, Playwright integration, and 100% reachable statement, function, and branch coverage.
* **Verification selection**: Changed the [verification prompt](verification-prompt.md) to ask the tester which `apps/flight-combat/by-*` version to verify. All source, test, coverage, browser, and report paths now bind to that selection, including support for root-level classic scripts and `src/` ES modules.
* **Verification review gate**: Updated the [verification prompt](verification-prompt.md) to generate the complete suite first, syntax-check every generated JavaScript file, register and classify all errors, and require a recorded tester review before any runtime-code change.

## 2026-12-25
* **Policy**: Added a browser-testing section to the [Flight Combat application](application.md): check for Playwright (binary on `PATH` or resolvable Node/Bun library) before testing; if unavailable, do not install it — skip browser tests and use headless Node or Bun tests instead, reporting the skipped checks.

## 2026-12-17
* **Import**: Moved the Flight Combat application documentation from `apps/flight-combat/FLIGHT-COMBAT-APPLICATION.md` into the bundle as [Flight Combat application](application.md), including its preview screenshot under `assets/` and the `README.md` of each version under its `by-*` directory (documentation only; the implementation code remains under `apps/flight-combat/`). The old file remains as a deprecated stub pointing here.