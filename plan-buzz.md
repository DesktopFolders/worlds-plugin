# Plan: episodes, hotspots, assets and shared navigation for the Goals Buzz plugin

**Planned, not started.** The Goals plugin as it is now is described in AGENTS.md (`build-goals.mjs`, `goals/nav.js`).

## Decided

1. **groundwater's and aquatic's own pages stay where they are**, in their folders on the site, and are also bundled into the
   plugin as episodes 1 and 2. Their Episodes tab links to the world page (`#story=`), and they get the found assets.
2. **The three scenes are patched at build time, not by hand** (step 6): their scripts get a hook from patches kept in
   `goals/<story>/patches.js`, outside the .html files. aquatic's `world.js` is the precedent: Abyssal Garden uses the same
   template as these scenes (the same ids and body classes), and was hooked into by its minified names (aquatic/PLAN.md, "4.
   world.js").
3. **Assets are drawn in each scene's own render pass**, through the hook, as aquatic's animals are (its `onDraw`).
4. **Cinematic mode stays (C) beside the fly-through (F).** Turning one on turns the other off. The goals tour uses the
   fly-through where a scene has it, since it goes to the hotspots.
5. **The games' clocks start with the visitor's first own move:** a key, drag or touch of their own presses the scene's restart
   (R), once, so the timed game counts from then. The fly-through and the tour don't count as a move.
6. **The build makes readable copies of the three scenes, and uses them** (step 5): the patches match the readable text, and
   the result is minified again for the plugin. The copies are written to `unminified/`, so the file read is the text patched.

## Which files are minified

| File | Minified |
|---|---|
| `City.html`, `jungle.html`, `Mars.html` | Their scripts: 75–88% of each file is one long line (up to 151 kB) |
| `aquatic/world.js` | 90%: Abyssal Garden's minified script, changed by hand (aquatic/PLAN.md), between readable code for the page |
| `aquatic/abyssal-garden.html` | The untouched download, kept for reference |
| `aquatic/flight.js`, `aquatic/assets.js`, all of `groundwater/`, and `world/*.js` | No: readable |

The three scenes' minified names (such as City's viewpoints `C1`, its camera state `_[r0]`) change whenever a scene is exported
again, so each patch has to find its place exactly once, or the build stops.

## The request, verbatim

> Create the Hotspots and Assets process for each of the 3 scenes. Add new assets. These will reside external to the source
> .html files.
> Also pull the world/groundwater and world/aquatic scenes into this Buzz plugin creation process as the first 2 episodes.
> Share the #flyThru control used by those two with all the others, and use the mouse pad and other interactions those two use
> for 1 and 2 finger (panning and zoom), double-click and all the better processes they use.
> Instead of icons at the top to move between scenes, add an "Episodes" tab to the left of the "Interaction" tab. Delete the
> world/index.md file.
> Add found assets to the groundwater and aquatic scenes that connect them to the other scenes. Link to the project/world/ with a
> "story" hash value to go to story=mars, story=canopy, story=meridian (add the story column in the goals list). Groundwater is
> story=cave and aquatic is story=kelp

Read as:

- "project/world/" is `/project/goals/world/`, the page that shows the plugin (`../cloudroot/project/goals/world/index.html`).
- "the goals list" is `../cloudroot/project/goals/world.csv`, which `js/world-goals.js` reads.
- "the 3 scenes" are City.html (meridian), jungle.html (canopy) and Mars.html (mars).

## The episodes

Each episode's story name becomes its id everywhere: in the plugin, in `#story=`, and in `world.csv`'s new Story column.

| # | story | Source | Title | Goal |
|---|---|---|---|---|
| 1 | cave | `../cloudroot/project/goals/world/groundwater/` | Groundwater | 0. Groundwater |
| 2 | kelp | `../cloudroot/project/goals/world/aquatic/` | Abyssal Garden | 14. Aquatic Life |
| 3 | canopy | `jungle.html` | Emerald Canopy | 12. Restoring Treecover |
| 4 | meridian | `City.html` | Neon Meridian | 20. High Speed Internet |
| 5 | mars | `Mars.html` | Mars | 21. More Livable Zones |

## Progress (2026-12-04)

Done: steps 1 to 5, 9, and 10 as far as the work goes. Steps 6 to 8 in part: the three scenes have the fly-through, the mouse
as in cave and kelp, named viewpoints as hotspots on a floorplan, and three assets each, drawn in the scene's own pass. Still
to do there: `through` paths, assets that move, and stopping all motion. `world/look.js` wasn't made: cave and kelp keep their
own handlers, and the scenes' is in `goals/scene.js`.

Changed from the plan while building it:
- The Episodes key is `P`, not `E`. E moves the camera up in every world.
- The scenes keep their key list (`#k`), with the new keys added, since it's the only list of their keys.
- The found things are their own module (`world/found.js`, `found.csv`), not part of `assets.js`. Each world draws their mesh
  in its own pass.
- The Episodes list leads with each story's name (Cave, Kelp...), with the goal below it.
- cave's title is "Cave on the Edge" and kelp's "Kelp Forest" (episodes.js). Abyssal Garden's credit stays.
- The scenes' hotspots, assets and floorplans are in this repo, `goals/<story>/`, beside their patches, not on the site.

## Where things stood before

- `build-goals.mjs` builds `goals-plugin/` from the three .html files and copies `plugin.js` to
  `../cloudroot/project/goals/world/goals-plugin.js`. `goals/nav.js` gives each scene the groundwater page's panel (Interaction
  and Goals tabs), its ten viewpoints as hotspots, portal icons, a tour, keys and tools.
- The three scenes are minified single files. Their camera, collisions and renderer aren't reachable from outside. jungle.html
  has a debug hook, `window.__j = { F, lookAt, POSES, ... }`, that's set only when a debug flag is on. City and Mars have none.
  No unminified sources were found next to them.
- groundwater and aquatic already have hotspots, assets, floorplans and the fly-through (`world/flythru.js`, `panels.js`,
  `assets.js`), built on their own distance fields. aquatic is Abyssal Garden (MIT), changed to start on its own.

## Step 1. Stories in the goals list

1. `world.csv` gets a third column, `Story`: `cave` for 0, `kelp` for 14, `canopy` for 12, `meridian` for 20, `mars` for 21,
   and blank for the rest.
2. `js/world-goals.js` reads it. A goal with a story links to `/project/goals/world/#story=<story>` instead of its folder. In the
   plugin, nav.js turns that link into travel to the episode, as it does for the three scenes now.
3. `build-goals.mjs` takes each episode's goal from the Story column, instead of the goal numbers in `SCENES`.

## Step 2. The world page and #story

1. `/project/goals/world/index.html` reads `#story=` when it loads and on `hashchange`, and opens that episode. With no story, it
   opens the one last seen (`goals-plugin.world`), or else cave.
2. Going to another episode inside the page changes the hash with `history.replaceState`, so the address can be shared.
3. The plugin gets the story from its host: the page passes it through a small addition to the stand-in host (`ctx.story`, and
   an event when it changes). In Buzz there's no hash, so it uses the last episode.
4. Delete `world/index.md`, and the page's `loadMarkdown("index.md", ...)` and `#readmeDiv`. It's tracked in the project repo, so
   its text (the Data Commons notes) stays in the repo's history.

## Step 3. groundwater and aquatic as episodes 1 and 2

The build bundles each one with esbuild, as it bundles nav.js now:

- **Entry:** groundwater's `world.js` (an ES module) and aquatic's `world.js` (a classic script that imports `flight.js`). Their
  dynamic imports (`flight.js`, `floorplan.js`) are bundled in.
- **Files:** `hotspots.csv`, `assets.csv` and `floorplan.svg` go in the bundle's files, answered by the same `fetch` stand-in as
  `world.csv`. `import.meta.url` is replaced with the bundled base URL, as it is for the goals modules.
- **Page:** the episode's `#fullscreen` markup from its index.html, without localsite's header and readme. Its CSS
  (`world.css`, `flythru.css`, `panels.css`, `world-goals.css`) goes in a `<style>`.
- **localsite:** without localsite there's no talk circle (`data-talk`) or voice widget. `registerPageTool` already has a
  stand-in in nav.js (WebMCP). `#flyThru` sits in the lower right of `#fullscreen` when there's no voice widget, as flythru.js
  already does.
- **License:** the Abyssal Garden MIT notice has to stay in the bundle. The build uses `legalComments: 'none'` now: change that
  for this bundle, or add the notice from `abyssal-garden-license.md` to its top, and check it's there.
- nav.js connects to the two through their own APIs (`window.GroundwaterWorld`, `window.AbyssWorld`), not the key presses it
  uses for the three scenes.

## Step 4. The Episodes tab

1. `world/panels.js` (CloudRoot, shared by all five) gets an `episodes` option: `{ list: [{ story, title, goal, color, icon }],
   here, go(story) }`. With it, the first icon's panel has three tabs: **Episodes**, Interaction, Goals.
2. Episodes lists the five as cards with the goal's icon and color, numbered, with "You're here" on the current one, and a
   "Tour all episodes" switch. It replaces the tour icon too.
3. In the plugin, `go` is nav.js's travel (the iris in the goal's color). On the site's own groundwater and aquatic pages, `go`
   opens `/project/goals/world/#story=<story>`.
4. Remove the portal icons and their separator from nav.js. The `[` `]`, `G` and `T` keys stay, and `E` opens Episodes.

## Step 5. Readable copies of the three scenes

The first stage of the build for City, jungle and Mars, before any patch:

source .html → pretty-print each script → remove what's discarded → apply the patches → minify again → the plugin

1. **Pretty-print.** esbuild's `transform` (no minify) prints each top-level script one statement to a line: City's goes from
   one 243 kB line to about 3,400 lines, jungle's to about 2,800 and Mars's to about 1,800, in well under a second. The names
   stay minified (`Ft`, `Zt`, `C1`): nothing can bring the original ones back. The behavior doesn't change, since it's parsed
   and printed again.
2. **Remove what's discarded**, in the markup: the title and subtitle (`#n h1`, `.sub`), the "Other worlds" footer (`#f`) and
   the key list (`#k`). Only elements the script doesn't look up are removed, and the build checks each one is there to remove.
   Elements the script uses when it starts (`#d`, `#o`, `#q`, `#s`, `#b`) stay, hidden, unless a patch also changes the lines
   that use them, as aquatic's did. nav.js presses `#d` to start a scene, so it stays. This replaces most of the CSS in nav.css
   that hides the intro now.
3. **Write it** to `unminified/City.html`, `unminified/jungle.html` and `unminified/Mars.html`, with a first line that says it's
   made by build-goals.mjs from its source and is overwritten by each build. These files are for reading and for writing the
   patches against. A change is made in a patch, not in them.
4. **Then** the patches (step 6) are applied to that text, the ring page is taken out as now (its pattern becomes
   `` NAME = `<!doctype ``, with spaces, after printing), and each script is minified again with esbuild, so the plugin stays
   about the size it is.

What this gives: the hook's places are found by reading code a statement to a line; a patch matches a few distinctive lines
instead of a fragment of a 151 kB line; an error or a patch that no longer matches points to a line; and when a scene is
exported again, comparing its old and new readable copies shows what moved, which is most of the work of fixing its patches.

## Step 6. #flyThru and the better interactions in all five

flyThru needs, from each world: `cam` (`x, y, z, yaw, pitch`, read and set each frame), `field(x, y, z)` (meters to the nearest
obstacle), `sample(i)` (a random open point), `leap` (put the camera somewhere at once), and `rest` (stop everything that moves).
For the three scenes that means getting at their insides. There are no unminified sources, so `build-goals.mjs` patches the
readable copy of each script (step 5; the .html files stay as they are):

- Each scene's patches are in `goals/<story>/patches.js`: a list of `{ find, replace, why }`, where `find` is an anchored
  pattern that has to match exactly once. A patch that matches zero or several times stops the build, naming the patch.
- They set `window.SceneHook = { cam, field, sample, leap, rest, views, gpu, onFrame, onDraw }` once the scene has loaded:
  its camera's state (City's `_[r0]`, `_[i0]`, `_[c0]`, `_[kt]`, `_[Ct]`; jungle's `F`), its viewpoints (`C1` in City, `POSES`
  in jungle), its collision or height function, and a call each frame and in its main pass.
- jungle already has most of this in its debug hook (`window.__j = { F, lookAt, POSES, ... }`): a patch that sets it always is
  the first step there.
- When a scene is exported again, its patches are fixed by finding the same places under their new names, comparing the old
  and new readable copies in `unminified/`.

`field` per scene: canopy and mars have ground to walk or fly over, so a height function and the tree trunks or rocks are enough.
meridian needs the buildings as boxes. Each is checked with `flight.map()`, which names the hotspots it has no way to.

The interactions, from groundwater and aquatic, made one shared module, `world/look.js` (from groundwater's `world.js`, around
its pointer and wheel handlers), used by all five:

| Input | Does |
|---|---|
| Drag (one finger, or the mouse) | Look around |
| Click | Mouse look (pointer lock). Click again, or Esc, to leave it |
| Two fingers on a trackpad, the wheel, or a pinch | Zoom, in mouse look, without scrolling the page |
| Double-click | Stop all motion (`rest`). Again to go on |
| Touch: hold | Move forward, and slide to steer. A second finger goes faster |
| W A S D, Q E, Shift | Move, down and up, faster |
| 1–9, 0 | Viewpoints (hotspots) |
| F | Fly-through on or off |
| M, H | Sound, stats |

In the three scenes, nav.js runs before the scene's own script, so it adds its listeners on `window` in the capture phase and
stops the scene's own drag, click and touch handlers (`stopImmediatePropagation`). It then moves the camera through the hook.

The fly-through and cinematic mode both fly the camera, so turning one on turns the other off. The scenes' games (the ring,
the lights, the cyborg hunt) keep running under either. Their clocks start with the visitor's first own move (Decided, 5).

## Step 7. Hotspots for the three scenes

Kept outside the .html files, in this folder:

```
goals/canopy/hotspots.csv  floorplan.svg  assets.csv  assets.js
goals/meridian/...
goals/mars/...
```

1. Start from each scene's ten viewpoints (their positions, from the hook), named for what they look at, as `to` hotspots.
2. Add `through` paths: canopy along the forest floor and through the canopy, meridian between the towers and under the
   skyways, mars through the canyons.
3. Draw each `floorplan.svg` from its `field` with `world/floorplan.js` (`trace`), as groundwater's was, and check the pins.
4. The fields are the ones in `world/README.md`. The build bundles these files with the episode.

## Step 8. Assets for the three scenes, and new ones

Each scene's `assets.csv` lists the kinds, and its `assets.js` has a drawing (SVG, for the panel) and a procedural mesh and
shader for each, like groundwater's log cabin and aquatic's animals. Added ones are kept in the browser (`<story>-assets`).

They're drawn in the scene's own render pass: the hook gives `gpu` (the device, the pass, the view-projection matrix, the depth
format, and the light and fog) and `onDraw`, as aquatic's world.js does for its animals. The assets are then hidden behind
buildings and trees, and lit like the scene. A second canvas over the scene couldn't hide them behind anything.

New assets, each about the episode's goal:

| Episode | Assets |
|---|---|
| canopy (treecover) | Sapling, tree-planting drone, toucan, jaguar, seed pod, canopy walkway |
| meridian (internet) | Delivery drone, hover car, 5G mast, fiber relay node, holographic billboard |
| mars (livable zones) | Habitat dome, rover, greenhouse, solar array, oxygen plant |

## Step 9. Found assets in cave and kelp that lead to the other episodes

Found assets are placed by the world, not by a person: they're always there, are listed in the hotspots panel under "Found", can
be flown to, and have a link. A new file in each world, `found.csv`:

`id,name,short,x,y,z,story,says`

| Episode | Found | Leads to |
|---|---|---|
| cave | A glowing fiber-optic cable along the cave wall | meridian |
| cave | Roots of a great tree reaching down to the water table | canopy |
| cave | A meteorite in the limestone | mars |
| cave | The spring's outflow, running toward the sea | kelp |
| kelp | A sunken satellite in the kelp | mars |
| kelp | A seafloor internet cable | meridian |
| kelp | A drifting mangrove seed pod | canopy |
| kelp | A freshwater seep from the rock | cave |

1. `world/assets.js` reads `found.csv` beside `assets.csv` and passes the rows on with the others, marked `found`, so they can't
   be removed or moved, and they aren't saved in the browser.
2. Their meshes and drawings go in `groundwater/assets.js` and `aquatic/assets.js`.
3. When the camera turns to one (flyThru's `sees`), or it's clicked in the panel, a card shows: "Found: a meteorite. Go to Mars:
   More Livable Zones". Its link is `/project/goals/world/#story=mars`. In the plugin, it travels to that episode instead.
4. On the site, groundwater's and aquatic's own pages get the found assets too, linking to the world page.

## Step 10. Documents

- AGENTS.md: the five episodes, the story names, the new files in `goals/<story>/`, and the hook.
- `../cloudroot/project/goals/world/README.md`: the Story column, `found.csv`, the `episodes` option of `worldPanels`, and
  `look.js`.

## Files

| File | What |
|---|---|
| `build-goals.mjs` | Readable copies and patches for the three scenes; episodes keyed by story; bundles groundwater and aquatic; the Abyssal Garden license kept |
| `unminified/City.html`, `jungle.html`, `Mars.html` (made by the build) | The readable copies the patches are written against |
| `goals/nav.js`, `nav.css` | No portal icons; the episodes for panels.js; the shared interactions; hooks to flyThru and assets |
| `goals/<story>/patches.js`, `hotspots.csv`, `floorplan.svg`, `assets.csv`, `assets.js` (new) | For canopy, meridian and mars: the hook, and their hotspots and assets |
| `../cloudroot/project/goals/world.csv` | The Story column |
| `../cloudroot/project/goals/js/world-goals.js` | Stories as links to the world page |
| `../cloudroot/project/goals/world/panels.js`, `panels.css` | The Episodes tab |
| `../cloudroot/project/goals/world/look.js` (new) | Drag, mouse look, zoom, double-click and touch, shared |
| `../cloudroot/project/goals/world/assets.js` | Found assets |
| `../cloudroot/project/goals/world/{groundwater,aquatic}/found.csv` (new), `assets.js` | The found assets and their meshes |
| `../cloudroot/project/goals/world/index.html` | `#story=`; no readme |
| `../cloudroot/project/goals/world/index.md` | Deleted |

## Order of work

Each part can be checked on its own, so it's built in this order:

1. Stories and the world page (steps 1, 2), and deleting `world/index.md`.
2. The Episodes tab (step 4), with the three scenes as they are now.
3. groundwater and aquatic as episodes 1 and 2 (step 3). The plugin then has all five.
4. Found assets in cave and kelp (step 9). These need nothing from the three scenes.
5. The readable copies (step 5). Then the hook for one scene, canopy first since jungle's debug hook has most of it, and its
   fly-through, interactions, hotspots and assets (steps 6 to 8). Then meridian and mars in the same way.
6. Documents (step 10).

## Rules that apply

- The source .html files aren't changed by the build, or by hand: the hooks are patches in `goals/<story>/patches.js`. The
  readable copies in `unminified/` are made by the build and aren't edited.
- CloudRoot: commit or push only when asked, and show what will be committed first. No AI attribution lines. No `npx wrangler
  deploy`. The dev server serves a new file only after it restarts.
- World code: WebGPU, no engine, everything procedural, no per-frame allocations, styles scoped to their own ids. The Abyssal
  Garden MIT notice stays.

## Checking

`npm run build:goals`, then the preview (`npm run preview:goals`) and http://cloudroot.localhost/project/goals/world/ for each
`#story=`. For each episode: the fly-through reaches every hotspot (the console names any it can't), the floorplan's pins match,
an asset of each kind can be added, moved and removed, each found asset's link goes to its episode, and the Episodes tab and the
interactions in the table above work with a mouse, a trackpad and touch.
