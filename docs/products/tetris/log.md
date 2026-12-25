# Product Update Log

## 2026-12-25
* **Policy**: Clarified the testing rule in the [generation prompt](generation-prompt.md): check for a Playwright binary (e.g. `playwright` or `playwright-cli`) or a resolvable Playwright library under Node or Bun before writing tests; if none is available, do not install Playwright — skip the browser tests and use headless Node or Bun tests instead, reporting the skipped checks.
* **Policy**: Extended the limited-use rule in the [generation prompt](generation-prompt.md) and [Tetris application](application.md) from the GPT-6 Astra Max reference implementation to all existing Tetris implementations in `apps/tetris/`: any of them may be used only for layout and code organization, and the model must generate its own code and tests.

## 2026-12-24
* **Add**: Added a testing note to the [generation prompt](generation-prompt.md): the application is a browser application, so check Playwright availability first and prefer it over a large suite of headless Node or Bun tests.
* **Reference**: Added the [GPT-6 Astra Max documentation](by-codex-GPT6-astra-max/README.md) and preview image to the Tetris bundle. Updated the [application documentation](application.md) and [generation prompt](generation-prompt.md) to identify GPT-6 Astra Max as the reference implementation since December 2026; the implementation code remains under `apps/tetris/by-codex-GPT6-astra-max/`.
* **Extract**: Moved the inline generation prompt from the [Tetris application](application.md) into the new [Tetris generation prompt](generation-prompt.md) concept and added a condition: the then-current GPT-5.3 Codex reference implementation may be used only for layout and code organization; the model must generate its own code and tests.

## 2026-12-17
* **Prune**: Limited the imported `by-*` version folders to their `README.md` and `screenshot.png`; the implementation code remains under `apps/tetris/` and is no longer duplicated in the bundle. The [Gemma 4](by-gemini/README.md) and [Qwen3-Coder](by-qwen3-coder/README.md) READMEs link to `implementation_plan.md` and `task.md` that are not part of the bundle.
* **Import**: Moved the Tetris application documentation from `apps/tetris/TETRIS-APPLICATION.md` into the bundle as [Tetris application](application.md), including its preview screenshot under `assets/`. The old file remains as a deprecated stub pointing here.