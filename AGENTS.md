# AGENTS.md

## Git Commits

Never add attribution for Claude or any other AI agent to commits or pull requests: no co-authored-by lines and no "Generated with" text.

## What's here

WebGPU scenes as single .html files (`City.html`, `jungle.html`, `Mars.html`), and build scripts that package them as Buzz
plugins. A Buzz plugin is a folder with `manifest.json` and `plugin.js`. Buzz's content-security policy blocks inline and CDN
scripts in a plugin's iframe but allows `blob:` scripts, so each build splits a page's inline `<script>`s off and loads them from
blob URLs, and bundles three.js (for each page's "Wooden Arrow Ring" iframe) with esbuild.

`npm i` first. Neither build changes the source .html files: everything is done to the copy in the output.

Buzz checks a plugin folder before it will load it: the manifest's `name` has to be 1–80 bytes and its `description` 1–280
bytes (no control characters), `apiVersion` 1, and `plugin.js` at most 8 MiB. A folder that breaks one of these isn't counted
as a plugin, and Buzz says only "No built plugins found". build-goals.mjs stops when its manifest or plugin.js breaks them.
In `apply(ctx)`, reading a property of `ctx` that isn't in `export const inject` throws ("cannot get property ... without
inject"), so the Goals plugin reads `ctx.story`, which only the site's stand-in has, inside a `try`.

| Build | Command | Output |
|---|---|---|
| `build-worlds.mjs` | `npm run build:worlds` | `worlds-plugin/`, the "Worlds" plugin |
| `build-goals.mjs` | `npm run build:goals` | `goals-plugin/`, the "Goals" plugin, `unminified/` (readable copies of the three scenes and the pages), and a copy of its plugin.js on the site (below) |

## build-worlds.mjs

Prepares the `worlds-plugin/` subfolder: the scenes as one plugin, with each page's "Other worlds" links (`a[data-w]`)
switching scenes inside the plugin. It lists Garden.html and Saturn.html, which have moved to `../worlds-removed/`, so it
needs those files, or its `FILES` list changed, before it runs again.

## build-goals.mjs

Prepares the `goals-plugin/` subfolder, a Buzz plugin ("Goals", `northstar.goals`) with seven episodes, each a 3D world for one
of the 22 goals of Project Goals. An episode's id is its goal's story (the Story column of `world.csv`), everywhere: in the
plugin, in the world page's `#story=`, and in the Episodes tab. The order, titles and Episodes tab names are in
`../cloudroot/project/goals/world/episodes.js`, the one list of them: the Goals plugin, the site's own episode pages and
WorldSeasons Spring (`../buzz/worldseasons/build-world.mjs`, which leaves out an episode it has no source for) all follow it.
An episode's `label` there is its name in the Episodes tab only, in place of its story's (Economy's is Studio Square, as
its card and scene say), and `goal` its goal's number, for one whose goal has no story in `world.csv`.

| # | story | Source | Goal |
|---|---|---|---|
| 1 | economy | `../cloudroot/project/goals/world/economy/scene.html` (Studio Square), a page | 8. Vibrant Economies |
| 2 | biodiversity | `../cloudroot/project/goals/world/biodiversity/scene.html` (Heritage Grove, MIT), a page | 11. Biodiverse Development |
| 3 | cave | `../cloudroot/project/goals/world/groundwater/` (Cave on the Edge) | 0. Groundwater |
| 4 | kelp | `../cloudroot/project/goals/world/aquatic/` (Kelp Forest: Abyssal Garden, MIT) | 14. Aquatic Life |
| 5 | canopy | `jungle.html` (Emerald Canopy) | 12. Restoring Treecover |
| 6 | meridian | `City.html` (Neon Meridian) | 20. High Speed Internet |
| 7 | mars | `Mars.html` (Mars) | 21. More Livable Zones |

To add one: give its goal a story in `world.csv`, add it to `EPISODES` in `episodes.js`, and to `SOURCES` in build-goals.mjs.
The goal's name comes from `world.csv`, and its folder name and color from `WORLD_ART` in `js/world-goals.js`. The build stops
when the three don't agree. A page (below) is added in `SOURCES` only.

Nothing it reads is changed. The site's files are read from `../cloudroot/project/goals/` at build time, so rebuild after they
change, and change them there, not in the plugin.

### cave and kelp (`SOURCES` with `world`)

Each is its folder's `world.js` bundled with esbuild, with its modules (`flythru.js`, `panels.js`, `assets.js`, `found.js`...),
in a page of its own: its `#fullscreen` from its `index.html` (without localsite's header, readme and talk circle), and its
stylesheets. Its `hotspots.csv`, `assets.csv`, `floorplan.svg` and `found.csv` go in the bundle as files. The Abyssal Garden MIT
notice is put at the top of kelp's script, and the build stops if it's missing. nav.js finds the world through its own API
(`window.GroundwaterWorld`, `window.AbyssWorld`) and its panel through `window.GoalsEpisodes.attach`, which `panels.js` calls.

### Pages: biodiversity and economy (`SOURCES` with `page`)

A page is a finished scene of the site's: one self-contained file, `scene.html` in its goal's folder (`page`), built by its own
`tools/build.mjs` from a `src/` folder (`src`, from the Project Goals folder: Heritage Grove's is its own folder, City Holiday
Celebrations' is `../cloudroot/scenes/location/studiosquare/`, the builder's build, in the scenes repo). Its folder's
`index.html` shows it with the controls, from `<story>.js` (On the site, below). Like every episode, it's in `episodes.js`, which gives
its place, `title` and `goal`'s number (its goal has no story in `world.csv`).

1. Its script is joined from `src/` as its tools join it (`join`: `"wgsl"`, `src/*.wgsl` and `*.js`, as Heritage Grove's;
   `"js"`, `src/NN-*.js` with the shaders inside, as the builder's builds), and minified the same way it has to match
   `scene.html`'s own, or the build stops: rebuild the page, and copy a builder build's `index.html` to `scene.html`.
2. A readable copy is written to `unminified/<story>.html`, with the source's own names, what its patches are written against.
3. Its patches, `<dir>/patches.js` (`dir`, from here): `goals/economy/`, and for Heritage Grove CloudRoot's
   `buzz/worldseasons/grove/`, which WorldSeasons Spring (build-world.mjs there) uses too. A patch with script `"html"` is found
   in its markup. Its hotspots, assets and floorplan are in `dir` too. They do what a scene's do (below), and also hide its start
   menu: nav.js presses its Start (`#d`) once it's ready (`body.m`, added only then), and its menu opens from a fourth icon after
   the panel's, or Esc. Its own drag to look is taken out (scene.js's would turn it twice), and its tour (T, its own key:
   `ownTour`) is what nav.js and scene.js press for a scene's cinematic mode.
4. The CSS the scenes share goes before its `</head>`, and it's minified again. Its notice stays at the top (`mit`: an MIT
   License, which the build checks for).

To add one, such as the builder's next scene: copy its build's `index.html` to `world/<goal's folder>/scene.html`, make that
folder's `index.html` as `economy/index.html` (loading `<story>.js`), add it to `SOURCES`, and write `goals/<story>/patches.js`
from `unminified/<story>.html` (start from economy's), with `hotspots.csv` and `assets.csv`. Then draw its floorplan (Checking it).

### canopy, meridian and mars (`SOURCES` with `file`)

1. **Readable copies.** Each script is printed a statement to a line (esbuild, unminified) and written with its page to
   `unminified/City.html`, `jungle.html` and `Mars.html`. Their names stay minified. They're for reading and for writing patches
   against: each build overwrites them.
2. **What's discarded** is taken out of the markup: the title, the subtitle and the "Other worlds" footer. The key list (`#k`)
   is kept, with the new keys added, since it's the only list of the scene's keys.
3. **Patches** in `goals/<story>/patches.js`, made with `goals/patch.js`'s `patch(find, replace, why)`: each `find` is text
   that has to be in the readable script exactly once, or the build stops and names the patch. They hand the scene's insides
   to `window.SceneHook` (`goals/scene.js`): its density field (`sdp`), its camera state, viewpoints, uniforms and device,
   a call each frame (where the fly-through takes the camera) and at the end of its main pass (where added things are
   drawn), its field of view (for zoom), its sound's mute and M key (`sound`, for the fly-through's sound button, whose level
   is a gain scene.js puts in front of its AudioContext's destination), and leaving mouse look without its pause menu.
   A scene that gets a new GPU device after losing its own (a driver reset, the browser's GPU process restarting), as the
   builder's scenes do, hands it on with `SceneHook.gpu({ device })`, and scene.js makes what it draws again with it. The seven
   episodes don't recover by themselves yet: one that loses its device needs a reload.
4. The ring page is bundled (as in build-worlds), and the scripts are minified again.

Beside each scene's patches, in `goals/<story>/`: `hotspots.csv` (a row with a `view` is one of its viewpoints, keys 1–0),
`assets.csv` (the kinds, whose meshes and drawings are in `goals/scene-assets.js`), and `floorplan.svg`. The floorplan is
drawn from the scene itself: run `npm run plans` (a server on localhost:8766 that writes only those three files), and in the
episode's console in the preview, `await fetch("http://localhost:8766/" + GOALS_BOOT.world, { method: "POST", body: await
GoalsEpisodes.floorplan() })`. `SOURCES` gives each scene its floorplan's two heights (`plan`), the light for what's added
(`light`), and whether F starts the fly-through (`flyKey`; canopy's F is its own walk or fly).

The scene's keys are pressed by dispatching `KeyboardEvent`s (viewpoints are Digit1–Digit0, its tour or cinematic mode is KeyT where that's its own key, `ownTour`, and otherwise its own KeyC, which nav.js presses for T), and its
state is read from `body`'s classes: `l` loading, `m` menu, `g` playing, `on` started, `cine` cinematic, `e` error, `p`
pointer lock. A scene that changes those ids, classes or keys needs nav.js changed too.

### What nav.js adds to every episode (`goals/nav.js`, `goals/nav.css`)

- **The Episodes tab** (first of Episodes, Interaction, Goals in the first icon's panel, `world/panels.js`): the seven, each
  with its `label` or story's name, and its goal, "You're here", and "Tour all episodes". nav.js gives it `window.GoalsEpisodes`.
- **The scenes' creators:** a scene's `SOURCES` entry names its `creator` (Senara for canopy, meridian and mars), and its logo
  is on the right of its row in the Episodes tab; pressed, it opens the creator's card. The creators, their logos and the code
  that shows them are WorldSeasons' (`../buzz/worldseasons/creators/creators.mjs` and `src/creators.ts`, or CloudRoot's
  `buzz/` copy), shared with WorldSeasons Spring so both Episodes lists show the same logo.
- **Ways between them:** the Episodes tab, the goals menu (a goal with a story says "Fly in", or "You're here", and links to
  `#story=`), "Visualize", the found things in cave and kelp, keys `[` `]` (previous and next), `P` (Episodes), `G` (Goals) and
  `T` (the episode's own tour in every one: a scene's cinematic mode, kelp's fly-through, cave's tour of its viewpoints)
  and `Shift T` (the tour of all episodes, which the scene doesn't see). `E` is up in every world, so it isn't used.
- **The tour:** each episode for 60 seconds (`TOUR_SECONDS`) with the camera flying by itself (a scene's cinematic mode, a
  world's fly-through), then the next. Taking over the camera stops it.
- Going to another episode opens an iris in its goal's color from what was clicked, and a card names the next one while it
  loads.
- In the three scenes, which have no panel of their own: no intro screen (once loaded, its start button is pressed), their menu
  (`#m`) from an icon after the panel's (`#scene-menu`, as Heritage Grove's and Studio Square's are their patches', in place of
  their ≡, `#o`), with their creator's logo at its top, and what
  cave and kelp have (`goals/scene.js`): the fly-through and its controls in the lower right, the mouse as there (drag to
  look, a click for mouse look, the wheel to zoom in it), the hotspots on the floorplan, and assets to add. Its commands are
  tools too (`<story>_viewpoint`, `_cinematic`, `_music`, `_sound`, and `_fly_to`, `_flight`, `_add_asset`...).
- **The controls every world shares**, from one file, `world/controls.js` (`world/controls.md` lists them for visitors,
  below the scenes on the world page): the arrow keys as W A S D (`arrowKeys()`, which nav.js calls in every episode and
  `aquatic/flight.js` on its own page), and in a scene "Stop all motion", from a double-click or the button beside the
  fly-through's play button (`stillClock()`, given to the fly-through by scene.js): it holds the time each
  `requestAnimationFrame` callback gets, so whatever the scene moves by it stops, with no patch to the scene. Cave and kelp
  have their own. The world's sound stops with it, in every world, through the fly-through's sound button (flythru.js
  `hush`). Holding Shift (`fast()`) speeds up the fly-through, and a scene's tour, cinematic mode or Blizzard, by running
  that clock at `FAST` while it's on (scene.js, from `hook.draw`), and cave's own tour. A click or drag during a scene's tour or cinematic mode hands the camera to the fly-through where it is
  (scene.js `takeOver`), and a move key ends the tour there, without the pointer lock or jump back the scene's own exit has.
  A new scene from the builder (`../cloudroot/project/builder/`, its "Shared controls") is asked to fit these.
- Tools in every episode: `goals_travel` and `goals_tour`, listed under Interaction and given to the browser's agent through
  WebMCP where there is one.
- Things added by describing them (`<story>_add`, `world/added.js`, whose format is `world/ADDED.md`): solids moved by
  the GPU. kelp's defaults are `aquatic/added.csv`, and the three scenes' are the trees in `world/trees.csv` (in `FILES`).
  `scene.js` draws them in the scene's pass with its light (`shapeLayer`). On the developer's computer they're looked over
  and refined (`<story>_refine`, a card shows it) from pictures `scene.js` takes (`portrait`): it poses the camera for each
  view (`hook.step` holds it there), zoomed with the scene's `tan0` so all of it fits, and reads the canvas in a microtask
  from `hook.draw`, since a WebGPU canvas reads as empty between frames.
- Where the page around an episode is the site's (same origin), nav.js puts the episode's tools on that page's list
  (`registerPageTool`), so its talk circle can use them, and takes them off when the episode goes (`pagehide`). In Buzz they
  go to WebMCP only.
- The plugin remembers the last episode (`localStorage` `goals-plugin.world`).

The site's modules fetch their files and set links from `import.meta.url`. The build replaces that with a URL under `BASE`
(`https://goals.buzz.invalid/project/goals/...`), and nav.js answers `fetch()` for `BASE` from the bundled files. A goal
without an episode opens on `SITE` (`https://cloud.model.earth`) in a new tab.

### Checking it

`npm run build:goals`, then `npm run preview:goals` and open http://localhost:8765/goals/preview.html. `goals/preview.html` runs
`goals-plugin/plugin.js` with a small stand-in for Buzz's host (only what the plugin uses). In an episode's console,
`GoalsEpisodes` has `go(story)`, `tour.set(on)`, `panels`, and in a scene `view(n)`, `flight`, `field(x, y, z)`, `camera()` and
`floorplan()`. Pointer lock is refused to the browser tools' clicks, in every episode, so mouse look is checked by hand.

If a world stops while loading ("Letting in the light…") and `navigator.gpu.requestAdapter()` doesn't answer in the top page
either, Chrome's GPU process is stuck: wait half a minute and reload.

### On the site

The build also copies `goals-plugin/plugin.js` to `../cloudroot/project/goals/world/goals-plugin.js` (`SITE_COPY`). That folder's
`index.html` shows it below localsite's header, at http://cloudroot.localhost/project/goals/world/, and opens the episode in
the address: `#story=mars`, with `&tour=1` to tour them from there. Going to another episode changes the address (without
adding to the history). Its stand-in for Buzz's host passes the address as `ctx.story`, which Buzz doesn't have.

Each scene is also written on its own, for its page in its goal's folder: `world/conservation/canopy.js`,
`world/internet/meridian.js`, `world/space/mars.js`, `world/biodiversity/biodiversity.js` and `world/economy/economy.js` (the
pages, beside their `scene.html`), and the ring the three scenes share, `world/goals-ring.js`. Each folder's
`index.html` loads its `.js` into `#fullscreen` (an iframe, as in the plugin) instead of its `index.md`. There, going to another
episode (nav.js posts it to the page) opens that one's page, `world/<its goal's folder>/`, and a tour goes on at the world page.
On the site, links to an episode go to its folder (`episodes.js` `storyUrl`, `world-goals.js`'s squares); nav.js's `storyOf`
knows those in the plugin. Every `localsite.js` include under `world/` has `&defaultlook=dark`.

CloudRoot's dev server (`cd worker && npm run dev` in ../cloudroot, port 3701) serves a new file only after it restarts. A
changed file shows on reload, after `fetch(url, { cache: "reload" })` in the page's console when the browser has the old one.
The copy is a 1.8 MB generated file in the `project` repo, and the scenes' pages add 1.7 MB more (`goals-ring.js` and the three
`.js`): say so before they're committed.

### Not done yet

In the scenes: assets that move. Paths for the fly-through (`through` hotspots) aren't written yet.
