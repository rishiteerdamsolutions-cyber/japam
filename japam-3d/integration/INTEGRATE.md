# Connecting japam-3d to Japam

`install.mjs` makes the changes below. It skips what is already done, never overwrites a component you have edited, and says NOT DONE with the manual step if a file no longer matches.

| File | Change |
| --- | --- |
| `vite.config.ts` | Adds `'japam-3d'` to `copyDirs`. **Required**: without it the files are missing from the live site. |
| `src/components/japam3d/` | New: `japam3d.ts`, `JapamWorld.tsx`, `Japam3DBackdrop.tsx`, `LevelsYatra.tsx`, `AcharyaLobby.tsx`, `acharyas.ts`. |
| `src/pages/LevelsPage.tsx` | Renders `<LevelsYatra>` in place of `<WorldMap>`. WorldMap is still used for the List button and when WebGL is missing. |
| `src/main.tsx` | Wraps `<GlobalJapamBackdrop />` in `<Japam3DBackdrop>`. |
| `VIRTUAL WORLD FOR KIDS/ganesh-utsav.html` | Replaced. The old page goes to `backup-before-japam-3d/`. |

No route, store, rule, payment, API or Firestore file is changed. `LevelsYatra` repeats WorldMap's own `canPlay` and paywall check before it calls `onSelectLevel`.

## Updating from the first version

Run the script again after replacing `public/japam-3d`. Component files you have not edited are replaced; edited ones are kept and named in the output.

The 3D path shows its own list of 100 destinations (`runtime/destinations.js`). These names differ from the first list, so change them in `src/data/episodes.ts` too, or the 2D list and the path will disagree: 23 Kanchipuram, 32 Vemulawada, 52 Kondagattu, 53 Yadadri. To keep your own names on the path instead, pass `episodeName(id)`.

## Undo

Use `git checkout` on the changed files, copy the kids page back from the backup folder, and delete `src/components/japam3d` and `public/japam-3d`. To turn the React screens back to 2D only, set `VITE_JAPAM_3D=off`.

## Choose which pages get a 3D backdrop

The match-3 game and the japamala have none and keep the present 2D background.

Edit `SCENE_FOR_PATH` in `Japam3DBackdrop.tsx`. Remove a line to keep the present mosaic there. `VEIL` sets how dark the layer behind the text is.

## Optional next steps, not done by the script

These need small edits inside your own pages:

- **Landing page.** Wrap your landing content in `<AcharyaLobby>`, see the README. Choose the hall with `VITE_JAPAM_LOBBY`.
- **Hub taps.** The menu shows the hub as a backdrop only. For tappable places, mount `hub` with `interactive: true` and map `hotspot` ids to your routes (see `contracts/hotspots.json`).
- **Flowers.** Call `offer(kind, count)` where the page already counts. The yagna needs no call: people pour the ghee by themselves.
- **Utsav steps.** Call `world.api.setStep('gate' | 'mala' | 'pdf' | 'share')` when `GaneshotsavPage` changes step.
- **Translations.** `LevelsYatra` uses the keys `levels3d.path`, `levels3d.list` and `levels3d.play`, with English defaults. Kids page text is English, with Telugu stall names.
