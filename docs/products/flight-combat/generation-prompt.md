---
type: Prompt Plan
title: Flight Combat generation prompt
description: Requirements for a 3D dogfight game with local assets, JavaScript in src, limited reference use, and separate verification.
generated:
  by: "human:daniele-denti"
  at: "2026-12-26T12:44:05.517+01:00"
sources:
  - id: flight-combat-application-doc
    resource: ./application.md
    title: Flight Combat application documentation
    author: "human:daniele-denti"
---
# Flight Combat generation prompt

Make a full 3D flight-combat simulator game. Select the visual style.

Make sure that the player can use all the game functions. Obey all requirements that follow.

## Deliverable

- Make the browser application operate on a local system.
- Do not use a CDN, network service, or online resource.
- If you use a library, put a copy of the library in the application.
- Put all application JavaScript files in the `<application-folder>/src/` subfolder.
- Do not put a JavaScript file at the application root.
- Do not put JavaScript code in an HTML file.
- Use a local `src/` path for each JavaScript entry file in the HTML.
- If modules make the code easier to change, divide the code into modules.
- Do not make the user supply game assets, documents, or missing gameplay decisions.
- Do not make the user supply an external build service.

## Use of implementations

Use each implementation in `apps/flight-combat/` only to examine its layout and code structure.[^flight-combat-application-doc]

Include the reference implementation and all model-generated versions in this rule.[^flight-combat-application-doc]

Write all implementation code from the start. Do not use code from an implementation in that folder.

In the verification session, write all tests from the start. Do not use a test from an implementation in that folder.

## Start screen and aircraft

- Make a start screen that lets the player select one of these three aircraft:
  - A fighter jet
  - A propeller plane
  - One more aircraft that you select.
- Give each aircraft type different performance limits.
- Make each set of limits agree with its aircraft type.
- Use graphics to show the performance limits on the aircraft-selection screen.

## Flight and combat

- After the player selects an aircraft, start the game.
- Make the number of enemy aircraft change during the game.
- Make the player fight the enemy aircraft in a dogfight.
- Show the ammunition traces on the screen.
- Make an attack cause damage to the player aircraft and to the enemy aircraft.
- During the game, keep each selected aircraft in the performance limits shown on the aircraft-selection screen.

## Progression and loss

- When the level has no enemy aircraft, start the same level again with a higher difficulty.
- When the player-loss condition occurs, do these steps in sequence:
  1. Remove the player's control of the aircraft.
  2. Make the aircraft fall to the ground.
  3. Show a black screen for two seconds.
  4. Go back to the home screen.

## Graphics and implementation quality

- Make graphics quality and visual fidelity important design requirements.
- Write code that is clear and easy to change.
- Do the implementation in small steps.
- Do a check of the result after each step.

## Planning and approval

Write a full implementation plan before you start the implementation. Include these items in the plan:

- The application architecture
- The primary modules and their functions
- The visual style
- The flight, combat, and damage behavior
- The level progression and player-loss sequence
- The features that make this implementation different
- The improvements
- The sequence of small implementation and validation steps.

Do not start the implementation until you complete the plan and the user gives approval.

## Verification handoff and delivery

Do the verification in a different session. Use a different model in the verification session.

Do not make the verification suite in the implementation session. Do not do the verification tests in that session.

Do not give verification results in the implementation session.

Give the user the application and short instructions for local operation. Tell the user that you did not do the verification.

In the last response, give the correct path to the application. Tell the user to start a different session.

Tell the user to select a different model. Tell the user to use the [Flight Combat verification prompt](verification-prompt.md) with the application.

The verification model will generate the test suite. The model will do the tests.

The model will correct the defects.

The model will give the results. The model will tell the user which checks it did not do.

[^flight-combat-application-doc]: Flight Combat application documentation, [./application.md](./application.md).
