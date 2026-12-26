---
type: Product Documentation
title: Flight Combat application
description: Application documentation for the Flight Combat MVP 3D aerial dogfighting game, covering the approach, generation and verification prompt links, version documentation, and development history.
generated:
  by: "human:daniele-denti"
  at: "2026-12-26T12:24:36.165+01:00"
---
# Flight Combat

The Flight Combat example is an MVP implementation of a 3D aerial dogfighting game, built to demonstrate aircraft selection, distinct flight characteristics, combat mechanics, and progressively challenging enemy encounters in a compact format. It is intended as a practical example of how a single prompt can produce a playable flight combat game with only limited post-generation refinements.

## Table of Contents

- [Approach](#approach)
- [Prompt](#prompt)
- [Preview](#preview)
- [Documentation](#documentation)

## Approach

I adopted a different approach for this example, as I realised that the task was complex and required more detailed context and greater capabilities from the selected model. I generated a reference application from a single prompt using GPT 6 Astra through Codex. The resulting implementation has several strengths:

- Excellent graphics for a retro-style PC game
- Well-structured, compact code
- A bug-free generated implementation
- Module tests beyond the prompt's requirements
- Mouse support beyond the prompt's requirements

The game is challenging to play, and I would welcome joystick support, but it provides a solid foundation for developing a polished retro-style game.

This game serves as the reference implementation. Ideally, I would write the reference application myself, but achieving a comparable result would take days rather than minutes. I require the local model to use this implementation as a reference and produce a plan to reimplement it from scratch with variations in colours, scenery and other visual elements. I expect a bug-free implementation and a test suite providing 80% code coverage for each JavaScript module.

## Prompt

The detailed prompts are the [generation](generation-prompt.md) plan, which generates the application, and the [verification](verification-prompt.md) plan, which creates and runs the test suite in a separate session.

### Preview

<img src="./assets/screenshot.png" width=960>

### Documentation

- [GPT 6 Astra version documentation](/by-codex-gpt-6/README.md)
- [Qwen 3.8 27b MLX](/by-qwen3.8-27b/README.md)

### Credits

The prompt was inspired by [Bijan Bowen](https://www.youtube.com/@bijanbowen) who’s been running similar tests on YouTube.

### History

| Date | Author | Description |
|------|--------|-------------|
| 2026-09-27 | Daniele Denti | New approach with reference implementation |
| 2026-09-29 | Daniele Denti | Revised documentantion and comments, enhanced application |

