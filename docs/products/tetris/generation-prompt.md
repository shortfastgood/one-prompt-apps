---
type: Prompt Plan
title: Tetris generation prompt
description: Prompt that generates the Tetris application for any AI model, covering the game specification and the limited use allowed for all existing implementations.
generated:
  by: "process:llmwiki"
  at: "2026-12-25T11:13:58+01:00"
sources:
  - id: tetris-application-doc
    resource: ./application.md
    title: Tetris application documentation
    author: "human:daniele-denti"
---

# Tetris generation prompt

"Build a complete Tetris game with standard rules: a 10x20 playfield, seven tetromino types, line clearing mechanics, and increasing difficulty. Include controls for moving, rotating, soft/hard dropping pieces, and holding a piece. Implement scoring based on lines cleared and levels that increase fall speed. Ensure the game ends when the stack reaches the top. Provide a clean UI with on-screen stats (score, level) and options to pause/restart. Keep the code clean and modular and ship a playable, balanced MVP."

## Testing

The application is a browser application, not a Node or Bun application. Before you write tests, do a check for Playwright on the system. Use one of the two methods that follow:

- Find a Playwright command (for example, `playwright` or `playwright-cli`) in the `PATH` list.
- Find the Playwright library in a Node or Bun runtime.

If you find Playwright, use Playwright for the browser tests. Do not use a large number of headless Node or Bun tests. If you do not find Playwright, do not install Playwright. Do not do the browser tests. Use headless Node or Bun tests. Record the browser tests that you do not do.

## Use of existing implementations

You can use each Tetris implementation in `apps/tetris/` only as a reference for layout and code structure. This includes the reference implementation and all other generated versions.[^tetris-application-doc] The model must write its own code and its own tests. Do not make a copy of an existing implementation or of its tests. The GPT-6 Astra Max implementation, generated with Codex, has served as the reference implementation since December 2026.[^tetris-application-doc]

[^tetris-application-doc]: Tetris application documentation, [./application.md](./application.md).