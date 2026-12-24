---
type: Prompt Plan
title: Tetris generation prompt
description: Prompt that generates the Tetris application for any AI model, covering the game specification and the limited use allowed for the reference implementation.
generated:
  by: "process:llmwiki"
  at: "2026-12-24T12:24:14Z"
sources:
  - id: tetris-application-doc
    resource: ./application.md
    title: Tetris application documentation
    author: "human:daniele-denti"
---

# Tetris generation prompt

"Build a complete Tetris game with standard rules: a 10x20 playfield, seven tetromino types, line clearing mechanics, and increasing difficulty. Include controls for moving, rotating, soft/hard dropping pieces, and holding a piece. Implement scoring based on lines cleared and levels that increase fall speed. Ensure the game ends when the stack reaches the top. Provide a clean UI with on-screen stats (score, level) and options to pause/restart. Keep the code clean and modular and ship a playable, balanced MVP."

## Testing

The application is a browser application, not a Node or Bun one. Before writing tests, first check the availability of Playwright; prefer it for tests over a large suite of headless Node or Bun tests.

## Use of the reference implementation

The GPT-6 Astra Max implementation generated with Codex has been the reference implementation since December 2026.[^tetris-application-doc] It may be used only as a reference for layout and code organization. The model must generate its own code and tests; copying the reference implementation or its tests is not allowed.

[^tetris-application-doc]: Tetris application documentation, [./application.md](./application.md).