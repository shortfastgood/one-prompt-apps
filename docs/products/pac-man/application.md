---
type: Product Documentation
title: Pac-Man application
description: Application documentation for the Pac-Man reimplementation, covering the approach, links to the generation and verification prompts, version documentation, and document history.
generated:
  by: "human:daniele-denti"
  at: "2026-10-11T00:00:00Z"
---
# PAC-MAN

The Pac-Man application is a reimplementation of the famous vintage game.

## Approach

Here the idea is to start from an existing implementation in Python and to ask the model to reimplement it as single file browser only application. This approach should test the skill in case of a migration to a different implemetation stack.

## Prompt

The detailed prompts are the [generation](generation-prompt.md) plan, which generates the application for any AI model, and the [verification](verification-prompt.md) plan, which verifies the correctness of the application.

## Preview

<img src="./assets/screenshot.png" width=640>

### Documentation

- [Codex version documentation](/by-codex-gpt-6/README.md)
- [Qwen 3.8 version documentation](/by-qwen3.8-27b-4bit/README.md) 
- [Qwen 3.8 flash next version documentation](/qwen3.8-flash-next-4bit/README.md)

## Document History
| Date | Author | Description | 
|------|--------|-------------|
| 2026-10-02 | Daniele Denti | The reference implementation was done first using Codex GPT-6 Astra and finished by GitHub Copilot. |
| 2026-10-08 | Daniele Denti | The implementation was split in two phases, code generation and test generation, using different sessions. |
| 2026-10-11 | Daniele Denti | Detailed test suite generation plan based on the verification prompt. |