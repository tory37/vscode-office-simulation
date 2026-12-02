# Handoff: real-time weather (v0.1.9)

Written 2026-12-02. Read `CLAUDE.md` first; this covers only what changed in this session and what's left.

## Where things stand

- **Shipped to `main`:** `0813b03` (the weather feature) → `4bbf91e` (merge) → `dbaba01` (Release 0.1.9: version bump
  in `package.json`, `package-lock.json`, `docs/siteData.js`). CI on `dbaba01` is green (check, build, Pages deploy),
  so the docs site with the Weather example is live.
- **Not done: the GitHub Release.** No `v0.1.9` tag or release exists. Cloud sessions can't push tags, write refs
  through the API, or create releases (all refused with 403 or a dropped connection). Someone with repo access has to
  draft the release: tag `v0.1.9` on `main` at `dbaba01`, title `v0.1.9`, attach `office-simulation-0.1.9.vsix`
  (`npm run package` builds it; the `.vsix` is gitignored). Suggested notes:
  > Real-time weather: forecasts by climate and season, with the light to match. 14 kinds, from drizzle to blizzards,
  > sandstorms, and thunderstorms; puddles, settling snow, umbrellas, lightning, and rainbows; the office and library
  > see it through their windows. Set it with officeSim.weather or Change Weather in the title bar.
- The dev branch `claude/determined-ride-6gpyuo` stops at `0813b03`; `main` is ahead of it by the merge and release.
  Start new work from `main`.

## What the feature is

The weather is simulated, not fetched: it runs on your clock like day and night do. Every open Office (and the docs
site) shows the same weather at the same moment, because it's computed from the time, not stored or sent.

| File | What it does |
| --- | --- |
| `src/officeWeather.ts` | Pure. 14 kinds, each a set of levels (cover, gloom, rain, snow, hail, fog, signed wind, sand, heat, lightning) plus the lines the guys say. Real time is cut into 90-minute slots (`SYSTEM_MS`); a hash of the slot and the scene's climate picks a **system** (a run of kinds, e.g. cloudy → overcast → rain → storm → rain → cloudy), weighted by climate and `seasonColdness`. `forecastAt` merges neighbouring stages of the same kind and blends levels over `BLEND_MS` (4 min) at each change; adds a rainbow after wet stages. `weatherNow` applies the setting. `groundAt` plays the last 2 hours forward for puddles and snow cover. `lightningAt` hashes strikes from 1.5 s ticks. `weatherLight` turns a scene's `SceneLight` into the light under the weather. |
| `src/officeView/weather.ts` | Drawing: clouds, the bolt, and rainbows in the back row's sky; window panes; puddles and snow cover; rain, snow, hail, fog, sand, heat shimmer, and leaves over outdoor rooms; cave drips; the flash; umbrellas. |
| `src/officeView/main.ts` | `updateWeather()` (weather cached 2 s, ground 15 s, lightning every frame), guys' remarks on a change and on thunder, `light = weatherLight(...)`, umbrellas in `drawAgent`, fliers held while `grounded`, and the readout ("field · rain" via `updateSceneLabel`). |
| `src/officeSim.ts` | `remarkOnWeather`: up to N free guys say a line; with `lookUp`, standing ones face up (thunder). |
| `src/officePanel.ts` | Sends `weather` in the `office` message; the `officeSim.changeWeather` command (quick pick, or a setting value as its argument for keybindings) writes the setting. |
| `src/officeDaylight.ts` | New `sceneExposure(scene)`, which `weatherLight` uses. |
| `src/officeView/scenery.ts` | `drawWeather` now only draws the reef's bubbles (the snowfield's snow moved to the weather). `drawBackdrop` takes a `pane` callback so the library's windows get weather. |
| `test/unit/officeWeather.test.ts` | Determinism, smooth blends, climates and seasons, rainbows, lightning, ground, light, remarks. `officeButtons.test.ts` covers the setting and command. |

**Climates** (`SCENE_CLIMATES`): temperate (office, server room, forest, field, riverbed, cave, library, rooftop),
coastal (beach, reef), polar (snowfield), arid (desert), airless (moon, which never has weather).

**Per scene:** outdoor scenes (`OUTDOOR_SCENES`) get everything. The office and library dim through their windows
(how much is `sqrt(exposure)`). The reef only dims. The server room's lights dip in a strike. The cave gets drips when
the ground above is wet. Guys don't remark in the cave or on the moon. The readout hides the weather in the server
room.

**Setting `officeSim.weather`:** `auto` (the forecast, default), `off` (clear; the snowfield still snows, as it always
did before), or any kind, held for good. **Change Weather** is in the view's title bar at `navigation@5`, after Day /
Night; Switch Scene, Chatter, Customize, and Settings moved to 6–9.

**Behaviour change:** on `auto`, the snowfield now has clear and windy spells instead of snowing all the time.

## Knobs

- How long systems last and how fast kinds blend: `SYSTEM_MS`, `BLEND_MS` in `officeWeather.ts`.
- What weather a climate gets in which season: `systemWeights`. What's in each system: `SYSTEMS`.
- How strong each kind is: `WEATHER[kind].levels`.
- How often lightning strikes: `STRIKE_CHANCE` (about one every 17 s in a full storm). The thunder delay is
  `THUNDER_DELAY`.
- How dark it gets: `weatherLight` (`dim`, `reach`).
- How dense the rain and snow are: the `area / N` divisors in `drawPrecipitation`.
- To see a day of the forecast, bundle a small script that calls `forecastAt` with `npx esbuild --bundle
  --platform=node` and pipe it to `node`. Temperate in December reads like real weather: drizzle, rain, snow, a
  blizzard, fog in the morning.

## Follow-ups worth doing

1. **API for hosts.** Add `setWeather(kind | "auto")` (and maybe `onDidChangeWeather`) to `OfficeSimulationApi` as new
   v1 members. Mirror them in `OfficeDemo.api` in `docs/site.js` and document them in the site's Hooks section. Today
   a host can only change the setting.
2. **Real local weather (opt-in).** Could map an API like Open-Meteo onto the levels. It needs the user's location and
   an outside service, so ask the owner first, make it opt-in, and keep it off by default.
3. **Trigger Event:** a "storm rolls through" entry (`officeTriggers.ts`) for a few minutes, the way Day / Night holds
   for ten.
4. **Visual polish:** the heat shimmer is drawn lines, not a real distortion. Umbrellas aren't layered behind
   foreground props (they draw with the guy). Weather lines are the same indoors and out.
5. `PLAN.md` step 6 (Release) is still unchecked.

## Checking it

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run site
```

`npm run site` rebuilds the site bundle; commit `docs/officeView.js` and `docs/siteData.js`, or CI fails. To look at
it, serve `docs/` (for example `python3 -m http.server 8765 --directory docs`) and either use the Weather example on
`index.html`, or open `office.html` alone and post it an `office` message with a `weather` field (and `sky: "day"` or
`"night"`). That's how this session checked every kind in Chromium through Playwright.

## Environment notes (cloud sessions)

- `git push` to `main` sometimes drops with "unexpected disconnect"; retrying worked. Tag pushes failed every time.
- Creating releases and writing git refs through `gh api` are refused for this session type.
