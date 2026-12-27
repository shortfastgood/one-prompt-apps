---
type: Prompt Plan
title: Flight Combat verification prompt
description: Interactive verification plan that selects a Flight Combat version, generates and syntax-checks tests first, classifies errors, and requires tester review before runtime changes.
generated:
  by: "human:daniele-denti"
  at: "2026-12-26T15:34:42.595+01:00"
---
# Flight Combat verification prompt

## Select the application version

Before test design, enumerate the immediate `by-*` directories below `apps/flight-combat/`.

Ask the tester:

> Which Flight Combat version should I test?

Present the exact directory names that you find. Do not select a default.

Wait for the answer. If the caller already names a version in the same request, treat that as the answer and confirm it.

If the answer is not an immediate `apps/flight-combat/by-*` directory, ask again. Do not normalize an ambiguous name to a different version.

After selection, define these values:

```text
<target-version> = the selected directory name
<target-root> = apps/flight-combat/<target-version>
<test-root> = <target-root>/test
```

Repeat `<target-version>` and `<target-root>` in the first verification response. Use only those values for the rest of the session.

If the caller changes the selection, stop the current plan. Inventory the new target and replace every target-specific assumption.

## Session requirement

Execute this prompt in a different session from the session that generated the selected application. Select a different model for verification.

Do not generate or run the verification suite in the implementation session.

## Source order

After target selection, use these sources in this order:

1. The [Flight Combat generation prompt](generation-prompt.md) defines the common required behavior.
2. `<target-root>/README.md` documents the selected version's controls, limits, progression, and local operation.
3. Every plan or implementation document inside `<target-root>` supplies version-specific approved behavior. Read `PLAN.md`, `plan.md`, or equivalent files when present.
4. The selected version's `index.html`, stylesheets, package metadata, and production JavaScript files are the implementation under test.
5. Use another Flight Combat version only to identify that it exists. Do not use its behavior, paths, code, tests, or documentation as the expected result.

The implementation is evidence of its own behavior, not the expected-result oracle. Derive assertions from the first three sources and independent invariants.

Generate the suite independently. Do not initialize it from, copy it from, or model it on tests in this or another Flight Combat implementation.

If `<target-root>` contains existing root-level tests, leave them unchanged. Do not read their assertions while you design the new suite. They are not seed material.

## Create the selected-target profile

Immediately after selection, inventory only `<target-root>`. Record:

- The entry HTML file and every local script, stylesheet, image, font, worker, and audio reference.
- The production JavaScript files and their directories.
- The entry script that starts the application.
- The module model: native ES modules, classic browser scripts, CommonJS, or a mixed browser and Node layout.
- Every public class, function, global API, event handler, and browser lifecycle boundary.
- The package metadata and available Node or Bun runtime commands.
- Every local README, plan, and version document.
- Optional features present in the selected version, including radar, reinforcement, audio, touch, mouse, pause, reduced motion, and compatibility UI.
- Existing tests and the fact that they remain outside the new suite.

Create a target profile with this shape:

| Profile item | Selected value |
| --- | --- |
| Version | `<target-version>` |
| Root | `<target-root>` |
| Test root | `<test-root>` |
| Entry HTML | `<actual-file>` |
| Entry JavaScript | `<actual-file>` |
| Production JavaScript | `<actual-file-list>` |
| Module model | `<actual-model>` |
| Documentation | `<actual-file-list>` |
| Special approved behavior | `<actual-requirement-list>` |
| Existing tests | `<actual-file-list>` |

Build a module map for the selected version. Map each production file to:

- Its responsibility.
- Its public imports, exports, and global objects.
- Its implicit browser or DOM dependencies.
- The state transitions or render behavior that it owns.
- The test file that will verify it.

Do not assume that the selected version has `src/`, eight modules, a particular filename, or a persistent radar. Adapt every path and assertion to the target profile.

## Path adaptation rule

Replace these prompt placeholders only after the tester selects the version:

| Placeholder | Selected-target value |
| --- | --- |
| `<target-version>` | Exact selected directory name |
| `<target-root>` | `apps/flight-combat/<target-version>` |
| `<test-root>` | `<target-root>/test` |
| `<production-files>` | Actual selected production JavaScript files |
| `<production-globs>` | Patterns that contain only selected production files |
| `<entry-html>` | Actual selected HTML entry |
| `<entry-script>` | Actual selected JavaScript entry |
| `<plan-files>` | Actual selected plan files, if any |

Do not leave an unresolved placeholder in a command, test, or report.

For every path ID below:

1. Replace hard-coded concepts with the selected version's equivalent.
2. Use actual file and function names from the target profile.
3. Use limits, timers, controls, and state names from the selected version's documentation and configuration.
4. Keep a path only when the selected version implements the associated responsibility.
5. If no equivalent exists, mark the path `Not present in <target-version>` and give the file evidence.
6. Do not invent a behavior to force every path ID into the selected version.
7. Add target-specific path IDs for behavior that the selected version implements but the matrix does not name.

## Objective

Generate, syntax-check, review, run, and complete the verification suite for the selected target.

- Verify every documented gameplay and browser requirement for `<target-version>`.
- Exercise the maximum possible source coverage for every production JavaScript file in `<production-files>`.
- Target 100% reachable statement, function, and branch coverage per production file.
- Do not use 80% as the completion threshold.
- Stop a coverage iteration only when a remaining gap is unreachable under valid behavior or cannot execute in the available host.
- Give the exact selected-target source location and evidence for every remaining gap.
- Do not suppress, exclude, or edit production code only to make coverage appear higher.

A test that executes a line without an independent assertion does not complete that line's verification.

## Mandatory first phases

Follow these phases in order:

### Phase 1: Generate the complete test suite

1. Confirm the selected target, target profile, and module map.
2. Generate the independent test suite for the selected version.
3. Generate every test helper, fixture, mock, and support file needed by the suite.
4. Map each applicable path ID to a test.
5. Add selected-version path IDs for behavior not covered by the common matrix.
6. Do not execute the test suite in this phase.
7. Do not change production runtime code in this phase.
8. Report the generated files and the path-ID mapping before execution.

The first test run must occur only after Phase 2 succeeds.

### Phase 2: Check test syntax

Check the syntax of every generated test and support file before test execution.

For each generated `.js` and `.mjs` file, use:

```sh
node --check <test-file>
```

For each generated `.cjs` file, use:

```sh
node --check <test-file>
```

Adapt the file list to `<test-root>`. Check support files and fixtures that contain JavaScript as well as test files.

If a syntax check fails:

1. Record the error in the error register.
2. Correct the generated test code.
3. Recheck that file and then recheck the complete suite.
4. Do not change production runtime code for a test syntax error.
5. Do not execute the behavioral suite until all generated JavaScript files pass syntax checks.

Phase 2 is complete only when every generated JavaScript test and support file passes `node --check`.

### Phase 3: Execute and collect errors

Run the test suite and record every syntax, load, assertion, timeout, process, browser, and coverage error.

Collect errors as they occur. Do not overwrite or discard the first failure from a run.

Record an error with:

- A unique error ID.
- The test phase and exact command.
- The affected test file, helper file, or runtime file.
- The line and column, when available.
- The exact error class and message.
- A concise reproduction command.
- The selected path ID.
- The expected result and observed result.
- The first evidence for a test-code cause.
- The first evidence for a runtime-code cause.
- The current classification and review status.

Keep the error register below `<test-root>`. Do not put it in production code.

Continue execution only when the current error does not prevent collection of independent results. If execution cannot continue safely, stop and complete the error classification first.

### Phase 4: Analyze and classify every error

Do not assume that a failed test proves a runtime bug.

For every error, perform a tester review. Use this analysis order:

1. Check the generated test syntax and module syntax.
2. Check the test loader, import path, file extension, and module model.
3. Check the mock, fixture, event, time, random value, and browser boundary.
4. Check the assertion's expected value against the selected README, plan, generation prompt, and independent invariant.
5. Reproduce the failure with the smallest valid test case.
6. Inspect the production source location reached by that case.
7. Compare the reached branch with the selected documented behavior.
8. Rerun the case after a test-only correction when the review finds a test defect.
9. Classify the error before any runtime change.

Use exactly one primary classification:

| Classification | Meaning |
| --- | --- |
| `TEST_CODE_BUG` | The generated syntax, loader, fixture, mock, assertion, or test flow is wrong. |
| `RUNTIME_BUG` | The selected application violates documented or independently derived behavior when the test is valid. |
| `ENVIRONMENT_LIMIT` | The runtime, browser, GPU, package, or host cannot execute a valid check. |
| `UNRESOLVED` | Evidence is not sufficient to distinguish test and runtime behavior. |

Correct `TEST_CODE_BUG` errors in the generated suite, then rerun the syntax checks and the smallest affected test.

Do not change production runtime code to resolve `UNRESOLVED` or `ENVIRONMENT_LIMIT`.

### Phase 5: Tester review before runtime changes

A runtime-code change is forbidden before the tester completes and records a review for that error.

For every proposed runtime change, the tester review must state:

1. The exact runtime location and execution path.
2. The selected requirement or independent invariant that fails.
3. Why the test, fixture, mock, loader, and expected value are correct.
4. Why the failure cannot be a `TEST_CODE_BUG`.
5. The smallest proposed runtime correction.
6. The regression test that proves the correction.
7. The unrelated behavior that the correction must preserve.

Only after the review changes the classification to `RUNTIME_BUG` may the tester change production runtime code.

Do not make speculative runtime changes. Do not bundle unrelated cleanup into a runtime correction.

If the review cannot establish a `RUNTIME_BUG`, leave runtime code unchanged, set the error to `UNRESOLVED`, and report it.

After an approved runtime change, rerun the syntax checks, the smallest regression test, the full suite, coverage, and browser checks.

## Required test layout

Put all tests and test-only files below `<test-root>`.

Use extensions and module syntax that agree with the selected version:

- Use `.js` or `.mjs` for a target that uses ES modules.
- Use `.cjs` when Node CommonJS is the only practical loader for a classic-script target.
- Use a VM harness for classic browser scripts that do not export modules.
- Use isolated dynamic import for native ES modules.

Keep every test, fixture, mock, helper, generated coverage file, and browser report below `<test-root>`.

Do not put a new test file at `<target-root>`. Do not move or delete the selected version's pre-existing tests.

Do not put production code below `<test-root>`.

## Test and coverage commands

Run all commands from `<target-root>`.

Adapt the test pattern to the selected test extensions:

```sh
node --test <test-root-relative-pattern>
```

Build the coverage command from `<production-globs>`:

```sh
node --test --experimental-test-coverage \
  <selected-test-coverage-include-arguments> \
  --test-coverage-exclude='test/**' \
  --test-coverage-include-all \
  <test-root-relative-pattern>
```

Add this strict gate after exploratory coverage passes:

```sh
node --test --experimental-test-coverage \
  <selected-test-coverage-include-arguments> \
  --test-coverage-exclude='test/**' \
  --test-coverage-include-all \
  --test-coverage-lines=100 \
  --test-coverage-functions=100 \
  --test-coverage-branches=100 \
  <test-root-relative-pattern>
```

If the selected production scripts are at the root, include their actual filenames, not `src/**`.

If the selected production scripts are below `src/`, include the selected `src` pattern.

If the runtime supports different option names, inspect `node --help` and report the exact command that ran.

Use the report command to inspect gaps. Use the strict command as the completion gate.

If documented host-unreachable gaps remain, retain the failed strict-gate result and run the report command without excluding any production file.

Do not use a runtime coverage failure to bypass the syntax-first and error-classification phases.

## Browser-test availability

Check for Playwright before browser testing:

1. Find a Playwright binary on `PATH`, such as `playwright` or `playwright-cli`.
2. Check whether a Node or Bun runtime can resolve the Playwright library.
3. If Playwright is available, use it for real-browser integration and presentation checks.
4. Serve `<target-root>` from `127.0.0.1` with a temporary local port.
5. Record and assert that the selected page makes no request outside the local origin.
6. If Playwright is unavailable, do not install it. Use the headless DOM, Canvas, WebGL, and RAF harness and report real-browser checks as skipped.

Do not replace a required real-browser assertion with a mocked result when Playwright is available.

## Harness requirements

- Load the selected version's real production files.
- Do not copy production functions into the suite.
- Infer the loader from the selected module model. Use VM for classic scripts and import isolation for ES modules.
- Isolate module, DOM, event, time, and random state between tests.
- Use fixed random sequences and include the sequence or seed in a failure message.
- Advance simulation and timers directly. Do not wait for real-time wave, crash, or blackout delays in unit tests.
- Use target documentation for expected limits and timers.
- Assert changed state and state that must remain unchanged.
- Mock only host boundaries: DOM, Canvas, WebGL, media queries, focus, pointer capture, RAF, visibility, layout, and audio.
- Use a strict renderer mock that records shader, buffer, uniform, draw, and deletion calls for the selected rendering API.
- Use a Canvas mock that records draw commands, text, transforms, styles, and accessible labels.
- Capture registered event handlers so keyboard, pointer, focus, visibility, dialog, RAF, and context-loss branches can run directly.
- Keep test support below `<test-root>/support/`.
- Do not add hidden production globals or cheat commands.
- If a testability change is necessary, use the smallest behavior-preserving change. Add a regression test before the change.

## Aircraft, configuration, and selection matrix

Map `C` path IDs to the selected version's actual configuration and UI files.

| Path ID | Adapted test requirement |
| --- | --- |
| C01 | Inventory the documented aircraft count and types. Verify stable identifiers, distinct configurations, and finite positive values. |
| C02 | Exercise the selected configuration lookup, fallback, and invalid-ID paths. Preserve the selected target's fallback behavior. |
| C03 | Exercise every displayed-limit formatter and conversion. Compare displayed speed, maneuverability, climb, ceiling, hull, and other documented values with the source configuration. |
| C04 | Verify that one source of configuration data drives both selection UI and simulation behavior. Do not carry another version's aircraft values into assertions. |
| C05 | Exercise every aircraft card, selected state, preview, role, description, performance meter, accessibility label, and launch state. |

## Utility, geometry, and terrain matrix

Map `G` path IDs to the selected version's equivalent utility, renderer, or terrain modules. Mark a row not present when the target has no equivalent.

| Path ID | Adapted test requirement |
| --- | --- |
| G01 | Exercise scalar limits, interpolation, vector operations, normalization, zero-vector fallback, distance, dot, cross, and angle wrapping where implemented. |
| G02 | Verify the selected orientation convention from the target README or plan. Check orthonormal axes and renderer or simulation agreement. |
| G03 | Verify identity, transform, composition, perspective, view, and projection boundaries, including zero denominators and front/behind classification. |
| G04 | Verify swept collision and endpoint, miss, zero-length, and terrain-edge behavior. |
| G05 | Build every primitive and geometry helper. Verify finite typed-array data, valid index ranges, and contiguous attribute dimensions. |
| G06 | Build every documented aircraft or mesh branch. Verify nonempty, finite, distinct geometry and animation or attachment points. |
| G07 | Compare terrain rendering data with collision or altitude calculation when both exist. Exercise grid boundaries, both triangle diagonals, outside-range handling, and visible altitude bands. |
| G08 | Build each scenery primitive, water, cloud, primitive, or shared mesh branch present in the selected target. |

## Simulation lifecycle and flight matrix

Map `S` path IDs to the selected version's actual simulation API and state names.

Use the selected aircraft configuration for every numerical expected value.

| Path ID | Adapted test requirement |
| --- | --- |
| S01 | Construct, reset, start, restart, and return to the initial state. Verify isolation, empty collections, defaults, selected aircraft, and no state leak. |
| S02 | Exercise pause and resume in every selected phase where the target permits them. Verify frozen and preserved state. |
| S03 | Exercise invalid, zero, negative, short, and multi-step elapsed time. Verify fixed-step or capped timing behavior documented by the target. |
| S04 | Test throttle, acceleration, drag, maximum speed, stall speed, climb, ceiling, pitch, roll, yaw, damping, and terrain boundaries for every aircraft. |
| S05 | Exercise stall descent and recovery with exact selected thresholds. Verify that unavailable or invalid controls cannot create impossible flight. |
| S06 | Test fire cooldown, heat, overheat, cooling, unlimited-ammunition behavior, projectile capacity, and all early-return guards documented by the target. |
| S07 | Exercise player and enemy projectile creation, team, speed, spread, damage, muzzle offset, lifetime, and visible trace data. |
| S08 | Test swept or continuous projectile collision, terrain expiry, lifetime expiry, misses, enemy hits, player hits, one-time consumption, and lethal transitions. |
| S09 | Test enemy movement and AI pursuit, break-away, interception, ground avoidance, firing cone, reaction timing, and target limits present in the selected version. |
| S10 | Test aircraft-to-aircraft collision and all terrain-collision entry paths. |
| S11 | Test enemy and player damage bounds, hit events, kill counts, no-damage guards, repeated-lethal calls, and transition-once behavior. |
| S12 | Exercise wave start, enemy count, delayed reinforcements, active and pending totals, wave clear, repair, cooldown, next-wave timer, and difficulty growth exactly as documented. |
| S13 | Exercise caps for enemies, bullets, particles, trails, and other transient collections. Verify that values stay finite and bounded during long deterministic sorties. |
| S14 | Exercise the selected loss sequence from lethal damage through uncontrolled fall, ground impact, blackout, and return. Use the selected version's exact duration and state transitions. |
| S15 | Exercise explicit menu return to home separately from the mandatory loss sequence. |
| S16 | Run deterministic mixed-input sorties for every aircraft with fixed seeds. Recover from each terminal state and verify numerical stability. |

## Renderer, HUD, and main-entry matrix

Map `R` and `U` path IDs to the actual selected renderer and browser-entry modules.

| Path ID | Adapted test requirement |
| --- | --- |
| R01 | Exercise selected renderer initialization without a graphics context, with compile or link failure, and with a strict success mock. |
| R02 | Exercise shader or program setup, buffer uploads, attributes, uniforms, draw calls, and context-state transitions present in the target. |
| R03 | Exercise resize, DPR caps, zero or invalid viewport boundaries, and camera projection changes. |
| R04 | Exercise preview and active cameras, smoothing, reduced motion, terrain-safe follow, and narrow or wide layout branches. |
| R05 | Render every aircraft, enemy tint, animation, propeller, engine glow, shadow, particle, trace, water, terrain, and cloud branch present in the target. |
| R06 | Exercise depth, transparency, material, fog, sky, and resource-disposal paths present in the selected renderer. |
| R07 | Exercise WebGL or Canvas context loss and compatibility fallback if the selected target implements them. |
| U01 | Import or load the selected entry file in isolation. Verify initial DOM construction and no external dependency. |
| U02 | Exercise selection, launch, pause, resume, manual/help, return-home, dialogs, and focus behavior present in the target. |
| U03 | Exercise screen synchronization for every state in the selected state machine, including blackout exceptions. |
| U04 | Verify the HUD's aircraft, wave, hostile count, speed, altitude, hull, heat, throttle, heading, warning, damage, message, and target values. |
| U05 | Exercise target indicators, offscreen arrows, range labels, hit markers, lead projection, and dead-target filtering present in the target. |
| U06 | Exercise fixed-step accumulation, first-frame behavior, timestamp bounds, hidden-tab behavior, pause reset, hangar transition, renderer calls, and RAF scheduling. |
| U07 | Exercise every top-level startup failure and success path without suppressing an error or treating a fallback as success. |

## Input matrix

Map `I` path IDs to the selected input implementation.

| Path ID | Adapted test requirement |
| --- | --- |
| I01 | Exercise all selected keyboard controls, repeat behavior, form or dialog blocking, default prevention, and key release. |
| I02 | Exercise pause shortcuts and focus, blur, visibility, pointer-cancel, and clear-input lifecycle paths. |
| I03 | Exercise mouse steering, pointer capture, button filtering, firing, leave, up, and cancel behavior when present. |
| I04 | Exercise touch stick normalization, ownership, capture release, visual knob movement, touch throttle, and touch fire when present. |
| I05 | Exercise active and inactive input, keyboard and pointer priority, deadzones, combined axes, clamping, and fire combination. |
| I06 | Exercise control-mode changes and confirm that a new sortie clears stale input. |
| I07 | Exercise every selected control in the README and verify that implementation and documentation agree. |

## Radar and offscreen-target matrix

Use this matrix only when the selected target implements radar or offscreen indicators. First read the selected version's radar requirements. Do not impose persistent-radar behavior on a target that did not approve it.

| Path ID | Adapted test requirement |
| --- | --- |
| RD01 | Project each living contact at forward, rear, left, right, wraparound heading, and multiple altitude differences. |
| RD02 | Verify which contacts appear, their identifier, distance, relative altitude, order, and marker visibility according to the selected requirements. |
| RD03 | Exercise range selection, minimum range, expansion, contraction delay, step size, and margin that the selected version documents. |
| RD04 | Exercise destroyed contacts, delayed enemies, reinforcements, reset, new sortie, hangar, pause, crash, and blackout visibility. |
| RD05 | Exercise overlapping labels, leader lines, edge indicators, and the relationship between radar and target-overlay IDs when those features exist. |
| RD06 | Exercise Canvas resize, DPR, text, ARIA labels, range labels, no-contact text, and symbol boundaries. |
| RD07 | Verify every target-specific radar addition found in the selected plan. When the selected plan requires persistent radar, include 360-degree bearings, altitude cues, automatic range, delayed contraction, overlap handling, all-contact visibility, pause freeze, crash visibility, and blackout removal. |

## Local asset and browser matrix

| Path ID | Adapted test requirement |
| --- | --- |
| B01 | Load `<entry-html>` from a local server. Assert no console error, page error, missing asset, inline-script conflict, CDN, or external request. |
| B02 | Verify all documented aircraft, selection state, performance data, controls, and launch behavior in the real browser. |
| B03 | Exercise keyboard, mouse, touch, pause, resume, manual/help, focus loss, hidden tab, and return-home behavior documented for the selected version. |
| B04 | Exercise wave progression, reinforcement, damage, loss, crash, blackout, and clean restart through the actual selected entry point. |
| B05 | Verify every selected radar or offscreen-target behavior in the real browser. |
| B06 | Check representative desktop, narrow, coarse-pointer, reduced-motion, and short-landscape viewports. Verify no required control or selected radar panel is hidden or overlapping. |
| B07 | Verify accessible names, keyboard focus, dialog behavior, focus loop, meters, Canvas labels, and live-region behavior. |
| B08 | Exercise selected compatibility and graphics-failure paths. A mocked deterministic result must not replace this browser check when Playwright is available. |

## Coverage completion loop

1. Confirm the tester's selected `<target-version>`.
2. Confirm the target profile and module map.
3. Confirm each applicable path ID maps to actual selected files and tests.
4. Complete Phase 1 and record the generated file list.
5. Complete Phase 2 and record that every generated JavaScript file passes syntax checks.
6. Run the deterministic suite and collect every Phase 3 error.
7. Complete the Phase 4 analysis and classification for each error.
8. Complete the Phase 5 tester review before any proposed production correction.
9. Collect per-file V8 coverage for `<production-files>`.
10. Inspect every uncovered function, statement, and branch.
11. Add the smallest meaningful test for each reachable gap, then rerun syntax checks and the affected test.
12. Repeat until every reachable gap is covered.
13. Run Playwright checks after deterministic coverage passes.
14. Repeat Phase 3 through Phase 5 for each browser error.
15. Rerun deterministic coverage after any reviewed browser-driven runtime correction.

For compound conditions, make each operand both permit and block the result while preceding operands allow evaluation.

For loops, cover zero, one, and multiple iterations when valid selected state permits them.

Cover timer, threshold, and capacity boundaries with values immediately below, at, and immediately above the selected target's values.

Do not exclude the selected main entry, renderer, input, radar, or browser integration module from coverage.

Do not count a mocked host call as proof of a real-browser presentation requirement.

## Remaining-gap report

If 100% reachable coverage is not possible, report each gap as:

| Selected module and location | Coverage type | Reason | Evidence | Additional functional coverage |
| --- | --- | --- | --- | --- |

Permitted reasons are:

- Unreachable for every valid selected-target state.
- Browser or GPU host behavior unavailable after the documented availability check.
- Instrumentation limitation with the exact runtime and version.
- A demonstrated selected-target defect that cannot be corrected without changing approved behavior.

Do not accept "difficult to test" as a reason.

Never report a blanket "coverage not available" if the runtime can produce V8 coverage.

## Defect correction

- Correct a runtime defect only after the tester review records classification `RUNTIME_BUG`.
- Correct a test defect without changing production runtime code and record classification `TEST_CODE_BUG`.
- Correct a runtime defect only when a valid test proves disagreement with the common generation prompt, selected README or plan, selected documented behavior, or an independent invariant.
- Keep every correction inside `<target-root>`.
- Keep the change surgical and behavior-preserving for unrelated paths.
- Add or retain a regression test below `<test-root>`.
- Rerun syntax checks, the smallest affected test, the full suite, coverage, and browser checks after every reviewed correction.
- Do not weaken an expected result to match the selected implementation.
- Do not replace approved behavior with a test-only shortcut.
- Do not change runtime code while an error remains `UNRESOLVED`, `ENVIRONMENT_LIMIT`, or `TEST_CODE_BUG`.

## Regeneration policy

Generate the suite from the selected application and its profile. Do not copy a suite or fixture from another Flight Combat version.

The suite may reuse testing techniques such as VM loading, strict WebGL mocks, deterministic random values, event capture, and direct simulation stepping. Adapt each test name, fixture, expected state, function reference, and path to `<target-version>`.

## Deliverables

Return:

- The selected `<target-version>` and exact `<target-root>`.
- Confirmation that the prompt and suite ran in a different session with a different model.
- The Phase 1 generated-file list and path-ID mapping.
- The Phase 2 syntax-check command, file count, and result.
- The Phase 3 error register and exact commands used.
- The Phase 4 classification for every collected error.
- The Phase 5 tester review for each runtime change, or the reason runtime code stayed unchanged.
- The selected-target profile and module map.
- The generated files, confirming that all new tests and helpers are below `<test-root>`.
- The exact test, coverage, and browser commands used for the selected target.
- Pass, fail, and skipped totals.
- Per-file statement, function, and branch coverage for every file in `<production-files>`.
- A path-ID-to-test mapping that uses selected-target file and function names.
- A concise list of corrected test defects and reviewed runtime defects, with their regression tests.
- Every nonapplicable path and the selected-target evidence for nonapplicability.
- Every remaining source gap with selected location, classification, evidence, and reason.
- Every skipped real-browser check and its reason.
- A final statement of whether the maximum reachable coverage target completed for `<target-version>`.
