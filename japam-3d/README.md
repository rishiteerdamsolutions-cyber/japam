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
| `levels-yatra` | Forward path for levels 1 to 1000 in 100 destinations, 20 landscapes, general and deity modes. Each destination has its own deity, tree, flower, animal, bird, four places, landmark, gate style and skyline (`runtime/destinations.js`). Locked, current, completed and Pro markers. Tapping a shrine emits `selectLevel`. |
| `hub` | Temple courtyard with places for Start Japa, Ista Devata, Specials, Levels, Japa Count, Marathons and Maha Yagnas. |
| `pushpa` | Deity mandap. `api.offer(kind, count)` drops the five offerings, modelled in `runtime/kit/offerings.js`. |
| `yagna` | Homa kunda and priests, with a marathon variant. `api.ahuti()` feeds the fire. |
| `utsav-mandap` | Adult Ganesh Utsav: gate, mala, PDF and share views, and the kids door. |
| `kids-city` | Home pooja, carrying to the ratha, road with 5 seva stalls, ghat, crane nimarjanam, sky view. |

| `lobby-shankara`, `lobby-ramanuja`, `lobby-madhva` | Landing-page halls with the great statue of one acharya and his teaching on two stones. See below. |

The match-3 game and the japamala have no 3D background. The unused folders `scenes/game-backdrop` and `scenes/mala-backdrop`, and their two posters, can be deleted.

The kids page (`kids-world/ganesh-utsav.html`) adds the 31 murtis, name and avatar, nine days of pooja, stalls, live families, music, certificate and the way back to Japam. It reads the same saved progress as your present page.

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

Choose the hall with `VITE_JAPAM_LOBBY=shankara`, `ramanuja` or `madhva` and build again, or in code with `<AcharyaLobby lobby="madhva">`. The words are in `src/components/japam3d/acharyas.ts`. `interactive` lets people look around and tap, but the page then cannot be scrolled by touching the hall.

`tools/statues/` is the code that sculpts the statues into `assets/models/`. It is needed only to change a statue, so you may delete it.

## Numbers

Measured at 390 x 780 in headless Chromium, medium quality. Download is everything the scene fetches, before gzip, about 670 KB of it Three.js.

| Scene | Draw calls | Triangles | Download |
| --- | --- | --- | --- |
| hub | 19 | 106k | 1.0 MB |
| levels-yatra | 74 typical, 92 most | 228k typical, 318k most | 1.1 MB |
| pushpa | 11 empty, 17 with flowers | 36k empty, 142k with the fullest heap | 0.9 MB |
| yagna | 14 | 110k | 0.8 MB |
| utsav-mandap | 21 | 155k | 0.9 MB |
| lobby-shankara | 50 | 257k with the reflection, drawn every other frame | 1.3 MB |
| lobby-ramanuja | 45 | 252k with the reflection, drawn every other frame | 1.2 MB |
| lobby-madhva | 19 without the reflection | 123k without the reflection | 1.2 MB |
| kids-city, home | 27 | 82k | 1.2 MB |
| kids-city, road | 59 to 92 | 116k to 203k | same |
| kids-city, ghat and nimarjanam | 47 to 63 | 98k to 124k | same |
| kids-city, **sky view** | **95** | **171k** | same |

The sky view, the busiest kids road view and most levels are over the 150k triangle budget, because people, animals, birds and trees are now fully modelled. Draw calls stay close to 80. All 1,000 levels were measured; Loka Palaka and Deva Lok (631 to 650) are the heaviest. The low tier uses simpler blocks, fewer trees and one group of animals. Textures are 768 px (deities) and 640 px (murtis). The folder is about 6 MB.

## Tested, and not tested

Tested in headless Chromium:

- Tapping current, locked and Pro gate shrines gives the right event. The path moves forward with `currentLevelIndex`.
- All 1,000 levels load without an error at medium quality.
- After scrolling several levels away and back, the same walking people are still on the road.
- Closing the levels world after a long jump leaves 0 geometries; one or two pictures still loading are freed a moment later.
- With WebGL switched off, the poster shows. Levels becomes a tappable list, and the kids page can still be played to the certificate.
- The kids page was played from murti choice to certificate. Presence posts and `cert_download` match your contract.
- The updated install script was tested on a small mock app, both new and over the first version. With the first version, on a scratch copy of your repository, the script ran, type check and lint passed, the production build passed, and tapping level 1 opened `/game?mode=general&level=0`.

The lobbies were checked at phone and desktop sizes on all three quality levels, with WebGL off, with reduced motion, and by switching halls (0 geometries left each time). The landing component was not type checked or run inside Japam.

**Not tested: a real phone.** Frame rate, heat and load time on a mid range Android and on iPhone Safari are unknown. The runtime lowers its resolution by itself when frames are slow, and `quality: 'low'` removes shadows. Also not tested: your live Firebase presence, and your songs in the new kids page.

## Things to know about phones

- iPhone plays sound only after the first touch.
- Phones with 2 GB memory or data saver get the low tier.
- When a phone drops the WebGL context in the background, the poster shows until it returns.

## Hotspots, anchors and events

See [contracts/hotspots.json](contracts/hotspots.json), [contracts/mount-api.md](contracts/mount-api.md) and [contracts/kids-world-url.md](contracts/kids-world-url.md).

The names on the gates of the levels path are drawn from `episodeName` and `text.next` when a destination loads, so they show even with `labels: false`. The boards, the Om and the banners are in `runtime/kit/om.js`, and the look of the level numbers is in `runtime/labels.js`.

## Files Japam needs

Needed: `runtime/`, `scenes/`, `vendor/`, `assets/`. The script copies `integration/src/` into `src/components/japam3d/` and `kids-world/ganesh-utsav.html` into `VIRTUAL WORLD FOR KIDS/`. You may delete `preview/`, `package.json`, `contracts/` and `integration/` after installing.

## Licences

- Three.js r160: MIT, text in `vendor/THREE-LICENSE.txt`.
- Deity and murti pictures: resized from your own Japam repository. Nothing was redrawn. Their rights are whatever you hold for the originals.
- The Om symbol follows the outline in the Shobhika typeface (SIL Open Font License 1.1). Only the traced shape is in `runtime/kit/om.js`, not the font.
- Everything else, including posters, is code or renders made for this folder. No outside models, fonts or sounds.
- **Please check your songs.** `Songs/OPENING.mp3` and `classical/YATRACLASSICAL1.mp3` in your repository carry tags naming a T-Series recording, "Jai Ganesh Deva" by Anuradha Paudwal. They are not in this folder, but the kids page plays them as your present page does. Confirm you have permission or replace them.

## Things to match in Japam

The path uses four names that differ from `src/data/episodes.ts`: 23 Kanchipuram, 32 Vemulawada, 52 Kondagattu, 53 Yadadri. Change them there too, so the 2D list agrees.

Japam has no picture for some deities. Their shrines show a golden Om until you add one: put the picture in `assets/textures/deities/` and set it in `runtime/destinations.js`.

`src/data/episodes.ts` has 110 names, but the app shows 100 kshetras. The last ten, Jyotirlinga to Moksha Marg, never appear. The 3D path follows the app and also stops at 100.
