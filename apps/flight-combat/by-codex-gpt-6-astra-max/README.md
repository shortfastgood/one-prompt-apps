# White Horizon

A self-contained 3D dogfight game over the Frostline Islands, with three aircraft, progressive enemy waves, and a persistent 360° radar. All geometry, scenery, graphics, and interface assets are local. No installation, build process, third-party library, or internet connection is required.

## Run locally

Use Python 3 to serve this directory:

```sh
cd /Users/dden/gitroot/one-prompt-apps/apps/flight-combat/by-codex-gpt-6-astra-max
python3 -m http.server 8080 --bind 127.0.0.1
```

Open **http://127.0.0.1:8080** in a browser with WebGL 2 and hardware graphics acceleration. Choose an aircraft and press **Launch sortie**. Keep the terminal open while playing; press Ctrl+C there to stop the server. Use another free port if 8080 is already occupied.

Serve the files over localhost; opening `index.html` as a `file://` URL does not support the native JavaScript module workflow reliably. The server supplies local files only. The game makes no remote requests.

## Flying

| Control | Action |
| --- | --- |
| W / Up arrow | Pitch down |
| S / Down arrow | Pitch up |
| A / Left arrow; D / Right arrow | Bank left; bank right |
| Q; E | Yaw left; yaw right |
| Shift; Ctrl | Increase; decrease throttle |
| Space | Fire cannon |
| Escape / P | Pause or resume |

In **Mouse + keyboard** mode, move away from the screen center to bank and pitch; click the scene to fire. Keyboard input remains available. Touch screens show a steering pad, +/− throttle buttons, and a FIRE button. Menus provide pause, resume, flight instructions, and return to the hangar. Hiding the tab or losing focus automatically pauses active flight; explicitly resume to continue.

Bank into a turn and use the radar to reacquire opponents. The small dashed circle is a moving target's approximate lead point; align your cannon reticle with it. Diamond markers identify aircraft and their distance. Short bursts keep the cannon cool. Ammunition is unlimited, but overheating locks the cannon until heat drops to 28%.

## Radar

The radar remains visible in flight, during crash descent, and while paused. Your aircraft is centered and forward is up; roll and pitch do not tilt the display. Every active enemy appears, including aircraft behind you, outside the camera view, or obscured by terrain and clouds.

- Rings show horizontal range in kilometers. The outer range is printed below the radar and automatically expands to include every contact. It waits three seconds before contracting.
- Each contact has a stable identifier matching its marker in the sky. Leader lines connect actual contact positions to separate readable rows.
- Each row shows slant range in kilometers and relative altitude in meters. `▲` means more than 60 m above, `▼` means more than 60 m below, and `=` means approximately level. Signed altitude is rounded to 10 m.
- Reinforcements appear when they spawn; destroyed enemies disappear. The HUD hostile count distinguishes active enemies from incoming reinforcements with `+`.
- The radar freezes while paused and clears between sorties. The mandatory blackout hides the entire HUD.

## Aircraft and progression

| Aircraft | Type | Top speed | Stall speed | Climb | Ceiling | Roll | Hull |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Kestrel F-12 | Fighter jet | 1,080 km/h | 216 km/h | 160 m/s | 6,000 m | 150°/s | 100 |
| Peregrine P-51 | Propeller warbird | 612 km/h | 108 km/h | 55 m/s | 4,000 m | 105°/s | 85 |
| Bastion A-8 | Armored attack aircraft | 756 km/h | 162 km/h | 75 m/s | 4,500 m | 70°/s | 160 |

These fictional aircraft use accessible game flight envelopes rather than real aircraft certification data. Their displayed limits and simulation parameters share one configuration. Flying below stall speed reduces control authority and causes altitude loss. Terrain and aircraft collisions are fatal.

Wave 1 contains three hostiles, with one arriving after takeoff. Later waves grow to eight total aircraft and progressively increase enemy armor, reaction rate, and cannon pressure. Destroy all enemies and incoming reinforcements to clear a wave. Clearing repairs 25% of maximum hull and cools the cannon; the next wave begins after 3.5 seconds over the same islands.

After lethal damage, control and weapons stop immediately. The disabled aircraft falls under gravity to the terrain. Ground impact begins a completely black screen lasting two simulation seconds, followed by a clean return to the hangar. Hidden-tab time does not advance the simulation. Ending a sortie from the pause menu returns directly to the hangar.

## Implementation

All production JavaScript is in `src/`. `index.html` contains no JavaScript code and loads `src/main.js` as a local module. CSS is in `styles.css`. The application uses native WebGL 2 for 3D graphics and Canvas 2D for target markers and radar. No music or sound assets are required.

| Module | Responsibility |
| --- | --- |
| `aircraft.js` | Aircraft data and displayed performance limits |
| `math.js` | Vector math, transforms, projection, swept collision |
| `geometry.js` | Aircraft meshes, primitives, scenery, shared terrain surface |
| `renderer.js` | WebGL resources, shaders, cameras, scene rendering |
| `simulation.js` | Flight, weapons, enemy pilots, damage, waves, loss states |
| `radar.js` | Pure contact projection, range selection, radar drawing |
| `input.js` | Keyboard, mouse, touch, focus and input clearing |
| `main.js` | Menus, fixed-step loop, HUD, application lifecycle |

The simulation uses meters, seconds, and radians, with north along −Z, east along +X, and up along +Y. Positive pitch climbs and positive roll banks right. `Simulation` accepts an injectable random function; `step(seconds, input)` advances in fixed substeps. `start(aircraftId)`, `setPaused(boolean)`, and `reset()` are the ordinary lifecycle methods. `state` contains the current phase, player, enemies, projectiles, effects, wave timers, and events. The renderer consumes this state without owning combat decisions.

## Separate verification required

**Independent verification has not been performed. No verification suite was generated or run in this implementation session.** Incremental authoring work is limited to source review, JavaScript syntax checks, and local dependency inspection. Runtime behavior, browser presentation, touch behavior, WebGL compatibility, and coverage still need independent verification.

Start a **different session**, select a **different model**, and execute the [Flight Combat verification prompt](../../../docs/products/flight-combat/verification-prompt.md) against this application:

`/Users/dden/gitroot/one-prompt-apps/apps/flight-combat/by-codex-gpt-6-astra-max`

Also provide the [approved plan](PLAN.md), including the user's additional persistent-radar requirements. The verification model should generate all tests from scratch under this application's `test/` directory, exercise the supplied path matrix and radar behavior, correct demonstrated defects, measure per-module coverage, and report results and skipped checks. No other implementation's code or tests were copied.
