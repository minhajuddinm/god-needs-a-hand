# God Needs a Hand

A five-minute party game for the CHI PLAY Interactivity track. One player is a god with only two hands. Villagers carry flames to a temple while the sea rises. A Shadow the god cannot see hunts them. Villagers the god fails to save become Shadows, and at the end everyone decides whether the god lives.

## Play online

The published version, https://god-needs-a-hand.vercel.app, needs nothing installed. Open it on a laptop for the big screen and a four-letter room code. Phones scan the QR code. For the god, press Play the god on this computer, or open `/god` in the Quest browser and enter the code. "Play alone" on a phone, laptop or Quest runs the whole game on that device.

The big screen's browser runs the game (`public/worker.js`), so keep that page open. Players connect to it directly, and `api/ws.js` on Vercel only introduces them, or passes messages on when a network blocks direct connections. To try this version locally, add `?online`: http://localhost:8080/?online.

## Run it on a laptop

1. `npm start` in this folder.
2. Open http://localhost:8080 on the laptop. This is the big screen. Keep it out of the god's sight, because it shows the Shadow.
3. Phones on the same Wi-Fi scan the QR code. If they cannot connect, allow Node.js through Windows Firewall, or pass the right address: `node server.mjs --host 192.168.x.x`. Many conference and campus networks block phone-to-laptop traffic, so bring your own router.
4. The god uses one of these:
   - Mouse: open http://localhost:8080/god on the laptop, ideally on a second monitor.
   - Quest 3: plug it in, run `./start-quest.ps1` and leave it open (it restores the link if the cable slips), open http://localhost:8080/god in the Quest browser, press Enter headset and put the controllers down.
5. Press Start the round. Empty places are filled by computer players, and the computer plays the god if nobody does.

Press `n` on the big screen to skip to the next phase.

## Player counts

One to eight people can play. The game picks the mode from who has joined and shows it on the big screen.

| People | You play | The computer plays |
|---|---|---|
| 1 | God | 3 villagers, Shadow |
| 2 | God, 1 villager | 2 villagers, Shadow |
| 3 | God, 2 villagers | 1 villager, Shadow |
| 4 | God, 2 villagers, Shadow | 1 villager |
| 5 | God, 3 villagers, Shadow | nobody |
| 6 | God, 4 villagers, Shadow | nobody |
| 7 | God, 4 villagers, 2 Shadows | nobody |
| 8 | God, 5 villagers, 2 Shadows | nobody |

Shadows are picked at random. With "Fill empty places" off, two or three people play without a Shadow, and the sea rises sooner with more waves.

## Levels

Pick a night on the laptop before each round. Winning moves on to the next one. All five are open from the start.

| Night | What is different |
|---|---|
| Calm night | Four flames to light. No storms, tricks, big flames or lightning. Use it to teach. |
| Storm night | The full game: storms, big flames, lightning, and the Shadow's tricks. |
| Broken island | A deep channel cuts off the temple. Two land bridges cross it. Elsewhere the god must bridge it or carry people. |
| Fog night | The god can't see villagers in the fog unless they call, jump, fall or carry a flame. A fast open hand clears a patch for about 7 seconds. |
| Fire night | Burning rocks fall where red rings show. Run out of the ring, or cup a hand over it. Storms and tricks too. |

Each night has three stars: dawn came, nobody was left behind, the god lived. The laptop keeps the best score until the server restarts. Practice only shows what that night uses. The settings are in `LEVELS` in `public/sim.js`.

## The god's hands

| Action | Headset | Mouse |
|---|---|---|
| Carry someone | Pinch or close your hand on the one with the gold ring (grip lasts 4 seconds) | Hold left button |
| Shield | Cup a hand over them | Hold C |
| Bridge | Lay a flat hand over water | Hold F, wheel turns it |
| Stun the Shadow | Slap down with a flat hand | Space |
| Hold back a storm | Raise both open hands to face height for 2 seconds | Hold S |
| Lightning, back after 75 seconds | Pinch high up, move over the spot, open your hand | Hold L, aim, let go |
| High five | Touch a jumping villager with an open hand | Hover over them |
| Use the other hand | | Right-click |

In the lobby, pinch and drag moves the island onto the table.

## The lent hand

About 12 seconds into the run, the temple asks the god for a hand.

1. **Give.** The god holds an open hand over the temple. If they don't choose within 9 seconds, the temple takes one. The hand goes to a player picked at random, villager or Shadow. People are picked more often than computer players.
2. **Play it.** Only that player's phone says so. They fly the hand with the same stick and three buttons: Grab, Shield (Bridge over deep water) and Slap. Grab becomes Raise in a storm, which takes both hands. The computer walks their villager meanwhile, so nobody goes missing. Keep phones tilted away from each other, because the holder sees the island from above.
3. **Take it back.** A god who doubts the holder pinches the lent hand and drags it over the temple for a second. Five seconds later the temple asks again, and the hand goes to someone who has not had it. This works three times a round.
4. **Guess.** Before the Judgment everyone, the god included, names who had the hand last. The holder picks someone too, and can bluff. If the god is wrong, their pulls count half at the Judgment.

Turn it off with "The god lends one hand to a secret player" in the lobby. It needs at least three villagers and Shadows in total. The numbers start with `lend`, `take` and `guess` in `R` in `public/sim.js`. The server log records who held the hand, every guess and the answer.

## Storms and offerings

Lighting every flame never ends the round. It brings the flood, and the village must then hold out for 40 seconds until dawn. The wind blows one flame out along the way, and the clock stops until it is lit again.

Every 40 seconds or so a storm closes in from all sides. The god can hold it back, but can't rescue anyone while both hands are up. Villagers can also shelter on the temple hill. Lightning stuns every Shadow it hits for 8 seconds, twice as long as a slap. Each flame lit makes the god stronger for the rest of the round: longer grip, bigger bridges, wider shields, then a second lightning bolt.

## The villagers' phones

Hold the phone sideways. Drag on the left side to walk and on the right side to look around. **Dash** gives a burst of speed. **Help!** lights a beam and your name over you for the god, so nobody has to shout across the room. When the Shadow is close, tap the ring around it to point it out: the god sees it for 2 seconds. Every third flame is big. Alone, a villager can only crawl with it, so a friend has to walk alongside. **Jump** asks for a high five: if the god touches you within 2 seconds, you run faster for 3 seconds.

## The Shadow's phone

- **Lunge** gives a burst of speed.
- **Fake call** leaves a false fallen villager where the Shadow stands. The god sees a normal call for help. A hand that grabs it goes numb for 2.4 seconds. It borrows the name of someone still standing, so a careful god can notice there are two of them. Villagers see it is fake and can tap it to break it.
- **Disguise** makes the Shadow look like a villager on every phone and the big screen for 8 seconds. Lunging, catching someone, being stunned or being tapped ends it. Now and then a wisp of smoke gives it away. Tapping a real villager by mistake means you can't point for 5 seconds.

Villagers who turn into Shadows get the same buttons.

## Judgment

The god falls into the sea and a drum beats once a second. Villagers and Shadows swipe up to save the god or down to drown them, and can change sides. A pull on the beat counts five times as much as one off it. In the headset, the god grabs a hanging rope, hauls down, lets go and grabs again. With the mouse, hold and pull down. The god's own pull counts half as much as one player's, so it can settle a tie.

Then a 19-second ending plays on every screen. The first 6 seconds show the god pulled ashore or dragged under. After that comes the village, and the scores come last. In the headset, the island goes back on the table so the god can look down at it. There are four endings:

| | God saved | God drowned |
|---|---|---|
| **Dawn came** | The sea falls back, the Shadows turn back into villagers, and everyone dances with the god under lanterns and fireworks. | The village lives, but only the god's golden sun washes ashore, and the villagers light candles round it. |
| **The night won** | The village is under water. The god shields whoever is left on one small hill while the Shadows circle. | The Shadows light purple fires on every hill and circle the temple. |

To watch any ending without playing, open `/endings` on the laptop.

## Practice

Practice has no time limit. Each player goes through short steps they can try (villagers fetch a flame and carry it to the temple; it doesn't count towards the round), then presses **I'm ready**. The round starts 3 seconds after everyone is ready. In the headset, pinch the floating button or hold a fingertip on it. The laptop shows who is still practising and has **Start without waiting**.

## Options

- `--log` writes each session to `logs/`: calls for help, rescues, ignored calls and final pulls, with no names. It is off by default. Get ethics approval before recording people.
- `--no-warning` hides the line that tells players they will judge the god.
- `--port 9000` changes the port.
- http://localhost:8080/god?fakexr runs the headset code with a simulated headset.

## Check it

- `npm test` runs the rules and server tests.
- `npm run balance` plays bot-only rounds and prints how hard the game is. Difficulty numbers are at the top of `public/sim.js`.

Fonts and three.js are bundled, so the game needs no internet.
