# Connecting japam-3d to Japam

`install.mjs` makes the changes below. It skips what is already done, never overwrites a component you have edited, and says NOT DONE with the manual step if a file no longer matches.

| File | Change |
| --- | --- |
| `vite.config.ts` | Adds `'japam-3d'` to `copyDirs`. **Required**: without it the files are missing from the live site. |
| `src/components/japam3d/` | New: `japam3d.ts`, `JapamWorld.tsx`, `Japam3DBackdrop.tsx`, `LevelsYatra.tsx`, `AcharyaLobby.tsx`, `acharyas.ts`, `backdrop.ts`, `depth.ts`. |
| `src/pages/LevelsPage.tsx` | Renders `<LevelsYatra>` in place of `<WorldMap>`. WorldMap is still used for the List button and when WebGL is missing. |
| `src/main.tsx` | Wraps `<GlobalJapamBackdrop />` in `<Japam3DBackdrop>`. |
| `VIRTUAL WORLD FOR KIDS/ganesh-utsav.html` | Replaced. The old page goes to `backup-before-japam-3d/`. |

No route, store, rule, payment, API or Firestore file is changed. `LevelsYatra` repeats WorldMap's own `canPlay` and paywall check before it calls `onSelectLevel`.

## Updating from the first version

Run the script again after replacing `public/japam-3d`. Component files you have not edited are replaced; edited ones are kept and named in the output. Run it with `--replace` to use the new ones all the same; yours are saved in `backup-before-japam-3d/`.

The 3D path shows its own list of 100 destinations (`runtime/destinations.js`). These names differ from the first list, so change them in `src/data/episodes.ts` too, or the 2D list and the path will disagree: 23 Kanchipuram, 32 Vemulawada, 52 Kondagattu, 53 Yadadri. To keep your own names on the path instead, pass `episodeName(id)`.

## Undo

Use `git checkout` on the changed files, copy the kids page back from the backup folder, and delete `src/components/japam3d` and `public/japam-3d`. To turn the React screens back to 2D only, set `VITE_JAPAM_3D=off`.

## Choose which pages get a 3D backdrop

The match-3 game and the japamala have none and keep the present 2D background.

Edit `PLACE_FOR_PATH` in `Japam3DBackdrop.tsx`. An address also covers the pages below it. `OTHER_PAGES` is the courtyard behind every page that is not named; `NONE` lists the pages that keep their 2D background. Check that the addresses of the game and the japamala are in `NONE`.

Three things make a world look like a flat picture, or hide it:

- A page with a solid background of its own covers it. Make that page's outer wrapper transparent and give it `relative z-10`.
- `VEIL` is too dark. It is light on purpose; put a dark panel behind the text instead.
- WebGL failed and the still picture is shown. The browser console then says `[Japam3D] showing the poster instead`, with the reason.

`depth.ts` turns the camera a little with the pointer, the finger and the page scroll. It takes no touches from the page.

## Optional next steps, not done by the script

These need small edits inside your own pages:

- **Landing page.** Wrap your landing content in `<AcharyaLobby>` and put `<AcharyaTeaching />` below it. The three buttons that switch between the acharyas come with it, and the choice is remembered. `VITE_JAPAM_LOBBY` sets the hall a first-time visitor sees; `lobby="madhva"` fixes one hall and hides the buttons.
- **Hub taps.** The menu shows the hub as a backdrop only. For tappable places, mount `hub` with `interactive: true` and map `hotspot` ids to your routes (see `contracts/hotspots.json`).
- **Flowers.** Call `backdrop3D()?.api.offer?.(kind, count)` (from `backdrop.ts`) where the page already counts. The yagna needs no call: people pour the ghee by themselves.
- **Utsav steps.** Call `backdrop3D()?.api.setStep?.(step)` with `gate`, `mala`, `pdf` or `share` when `GaneshotsavPage` changes step.
- **Translations.** `LevelsYatra` uses the keys `levels3d.path`, `levels3d.list`, `levels3d.play`, `levels3d.locked`, `levels3d.lockedPro`, `levels3d.toCurrent`, `levels3d.soundOn` and `levels3d.soundOff`, with English defaults. Kids page text is English, with Telugu stall names.
