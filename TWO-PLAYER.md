# Playing together on two laptops

The B035 Lab Safety Simulator can be played by two people on two laptops on the same Wi-Fi. One laptop runs a small server (`server.py`), and both laptops open the game in a browser.

The online version on GitHub Pages and a double-clicked `index.html` are always single-player. Two-player mode only turns on when the page comes from `server.py`.

## What you need

- Two laptops on the **same Wi-Fi network**
- **Python 3** on the host laptop. macOS usually has it already. On Windows, install it from python.org and tick "Add Python to PATH".
- This whole folder on the host laptop, with `server.py` next to `index.html`. The other laptop needs nothing except a browser.

Nothing else needs to be installed.

## Start a session

1. **On the host laptop**, open a terminal in this folder and run:
   ```bash
   python3 server.py
   ```
   On Windows, use `python server.py`. It prints two addresses, for example:
   ```
   This laptop:   http://localhost:8000
   Other laptop:  http://192.168.1.23:8000
   ```
2. Both players open the address for their laptop in Chrome, Edge or Firefox.
3. The first player clicks **Create room** and shares the 6-character room code. The code is shown again in the **Quick controls** window when the game opens (with a **Copy code** button), so Player 1 can read it out or paste it to Player 2 right away.
4. The second player enters that code and clicks **Join room**.
5. Play. When you're done, press **Ctrl+C** in the terminal to stop the server.

On each laptop, **you** are the blue circle tagged "P1 (you)" or "P2 (you)", and your **partner** is the orange circle tagged "P1" or "P2". The side panel shows "You: Player 1. Partner: connected" (or "not connected").

- **Restart** on either laptop restarts the drill for both players.
- Each room accepts up to two players. Create a different room for another pair.
- If your partner joins after you've started, the drill starts again for both of you.
- If your partner leaves or loses connection, you keep playing on your own from where you were.

## How the two-player drill works

The scenario is the NaOH spill from the Google Form: Maya spills concentrated sodium hydroxide, and some splashes onto Aditi's forearm and sleeve. Maya and Aditi are characters on the map (purple and green), not players. The roles are fixed, and the safety questions come right before the action they are about:

| Step | With two players |
|---|---|
| 1. PPE | **Both** players must gear up at the cubbies before the drill continues. |
| 2–3. NaOH | Either player collects the NaOH from the corrosives cabinet (west of the flammables cabinet); only the player carrying it can hand it to Maya, who spills it. |
| 4. Spill response, Player 1 | Go to Aditi (just west of the spill) and press E; she walks to the eye wash + safety shower. Get there within 10 seconds, then she rinses (15 seconds here; 15 minutes in real life). After that, find the spill kit and bring it to Player 2 (stand together and press E to pass it). |
| 4. Spill response, Player 2 | At the same time: secure the area (stand near the spill, press E), then, once you have the kit, check the SDS at the lab computer by the west wall and clean up the spill. If Player 1 is still busy with Aditi, Player 2 may fetch the kit. If a player tries the other's job they are told whose it is. |
| 5. Report | **Both** players go to the lab computer: Player 1 files the OARS report, Player 2 calls EH&S. |
| 6. Evacuation | **Both** players must leave through an exit within 25 seconds. |

The drill moves on to the report once both players have finished their part of step 4. Only the shower and the evacuation are timed.

**Scoring and health.** The team shares one score, starting at 100, **and one health bar**. A mistake by either player costs both of you (rule violations 10, wrong quiz answers 5), and messages name the player, for example "Violation: Player 2: Ran inside the lab. Both players lose 10 health." While one player answers a question, the other sees a bold **Collaborate!** card asking them to talk it over.

**Accessibility.** Every message appears on **both** laptops: in the Latest bar, the event log, the screen reader announcements and read-aloud. Pressing **Q** (Describe) also tells you where your partner is, for example "Your partner is 2.1 m east." When the side panel is hidden, the Latest bar shows whether your partner is connected.

## Troubleshooting

- **The other laptop can't open the address.**
  - Check both laptops are on the same Wi-Fi network.
  - The host's firewall may be blocking it. On macOS, click **Allow** if asked about incoming connections. On Windows, allow Python on **Private networks** when the firewall prompt appears. If you clicked Cancel, open "Allow an app through Windows Firewall" and tick Python.
  - Campus and public Wi-Fi often block laptops from connecting to each other. If so, turn on a **phone's personal hotspot**, connect **both laptops** to it, and start `server.py` again (the address changes).
- **"Address already in use".** Another program is using port 8000. Run `python3 server.py 8080` and use port 8080 in both addresses.
- **"python3 is not recognized".** On Windows, use `python server.py`, or reinstall Python with "Add Python to PATH" ticked.
- **The room is full.** Each room supports two players; create a different room for another pair.
- **The room code is not found.** Check that it has six characters and that the room creator is still connected.
- **The partner shows "not connected" after a laptop slept.** Reload the page on that laptop.

## How it works (for developers)

`server.py` uses only the Python standard library. It serves the game files and relays messages. `POST /api/rooms/create` creates a six-character room code and assigns Player 1; `POST /api/rooms/join` assigns Player 2 to an existing room. Each browser calls `POST /api/sync` about 10 times a second with its position; replies include only that room's partner, drill snapshot and queued messages. A browser that stops syncing for 5 seconds is dropped.

The host runs all of the drill logic (steps, rules, timers, score) for both players. The guest moves its own circle and sends its position, its E presses and its own running violations; it draws the drill from the host's snapshot. The client side is in `js/net.js`; see the README for where the rest lives.
