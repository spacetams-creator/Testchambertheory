# Test Chamber Theory

A 3D browser game about an office where disasters are treated as paperwork. It grows out of the Instagram page
[@testchambertheory](https://www.instagram.com/testchambertheory) and should have the same look, the same narrator and the same fun.
It is played on phones and computers. Everything players get is in `public/`, served as it is at https://test-chamber-theory.onrender.com.

## What the owner wants

- One open world to walk around in, where things happen and the player can cause, join or ignore them. No separate minigames and no menus of levels.
- More places, more things to play with, more events. Bigger and more spacious is good.
- The look of the videos and the narrator's voice as they are now. Both are approved: extend them, don't restyle them.
- No collectable or playable cards. They were considered and dropped.

## How to work

1. Read the code around what you change before you change it. One request, one change: leave the rest alone.
2. Make the change in `public/`. There is no build step and there are no dependencies: plain JavaScript modules and a local copy of three.js. Keep it so.
3. If you added or changed narrator lines, record them: `bash tools/record-voice.sh id1 id2`. It takes a few minutes the first time, so give the command a 10 minute limit. It also updates `voice-times.js`. Never edit that file, or an mp3, by hand.
4. Run the check: `npm ci --prefix tools` once, then `node tools/check.mjs` (about a minute, give it 5). It plays every floor and presses every button at computer and phone size. Fix what it finds. Never weaken the check to make it pass.
5. Look at the pictures it leaves in `.shots/`. For something new, take your own pictures: `node tools/look.mjs magnet "at(36.6, 6.2); press('magnet'); run(3)"` puts the player there, presses that machine, lets three seconds pass and saves the picture at phone and computer size. A first visit or a first press puts a banner across the picture for 3.6 seconds: use `run(4)` to let it pass. The top of `tools/look.mjs` says what else it can do.
6. In your summary, say what you could not check. You can't hear the narrator and you have no real phone.

## The code

| File | What is in it |
|---|---|
| `index.html` | The page, all styles, the title, buttons and panels |
| `main.js` | Camera, controls, the player, everything drawn on the screen, the frame loop |
| `world.js` | The building, colours (`COL`), physics of loose things (`Prop`), collisions, the list of floors |
| `floors.js` | The roof, Management, the cafeteria, the basement and Floor -7 as places |
| `people.js` | The staff: cut-out bodies, ragdolls, walking, what they do all day |
| `events.js` | Machines and what they set off, the incident log, the elevator, `undos` |
| `things.js` | The manager's orders, the APPROVED stamp, the magnet, the incident report picture |
| `more.js` | Floor -7 events, name badges, the portable hole, the fire drill, Employee of the Month, the daily shift |
| `wing.js`, `wingplay.js` | The Testing Wing as a place, and what happens in it |
| `audio.js`, `lines.js`, `voice-times.js` | Sound, every narrator line, and how long each recording is |

Lines are long and dense on purpose. Match the style of the file you are in, and don't reformat code you are not changing.
Units are metres and seconds. `x` and `z` are the floor, `y` is up. All floors exist at once, side by side along `z`: office 0, cafeteria 60, basement 120, roof 180, Management 320, Floor -7 440, Testing Wing 600 (in code, `byId('cafe').z`). `floorOf(z)` and `region(z)` tell where something is.

To add something, use the hooks instead of editing the main loop. `things.js` and `more.js` are good examples to copy from.

- `machine(id, x, z, () => 'Label', by => { … })` is a pedestal with a red button. Kevin presses them too, unless it has `kev: 0`. Create it inside `E.setups.push(() => { … })`.
- `E.plug.push((dt, real) => { … })` runs every frame. `dt` is 0 while time is stopped.
- `INC.push({ id, name, hint })` adds an incident to the log, and `inc('id')` marks it as found.
- `say('id', { force: true, every: 6 })` speaks a line. `force` interrupts the narrator. The same line is never repeated within `every` seconds, not even with `force`, and `every` is 25 if you leave it out, so give a machine a low number.
- `E.undoPlug.push(u => { if (active) u.push(['Label', stop]); })` adds an undo button.
- `E.bigs.push(() => { … })` adds a big event that starts by itself now and then.
- Large files (`world.js`, `main.js`) hold shared pieces such as `solid` (collision), `mesh`, `merge` and `sign`. Search before you write a new one.
- `machine(…, { bare: 1, y: 2.4 })` leaves out the pedestal for a machine you build yourself with `mesh`. `y` is the height of its label.
- `S.cards.push(['TITLE', 'value', 0])` in `E.plug`, every frame, shows a card at the top left (1 instead of 0 for a green tick). Only the first four are shown.
- `person.say('text.', 2)` shows a speech bubble for 2 seconds. It is not the narrator and needs no recording.

## Rules learned from players

- Every lasting effect needs an undo button on the screen, named for what it does ("Unshrink", "Restart time"). A second press on the same machine is not noticed.
- A new place or feature needs a cue on the screen or a lit sign. A label painted on the floor is not noticed.
- Everything must work by touch: buttons of at least 44 px, nothing hidden under the narrator's text, and every panel can be closed on a small phone.
- Phones are slow. Merge static geometry into one mesh, reuse materials, and let nothing run on floors the player is not on.
- Never leave the player stuck: no locked state without a way out.
- One error in a frame stops the game for good. Think of Kevin pressing your machine, of the player holding something, and of stopped time.

## The look

- A fixed camera from above at an angle (28° down, turned 56°). It is measured from the videos, so don't change it. You only see the tops of things and the sides facing +x and +z: put fronts, signs and buttons there, for example against the back wall (low `z`), facing +z.
- Muted greys, a blue stripe on the walls, yellow and black hazard tape, old beige computers, plants and mugs. Yellow marks what matters, red is for buttons and failure. Take colours from `COL`.
- People are flat black cut-outs with a round head, no face, a thin white outline and an ID badge. One accessory tells each of them apart.
- Cards on screen are dark navy with a cyan left edge, a bold white italic title and a yellow italic value.
- Holes have one warm orange ring and the sentry is an orange box on three legs. These are this game's own designs: don't add blue and orange pairs of portals, a portal gun or a white sentry.

## The people

- **Kevin**, yellow hard hat: volunteers before the question is finished, presses buttons, is always declared fine.
- **Pam**, ponytail and pink bow: never notices.
- **Gary**, red tie: falls through a hole forever, so he is the heating.
- **You**: the new hire.
- HR is concerned. Legal says "not yet". Facilities no longer asks questions. Procurement is flat.

## The narrator

Every line is in `lines.js`: `id: { t: "Caption. *This part is yellow.*" }`. Add `say` only if the recording must be worded differently from the caption, for example to spell out a number.

He speaks for the facility: calm, deadpan, never excited. No exclamation marks, no winking at the audience, no insults. Two or three sentences of two to seven words. The numbers and the physics are real.

- State the disaster flatly: "Kevin pressed a button and fell over."
- Add one detail too many: "Kevin weighs seventy kilos. The hat is extra."
- Reassure without evidence: "He's fine."
- Turn harm into paperwork: "That coworker is now *a pallet*."
- End on the smallest thing: "Pam *didn't notice*."

Jokes carry over: what was broken once stays part of the story.
