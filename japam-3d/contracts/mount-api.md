# Mount API

```js
import { Japam3D } from '/japam-3d/runtime/Japam3D.js';

const world = await Japam3D.mount(element, {
  scene: 'levels-yatra',
  quality: 'auto',
  mode: 'general',
  currentLevelIndex: 4,
  completedLevelIndexes: [0, 1, 2, 3],
  lockedFromIndex: 5,
});
world.on('selectLevel', ({ levelIndex, mode }) => { /* open the game */ });
world.setProgress({ currentLevelIndex: 5, completedLevelIndexes: [0, 1, 2, 3, 4] });
world.dispose();
```

`element` is a `div` or a `canvas` with a parent. `mount` resolves when the first frame or the poster is on screen. It rejects only for an unknown scene name or a missing element. In Vite source files, import the full address as `integration/src/japam3d.ts` does.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `scene` | required | `hub`, `levels-yatra`, `pushpa`, `yagna`, `utsav-mandap`, `kids-city`, `lobby-shankara`, `lobby-ramanuja`, `lobby-madhva` |
| `quality` | `auto` | `auto`, `low`, `medium`, `high`. Pixel ratio is capped at 1, 1.5 and 2. |
| `mode`, `deityId` | `general`, `ganesh` | Game mode, and the deity shown on shrines |
| `currentLevelIndex` | 0 | Zero based, so 0 is level 1 |
| `completedLevelIndexes` | `[]` | Zero based |
| `lockedFromIndex` | none | First level that needs Pro. Leave out for Pro members. |
| `revealedMaxIndex` | 999 | Last level shown |
| `episodeId` | from the level | 1 to 100 |
| `stars` | none | `{ [levelIndex]: 1..3 }` |
| `text` | English | `{ start, pro, next }` words on the levels labels. Lobbies: `{ name, title, gloss, era, birthplace, concept, path, pathGloss, words }` |
| `locale` | `en` | Accepted, but labels are translated through `text`, `episodeName` and `stallNames` |
| `episodeName(id)`, `deityImageUrl(id)`, `murtiImageUrl(n)` | built in | Functions that supply your own names and pictures |
| `interactive` | by scene | `false` lets touches pass through to your page |
| `labels` | true | HTML labels over the scene |
| `reducedMotion` | device setting | Calm camera, no particles |
| `poster` | by scene | Picture shown while loading and without WebGL |
| `fallbackList` | true | Level list when WebGL is missing (`levels-yatra`) |
| `variant` | none | `marathon` for `yagna` |
| `step` | `gate` | First view of `utsav-mandap` |
| `murti`, `avatar`, `stage` | 5, `boy`, `home` | `kids-city` |
| `intro`, `anchor` | true, `lobby.home` | Lobbies: opening camera flight, and first view |
| `signal` | none | `AbortSignal`; aborting disposes the world |

## Events

`on(name, fn)` returns a function that removes the listener.

| Event | Data |
| --- | --- |
| `ready` | `{ scene, fallback }`. `fallback` is true when only the poster is shown. |
| `error` | The `Error`. The poster is already on screen. |
| `selectLevel` | `{ levelIndex, mode, state, proGated }`. Only for current, completed, and the first Pro level once it is reached (`proGated: true`), where Japam shows its paywall. |
| `lockedLevel` | `{ levelIndex, mode, state }` |
| `hotspot` | `{ id }`, see `hotspots.json` |
| `episode`, `arrived` | Levels Yatra camera |
| `offered` | Flowers have landed in `pushpa` |
| `stall`, `road`, `ghat`, `phase`, `aartiRound` | `kids-city` |
| `contextlost`, `contextrestored` | The phone took the GPU away, or gave it back |

## Methods

`setProgress(p)`, `setMode(mode)`, `setReducedMotion(on)`, `focus(anchor, seconds)`, `getAnchor(name)` giving `{ x, y, visible }` in CSS pixels, `anchorNames()`, `pause()`, `resume()`, `resize()`, `stats()`, `dispose()`. Rendering stops by itself when the tab is hidden. `world.failed` is true when only the poster is shown.

## Scene extras on `world.api`

| Scene | Calls |
| --- | --- |
| `pushpa` | `offer(kind, count)` with `tulasi`, `bilva`, `lotus-pink`, `hibiscus`, `lotus-white` |
| `yagna` | `ahuti()` |
| `utsav-mandap` | `setStep('boot' \| 'video' \| 'gate' \| 'mala' \| 'pdf' \| 'share')`, `celebrate()` |
| `kids-city` | `setMurti`, `setAvatar`, `setStage`, `setFamilies`, `setPooja`, `pooja`, `aarti`, `carry`, `yatra`, `drive`, `setRoad`, `serve`, `resume`, `immerse`, `skipImmersion`, `setView`, `setTime`, `celebrate`, `reset` |

The lobbies have `world.api.lobby` and `world.api.words`.

`world.api` is empty when WebGL is missing, so call `world.api.ahuti?.()`.
