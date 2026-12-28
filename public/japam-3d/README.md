# Japam 3D worlds

Six 3D worlds and three landing-page lobbies for Japam, plus the rebuilt kids Ganesh Utsav page. Plain JavaScript modules, Three.js r160 included, no CDN and no build step. The match-3 board, mala, forms, payments, login and PDFs stay in your React app.

## Add it to Japam

1. Paste this folder into `public/`, so you have `public/japam-3d/README.md`.
2. In the Japam project folder run:

   ```
   node public/japam-3d/integration/install.mjs --check
   node public/japam-3d/integration/install.mjs
   ```

3. Run `npm run dev` and look at `/levels`, `/menu` and `/kids-world/ganesh-utsav.html`.

**Pasting alone is not enough.** `vite.config.ts` copies only named folders into the live site, so the script adds `japam-3d` to that list. The other changes, and how to do each one by hand or undo it, are in [integration/INTEGRATE.md](integration/INTEGRATE.md).

To switch every React screen back to 2D without a code change, set `VITE_JAPAM_3D=off` and redeploy.

## See it without Japam

```
npm run preview
```

Or open `japam-3d-worlds.html`, which needs no server. Rebuild it after a change with `node preview/build-single.mjs`, and the lobbies file with `node preview/build-single.mjs lobbies`.

Open http://localhost:5180, or this computer's address on a phone on the same Wi-Fi. Node 18 or newer, nothing to install. To hear your songs in the kids world, start it with `KIDS_MEDIA="/path/to/VIRTUAL WORLD FOR KIDS" npm run preview`.

## What is complete

| Scene | What it does |
| --- | --- |
| `levels-yatra` | Forward path for levels 1 to 1000 in 100 destinations, 20 landscapes, general and deity modes. Each destination has its own deity, tree, flower, animal, bird, four places, landmark, gate style and skyline (`runtime/destinations.js`). Every level has the same carved Om stand; a Pro level carries one gold padlock on it. Locked, current, completed and Pro markers. Tapping a stand emits `selectLevel` or `lockedLevel`. |
| `hub` | Temple courtyard with places for Start Japa, Ista Devata, Specials, Levels, Japa Count, Marathons and Maha Yagnas. |
| `pushpa` | Deity mandap. `api.offer(kind, count)` drops the five offerings, modelled in `runtime/kit/offerings.js`. |
| `yagna` | Homa kunda with a live fire. Six people sit around it, take ghee from the pots with long wooden spoons and pour it into the flames. Marathon variant included. There is no offering button. |
| `utsav-mandap` | Adult Ganesh Utsav: gate, mala, PDF and share views, and the kids door. |
| `kids-city` | Home pooja, carrying to the ratha on a palki, road with 5 seva stalls, ghat, crane nimarjanam, sky view. |
| `lobby-shankara`, `lobby-ramanuja`, `lobby-madhva` | Landing-page halls with the great statue of one acharya and his teaching on two stones. See below. |

The match-3 game and the japamala have no 3D background. The unused folders `scenes/game-backdrop` and `scenes/mala-backdrop`, and their two posters, can be deleted.

The kids page (`kids-world/ganesh-utsav.html`) adds the 31 murtis, name and avatar, nine days of pooja, stalls, live families, music, certificate and the way back to Japam. It reads the same saved progress as your present page.

## How people, animals and birds behave

Everything here runs by itself. The React app has nothing to call and nothing to store.

- **Solid bodies.** People, animals and birds on the ground never share a place. Animals plan a route with room for their whole body, around trunks, walls, pillars, rocks, border stones and level stands. If the way is blocked they stop and choose another.
- **People have the right of way.** They keep walking. Animals near the path step aside, deer bound away, and birds walk or fly out of the way.
- **Feet on the ground.** A planted foot stays where it is, and the body leans with the slope of the ground that is drawn.
- **Border stones.** Pigeons, monals, cranes, egrets, gulls and snowcocks cross them in a short flight, clear of the top. Peacocks, with their long train, stay beside the path and cross it in full flight.
- **Feet stay where they are put.** A foot that carries weight does not slide: the body passes over it, then the foot is lifted, carried ahead and set down (`tread` in `runtime/kit/menagerie.js`). Legs move only when the body really moves, every turn is made with steps, and an animal that stops takes a last step or two to stand square.
- **Living necks.** Animals look round, listen, smell the ground, turn back to their flank, shake their heads and nod in step; grazing animals lift their heads now and then to chew. The head turns before the body does. Birds look in quick turns of the head. A neck never turns into a wall or a neighbour (`mind` in `menagerie.js`).
- **Elephants** have a body of their own in `runtime/kit/creatures.js`, with a trunk that bends along its whole length and a creased skin drawn by the shader.
- **No part inside the body.** Ears, trunk, horns, tail and legs stay outside the animal's own body in every movement. An elephant opens the ear on the side it turns to; a lifted foot goes round the standing legs (`aside` in `menagerie.js`); land animals turn the head to where they walk or look. Test: `preview/tests/inside.mjs`, which measures how deep each part goes. What remains is a few centimetres, mostly at the fold where a part grows out of the body.
- **Each its own nature.** Monkeys climb a tree, sit on its branch, look for a free place, jump down, land on bent legs and bound away; they never climb down backwards. Squirrels hop and climb. Horses walk and gallop. Cows, oxen, nandis and yaks walk slowly, graze and stand. Deer graze and bound, goats hop, lions and tigers stalk, elephants and camels walk, turtles creep, serpents coil or slide.
- **Each its own walk.** The table `GAIT` in `menagerie.js` holds how each kind carries its head and tail, how its back, hips and shoulder blades move and in what order its legs step: a camel swings both legs of one side, a cat creeps with moving shoulder blades, a horse nods, a cow sways. `HABIT` holds what it does while standing: a horse paws the ground, deer stamp, a goat rears, lions and tigers stretch, monkeys stand up to look.
- **True sizes, age and gender.** `TRUE_SIZE` in `creatures.js` makes each animal as large as the real one beside a 1.7 m person. Stags have antlers, does and fawns do not; the lioness has no mane; calves are small, have no horns and stay near their mothers. People are men, women, children of two ages and old people. Trees have the height of real grown trees of their kind, kept to the lower half of what each can reach: khejri 5 m, bilva 9, mango 12, neem 13, banyan and coconut 15, sal 17, deodar 18 (`TALL` in `biomes.js`, `RISE` in `flora.js`).
- **Real step lengths.** Nobody shares a step. A person's step comes from their own leg length and speed (`strideAt` in `gait.js`, speeds in `walkers.js`): a man about 60 cm, a woman 55, an old man with a stick 45, a boy of eight 49, a girl of five 40, at 98 to 122 steps a minute, as measured in people. An animal's stride comes from the height of its hips and its speed (`strideOf` in `menagerie.js`, after Alexander 1976): cow about 1.3 m, horse and camel 1.8, elephant 1.9, lion and tiger 1.1, deer 1.1, goat 0.9, monkey 0.6. Front and hind legs differ in length, swing from their own height (`meta.hips`: shoulder blade in front, hip joint behind) and the front feet stay down a little longer. The two hind legs never lift together, nor the two front legs: one stands while the other steps, also in turns and at the first step. In a gallop the hind feet land one after the other, then the front feet; only a squirrel hops with both. On a straight walk all four feet cover the same distance, otherwise the body would be pulled apart; in a curve the outer feet step further.
- **Natural arms and hands.** An arm swings like a double pendulum: the shoulder leads, the forearm follows, the hand comes last. It swings against the legs, further at a higher speed, less in old age, the left arm a little more than the right (`pose` and `walk` in `people.js`). Hands at rest are half open, a hand that holds something closes, a pointing hand points with one finger. Who talks moves the hand in strokes with short rests. Who waits lets the arms hang or lays one hand in the other. The old man's stick is fixed to the inside of his hand and its foot stands on the ground while his left foot does.
- **People who sit.** They sit cross-legged, thighs open and each foot under the other knee, and the saree, dhoti or kurta lies over the lap (`lap` and `pose` in `people.js`). This holds in the Divya Vimana, at the yagna and wherever people sit on a mat.
- **Fireflies** (`runtime/kit/fireflies.js`) fly in the night levels, with a rear end that lights up and fades. A few come out at dusk. There are no drifting petals or scraps in the air of the levels world any more; petals fall only when a level is finished.
- **Everything is solid.** People, animals and objects never pass through each other, in any world. In the levels world grass is solid too. Grazing animals walk to a patch of fresh grass and eat from its edge, never on bare ground. A bird pecks only where there is open, level ground under its beak.
- **Folded hands.** People on the levels road fold their hands only beside a temple or a deity, turned towards it.
- **The kids yatra moves at walking pace**, because two people now draw the ratha. The carrying takes about 18 seconds, and serving at a stall about 8. The page already waits for `api.carry()`, `api.serve()` and `api.immerse()`, so nothing has to change there.
- **Feathers.** All 16 kinds of birds have wings of separate feathers, long at the tip and shorter towards the body, and layered feathers when the wing is folded.

- **People live their own lives.** They walk alone or in groups, each at their own pace: friends who talk in turn and look at each other, a couple, a mother and son and a grandmother and girl hand in hand, an old man with a stick. They point things out, look at animals and temples, greet people who come the other way, stop to talk, and put a shawl right (`runtime/kit/walkers.js`). Some sit on mats and talk, some ring the shrine bell, offer flowers or fold their hands before the deity (`runtime/kit/gather.js`).
- **Skin and fur.** Cows, horses, deer and the others have muscle under a coat of short or shaggy hair, drawn by the shader.

- **Living faces, cloth and hair.** People blink, breathe, smile and follow things with their eyes. Sarees, dhotis, shawls, plaits and temple flags move with the wind and with each step (`people.js`, `materials.js`).
- **Families.** Calves, fawns and kids walk to their mother and drink, and she waits and looks back. A monkey sits behind another and cleans its fur. Elephants with a pool beside them fill the trunk and shower themselves (`offer` and `working` in `menagerie.js`).
- **Sparrows.** A small flock of house sparrows lives at every level of every destination, beside the one bird of the place. They are 17 cm long as in life, hop with both feet, peck, and fly up together when somebody comes (`sparrow` in `creatures.js` and `menagerie.js`, placed in `biomes.js`).
- **Where things are to be seen.** From the usual view of a level one sees the side of the road across from its stand, 15 to 25 m ahead (`seen()` in `biomes.js`). People at work, the first group of animals, the cart and the places below stand there. A closer look: `world.focus('yatra.sight.<name>', seconds)` takes the camera to the thing nearest to the current level and back; a touch brings it back at once. Names: `snan` (bathing), `abhishekam`, `monkeys`, `elephant`, `cow`, `camel` and the other animals, `cart`, `potter`, `garlands`, `rangoli`, `prasadam`, `bell`. The preview has a button for each of the main ones.
- **New places.** Broad steps into the river with bathers close to the road (levels 66, 176 and other river destinations), a linga under the open sky bathed with milk (every destination of Lord Shiva), a stone seat with a troop of monkeys beside the road.
- **Rituals and work.** Priests wave the aarti with rising smoke, bathe the lingam and give prasadam. Potters, garland makers, women drawing rangoli, boatmen and bullock carts belong to the places they fit (`gather.js`, `trades.js`, `sacred.js`).
- **Each region.** Clothes, turbans, saree styles and the shrine roof follow the `style` of the destination: the table `DRESS` in `people.js` and `crownFor` in `temple.js`.
- **Weather and light.** Rain with wet stone in Kerala (26, 27, 31), snow in the snowy Himalayan places, mist on rivers in the morning, sunbeams and moving specks of sun under trees (`weather.js`, `light.js`). It has no sound. Mist and sunbeams are left out on low. The weather is fixed by the destination, not by the real weather.
- **Shelter from the rain.** In 26, 27 and 31 (levels 251 to 270 and 301 to 310) nobody on land stands in the rain unprotected. Walkers carry umbrellas (`umbrella.js`): two who walk together share one, an old man keeps his stick in the other hand. The handle is always inside the closed hand, because `hand()` repeats what the shader of `people.js` does with the arm (`ACT.umbrella`, angles in `HOLD`; change both together). In rain nobody overtakes, and the lanes move so that umbrellas clear each other and the stands (`pilgrims()` in `scenes/levels-yatra/index.js`). At the shrine and in talk one person holds an umbrella over two. Those who sit, sell flowers or give prasadam are under a tiled roof (`shelter` in `sacred.js`), the bell has a small roof, the boatman a palm-leaf hat. Bathers in the river stay in the water. No drop is drawn below an umbrella (`cover` in `weather.js`) or a roof. Test: `preview/tests/brolly.mjs`.
- **Water.** Rings around whoever stands in it, fish, floating diyas and people bathing at the ghats (`shore.js`). The water shows the far bank and streaks of lamp light; it is not a true mirror.

The habits are the table `LIFE` in `runtime/kit/menagerie.js`, the wings are in `runtime/kit/creatures.js`, and the map of solid things is `runtime/kit/space.js`.

## Finishing a level

When `setProgress` moves the current level one step forward while the levels world is on screen, the finished stand celebrates: its diya flares, nine small lamps catch one after another, its bells swing and petals fall. The camera then walks gently to the next stand, and `arrived` is sent as before. A touch does not end the walk, dragging does. With reduced motion the change is immediate.

- Japam still owns the progress. The world only shows what `setProgress` says.
- If you leave the world for the game and come back, mount it with the level that was just finished as `currentLevelIndex`, then call `setProgress` with the next one. Mounted directly on the next level, it shows no celebration.
- The levels world is silent unless you pass `sound: true`, or a function that returns true when sound is allowed. Then the sound follows the picture: every kind of bird has its own call and is heard only while it is on the screen, house sparrows chirp along the whole road, a waterfall is heard from about two levels away, grows louder as one comes closer and fades slowly after it, and the bell before a shrine rings when somebody pulls its rope. The bells are your own two recordings, cut to single strokes (`assets/audio/temple-bell-*.m4a`, `BELLS` in `sound.js`). There is no background music, no wind or humming, and no ticking of footsteps or fire. The one piece of music is yours: `assets/audio/beneath_the_unseen_throne.m4a`, named in `SALOKYAM.music` in `runtime/destinations.js` (or pass `salokyamMusic: '<address>'`). It plays in Salokyam, after level 1000, and nowhere else. `sound: 'bell'` keeps only the bell of a finished level. All of it is made in code (`runtime/kit/sound.js`), so there is no sound file. It starts at the first touch and stops while the world is paused.

## The ending after level 1000

Behind level 1000 stands one entrance with the name Salokyam. Inside, by a lotus lake above the clouds, are the Divya Vimanas, carried by white swans. Other pilgrims climb in, sit, fold their hands and leave, one vimana after another; those already in the air are seen through the entrance before level 1000 is reached. The player is never shown and does not fly: the view stays in Salokyam and looks after them, and APAVARGA appears in the sky. It takes about a minute (`runtime/kit/salokyam.js`).

- Salokyam is a place, not a level: there are still 1000 levels and 100 destinations.
- **What Japam must do:** pass 999 in `completedLevelIndexes`, with `revealedMaxIndex` at 999. If that arrives through `setProgress` while the world is on screen at level 1000, the stand celebrates and the ending follows by itself.
- If the player finishes level 1000 in the game and the world is mounted afterwards, it does not start by itself. Call `world.focus('yatra.ending')` or mount with `ending: true`. `LevelsYatra.tsx` does this once for each mode and remembers it in `localStorage` as `japam_levels_ending_<mode>`.
- During the ending the first touch shows "Touch again to skip" and the second goes to the last picture. When the word stands in the sky, a touch leads back to the lake. From then on the road is open as far as Salokyam, and a tap on the waiting vimana plays the ending again.
- Hide your own buttons between `ending` `start` and `closed`, as `LevelsYatra.tsx` does. Any `focus` or a changed level ends it at once.
- With reduced motion only the last picture is shown, still.

## Murtis

- The Ganesh of the Utsav mandap is a full 3D murti (`createGanesh` in `runtime/kit/murti.js`). The picture `murtiImageUrl` is no longer used there. The kids world still uses the 31 pictures.
- Twenty-one destinations whose deity has no picture in Japam now have sculpted murtis instead of a golden Om: 1, 7, 8, 21, 41, 44, 45, 61 to 66, 68 to 70, 72, 76, 90, 93 and 94. The table is `DEVAS` in `runtime/kit/devas.js`.
- To use a picture instead, put it in `assets/textures/deities/`, set its name in `runtime/destinations.js` and remove the line from `DEVAS`. If a murti file cannot be loaded the shrine shows the Om.

## Phone speed

With `quality: 'auto'` the runtime chooses a tier for the phone, then keeps watching the time of each frame. When frames are slow it lowers the resolution a little, then thins the grass and simplifies skins, then rests far animals. It climbs back when there is room. What it learned is kept in `localStorage` under `j3d-speed`, so the next visit starts right. It holds only a tier and a step, nothing about the person. When nobody touches the screen for a while the world draws 30 frames a second to keep the phone cool.

## Landing-page lobbies

Choose one of three halls. Open `japam-3d-lobbies.html` to compare them; it needs no server.

| Lobby | Hall | How the hall shows the teaching |
| --- | --- | --- |
| `shankara` | Marble rotunda by a morning lake | Advaita: one still pool mirrors the figure, and every bowl of water holds the same sun |
| `ramanuja` | Temple hall at dusk | Vishishtadvaita: many petals make one lotus, 108 lamps make one arch |
| `madhva` | Dark wood hall with red curtains | Dvaita: a floor of two stones that never mix, a great lamp and a small one, five hanging lamps for the five differences |

After running the install script, use it in your landing page. The script does not touch that page itself.

```tsx
import { AcharyaLobby, AcharyaTeaching } from '../components/japam3d/AcharyaLobby';

<AcharyaLobby>
  {/* your logo, headline and buttons */}
</AcharyaLobby>
<AcharyaTeaching />
```

Three buttons at the foot of the hall switch between the acharyas. The statue, the hall and `<AcharyaTeaching />` follow, and the choice is remembered. `VITE_JAPAM_LOBBY` sets the hall a first-time visitor sees. `<AcharyaLobby lobby="madhva">` fixes one hall without buttons. The words are in `src/components/japam3d/acharyas.ts`. `interactive` lets people look around and tap, but the page then cannot be scrolled by touching the hall.

`tools/statues/` is the code that sculpts the statues and murtis into `assets/models/`. It is needed only to change a statue, so you may delete it.

## Numbers

Measured at 390 x 780 in headless Chromium, medium quality. Download is everything the scene fetches, before gzip, about 670 KB of it Three.js.

| Scene | Draw calls | Triangles | Download |
| --- | --- | --- | --- |
| hub | 22 | 189k | 1.1 MB |
| levels-yatra | 95 typical, 115 most | 474k typical, 601k most | 1.2 MB, and up to 0.4 MB more for a murti |
| pushpa | 11 empty, 17 with flowers | 36k empty, 142k with the fullest heap | 0.9 MB |
| yagna | 21 | 172k | 0.8 MB |
| utsav-mandap | 26 | 237k | 1.3 MB |
| lobby-shankara | 50 | 257k with the reflection, drawn every other frame | 1.3 MB |
| lobby-ramanuja | 45 | 252k with the reflection, drawn every other frame | 1.2 MB |
| lobby-madhva | 19 without the reflection | 123k without the reflection | 1.2 MB |
| kids-city, home | 28 | 98k | 1.2 MB |

In the levels world, over all 100 destinations: low draws 277k triangles typically and 423k at most, medium 475k and 614k, high 576k and 718k, with 56 to 114 draw calls. This is well over the 150k triangle budget of the first brief, because people, animals, birds, trees, ground cover and the far country are now fully modelled. The phone speed control above is there to balance it. The heaviest destinations are 61 to 64, 69 and 75. Downloads are estimates for the scenes that gained a murti.

## Tested, and not tested

Tested in headless Chromium:

- Tapping current, locked and Pro gate shrines gives the right event. The path moves forward with `currentLevelIndex`.
- All 100 destinations load without an error on low, medium and high.
- Movement was simulated in the destinations, checking every frame for bodies that touch, bodies inside solid things, grazing off the grass, and folded hands away from a deity. The last runs covered more than 60 destinations; two places where jumping monkeys brushed each other were corrected and ran clean afterwards.
- The celebration, its `bell` event and `arrived` were checked in a running world. The speed control was checked by slowing the frames on purpose.
- The ending after level 1000 was watched from start to end on low, medium and high, upright and sideways, with skipping, watching again, scrolling back, leaving in the middle, turning the phone and reduced motion. On high it takes at most 84 draw calls and 416k triangles. The change in `LevelsYatra.tsx` was not type checked or run inside Japam.
- After scrolling several levels away and back, the same walking people are still on the road.
- Closing the levels world after a long jump leaves 0 geometries; one or two pictures still loading are freed a moment later.
- With WebGL switched off, the poster shows. Levels becomes a tappable list, and the kids page can still be played to the certificate.
- The kids page was played from murti choice to certificate. Presence posts and `cert_download` match your contract.
- The updated install script was tested on a small mock app, both new and over the first version. With the first version, on a scratch copy of your repository, the script ran, type check and lint passed, the production build passed, and tapping level 1 opened `/game?mode=general&level=0`.

The lobbies were checked at phone and desktop sizes on all three quality levels, with WebGL off, with reduced motion, and by switching halls (0 geometries left each time). On 28 December the React components were type checked, built and run in a small sample app: the three buttons, the backgrounds of nine pages, taps on open, locked and Pro levels, the celebration after coming back from the game, and the ending. They were not run inside Japam itself.

**Not tested: a real phone.** Frame rate, heat and load time on a mid range Android and on iPhone Safari are unknown. The runtime adjusts itself when frames are slow (see Phone speed), and `quality: 'low'` removes shadows. 

Please try these on one Android and one iPhone:

1. Open level 1, 275 (night), 505 (river), 625 and 855. Does the picture appear within a few seconds, and does it scroll without jerks?
2. Scroll for three minutes. Does the phone get hot, or the picture slower?
3. Turn the phone sideways and back.
4. Go to another app for a minute and return.
5. Tap the current level, a locked one and a Pro one.
6. Finish a level and watch the light and the walk to the next stand.
7. With `sound: true`: is the sound pleasant, and does it stop when you leave the page?
8. Watch the ending after level 1000 once.

Also not tested: your live Firebase presence, and your songs in the new kids page.

## Things to know about phones

- iPhone plays sound only after the first touch.
- Phones with 2 GB memory or data saver get the low tier.
- When a phone drops the WebGL context in the background, the poster shows until it returns.

## Hotspots, anchors and events

See [contracts/hotspots.json](contracts/hotspots.json), [contracts/mount-api.md](contracts/mount-api.md) and [contracts/kids-world-url.md](contracts/kids-world-url.md).

The names on the gates of the levels path are drawn from `episodeName` and `text.next` when a destination loads, so they show even with `labels: false`. The deity's name is on a carved board on each shrine, and the Utsav doors and kids stalls carry real boards too. The boards, the Om and the banners are in `runtime/kit/om.js`, and the look of the level numbers is in `runtime/labels.js`.

## Files Japam needs

Needed: `runtime/`, `scenes/`, `vendor/`, `assets/`. The script copies `integration/src/` into `src/components/japam3d/` and `kids-world/ganesh-utsav.html` into `VIRTUAL WORLD FOR KIDS/`. `preview/tests/` holds the scripts that measured steps, contacts and hands, `backups/` a copy of the sources. You may delete `backups/`, `preview/`, `package.json`, `contracts/` and `integration/` after installing.

## Licences

- Three.js r160: MIT, text in `vendor/THREE-LICENSE.txt`.
- Deity and murti pictures: resized from your own Japam repository. Nothing was redrawn. Their rights are whatever you hold for the originals.
- The Om symbol follows the outline in the Shobhika typeface (SIL Open Font License 1.1). Only the traced shape is in `runtime/kit/om.js`, not the font.
- Everything else, including posters, is code or renders made for this folder. No outside models, fonts or sounds.
- **Please check your songs.** `Songs/OPENING.mp3` and `classical/YATRACLASSICAL1.mp3` in your repository carry tags naming a T-Series recording, "Jai Ganesh Deva" by Anuradha Paudwal. They are not in this folder, but the kids page plays them as your present page does. Confirm you have permission or replace them.

## Things to match in Japam

The path uses four names that differ from `src/data/episodes.ts`: 23 Kanchipuram, 32 Vemulawada, 52 Kondagattu, 53 Yadadri. Change them there too, so the 2D list agrees.

Japam has no picture for some deities. Sculpted murtis stand there now, see Murtis above. Please have them approved before you publish.

`src/data/episodes.ts` has 110 names, but the app shows 100 kshetras. The last ten, Jyotirlinga to Moksha Marg, never appear. The 3D path follows the app and also stops at 100.
