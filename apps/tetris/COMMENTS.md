# Notes and Comments on Generating the Tetris Game

## Codex
|  | Seq | Model | Publisher | Agent | Engine | Operating System 
|--|-----|-------|-----------|-------|--------|------------------
| <span style="color: green;">&#10003;</span> | 1 | GPT 5.3 | OpenAI | Codex | proprietary | proprietary |
| <span style="color: green;">&#10003;</span> | 2 | GPT 6 Astra Max | OpenAI | Codex | proprietary | proprietary |

1. First reference implementation since february 2026, clean implementation with trivial design

2. Second reference implementation since december 2026, clean implementation with simple nice design.

## Claude Code

|  | Seq | Model | Publisher | Agent | Engine | Operating System 
|--|-----|-------|-----------|-------|--------|------------------
| <span style="color: orange;">&#10003;</span> | 1 | Ornith-1.0-35B-4bit | Ornith | Claude Code 2.1.193 | oMLX 0.4.4 | macOS Tahoe 26.5.2 
| <span style="color: green;">&#10003;</span> | 2 | Qwen3.8-flash-next:4bit | Alibaba | Claude Code 2.1.281 | slotstream 0.2.24 | macOS Tahoe 26.6.2 |

### Notes:

1. The implementation is buggy: the next tetronimo doesn't match with the one that is provided, the position hint isn't constnatly present and, sometimes shows the wrong tetronimo. No test suite.

2. The vibe did complete the generation without any errors. It was a long run, about one hour. The main reason is that the model size, despite 4-bit quantization, is much bigger (104GB) than the available memory. Slotstream uses the SSD of the Mac as an extension of the RAM, so the bottleneck is the disk reading speed. The result is a poor implementation without test suite.

## GitHub Copilot

The Copilot setup uses a trivial set of instructions. The version of GitHub Copilot corresponds to the version of VSCode.

|  | Seq | Model | Publisher | Agent | Engine | Operating System 
|--|-----|-------|-----------|-------|--------|------------------
| <span style="color: orange;">&#10003;</span> | 1 | qwen3-coder:30b      | Alibaba | GitHub Copilot | Ollama 0.30.1 | macOS Tahoe 26.5.1 
| <span style="color: orange;">&#10003;</span> | 2 | gemma4:31b-nvfp4.    | Google DeepMind | GitHub Copilot | Ollama 0.30.7 | macOS Tahoe 26.5.1
| <span style="color: green;">&#10003;</span>  | 3 | qwen4:35b-a3b-nvpf4  | Alibaba | GitHub Copilot | Ollama 0.40.25 | macOS Tahohe 26.7.3
| <span style="color: red;">&#10007;</span>    | 4 | ornith-1.5-35B-4bit  | Ornith | GitHub Copilot |  Ollama 0.40.25 | macOS Tahohe 26.7.3
| <span style="color: green;">&#10003;</span>  | 5 | muse-glimmer-1.5-30b | Meta | GitHub Copilot | Ollama 0.40.26 | macOS Tahohe 26.7.3

### Notes:

1. Trivial and incomplete implementation: the play field is too large and the position hints are missing. It works but it's a poor implemetantion without test suite.
2. Trivial and incomplete implementation: the position hints are missing. It works but it's a poor implemetantion without test suite.
3. Clean implementation with trivial design.
4. Abbandonned after two attemps due to too many elaboration errors: mistyped paths, playwringht not found, ....
5. Clean implementation with simple nice design. Performance up to 60 tok/sec and an estimated average of 45 tok/sec. The generation use about 25GB memory, testing with browser reach 40 GB. The run was done with the original prompt enriched with some envronment constraint.