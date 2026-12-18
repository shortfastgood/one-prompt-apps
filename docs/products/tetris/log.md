# Product Update Log

## 2026-12-17
* **Prune**: Limited the imported `by-*` version folders to their `README.md` and `screenshot.png`; the implementation code remains under `apps/tetris/` and is no longer duplicated in the bundle. The [Gemma 4](by-gemini/README.md) and [Qwen3-Coder](by-qwen3-coder/README.md) READMEs link to `implementation_plan.md` and `task.md` that are not part of the bundle.
* **Import**: Moved the Tetris application documentation from `apps/tetris/TETRIS-APPLICATION.md` into the bundle as [Tetris application](application.md), including its preview screenshot under `assets/`. The old file remains as a deprecated stub pointing here.