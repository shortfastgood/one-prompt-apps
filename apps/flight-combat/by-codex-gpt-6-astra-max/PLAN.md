# Flight Combat implementation plan

Status: approved by the user, including the persistent radar addition. Implementation delivered; independent verification is pending in a different session with a different model.

Target: `apps/flight-combat/by-codex-gpt-6-astra-max/`

Specification: [Flight Combat generation prompt](../../../docs/products/flight-combat/generation-prompt.md).

## 1. Scope and assumptions

- Deliver a self-contained, single-player 3D browser dogfight game. Interpret “simulator” as an accessible flight model with meaningful speed, maneuver, climb, stall, and altitude limits, rather than a study-level cockpit simulator.
- Use a modern browser with WebGL 2 and serve the directory with a local static HTTP server. The application will have no build step, package installation, downloaded assets, telemetry, or runtime network dependencies.
- Build every implementation module from scratch. Existing Flight Combat versions have been inventoried by filename and directory only; their code and tests will not be reused.
- Use one fixed arena. Clearing a wave restarts combat in that arena at a higher difficulty.
- Keep an on-screen radar visible throughout flight so the player can locate every active enemy, including aircraft behind the player, outside the camera view, or obscured by terrain or clouds.
- Support keyboard, optional mouse steering, and visible touch controls. Keep every menu and pause action available through ordinary HTML controls.
- Keep all work within the requested application directory. Preserve the existing documentation edits and other implementations.
- Treat implementation checks and independent verification as separate activities. During implementation, review each small change and check source syntax and local file references. Do not create or execute the verification suite, measure coverage, or report verification results in this session.

## 2. Visual direction

Working title: **WHITE HORIZON — Alpine air combat**.

The arena combines a cold blue sea, snow-covered island ridges, dark rock faces, and a warm low sun. Aircraft have carefully constructed, recognizable silhouettes, metal panel colors, cockpit canopies, markings, and visible moving propellers where appropriate. Geometry is intentionally faceted, with atmospheric depth and clean modern interface typography.

The renderer will provide directional and ambient lighting, distance fog, animated water highlights, layered clouds, ground-contact shadows, engine trails, bright ammunition tracers, impact sparks, and smoke from damaged aircraft. Procedural geometry and shader effects keep every asset local.

The start screen will show a large rotating 3D aircraft preview next to three selectable aircraft cards. A compact operations header, clear aircraft names, numerical limits, proportional performance bars, and a prominent launch button establish the visual hierarchy. Gameplay uses a chase camera and a restrained HUD with a flight reticle, heading, speed, altitude, throttle, hull strength, weapon heat, wave, enemy count, target indicators, and a persistent circular radar. The radar uses the same instrument styling, with clear range rings and high-contrast enemy markers. Important warnings use text as well as color.

## 3. Architecture and primary modules

Use native ES modules and plain HTML/CSS. Avoid a framework and third-party libraries.

```text
by-codex-gpt-6-astra-max/
  index.html
  styles.css
  PLAN.md
  README.md
  src/
    main.js          Application lifecycle, animation loop, menus, and HUD binding
    aircraft.js      Shared aircraft configurations and performance limits
    math.js          Vectors, matrices, orientation, projection, and collision helpers
    geometry.js      Original aircraft, terrain, scenery, and effect geometry
    renderer.js      WebGL resources, shaders, cameras, scene drawing, and resizing
    radar.js         Enemy-contact projection and 2D HUD radar drawing
    simulation.js    Flight, enemy AI, projectiles, damage, waves, and loss states
    input.js         Keyboard, mouse, touch, focus handling, and input reset
```

- `aircraft.js` is the single source for both selection-screen limits and simulation parameters. Units are meters, seconds, radians, and meters per second internally; displayed speed uses km/h.
- `math.js`, `aircraft.js`, and simulation behavior do not depend on the DOM or renderer.
- `simulation.js` accepts explicit elapsed time and an injectable random source. It exposes ordinary game state and events so the later verification session can advance time without waiting in real time.
- `geometry.js` produces indexed mesh data and a shared terrain-height function. Rendering and ground collision use the same terrain surface.
- `renderer.js` consumes state without deciding damage or progression. Aircraft rendering and simulation share one forward-axis and orientation convention.
- `radar.js` reads the player's position and heading and the living enemies directly from simulation state. It projects contacts into a separate 2D HUD canvas; it does not maintain a second enemy collection. Keep projection calculations independent of canvas drawing so the later verification session can check bearings, distances, and altitude cues directly.
- `input.js` exposes normalized control values and clears held input on pause, blur, visibility change, and screen transitions.
- `main.js` owns a fixed-step simulation accumulator, caps catch-up after interruptions, and interpolates presentation where useful. It updates accessible HTML UI without inserting inline JavaScript.
- Every production JavaScript file stays under `src/`. `index.html` loads only a local `src/main.js` module entry. Shader source lives inside renderer JavaScript, not in HTML.

## 4. Aircraft and enforced flight envelopes

Three fictional aircraft avoid dependencies on licensed models or imagery. The third type is a heavy attack aircraft with a distinct role and silhouette.

| Aircraft | Type | Top speed | Stall speed | Maximum climb | Ceiling | Maximum roll rate | Hull |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Kestrel F-12 | Swept-wing fighter jet | 1,080 km/h | 216 km/h | 160 m/s | 6,000 m | 150°/s | 100 |
| Peregrine P-51 | Single-propeller warbird | 612 km/h | 108 km/h | 55 m/s | 4,000 m | 105°/s | 85 |
| Bastion A-8 | Armored twin-engine attack aircraft | 756 km/h | 162 km/h | 75 m/s | 4,500 m | 70°/s | 160 |

These are explicit game envelopes, not claims about real aircraft. The selection screen will display numerical limits and graphical comparisons, including maneuverability and hull strength. Additional tuning parameters such as acceleration, drag, pitch rate, and weapon cooling will be defined once in each aircraft configuration.

- Model thrust, drag, gravity contribution, pitch, roll, yaw, and bank-assisted turns with bounded control response.
- Clamp powered and diving speed to the advertised maximum. Bound vertical velocity by the advertised climb limit and prevent altitude from exceeding the service ceiling.
- Allow speed to drop below stall speed. A stall reduces control authority, prevents a sustained climb, and causes altitude loss until airspeed recovers.
- Use modest automatic roll damping when steering is released to keep the game approachable while preserving manual bank control.
- Start each sortie airborne, above terrain and safely above the selected aircraft's stall speed.
- Enemies use the same flight-envelope rules as player aircraft, with AI control commands rather than direct position changes.
- Treat terrain impact and aircraft-to-aircraft collision as loss or destruction, with contact positions kept on or above the terrain.

## 5. Controls and usability

- Arrow keys or W/S: pitch; A/D or left/right arrows: roll. Q/E: yaw.
- Shift/Ctrl: increase/decrease throttle. Space: fire. Escape or P: pause/resume.
- Optional mouse steering uses canvas-relative movement without requiring pointer lock; primary click fires. The selection screen explains the active control scheme.
- Touch controls provide steering, throttle adjustment, fire, and pause in the flight view.
- HTML buttons provide aircraft selection, launch, controls help, pause/resume, and return to the hangar. Controls remain usable at narrow viewport widths.
- Place the radar in a reserved HUD corner with a legible compact layout on narrow screens. Touch controls, messages, and pause controls must not cover it. Explain its heading-up orientation, range scale, and altitude symbols in the controls help.
- Pausing freezes simulation, combat, effects lifetimes, and wave timers. Losing browser focus or hiding the tab pauses active play and clears input; resuming requires an explicit player action.
- Use visible keyboard focus, adequate contrast, descriptive labels, and reduced decorative animation when reduced motion is requested. Do not announce rapidly changing HUD values to screen readers.
- If WebGL 2 is unavailable, display a clear local-browser compatibility message rather than presenting nonfunctional launch controls.

## 6. Combat, enemies, and damage

- Fire forward-facing cannon bursts with clear luminous traces. Use unlimited ammunition with a visible heat gauge, an overheat lockout, and automatic cooling so firing remains available throughout a sortie.
- Projectiles have finite speed, lifetime, team ownership, and damage. Use swept segment-to-aircraft collision to detect hits between simulation steps.
- A hit consumes its projectile, reduces hull strength without going below zero, and produces a brief hit event and visible effect. Player and enemy attacks both apply real damage.
- Enemy pilots pursue, turn to intercept, and break away to reposition. They fire only within a forward firing cone and useful range, with bounded reaction and firing intervals.
- Spawn enemies in safe positions with separation from terrain and the player. Introduce part of a wave as delayed reinforcements so the active enemy count can grow as well as shrink.
- Distinguish friendly and hostile traces and aircraft markings. Keep enemy direction indicators legible when opponents leave the viewport, and show range for the selected forward target.
- Bound projectile, particle, trail, and wreck lifetimes. Reuse mesh and shader resources to avoid continual GPU allocation.

### Persistent radar

- Show a 360-degree, player-centered radar throughout active flight and the crash descent. The player marker stays at the center, and the top of the radar always represents the player's horizontal heading. Pitch and roll must not tilt the radar or reverse its bearings.
- Display every living, spawned enemy continuously, with no detection delay, blind sector, terrain occlusion, or range-based disappearance. Add reinforcements as soon as they spawn and remove destroyed aircraft immediately. Do not show reinforcements before they exist in the arena.
- Plot horizontal relative position with labeled range rings. Automatically expand the displayed range to include the most distant enemy, retaining enough margin to keep its marker inside the radar. Use readable distance increments and delayed contraction to avoid scale jitter; always display the current outer-ring distance.
- Give each contact a stable short identifier and show its distance from the player. Distinguish enemies above, below, and approximately level with the player using up/down chevrons or a level mark, alongside signed relative altitude in meters. Use symbols and text as well as color.
- Keep overlapping contacts individually identifiable with offset labels and short leader lines, while preserving their true plotted positions. Radar contact identifiers must match any corresponding target indicators in the main view.
- Update positions from the current simulation state each displayed frame. When paused, keep the radar visible and frozen with the rest of the world. Clear old contacts when a sortie ends or a new sortie begins.
- Hide the entire HUD, including the radar, during the mandatory two-second black screen. Show no combat radar on the hangar screen. These are the only screen-state exceptions to continuous visibility during a sortie.

## 7. Progression and player loss

The state machine is `hangar → playing → crashing → blackout → hangar`, with pause available only during active flight. A brief next-wave countdown is part of `playing`.

- Begin wave 1 with three enemies in total, including its reinforcements.
- Finish a wave only when no living enemies and no scheduled reinforcements remain.
- Display a short wave-cleared message, repair a documented amount of hull, cool the weapon, and start the next wave in the same arena. Preserve the selected aircraft and its performance limits.
- Increase total enemies up to a bounded active population and progressively improve enemy firing pressure and durability. Never raise the player's advertised limits.
- On lethal damage, remove all player flight and weapon control immediately and enter `crashing` exactly once. Existing hostile projectiles cannot keep damaging the lost player.
- Continue drawing the disabled aircraft as gravity brings it to the actual terrain surface, with smoke and a controlled camera follow. A terrain-triggered loss begins at contact and proceeds directly to the impact stage.
- At ground impact, stop flight presentation and display a completely black screen for exactly two simulation seconds. Then reset sortie state and return to the aircraft-selection screen.
- Returning through the pause menu ends the sortie directly; this is an explicit menu action, separate from the mandatory loss sequence.
- Starting another sortie resets enemies, bullets, effects, timers, heat, hull, wave state, and held inputs.

## 8. Distinctive features and intended improvements

These are design goals for this implementation, not verified comparisons with other versions:

- A cohesive snowy maritime setting with a matching hangar and flight interface.
- Three original aircraft silhouettes with visibly different speed, agility, and survivability.
- One shared definition of each displayed limit and its enforced simulation behavior.
- Shared orientation and terrain conventions to prevent visual and simulation disagreement.
- Reinforcement arrivals and a clear remaining-enemy count that make progression understandable.
- A persistent 360-degree radar with bearing, distance, and relative-altitude cues, so every active enemy remains locatable regardless of camera direction or visual obstruction.
- A complete visible loss sequence, bounded transient effects, and explicit input reset across every screen transition.
- Small independent modules that the later verification model can load and exercise directly.

## 9. Small implementation steps and local checks

Implementation starts only after approval of this plan. Checks below are incremental authoring checks; they do not replace or execute the separate verification prompt.

1. **Application shell and configurations.** Create the HTML, styles, module entry, aircraft data, and selection interface. Check file placement, local references, syntax, and that displayed limits are bound to aircraft data.
2. **3D foundation and scenery.** Implement math, procedural meshes, WebGL rendering, the preview scene, and the arena. Review transform conventions, finite geometry construction, camera setup, resource ownership, and shader interfaces.
3. **Player flight and input.** Implement fixed-step flight, all supported inputs, camera follow, and the flight HUD. Review unit conversions, envelope enforcement, pause handling, and cleared-input paths.
4. **Dogfight behavior and radar.** Add enemy maneuvers, both projectile teams, traces, swept collisions, heat, damage effects, and the persistent radar. Review collision ownership, removal order, damage bounds, and transient collection limits. Review radar bearings across heading changes, range scaling, above/below cues, overlapping labels, and contact lifecycle against the shared simulation state.
5. **Progression and loss.** Add reinforcements, wave progression, crash descent, terrain impact, two-second blackout, and clean return to the hangar. Review the complete state-transition sequence and timer boundaries.
6. **Presentation and delivery.** Finish visual polish, responsive layouts, controls documentation, compatibility feedback, and README instructions. Review radar visibility and legibility at desktop and narrow layouts, including touch controls and pause overlays. Review the final diff for scope, missing files, inline JavaScript, and external dependencies.

Do not create a `test/` suite in this implementation session. The verification session will create that directory and write its own tests from scratch.

## 10. Local operation and verification handoff

The delivered README will document this launch command:

```sh
cd /Users/dden/gitroot/one-prompt-apps/apps/flight-combat/by-codex-gpt-6-astra-max
python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://127.0.0.1:8080` in a browser with WebGL 2. No network access outside the local machine is required.

The final implementation handoff will provide the exact application path, concise controls and startup instructions, and an explicit statement that independent verification was not performed. It will instruct the user to start a **different session**, select a **different model**, and execute the [Flight Combat verification prompt](../../../docs/products/flight-combat/verification-prompt.md) against this application. That session owns test generation, browser checks, coverage measurement, defect corrections, and reporting of results and skipped checks.

The handoff will also identify this plan's persistent-radar requirements as a user-requested addition to the generation prompt. The separate verification session should include radar bearing and distance accuracy, altitude symbols, continuous visibility of all active enemies, overlapping contacts, spawn/destruction/reset behavior, paused-state preservation, responsive placement, and removal during blackout.
