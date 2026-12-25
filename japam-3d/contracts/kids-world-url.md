# Kids world address and network contract

Unchanged from the present page, so `src/lib/kidsWorld.ts` needs no edit.

```
/kids-world/ganesh-utsav.html?presence=<origin>/api/kids-world/presence&id=<uid>&n=<firstName>&f=<family>&c=<hexColor>&av=👦|👧&eventId=<optional>#tok=<firebaseIdToken>
```

- Presence starts only when `presence`, `id` and `#tok` are all there. Without them the page works alone, with four stand-in families.
- `POST <presence>` with `Authorization: Bearer <tok>` and `{ n, f, c, av, day, doneCount, stage, eventId, nimDone }`. `c` is a number and `stage` is `home`, `ratha`, `ghat` or `done`. Sent on every save and every 25 seconds.
- The reply `{ members: [{ id, n, f, c, av, day }] }` fills up to four rathas on the road.
- Certificate download: `POST` to the same address with `/presence` changed to `/event`, body `{ "type": "cert_download" }`.
- The page never calls Firebase. A token lasts about an hour, and the page cannot renew it, which is also true of the present page.

Extra parameters: `fresh` clears saved progress, `admin` shows the pooja timings for this device, `q=low|medium|high` fixes the quality.

Saved progress: `localStorage` key `ganesh_utsav_v4`, version 5, same fields. One field is added, `road`, the ratha's place on the road from 0 to 100. Music settings keep the keys `ganesh_utsav_vol` and `ganesh_utsav_pack`.
