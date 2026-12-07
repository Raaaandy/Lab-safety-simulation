# B035 Lab Safety Simulator

A browser-based 2D lab safety drill set in room B035, the chemical engineering lab. Walk through the room, follow the safety steps, and respond to an NaOH spill: a splash on a lab partner, the spill itself, and a fire alarm. It is designed to be playable with a keyboard, a screen reader, or read-aloud speech designed for laptop website game.

**Play online:** [Open the simulator on GitHub Pages](https://raaaandy.github.io/Lab-safety-simulation/)

**Taking over the project?** Start with the [user handoff](./HANDOFF.md) for setup and common edits, or the [technical handoff](./HANDOFF-PROGRAM.md) for architecture and validation.

This README has two parts:
- [Part 1: For players](#part-1-for-players): how to play
- [Part 2: For developers and contributors](#part-2-for-developers-and-contributors): how the code works and how to extend it

---

# Part 1: For players

## Getting started

Open the link above in Chrome, Edge or Firefox. Nothing needs to be installed.

To play without the website, download the whole folder and double-click `index.html` (an internet connection is still needed to load the game engine).

There are two versions:
- **Simple view** (`index.html`): the whole floor plan is visible at once, with high-contrast shapes and large labels. Recommended for low-vision players and screen reader users.
- **Pixel-art view** (`pixel.html`): a close-up, game-style view where the camera follows your character.

## Playing with a partner

Two people can play together on two laptops on the same Wi-Fi: one runs `server.py`, and both open the game from it. The first player creates a room and shares its six-character code for the other player to join; the code is also shown in the Quick controls window when the game opens, with a Copy button, so Player 1 can hand it over straight away. In the drill, Player 1 looks after Aditi and Player 2 handles the spill, and both of you get out during the fire alarm. The team shares one score **and one health bar**: a wrong answer or a mistake by either player costs both of you. See [TWO-PLAYER.md](TWO-PLAYER.md) for how to set it up.

GitHub Pages and a double-clicked `index.html` run in single-player mode. For remote co-op, both players open the same deployed `server.py` instance and use the same room code.

## Controls

| Action | Keyboard | Touch / mouse |
|---|---|---|
| Walk | WASD | Press and hold on the map |
| Interact, or read an object's safety note | E (or Space) | **Interact** button |
| Describe your surroundings | Q | **Describe** button |
| Start over | | **Restart** button |

Holding Shift makes you run, but running in the lab costs points.
Arrow keys are reserved for screen-reader and page navigation, so use WASD to move the player.
At the start, a short tutorial introduces these controls. Object photos appear at the top of the right panel when you interact with a nearby photographed object. When the side panel is hidden, an open photo sits beside the map without covering it.

## The screen

- **Map** on the left, with the **Current Task** bar above it. That bar always shows the task you should do next, so you never lose track of your next action; it flashes briefly when the task changes and turns red for urgent steps. A short green ✓ or red ✗ result (for example "Picked up the bottle of NaOH") appears under the task for a few seconds.
- **Side panel** on the right with the timer, navigator, **Dialogue and Notes** box, status, event log, settings and controls. What Maya and Aditi say, the safety note or photo for an object you pressed E on, hints, alerts and the Describe (Q) output all appear in the Dialogue and Notes box, so they never replace the current task. Click **Hide side panel** (top right) to give the map the full width; those messages then appear briefly under the task in the Current Task bar. Click **Show side panel** to bring it back.
- **Download report.** Under the event log, **Download report (Word)** or **(Markdown)** saves a report of the drill: every mistake (rule broken or wrong answer) with when it happened, the health it cost, your answer, the correct answer and what to do instead, followed by the full event log. It is also offered on the Game over card. Restarting starts a new report, so download it first.
- **Accessibility map in the report.** Submit both dots and their notes in **Find Accessibility Barriers**. The Word `.docx` report includes the marked floor plan as an embedded image, along with a caption naming both items and the notes you entered.
- **Map zoom.** Use the `+` and `−` controls just below the map to zoom around your player dot. Select the percentage button to reset to the full map.
- **Browser zoom.** The page layout and map canvas resize with Chrome's normal zoom controls.

## The drill

Follow the task card on the right. The scenario matches the ChemE Lab Simulation Google Form: **Maya accidentally spills concentrated sodium hydroxide (NaOH), and some splashes onto Aditi's forearm and sleeve.** Maya and Aditi are the purple and green circles on the map. The safety questions come right *before* the action they are about. There are 6 steps:

1. In the simple view, store your backpack at the cubbies by the entrance, then put on PPE at the Blue Cabinet.
2. Collect a bottle of NaOH from the **Base** cabinet next to the fume hoods in the simple view.
3. Take it to Maya near the middle of the lab. She drops it: an **ALERT** appears ("Maya spills NaOH and it lands on Aditi's arm and sleeve"), the puddle forms on the map, and then the question "What should happen next?" is asked.
4. **Spill response.** Two tracks:
   - **Aditi's track:** go to Aditi (just west of the spill) and press E; she walks to the eye wash + safety shower on her own. Get there within 10 seconds, then she rinses for 15 seconds (in real life, 15 minutes).
   - **The spill track:** secure the area (stand near the spill, without stepping in it, and press E); find the spill kit by the drain trough; check the NaOH Safety Data Sheet at the computer beside the Steam Bench in the simple view; then clean up the spill without walking through it.

   Playing alone, you do Aditi's track first; the spill track unlocks once she is rinsing, so you can work while she rinses. Two players do both tracks at the same time: Player 1 helps Aditi, then finds the spill kit and passes it to Player 2 (Player 2 may fetch it if Player 1 is still busy with Aditi); Player 2 secures the area, checks the SDS and cleans up.
5. Report the spill at the lab computer and phone (call EH&S and file the OARS report).
6. Fire alarm: leave through the nearest exit within 25 seconds. Maya and Aditi also walk to their nearest exit by themselves and disappear once they are out.

A ring on the map marks your current target: green for normal tasks, red for urgent ones. Press E next to Maya or Aditi to hear what they say.

## Scoring

You start with 100 points and lose 10 for each of these (each counts once):
- Leaving the entrance area without PPE
- Walking through the spill
- Running
- Missing a timer (10 seconds to get Aditi to the safety shower, 10 seconds to get the spill kit, or the evacuation)

## Accessibility features

- **Keyboard only.** The whole game can be played with the keyboard.
- **Screen readers.** Every instruction, success and mistake is posted to the event log, which screen readers announce automatically.
- **Read aloud.** The game can speak events itself. It is on by default; **turn it off if you use a screen reader**, or you will hear everything twice.
- **Describe (Q).** Tells you the three nearest objects, how far away they are in metres and in which compass direction, plus where your current target is. North is the top of the map.
- **Proximity cues.** You hear an object's name when you walk up to it, and "Press E" when you can use it.
- **Timer warning.** You hear "5 seconds left" during timed tasks.
- **Safety notes.** Press E next to any object to hear its safety note.

## Settings

| Setting | What it does |
|---|---|
| Read events aloud | Speaks every event (on by default) |
| Highlight the current target | Shows or hides the target ring |
| Alarm and alert sounds | Turns sound effects and the fire alarm on or off |

---

# Part 2: For developers and contributors

## Project files

```
index.html          page layout (side panel, buttons) and the list of scripts to load
floor-plan-editor.html  visual editor and JSON export for the Simple view layout
css/style.css       colours, light/dark mode, side-panel styling
js/data.js          the room (walls, equipment, exits, spill), the drill steps, and the landscape rotation
js/quiz-data.js     the safety questions asked between steps, their answers, and where each one appears
js/quiz.js          question gates, the question dialog, and the health penalty for wrong answers
js/utils.js         small helpers: colours, distances, compass directions
js/feedback.js      event log, screen reader announcements, read aloud, sounds
js/report.js        Word (.docx) and Markdown reports, including the marked accessibility map
js/render.js        drawing: map, spill, guide ring, side-panel status, end screen
js/drill.js         what each step does when it starts, and the E key
js/rules.js         safety rules, timers, evacuation check
js/awareness.js     nearby objects, the "Nearby" box, Describe (Q)
js/scene.js         the Phaser scene: setup, movement, and the per-frame loop
js/net.js           optional two-player mode: joining, syncing, messages to the partner
js/main.js          starts the game and connects the buttons
server.py           two-player server: serves the game and relays messages (Python standard library only)
TWO-PLAYER.md       how to play on two laptops
pixel.html          pixel-art version (single file, same drill and rules)
README.md           this file
HANDOFF.md          user / non-CSE plain-language handoff guide
HANDOFF-PROGRAM.md  CSE technical handoff: functions, architecture, and extension points
```

The scripts are plain `<script>` tags rather than ES modules, so the game still works when `index.html` is opened by double-clicking. They load in the order listed in `index.html`, and that order matters: data and helpers first, `main.js` last.

## Edit the floor plan visually

Open [`floor-plan-editor.html`](./floor-plan-editor.html) from the project folder. Drag an object to move it, use the side panel to resize it, or double-click it to change its label. Select **Export changes** to save the proposed edits as JSON. Apply those edits to the Simple view data in `js/data.js` and check the layout and affected interactions in the game. The [technical handoff](./HANDOFF-PROGRAM.md#change-map-geometry) explains how to convert the exported screen coordinates back to source coordinates.

## Where to look for what

| I want to… | Edit |
|---|---|
| Change the room layout or an object's safety note | `js/data.js` (`WALLS`, `OBJ`, `EXITS`) |
| Show the map portrait (as in the PDF) instead of landscape | `js/data.js` → set `LANDSCAPE = false` |
| Change the wording or order of the drill | `js/data.js` (`STEPS`, and `RESPOND` for the spill response) |
| Change a safety question, its correct answer, or which step it comes after | `js/quiz-data.js` (`QUIZ`, `QUIZ_GATES`) |
| Change the health lost per wrong answer | `QUIZ_PENALTY` in `js/quiz-data.js` |
| Change what pressing E does at a step | `js/drill.js` → `act()` (spill response: `actRespond()`, who does what: `goal()`) |
| Add or change a safety rule | `js/rules.js` → `checkRules()` |
| Change timers or the 5-second warning | `js/rules.js` → `updateTimer()` |
| Change what screen readers hear or what is read aloud | `js/feedback.js` |
| Change the Current Task bar above the map | `setCurrentTask()` in `js/feedback.js`; the task text comes from `refreshHUD()` in `js/render.js`; styles in `css/style.css` |
| Change where dialogue, object notes and hints appear | `showInfo()` in `js/feedback.js` (the `#infoBox` in `index.html`). A message goes there unless its class is `'task'`, `'urgent-task'`, `'good'` or `'bad'` (see `log()`) |
| Change the hide / show side panel button | `js/main.js` (`btnPanel`) and `css/style.css` (`.panel-hidden`) |
| Change the Describe (Q) output or proximity announcements | `js/awareness.js` |
| Change how the map or side panel looks | `js/render.js`, `css/style.css` |
| Change movement speed or controls | `js/scene.js` → `movePlayer()`, `create()` |
| Change map zoom behavior | `js/scene.js` → `setMapZoom()`; buttons in `index.html` and `js/main.js` |
| Change the shower / rinse times, or where Maya and Aditi stand | `SHOWER_SECS`, `RINSE_SECS`, `ADITI_WALK_SECS`, `MAYA`, `ADITI_HOME`, `ADITI_SHOWER` in `js/data.js` |
| Change two-player wording | `teamText` in `STEPS` and the `team` lines of `RESPOND` (`js/data.js`) |
| Change which steps need both players | `goal()` and `actRespond()` in `js/drill.js` (Player 1 = Aditi, then the kit; Player 2 = secure, SDS, clean), PPE and report in `act()`, and `checkEvacuation()` in `js/rules.js` |
| Change two-player networking (what is synced, connects / disconnects) | `js/net.js` |
| Change the two-player server | `server.py` |

## Map orientation

The coordinates in `js/data.js` are traced from the PDF in its original portrait orientation. At the bottom of `data.js`, the whole plan is rotated 90° counter-clockwise so it fits landscape screens: the PDF's top edge becomes the left edge of the screen. Keep tracing in the PDF's orientation; the rotation is applied automatically. Exit names ("west door (upper)") and the compass words in Describe (Q) refer to the screen, with north at the top.

## How it fits together

`scene.js` defines one Phaser scene, `Lab`. The other files each add a group of methods to it (`RenderMethods`, `DrillMethods`, `RuleMethods`, `AwarenessMethods`, `NetMethods`), so inside any of them `this` is the scene. The game state lives in `this.s` (current step, progress on the two spill-response tracks `A` and `B`, where Aditi is, the shared health, spill, timer, violations) and `this.ps` (for each player: PPE, carrying NaOH or the spill kit, reported, out of the building). `this.me` is this laptop's player number, which is always 1 in single-player.

Every frame, `update()` in `scene.js` runs:

```
updateNet()        net.js         two-player only: partner's circle, messages, host snapshot
movePlayer()       scene.js       keyboard / touch movement
checkRunning()     rules.js       running (each laptop checks its own player)
checkRules()       rules.js       PPE, spill, for every player
updateResponse()   drill.js       Aditi walks to the shower; the rinse starts when you arrive
updateTimer()      rules.js       countdown and timer violations
checkEvacuation()  rules.js       has every player reached an exit during the fire alarm?
warnTimer()        rules.js       5-second warning
showTimer()        render.js      countdown on the task card
updateProximity()  awareness.js   "Nearby" box, E bubble, announcements
drawTargetRing()   render.js      pulsing ring on the current target
```

In two-player mode, Player 1's laptop (the host) runs `checkRules()`, `updateTimer()` and `checkEvacuation()` for both players; Player 2's laptop skips them and draws the drill from the host's snapshot. Player 2's E presses reach the host as `act(2, position)`.

```mermaid
flowchart LR
    Keys["Keyboard / touch / buttons"] --> Scene["scene.js<br/>update()"]
    Keys --> Act["drill.js<br/>act() (E key)"]
    Data["data.js<br/>STEPS, OBJ, WALLS"] --> Scene
    Data --> Act
    Scene --> Rules["rules.js<br/>checkRules(), updateTimer()"]
    Scene --> Aware["awareness.js<br/>updateProximity(), describe()"]
    Act --> Advance["drill.js<br/>advance() → enterStep()"]
    Rules --> Violate["rules.js<br/>violate()"]
    Advance --> Log["feedback.js<br/>log()"]
    Violate --> Log
    Aware --> Log
    Log --> SR["Event log<br/>(screen reader)"]
    Log --> Speech["Read aloud"]
    Advance --> HUD["render.js<br/>refreshHUD()"]
    Violate --> HUD
```

Two rules keep the game accessible:
- **Never show information only on the canvas.** If the player needs to know it, send it through `log()` or `announce()` in `feedback.js`. For game events, use `say()` in `net.js`: it calls `log()` and, in two-player mode, sends the same message to the partner's laptop.
- **Keep screen reader output outside the side panel.** The live region `#sr` sits under the map, so announcements still work when the panel is hidden.
- **Keep content in the data.** Add new rooms or steps by editing `data.js`, not by hard-coding them into the logic.

## Development setup

You can open `index.html` directly, but a local server behaves more like the real website:

```bash
python -m http.server 8000
# then open http://localhost:8000/
```

To work on two-player mode, run `python server.py` instead and open `http://localhost:8000/` in two browser windows: the first is Player 1, the second Player 2.

To work offline, download [phaser.min.js 3.80.1](https://cdnjs.cloudflare.com/ajax/libs/phaser/3.80.1/phaser.min.js) into the project folder and change the Phaser `<script>` line in `index.html` to `<script src="phaser.min.js"></script>`.

To test accessibility, try the game with a real screen reader (NVDA on Windows, VoiceOver on macOS) with read-aloud turned off.

## Planned features and where they go

### A. Realistic spill-response procedure

The spill now has the stages from the Google Form (secure the area, help Aditi to the shower, find the kit, check the SDS, clean up, report). A real response has more detail, for example: containing the spill from the edges with absorbent socks, labelling the waste, and a second person checking the area. The actual procedure must be confirmed with the lab manager.

| Change | Where |
|---|---|
| New equipment (warning cones, a hazardous waste bin) | `OBJ` in `js/data.js` (the lab computer is the existing west table) |
| A new stage in the spill response | `RESPOND` in `js/data.js`, `goal()` and `actRespond()` in `js/drill.js`, and a gate name in `QUIZ_GATES` |
| New things the player carries | new fields in `this.s` / `this.ps` in `create()` (`js/scene.js`), shown in `refreshHUD()` (`js/render.js`) |
| Mistakes (wiping from the centre outward, skipping the SDS) | `violate()` calls in `actRespond()` or `checkRules()` |
| Stages that take time ("hold E for 3 seconds") | a counter in `this.s`, increased in `update()` while E is held |

### Safety questions between steps

The questions come from the ChemE Lab Simulation Google Form. `QUIZ_GATES` in `js/quiz-data.js` lists which questions appear after each drill step or stage of the spill response (`'start'` is before step 1). Each question sits right *before* the action it is about, for example Player 1's "what do you do first?" comes just before they help Aditi, and Player 2's "how do you clean it?" just before they clean. While a gate is open the drill is paused. In two-player mode Player 1 and Player 2 each get their own questions, taking turns. The first three joint questions (before step 1) are each shown on only one player's screen, alternating Player 1, Player 2, Player 1, so the pair has to talk them through. While one player answers, the other sees a bold **Collaborate!** card asking them to talk it over. A wrong answer costs `QUIZ_PENALTY` (5) health and the player retries. **The health bar is shared:** a wrong answer on any question, or a rule violation (10 each) by either player, costs both players. If the shared health reaches 0 the game is over: a "Game over" card appears and both players (or just you, playing alone) have to restart. Playing alone, you answer Player 1's questions, then Player 2's. The last card shows the resource links and the spill response poster (`assets/spill_response_poster.png`). The answers typed into the free-text reflection questions are not saved anywhere yet.

### Implemented: two-player co-op

Two-player co-op on two laptops is now built in; see [TWO-PLAYER.md](TWO-PLAYER.md), `js/net.js` and `server.py`. Ideas for later: a one-keyboard version (Player 2 on the arrow keys) for players who share a laptop, and co-op stages for the realistic spill procedure above.

## Adapting to another lab

1. Get the new room's floor plan (PDF or image).
2. Ask an AI coding assistant to trace it into `WALLS`, `EXITS` and `OBJ` in `js/data.js`, using the same format and the original image size as the coordinate system.
3. Update `STEPS` so the targets point to the new object `id`s.
4. Change `M_PER_PX` to match the real room width, and `START` (also in `js/data.js`) to the new entrance.
5. If the new plan is already landscape, set `LANDSCAPE = false` at the bottom of `js/data.js`.
6. Walk the room in person to confirm where the safety equipment is. Floor plans usually do not show it.

## Publishing updates

The site is hosted on GitHub Pages from the `main` branch. Upload the whole folder (keeping the `css/` and `js/` folders); the site updates automatically within a minute or two. Check the **Actions** tab if it doesn't.

## Credits

Room layout traced from `BNS_035_Floor_Plan.pdf`. Built with Phaser 3.80.1 (MIT licence). All visuals are drawn in code.
