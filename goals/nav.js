/* The navigation build-goals.mjs adds to each episode of the Goals plugin, run in its page before the episode's own script.
   Bundled with the site's shared modules (../cloudroot/project/goals/world/panels.js, frame.js, csv.js, ../js/world-goals.js).

   In every episode:
   - window.GoalsEpisodes, which world/panels.js's Episodes tab uses: the five episodes, which one this is, going to another
     (an iris in its goal's color), and the tour of them all. The panel hands itself over through its attach().
   - The controls they all share (world/controls.js): the arrow keys as W, A, S and D.
   - Ways between them: the Episodes tab, the goals' squares (those with a story say "Fly in"), "Visualize", [ and ] keys, the
     tour, and the goals_travel and goals_tour tools for agents.
   - A card that names the episode's goal while it loads, the goals' files (world.csv, the icons, the worlds' .csv files) from
     the bundle (fetch() answers for BASE from FILES), and WebMCP for the panel's tools.
   In the three scenes (canopy, meridian, mars), which have no panel of their own:
   - No intro screen: once the scene has loaded, its start button is pressed for the visitor.
   - What cave and kelp have (scene.js): the fly-through and its controls, the mouse as there, the icons in the upper left
     (panels.js) with the hotspots (the scene's 1–0 viewpoints, goals/<story>/hotspots.csv) on its floorplan, and assets.
     The tour uses the fly-through there too.
   In cave and kelp, the world makes its own panel, with its fly-through, hotspots and assets, and the tour uses the fly-through.

   window.GOALS_BOOT = { world, from, tour, site } is set by the plugin before this runs. Travel asks the page around it for
   another episode: parent.postMessage({ buzzWorld: id, goalsFrom, goalsTour }). That's the plugin, or on the site, a scene's
   page in its goal's folder (world/conservation/canopy.js...), which opens that episode's page, and gives site: its origin. */
import CONFIG from "goals-config";
import { sceneWorld } from "./scene.js";
import { creatorButton, showCreator } from "ws-creators";
import { arrowKeys, stillClock } from "@goals/world/controls.js";

arrowKeys(); // in every episode, the arrow keys move as W, A, S and D do (world/controls.js)
stillClock(); // and the scene's frames are timed by the clock "Stop all motion" holds, from its first

const { base, episodes, order, files, tourSeconds } = CONFIG;
const boot = window.GOALS_BOOT || {}, site = boot.site || CONFIG.site; // where a goal without an episode opens
const here = episodes[boot.world] ? boot.world : order[0];
const ep = episodes[here], scene = ep.kind === "scene";
const next = (id, step = 1) => order[(order.indexOf(id) + step + order.length) % order.length];
const icon = (id) => files[episodes[id].icon] || "";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const goalLine = (e) => `Goal ${e.goal} · ${e.name}`;
const numbered = (id) => `Episode ${order.indexOf(id) + 1}: ${episodes[id].title}`;

// ---- The goals' files, from the bundle
const TYPES = { csv: "text/csv", svg: "image/svg+xml", css: "text/css" };
const realFetch = window.fetch.bind(window);
window.fetch = function (input, init) {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input?.url;
  if (url && url.startsWith(base)) {
    const path = url.slice(base.length).split(/[?#]/)[0], text = files[path];
    if (text == null) return Promise.resolve(new Response("Not in the Goals plugin: " + path, { status: 404 }));
    return Promise.resolve(new Response(text, { headers: { "content-type": TYPES[path.split(".").pop()] || "text/plain" } }));
  }
  return realFetch(input, init);
};
// panels.js registers its tools with localsite's registerPageTool. Here they go to the page around the episode, where it's the
// site's (same origin), so its talk circle can use them, and are taken off its list when the episode goes. Otherwise, as in
// Buzz, they go to the browser's agent (WebMCP), where there is one
const outer = (() => { try { return window.parent !== window && typeof window.parent.registerPageTool === "function" ? window.parent : null; } catch { return null; } })(), lent = new Set();
if (!window.registerPageTool) window.registerPageTool = outer ? (t) => { lent.add(t.name); outer.registerPageTool(t); } : (t) => { try { navigator.modelContext?.registerTool?.(t); } catch { /* not offered */ } };
if (outer) addEventListener("pagehide", () => { try { outer.pageTools = outer.pageTools.filter((t) => !lent.has(t.name)); } catch { /* gone */ } });

// ---- A scene's keys, and its state from body's classes (l loading, m menu, g playing, on started, cine cinematic)
const body = document.body, has = (c) => body.classList.contains(c);
// The scene's own tour: T where that's its own key (ownTour: economy, biodiversity), else its cinematic mode's C (canopy,
// meridian, mars, where T is pressed for them, so T is a scene's tour in every scene)
const TOUR_KEY = ep.ownTour ? "KeyT" : "KeyC";
function press(code) { for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })); }
const resume = () => { if (has("on") && has("m")) document.getElementById("d")?.click(); }; // out of the pause menu

// ---- The layer over the episode: the card, the iris, a toast and the tour's chip. In a scene, panels.js's icons and panel
// too (it's their "fullscreen"); in cave and kelp it goes in the world's own #fullscreen, which is in the page already.
const layer = document.createElement("div");
layer.className = "gn-layer";
layer.style.setProperty("--goal-color", ep.color);
if (scene) { layer.id = "fullscreen"; body.append(layer); } else (document.getElementById("fullscreen") || body).append(layer);
const make = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

// The card that names the goal while the episode loads, and for a moment after
const card = make("div", "gn-card gn-arrive", `<div class="gn-box"><div class="gn-icon" aria-hidden="true">${icon(here)}</div><p class="gn-goal">${esc(goalLine(ep))}</p><h2>${esc(ep.title)}</h2>`
  + `<p class="gn-from">Episode ${order.indexOf(here) + 1} of ${order.length}${episodes[boot.from] ? `, from ${esc(episodes[boot.from].title)}` : ""}</p>`
  + `<p class="gn-keys"><b>[</b> <b>]</b> other episodes · <b>P</b> episodes · <b>G</b> goals · <b>O</b> map/plans · <b>T</b> tour · <b>Shift T</b> all episodes</p></div>`);
card.setAttribute("role", "status");
layer.append(card);
requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove("gn-arrive"))); // from the last episode's color

const toast = make("p", "gn-toast"); toast.setAttribute("role", "status"); layer.append(toast);
let toastT = 0;
function say(text) { toast.textContent = text; toast.classList.add("gn-on"); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("gn-on"), 3200); }

// ---- The panel: a scene's own, made here, or the world's, which it hands over (attach)
let panels = null, flight = null;
const list = order.map((id) => ({ story: id, title: episodes[id].title, label: episodes[id].label, line: episodes[id].line, goal: episodes[id].goal, name: episodes[id].name, color: episodes[id].color, icon: base + episodes[id].icon }));
window.GoalsEpisodes = {
  list, here, site,
  go: (story, from) => travel(story, { from }),
  tour: { get on() { return touring; }, set(on) { tour(on); } },
  attach(p) { if (panels && scene) return; panels = p.panels; flight = p.flight || flight; addTools(); },
};

// ---- The scenes' creators (CONFIG.creators, from WorldSeasons' creators/creators.mjs): a logo on the right of each of their
// episodes in the Episodes tab, as WorldSeasons Spring's lists show it, the same button (src/creators.ts); pressed, its card
// opens over the episode. WorldSeasons Spring's build gives nav.js no creators: its bridge adds them there.
if (CONFIG.creators) {
  const { creators, by } = CONFIG.creators;
  const logos = () => {
    for (const b of document.querySelectorAll("#worldPanel ol.wp-episodes .wp-episode[data-story]")) {
      const c = creators[by[b.dataset.story]];
      if (c && !b.parentElement.querySelector(".wsc-logo-btn")) b.after(creatorButton(c, "wsc-small", document, (from) => showCreator(c, document.body, from)));
    }
  };
  new MutationObserver(logos).observe(document.documentElement, { subtree: true, childList: true });
  // and at the top of its scene's menu (#g, its Resume and cinematic mode, in canopy, meridian and mars), where its title was
  const c = creators[by[here]], g = document.getElementById("g");
  if (c && g) g.prepend(creatorButton(c, "wsc-menu", document, (from) => showCreator(c, document.body, from)));
}

// ---- Going to another episode: an iris in its goal's color, then the plugin swaps the page
let leaving = false;
function travel(id, { from, tour: keep = touring } = {}) {
  if (!episodes[id] || leaving) return false;
  if (id === here) { say(`You're in ${ep.title}`); return false; }
  leaving = true; clearInterval(tourTick);
  const e = episodes[id], r = from?.getBoundingClientRect?.(), x = r?.width ? r.left + r.width / 2 : innerWidth / 2, y = r?.height ? r.top + r.height / 2 : innerHeight / 2;
  const iris = make("div", "gn-iris", `<div class="gn-icon" aria-hidden="true">${icon(id)}</div><p class="gn-goal">${esc(goalLine(e))}</p><h2>${esc(e.title)}</h2>`);
  iris.style.setProperty("--goal-color", e.color); iris.style.setProperty("--x", x + "px"); iris.style.setProperty("--y", y + "px");
  layer.append(iris); panels?.hide();
  requestAnimationFrame(() => requestAnimationFrame(() => iris.classList.add("gn-open")));
  setTimeout(() => {
    if (window.parent !== window) window.parent.postMessage({ buzzWorld: id, goalsFrom: here, goalsTour: keep }, "*");
    else { leaving = false; iris.remove(); say("Open this episode in the Goals plugin to travel"); }
  }, 700);
  return true;
}
// The episode for "Visualize": the first checked goal with a story, or else the next episode
function visualize() {
  let checked = [];
  try { checked = JSON.parse(localStorage.getItem("goals.world_checked") || "[]") || []; } catch { /* storage blocked */ }
  return order.find((id) => id !== here && checked.includes(episodes[id].key)) || next(here);
}
// An episode's link: its page (world/<its goal's folder>/), or the world page at it (world/#story=)
const storyOf = (href) => {
  const m = /#(?:.*&)?story=([\w-]+)/.exec(href);
  if (m) return episodes[m[1]] ? m[1] : null;
  const f = /\/project\/goals\/world\/([\w-]+)\/(?:index\.html)?(?:[?#]|$)/.exec(href);
  return (f && order.find((id) => episodes[id].key === f[1])) || null;
};

// Links: the goals' squares (bundled URLs, an episode's to its folder), "Visualize", and anything else under BASE
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[href]");
  if (!a) return;
  if (a.classList.contains("goals-world-go")) { e.preventDefault(); travel(visualize(), { from: a }); return; }
  if (!a.href.startsWith(base)) return;
  e.preventDefault();
  const id = storyOf(a.href);
  if (id) travel(id, { from: a });
  else window.open(site + a.href.slice(base.length), "_blank", "noopener");
}, true);

// The goals' squares with an episode say so (Fly in, or You're here)
function markTiles() {
  for (const a of document.querySelectorAll("a.goals-world-link:not([data-gn])")) {
    a.dataset.gn = "";
    const id = storyOf(a.href), tile = a.closest(".goals-world-tile");
    if (!id || !tile) { a.target = "_blank"; continue; }
    tile.classList.add("gn-tile"); tile.style.setProperty("--goal-color", episodes[id].color);
    a.title = id === here ? `You're in ${episodes[id].title}` : `Fly to ${numbered(id)}`;
    if (id === here) tile.setAttribute("aria-current", "true");
  }
}
new MutationObserver(markTiles).observe(body, { childList: true, subtree: true });

// ---- The tour: each episode in turn, with the camera flying by itself (a scene's cinematic mode, a world's fly-through)
let touring = false, tourEnd = 0, tourTick = 0, started = false;
const chip = make("div", "gn-tour", `<span></span><button type="button" data-do="next">Next</button><button type="button" data-do="stop">Stop</button>`);
chip.hidden = true; chip.setAttribute("role", "status");
chip.querySelector("[data-do=next]").addEventListener("click", (e) => travel(next(here), { from: e.target, tour: true }));
chip.querySelector("[data-do=stop]").addEventListener("click", () => tour(false));
layer.append(chip);
const flying = () => (flight ? flight.on : has("cine"));
function fly(on) {
  if (scene) resume();
  if (flight) on ? flight.start() : flight.stop();
  else if (scene && has("cine") !== on) press(TOUR_KEY); // before the scene's fly-through is ready
}
function tour(on) {
  if (on && !started) { boot.tour = true; return; } // once the episode has started
  const was = touring;
  touring = !!on; chip.hidden = !touring;
  clearInterval(tourTick);
  if (was !== touring) panels?.refresh();
  if (!touring) return;
  fly(true);
  tourEnd = Date.now() + tourSeconds * 1000;
  let grace = Date.now() + 1500; // for the camera to take off
  const tick = () => {
    if (!flying() && Date.now() > grace && !leaving) { tour(false); say("Tour stopped"); return; } // the visitor took over
    const left = Math.max(0, Math.ceil((tourEnd - Date.now()) / 1000));
    chip.firstChild.textContent = `Tour · ${episodes[next(here)].title} in ${left}s`;
    if (!left) travel(next(here), { tour: true });
  };
  tick(); tourTick = setInterval(tick, 250);
}
function arrive() {
  if (started) return;
  started = true; card.classList.add("gn-play");
  setTimeout(() => card.classList.add("gn-gone"), 1800);
  if (boot.tour) setTimeout(() => tour(true), 1200);
}

// ---- Keys (O, the map, is world/panels.js's): [ and ] other episodes, P episodes, G goals, T the episode's own tour (a scene's cinematic mode, kelp's
// fly-through; the scene's own key where it has one: economy, biodiversity, cave), and Shift T the tour of all episodes,
// which the scene doesn't see. Ahead of the scene's own keys.
const typing = (t) => t?.closest?.("input, select, textarea, [contenteditable]");
addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
  // Stopped (a double-click): a tour's key (T, or B, Studio Square's Blizzard) lets motion go on and starts the tour anew,
  // ending one that was stopped part way, which the key would otherwise turn off
  if ((e.code === "KeyT" || e.code === "KeyB") && flight?.still) { flight.setStill(false); if (scene && has("cine")) press(TOUR_KEY); }
  const tab = (t) => { if (!panels) return; if (panels.open === "commands" && panels.tab === t) panels.hide(); else panels.show("commands", t); };
  if (e.code === "BracketLeft" || e.code === "BracketRight") travel(next(here, e.code === "BracketLeft" ? -1 : 1));
  else if (e.code === "KeyG") tab("goals");
  else if (e.code === "KeyP") tab("episodes");
  else if (e.code === "KeyT" && e.shiftKey) { e.stopImmediatePropagation(); tour(!touring); }
  else if (e.code === "KeyT" && !ep.ownTour) { if (scene) press("KeyC"); else if (flight) flight.on ? flight.stop() : flight.start(); }
}, true);
layer.addEventListener("keydown", (e) => { if (typing(e.target) || /^(Space|Enter|NumpadEnter|Tab|Arrow)/.test(e.code)) e.stopPropagation(); });

// ---- Commands, in the Interaction tab, and for agents
const titles = order.map((id) => episodes[id].title);
const episodeOf = (v) => { const s = String(v || "").toLowerCase(); return order.find((id) => id === s || episodes[id].key === s || episodes[id].title.toLowerCase() === s || episodes[id].name.toLowerCase() === s || String(order.indexOf(id) + 1) === s); };
let toolsAdded = false;
function addTools() {
  if (toolsAdded || !panels) return;
  toolsAdded = true;
  panels.tool({
    name: "goals_travel", description: `Go to another episode, each a goal's 3D world: ${order.map((id, i) => `${i + 1}. ${episodes[id].title} (${goalLine(episodes[id])})`).join(", ")}.`,
    inputSchema: { type: "object", properties: { world: { type: "string", enum: titles } }, required: ["world"] },
    execute: ({ world }) => { const id = episodeOf(world); if (!id) throw new Error(`There's no episode called ${world}`); return travel(id) ? `Going to ${episodes[id].title}` : `Already in ${ep.title}`; },
  }, "Go to an episode");
  panels.tool({
    name: "goals_tour", description: `Tour the episodes: each one for ${tourSeconds} seconds with the camera flying by itself, then the next.`,
    inputSchema: { type: "object", properties: { on: { type: "boolean" } }, required: ["on"] },
    execute: ({ on }) => { tour(on); return on ? "Touring the episodes" : "Tour stopped"; },
  }, "Tour the episodes");
}

if (scene) {
  // ---- The fly-through, the mouse, hotspots, floorplan and assets (scene.js), once the scene runs
  sceneWorld({ here, ep, layer, base, files, say, press, ready: (w) => {
    flight = w.flight; panels = w.panels; addTools();
    sceneMenu();
    const view = (i) => { if (!(i >= 0 && i < w.hotspots.filter((s) => s.view).length)) return false; if (touring) tour(false); flight.stop(); resume(); w.pose(i); return true; };
    panels.tool({
      name: here + "_viewpoint", description: `Go to one of ${ep.title}'s viewpoints (its keys 1–9 and 0).`,
      inputSchema: { type: "object", properties: { viewpoint: { type: "string", enum: w.hotspots.filter((s) => s.view).map((s) => String(s.view)) } }, required: ["viewpoint"] },
      execute: ({ viewpoint }) => { if (!view(Number(viewpoint) - 1)) throw new Error("There's no such viewpoint"); return `At viewpoint ${viewpoint}`; },
    }, "Viewpoint");
    panels.tool({
      name: here + "_cinematic", description: `Turn ${ep.title}'s cinematic mode on or off: the camera follows the scene's own shots.`,
      inputSchema: { type: "object", properties: { on: { type: "boolean" } }, required: ["on"] },
      execute: ({ on }) => { if (touring) tour(false); flight.stop(); resume(); if (has("cine") !== !!on) press(TOUR_KEY); return on ? "Cinematic mode" : "Cinematic mode off"; },
    }, "Cinematic mode");
    panels.tool({ name: here + "_music", description: `Turn ${ep.title}'s music on or off (N).`, inputSchema: { type: "object", properties: {} }, execute: () => { press("KeyN"); return "Music switched"; } }, "Music on or off");
    panels.tool({ name: here + "_sound", description: `Turn all of ${ep.title}'s sound on or off (M).`, inputSchema: { type: "object", properties: {} }, execute: () => { press("KeyM"); return "Sound switched"; } }, "All sound on or off");
    Object.assign(window.GoalsEpisodes, { view: (n) => view(Number(n) - 1), field: w.field, floorplan: w.floorplan, camera: w.camera, flight });
    if (has("cine")) layer.classList.add("gn-cine");
    if (touring) fly(true); // a tour that began in the scene's cinematic mode goes on in the fly-through
  } });

  // ---- The scene's own menu (pause, cinematic mode, detail and its keys: canopy, meridian and mars, whose ≡ is #o), from an
  // icon after the panel's, as Heritage Grove's and Studio Square's (their patches') and cave's water icon: it opens the menu,
  // and closes it again. Its ≡, in the upper right, would be under the page's own column there.
  function sceneMenu() {
    const own = document.getElementById("o"); if (!own || !panels?.icons) return;
    own.style.display = "none";
    const b = document.createElement("button"); b.type = "button"; b.id = "scene-menu"; b.className = "world-icon";
    b.title = "Menu: cinematic mode, detail and keys (Esc)"; b.setAttribute("aria-label", b.title);
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';
    b.addEventListener("click", () => {
      if (has("m")) { noLock(() => document.getElementById("d")?.click()); return; } // its Resume, without mouse look
      if (touring) tour(false);
      panels.hide?.(); flight?.stop(); own.click();
    });
    const sync = () => b.setAttribute("aria-expanded", String(has("m")));
    new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ["class"] }); sync();
    panels.icons.append(b);
  }
  // A scene's button pressed for the visitor without its pointer lock (mouse look), which its Resume asks for
  function noLock(f) {
    const P = Element.prototype, lock = P.requestPointerLock;
    P.requestPointerLock = function () { return Promise.resolve(); };
    try { f(); } finally { P.requestPointerLock = lock; }
  }

  // ---- The scene's start, without its intro screen
  let pressed = false, wasCine = false;
  const changed = () => {
    if (!pressed && has("m") && !has("e")) { pressed = true; document.getElementById("d")?.click(); }
    if (has("on")) arrive();
    layer.classList.toggle("gn-cine", has("cine"));
    if (has("cine") && flight?.on) flight.stop(); // the scene's cinematic mode has the camera
    if (has("cine") && !wasCine && flight?.still) flight.setStill(false); // a tour started (a key, its menu's buttons): motion goes on
    wasCine = has("cine");
  };
  new MutationObserver(changed).observe(body, { attributes: true, attributeFilter: ["class"] });
  changed();
} else {
  // ---- cave and kelp: started once the world's ready (window.GroundwaterWorld or AbyssWorld)
  const wait = () => { const api = window[ep.api]; if (!api?.ready) return setTimeout(wait, 50); api.ready.then(arrive, () => card.classList.add("gn-gone")); };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", wait); else wait();
}

Object.defineProperties(window.GoalsEpisodes, Object.getOwnPropertyDescriptors({ travel: (w) => travel(episodeOf(w) || w), get panels() { return panels; } }));
