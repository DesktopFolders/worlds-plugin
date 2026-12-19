/* What the three scenes (canopy, meridian, mars) get that cave and kelp have: the fly-through and its controls (world/flythru.js),
   the mouse as there (drag to look, a click for mouse look, the wheel or two fingers to zoom in it), a double-click to stop
   all motion (world/controls.js stillClock: the scene's clock stands, and another double-click lets it go), its tour or
   cinematic mode handing the camera to the fly-through, where it is, when the view is clicked or dragged, the floorplan with the
   hotspots on it, and things to add (world/assets.js, scene-assets.js), drawn in the scene's own pass, with trees and
   whatever else is asked for as solids that move (world/added.js, world/trees.csv), looked over and refined on the developer's
   computer from pictures of them taken here (portrait).

   The scene hands over its insides through window.SceneHook, from the patches in goals/<story>/patches.js:
     sdp(x, y, z)  its rock's or buildings' density: above 0 is solid, about a meter either way
     step(dt)      called each frame instead of its own walking or flying: true while the fly-through has the camera
     draw(pass)    called at the end of its main render pass
     ready(h)      once it runs: h is { F, X, Y, Z, YAW, PITCH, V, poses, look, canvas, U, device, format, depth, samples(),
                   zoom(k), tan0 (its field of view's half, as a tangent, at zoom 1), menu(), cine(), bounds: { r, y0, y1 }, walk?, sound?, music? } (goals/patch.js). sound is { muted(), mute() }:
                   whether all its sound is off, and its M key, which turns it on or off. music is { on(), toggle() }:
                   whether its music plays (within its sound), and its N key, in the scenes with music apart from the rest
   and it can call, once ready:
     gpu(g)        when it had to get a new GPU device, since a device can be lost at any time (a driver reset, the browser's GPU
                   process restarting): g is { device }, and format, depth or samples() if they changed. What's drawn here
                   is made again with it. Until then the scene shouldn't call draw with a pass of the new device's
   Nothing is allocated per frame. */
import { flyThru } from "@goals/world/flythru.js";
import { parseCsv, hotspotsFrom } from "@goals/world/csv.js";
import { worldPanels } from "@goals/world/panels.js";
import { worldAssets, worldTools } from "@goals/world/assets.js";
import { addedShapes, shapeLayer, shapeTool, portraitOf } from "@goals/world/added.js";
import { meshOf, DRAWINGS } from "./scene-assets.js";
import { stillClock, fast, FAST, turnWith } from "@goals/world/controls.js";

const { sin, cos, abs, min, max, hypot, random, atan2, sqrt, floor, ceil } = Math;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const STEP = 1.5; // the field's cells, in meters

export function sceneWorld({ here, ep, layer, base, files, say, press, ready }) {
  const TOUR_KEY = ep.ownTour ? "KeyT" : "KeyC"; // its own tour's key (its cinematic mode's C in canopy, meridian and mars)
  const clock = stillClock(); // the page's clock, which a double-click holds, and Shift speeds up during a tour
  let h = null, flight = null, B = null, assetsNow = null, flat = null, posing = null, grab = null;
  const hook = window.SceneHook = { sdp: null, step: () => false, draw: () => {}, ready: (insides) => { h = insides; B = h.bounds; begin().catch((e) => console.error("Goals scene", e)); }, gpu: (g) => renew(g) };

  // ---- Its sound's level, for the fly-through's sound button: everything the scene plays goes to its AudioContext's
  // destination, which here is a gain in front of the real one. The scene makes its contexts once it starts, after this.
  const loud = { level: 1, outs: [] };
  if (window.AudioContext) window.AudioContext = class extends window.AudioContext {
    constructor(...a) { super(...a); this.out = super.createGain(); this.out.gain.value = loud.level; this.out.connect(super.destination); loud.outs.push(this.out); }
    get destination() { return this.out || super.destination; }
  };

  // ---- The field: meters to what's solid. The scene's density only says so within a meter, so a coarser field is made
  // from it as the scene starts: from each cell in the open to the nearest solid one.
  let far = null, NX = 0, NY = 0, NZ = 0, X0 = 0, Y0 = 0, Z0 = 0;
  async function makeField() {
    X0 = Z0 = -B.r; Y0 = B.y0 - STEP; NX = NZ = ceil(2 * B.r / STEP) + 1; NY = ceil((B.y1 - B.y0) / STEP) + 3;
    const sdp = hook.sdp, XY = NX * NY; far = new Float32Array(XY * NZ);
    for (let z = 0; z < NZ; z++) {
      for (let y = 0, q = XY * z; y < NY; y++) for (let x = 0; x < NX; x++, q++) far[q] = sdp(X0 + x * STEP, Y0 + y * STEP, Z0 + z * STEP) > -.9 ? 0 : 99;
      if (z % 12 === 11) await new Promise((r) => setTimeout(r)); // the page goes on meanwhile
    }
    spread(far);
  }
  function spread(f) { // distances over the grid from the cells that are 0, in two passes
    const XY = NX * NY, a = STEP, b = STEP * 1.4142, c = STEP * 1.7321, near = [];
    for (let z = -1; z <= 0; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const o = x + NX * y + XY * z; if (o < 0) { const n = abs(x) + abs(y) + abs(z); near.push([o, n === 1 ? a : n === 2 ? b : c]); } }
    const O = Int32Array.from(near, (n) => n[0]), D = Float32Array.from(near, (n) => n[1]), N = O.length;
    for (let z = 1; z < NZ - 1; z++) for (let y = 1; y < NY - 1; y++) for (let q = 1 + NX * y + XY * z, e = q + NX - 2; q < e; q++) { let d = f[q]; if (!d) continue; for (let i = 0; i < N; i++) { const t = f[q + O[i]] + D[i]; if (t < d) d = t; } f[q] = d; }
    for (let z = NZ - 2; z > 0; z--) for (let y = NY - 2; y > 0; y--) for (let q = NX - 2 + NX * y + XY * z, e = q - NX + 2; q > e; q--) { let d = f[q]; if (!d) continue; for (let i = 0; i < N; i++) { const t = f[q - O[i]] + D[i]; if (t < d) d = t; } f[q] = d; }
  }
  function at3(x, y, z) {
    const a = clamp((x - X0) / STEP, 0, NX - 1.01), b = clamp((y - Y0) / STEP, 0, NY - 1.01), c = clamp((z - Z0) / STEP, 0, NZ - 1.01), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, XY = NX * NY, q = i + NX * j + XY * k;
    const p = (o) => far[o] + (far[o + 1] - far[o]) * u, l0 = p(q) + (p(q + NX) - p(q)) * v, l1 = p(q + XY) + (p(q + XY + NX) - p(q + XY)) * v;
    return l0 + (l1 - l0) * w;
  }
  /** Meters to the nearest solid thing, negative inside one or out of bounds */
  function field(x, y, z) {
    let d = min(B.r - hypot(x, z), y - B.y0, B.y1 - y);
    if (d < 0) return d;
    let c = at3(x, y, z) - .75;
    if (c < 2.4) { const f = -hook.sdp(x, y, z); c = f < .97 ? f : max(c, .97); } // close by, the scene's own, which is finer
    return c < d ? c : d;
  }
  /** The ground below a point in the open, or null */
  function ground(x, z, from) {
    if (hypot(x, z) > B.r - 8) return null;
    let y = min(from, B.y1); const low = B.y0 - 8; // the camera's lowest is its eye's height over the ground
    while (y > low && hook.sdp(x, y, z) > -.2) y -= 1; // out of what's overhead
    for (; y > low; y -= .4) if (hook.sdp(x, y, z) > 0) { let a = y, b = y + .4; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (hook.sdp(x, m, z) > 0) a = m; else b = m; } return b; }
    return null;
  }

  // ---- The camera, as the flight has it
  const cam = {
    get x() { return h.F[h.X]; }, set x(v) { h.F[h.X] = v; }, get y() { return h.F[h.Y]; }, set y(v) { h.F[h.Y] = v; }, get z() { return h.F[h.Z]; }, set z(v) { h.F[h.Z] = v; },
    get yaw() { return h.F[h.YAW]; }, set yaw(v) { h.F[h.YAW] = v; }, get pitch() { return h.F[h.PITCH]; }, set pitch(v) { h.F[h.PITCH] = v; },
  };
  const still = () => { for (const i of h.V) h.F[i] = 0; };
  const look = (p, at) => { h.look(p[0], p[1], p[2], at[0], at[1], at[2]); still(); };
  const pose = (i) => { const p = h.poses[i]; if (p) { h.look(...p); still(); } };
  // The scene's tour (its cinematic mode) ends with the camera where it is: a scene that puts it back where it was before
  // (as canopy, meridian and mars do) has it put here again, and one that takes the pointer for mouse look as it ends (as
  // they do too) doesn't, since what ended it (a click, a drag, a key) is the fly-through's or walking
  const endTour = () => {
    if (!h.cine()) return;
    const keep = [cam.x, cam.y, cam.z, cam.yaw, cam.pitch], E = Element.prototype, lock = E.requestPointerLock;
    E.requestPointerLock = () => Promise.resolve();
    try { press(TOUR_KEY); } finally { E.requestPointerLock = lock; }
    [cam.x, cam.y, cam.z, cam.yaw, cam.pitch] = keep; still();
  };

  async function begin() {
    await makeField();
    const taken = [];
    const sample = () => { // a point at random in the open, more of them low
      for (let n = 0; n < 40; n++) {
        const t = random() * 6.283, r = sqrt(random()) * (B.r - 12), p = [cos(t) * r, B.y0 + 2 + random() ** 1.7 * (B.y1 - B.y0 - 4), sin(t) * r];
        if (field(...p) < 2.5 || taken.some((o) => hypot(o[0] - p[0], (o[1] - p[1]) * 1.6, o[2] - p[2]) < 10)) continue;
        taken.push(p); return p;
      }
      return null;
    };
    const takeOff = () => { pose(floor(random() * h.poses.length)); flight.start(); };
    flight = flyThru({
      fullscreen: layer, cam, field, sample,
      escape: () => { flight.stop(); takeOff(); },
      changed: (on) => { if (on) { endTour(); h.walk?.(false); still(); } },
      sees: (s) => { if (s.says) say(s.says[0].toUpperCase() + s.says.slice(1)); },
      rest: clock.rest, // a double-click (click() below), or the button beside the play button: everything stops
      leap: (p, at, s) => { if (s.view) pose(s.view - 1); else look(p, at); flight.hold(); if (s.says) say(s.says[0].toUpperCase() + s.says.slice(1)); },
      // its sound button (M), with the level on its slider
      sound: h.sound && {
        name: "sound", get on() { return !h.sound.muted(); },
        play(on) { if (on === !h.sound.muted()) return; try { h.sound.mute(); } catch { /* before its sound has started */ } if (on) for (const o of loud.outs) o.context.resume(); },
        get level() { return loud.level; }, set level(l) { loud.level = l; for (const o of loud.outs) o.gain.setTargetAtTime(l, o.context.currentTime, .05); },
        // its music apart from its other sounds (N), for the scene_music tool (flythru.js)
        music: h.music && { get on() { return !!h.music.on(); }, play(on) { if (on !== !!h.music.on()) h.music.toggle(); } },
      },
    });
    hook.step = (dt) => { if (posing) { h.zoom(posing.zoom); return true; } flight.step(dt); h.zoom(flight.zoom); return flight.on; };

    // The hotspots: goals/<story>/hotspots.csv, where a row with a view is one of the scene's viewpoints (its keys 1–0)
    const url = `${base}/goals/${here}/`, csv = parseCsv(files[`/goals/${here}/hotspots.csv`] || "").filter((r) => r.name);
    const rows = hotspotsFrom(csv).map((r, i) => ({ ...r, view: Number(csv[i].view) || 0 })).filter((r) => !r.view || h.poses[r.view - 1]);
    const views = h.poses.map((_, i) => ({ name: `Viewpoint ${i + 1}`, short: String(i + 1), view: i + 1 }));
    const hotspots = [...rows.filter((r) => !r.view), ...views.map((v) => ({ ...v, ...rows.find((r) => r.view === v.view) }))].map((s) => (s.view ? fromPose(s) : s));
    const lost = flight.map(hotspots);
    if (lost.length) console.warn(`${here}: no way to fly to ${lost.join(", ")}`);

    // ---- What can be added
    const kinds = {}, solidOf = (a) => (a.kind.keep === "open" ? null : { at: a.at, r: 2 * a.kind.scale });
    const trees = "/project/goals/world/trees.csv", added = await addedShapes({ world: here, url: files[trees] ? base + trees : null, bed: "ground" }).catch((e) => { console.warn(here, e.message); return null; });
    if (added) { layerOf = () => shapeLayer({ gpu: { device: h.device, format: h.format, depth: h.depth, samples: h.samples }, field, ground }); flat = layerOf(); }
    const assets = files[`/goals/${here}/assets.csv`] ? await worldAssets({ world: here, url: url + "assets.csv", flight, spot: (k, at, skip) => spotFor(k, at, skip), drawing: (id) => DRAWINGS[id] || added?.drawing(id) || "", changed: (list) => { shown = [list, kinds]; show(list, kinds); flat?.show(list); }, solid: solidOf, more: added?.kinds }).catch((e) => { console.warn(here, e.message); return null; }) : null;
    assetsNow = assets;
    for (const k of assets?.kinds || []) kinds[k.id] = meshOf(k.id);
    assets?.begin();

    const panels = worldPanels({ fullscreen: layer, world: here, title: ep.title, flight, camera: () => [cam.x, cam.y, cam.z, cam.yaw], hotspots, plan: url + "floorplan.svg", assets, episodes: here });
    worldTools({ world: here, what: ep.title, tool: panels.tool, flight, hotspots, assets, panels });
    shapeTool({ world: here, what: ep.title, tool: panels.tool, assets, added, panels, render: added && portrait, say });
    mouse();
    // The keys that turn (W A S D by default, or the arrows swapped: world/controls.js keyMode) turn and tilt the camera in
    // place. Like dragging, that takes the camera from the fly-through and the tour, where it is
    turnWith((yaw, pitch) => {
      if (h.menu()) return;
      if (flight.on) flight.stop();
      endTour();
      cam.yaw += yaw; cam.pitch = clamp(cam.pitch + pitch, -1.5, 1.5); flight.hold();
    });
    ready({ flight, panels, hotspots, field, floorplan, pose, camera: () => [cam.x, cam.y, cam.z, cam.yaw, cam.pitch] });
  }

  // ---- A picture of something added, for its review (world/added.js portraitOf): the camera is posed for each view, and the
  // canvas read a few frames later, in the frame, once the scene has drawn it (grab, from hook.draw): between frames a WebGPU
  // canvas reads as empty. Then the camera is put back, and the flight goes on
  const frames = (n) => new Promise((done) => { const late = setTimeout(done, 2000), f = () => { if (--n > 0) requestAnimationFrame(f); else { clearTimeout(late); done(); } }; requestAnimationFrame(f); });
  const drawn = (take) => new Promise((done) => { const late = setTimeout(() => { grab = null; done(); }, 2000); grab = () => { clearTimeout(late); take(); done(); }; });
  async function sheet(views, { cols = 4, w = 480, h: th = 270, zoom = 1, size = 0 } = {}) { // zoomed so all of it fits, size meters across
    const out = document.createElement("canvas"), x = out.getContext("2d"), c = h.canvas; out.width = cols * w; out.height = ceil(views.length / cols) * th;
    for (const [i, [p, at]] of views.entries()) {
      posing = { zoom: size ? clamp(hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) * (h.tan0 || .6) / (size * .62), .5, zoom) : zoom };
      look(p, at); await frames(3); await drawn(() => { const s = min(c.width / w, c.height / th); x.drawImage(c, (c.width - w * s) / 2, (c.height - th * s) / 2, w * s, th * s, (i % cols) * w, floor(i / cols) * th, w, th); }); }
    return out;
  }
  async function portrait(a) {
    const was = flight.on, keep = [cam.x, cam.y, cam.z, cam.yaw, cam.pitch];
    flight.stop(); if (h.cine()) press(TOUR_KEY);
    try { posing = { zoom: 1 }; return await portraitOf(a, { flat, field, sheet }); }
    finally { posing = null; [cam.x, cam.y, cam.z, cam.yaw, cam.pitch] = keep; still(); if (was) flight.start(); }
  }

  // A viewpoint as a hotspot: flown to, looking where it looks, and pinned where it is
  function fromPose(s) {
    const p = h.poses[s.view - 1], d = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], l = hypot(...d) || 1;
    const f = (t) => field(p[0] + d[0] / l * t, p[1] + d[1] / l * t, p[2] + d[2] / l * t);
    let t0 = 1; while (t0 < 300 && f(t0) < 0) t0 += 1; // one above the field's bounds (an aerial view) looks in from there
    let t = t0; while (t < t0 + 29 && f(t) > .5) t += 1;
    const k = t0 + (t - t0) * .9 - .1 * (t0 === 1); // nine tenths of the way to what it looks at (from where it's in bounds)
    const at = [p[0] + d[0] / l * k, p[1] + d[1] / l * k, p[2] + d[2] / l * k];
    return { kind: "to", says: s.says || `the scene's viewpoint ${s.view % 10} (key ${s.view % 10})`, distance: clamp((t - t0 + 1) * .8, 6, 24), range: 80, ...s, at, look: at, pin: s.pin || [p[0], p[2]] };
  }

  // Where something added fits: on the ground, or in the open (its kind's keep), near a place on the floorplan or else in view
  function spotFor(kind, at, skip) {
    const onGround = kind.keep !== "open", others = (assetsNow?.placed() || []).filter((a) => a !== skip && a.on);
    const fits = (x, z, y0) => {
      if (hypot(x, z) > B.r - 10 || (onGround && others.some((a) => hypot(a.at[0] - x, a.at[2] - z) < 2.2 * max(1, a.kind.scale, kind.scale)))) return null; // not on another
      if (onGround) {
        const y = ground(x, z, y0); if (y == null) return null;
        for (let i = 0; i < 4; i++) { const g = ground(x + cos(i * 1.57) * 1.2, z + sin(i * 1.57) * 1.2, y + 2.5); if (g == null || abs(g - y) > .9) return null; }
        return hook.sdp(x, y + 1.6, z) < -.8 && hook.sdp(x, y + 3, z) < -.8 ? [x, y, z] : null; // room over it
      }
      let best = null, most = 3; for (let y = y0 ?? B.y1 - 4; y > B.y0 + 2; y -= 1.5) { const d = field(x, y, z); if (d > most) { best = [x, y, z]; most = d + .5; } } return best;
    };
    const facing = (p) => [...p, atan2(cam.x - p[0], -(cam.z - p[2])) + (random() - .5) * .6]; // turned to the camera, more or less
    if (at) { for (let r = 0; r < 24; r += 1.5) for (let i = 0; i < (r ? 12 : 1); i++) { const p = fits(at[0] + cos(i * .5236) * r, at[1] + sin(i * .5236) * r, cam.y + 20); if (p) return facing(p); } return null; }
    for (let d = max(onGround ? 6 : 9, kind.distance * .7); d < 50; d += 2.5) for (const turn of [0, .15, -.15, .32, -.32, .5, -.5]) {
      const x = cam.x + sin(cam.yaw + turn) * d, z = cam.z - cos(cam.yaw + turn) * d;
      let p = null;
      if (onGround) p = fits(x, z, cam.y + 4);
      else { const y = cam.y + Math.tan(clamp(cam.pitch, -.6, .6)) * d; for (let up = 0; up < 9 && !p; up += 1.5) if (field(x, y + up, z) > 3 && hypot(x, z) < B.r - 10 && !others.some((a) => hypot(a.at[0] - x, a.at[1] - y - up, a.at[2] - z) < 3)) p = [x, y + up, z]; }
      if (!p || abs(atan2(p[1] + .5 - cam.y, d) - cam.pitch) > .5) continue; // in view, not above or below it
      let seen = true; for (let s = 2; s < d - 2 && seen; s += 1) { const q = s / d; seen = field(cam.x + (p[0] - cam.x) * q, cam.y + (p[1] + 1 - cam.y) * q, cam.z + (p[2] - cam.z) * q) > 0; }
      if (seen) return facing(p);
    }
    return null;
  }

  // ---- Drawing them, in the scene's own pass: its view and projection (U[0..15], reverse depth), its formats and samples
  let pipe = null, group = null, vb = null, uBuf = null, count = 0, samples = 0, mesh = new Float32Array(0);
  let layerOf = null, shown = null; // makes flat, and what's shown: the list of what was added, and its kinds' meshes
  /** The scene has a new GPU device: everything made with the last one went with it, so it's made again, with what was added */
  function renew(g) {
    if (!h) return;
    for (const k of ["device", "format", "depth", "samples"]) if (g[k]) h[k] = g[k];
    pipe = group = vb = uBuf = null; flat = layerOf && layerOf();
    if (shown) { show(...shown); flat?.show(shown[0]); }
  }
  // ep.light: { dir, sun, sky, fog: [r, g, b, density] }, from SOURCES in build-goals.mjs
  const U = new Float32Array(36), light = ep.light || {}, dir = light.dir || [.4, .8, .3], dl = hypot(...dir);
  const LIGHT = Float32Array.of(dir[0] / dl, dir[1] / dl, dir[2] / dl, 0, ...(light.sun || [1, .95, .85]), 0, ...(light.sky || [.35, .4, .45]), 0, ...(light.fog || [.3, .35, .4, .004]));
  function show(list, kinds) {
    let n = 0; for (const a of list) n += kinds[a.id]?.length || 0;
    if (mesh.length < n) mesh = new Float32Array(n);
    let o = 0;
    for (const a of list) {
      const m = kinds[a.id]; if (!m) continue;
      const s = a.kind.scale, c = cos(a.yaw), sn = sin(a.yaw), lift = a.kind.keep === "open" ? .4 * sin(a.seed * 6.28) : 0;
      for (let i = 0; i < m.length; i += 10, o += 10) {
        const x = m[i] * s, y = m[i + 1] * s, z = m[i + 2] * s;
        mesh[o] = a.at[0] + x * c - z * sn; mesh[o + 1] = a.at[1] + y + lift; mesh[o + 2] = a.at[2] + x * sn + z * c;
        mesh[o + 3] = m[i + 3] * c - m[i + 5] * sn; mesh[o + 4] = m[i + 4]; mesh[o + 5] = m[i + 3] * sn + m[i + 5] * c;
        for (let k = 6; k < 10; k++) mesh[o + k] = m[i + k];
      }
    }
    count = o / 10;
    if (!h || !count) return;
    if (!vb || vb.size < o * 4) { vb?.destroy(); vb = h.device.createBuffer({ size: max(o * 4, 4096) * 2, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }); }
    h.device.queue.writeBuffer(vb, 0, mesh, 0, o);
  }
  const WGSL = `struct U { vp: mat4x4f, eye: vec4f, dir: vec4f, sun: vec4f, sky: vec4f, fog: vec4f };
@group(0) @binding(0) var<uniform> u: U;
struct O { @builtin(position) p: vec4f, @location(0) n: vec3f, @location(1) k: vec4f, @location(2) w: vec3f };
@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) k: vec4f) -> O { var o: O; o.p = u.vp * vec4f(p, 1.); o.n = n; o.k = k; o.w = p; return o; }
@fragment fn fs(i: O) -> @location(0) vec4f {
  let n = normalize(i.n); let up = n.y * .5 + .5;
  var c = i.k.rgb * (u.sun.rgb * max(dot(n, u.dir.xyz), 0.) + u.sky.rgb * (.35 + .65 * up));
  if (i.k.w > 0.) { c = i.k.rgb * i.k.w * (1.1 + .25 * sin(u.eye.w * 3. + i.w.x)); }
  let f = 1. - exp(-distance(i.w, u.eye.xyz) * u.fog.w);
  return vec4f(mix(c, u.fog.rgb, f), 1.);
}`;
  hook.draw = (pass) => {
    clock.rate = h && fast() && h.cine() ? FAST : 1; // Shift held: its tour (and all that moves in it) goes faster
    if (grab) { const g = grab; grab = null; queueMicrotask(g); } // once the scene's frame is sent
    if (!h || !(count || flat?.count)) return;
    for (let i = 0; i < 16; i++) U[i] = h.U[i];
    U[16] = h.U[32]; U[17] = h.U[33]; U[18] = h.U[34]; U[19] = h.U[35];
    for (let i = 0; i < 16; i++) U[20 + i] = LIGHT[i];
    flat?.draw(pass, U);
    if (!count) return;
    if (!pipe || samples !== h.samples()) {
      samples = h.samples(); const d = h.device, mod = d.createShaderModule({ code: WGSL });
      uBuf ||= d.createBuffer({ size: U.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      pipe = d.createRenderPipeline({
        layout: "auto",
        vertex: { module: mod, entryPoint: "vs", buffers: [{ arrayStride: 40, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }, { shaderLocation: 1, offset: 12, format: "float32x3" }, { shaderLocation: 2, offset: 24, format: "float32x4" }] }] },
        fragment: { module: mod, entryPoint: "fs", targets: [{ format: h.format }] },
        primitive: { topology: "triangle-list", cullMode: "none" },
        depthStencil: { format: h.depth, depthWriteEnabled: true, depthCompare: "greater" },
        multisample: { count: samples },
      });
      group = d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uBuf } }] });
    }
    h.device.queue.writeBuffer(uBuf, 0, U);
    pass.setPipeline(pipe); pass.setBindGroup(0, group); pass.setVertexBuffer(0, vb); pass.draw(count);
  };

  // ---- The mouse, as in cave and kelp: drag to look, a click for mouse look (and another to leave it), the wheel to zoom in it
  function mouse() {
    const cv = h.canvas; let drag = false, moved = 0, px = 0, py = 0, was = false;
    const lock = () => { if (document.pointerLockElement === cv) document.exitPointerLock(); else try { cv.requestPointerLock()?.catch?.(() => {}); } catch { /* not allowed here */ } };
    // During its tour, the view clicked or dragged is the fly-through's from there, as in kelp: a click is where it goes
    const takeOver = () => { if (h.cine() && !flight.on) flight.start(); };
    const click = () => flight.click(lock, takeOver); // not a double-click's: that stops all motion, its tour's too, where it is
    addEventListener("pointerdown", (e) => {
      if (e.target !== cv || e.pointerType === "touch" || e.button) return;
      was = document.pointerLockElement === cv; if (was) return;
      drag = true; moved = 0; px = e.clientX; py = e.clientY;
    }, true);
    addEventListener("pointermove", (e) => {
      if (document.pointerLockElement === cv) { if (e.movementX || e.movementY) flight.hold(); return; }
      if (!drag) return;
      const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += abs(dx) + abs(dy);
      if (moved > 4) takeOver();
      cam.yaw -= dx * .0032; cam.pitch = clamp(cam.pitch + dy * .0032, -1.5, 1.5); flight.hold();
    }, true);
    addEventListener("pointerup", (e) => {
      if (e.pointerType === "touch" || e.button) return;
      if (was) { was = false; if (document.pointerLockElement === cv) click(); return; }
      if (drag && moved < 5 && e.target === cv) click();
      drag = false;
    }, true);
    addEventListener("click", (e) => { if (e.target === cv && e.pointerType !== "touch") e.stopImmediatePropagation(); }, true); // the scene's own: mouse look at once
    // Keys: moving stops the flight. F starts or stops it where the scene doesn't use F itself
    const MOVE = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
    addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.("input, select, textarea, [contenteditable], #flyThru, #worldPanel")) return;
      if (e.code === "KeyM") setTimeout(flight.showSound); // the scene's own key for its sound: the button follows it
      if (MOVE.has(e.code) || /^Digit\d$/.test(e.code)) {
        if (flight.on) flight.stop();
        if (MOVE.has(e.code)) { if (flight.still) flight.setStill(false); endTour(); } // moving lets motion go on, and takes the camera from its tour, where it is
      }
      else if (e.code === "KeyF" && ep.flyKey && !e.repeat && !h.menu()) { if (flight.on) flight.stop(); else flight.start(); flight.openPanel(); }
    }, true);
  }

  /** The text of goals/<story>/floorplan.svg, drawn from the scene (world/floorplan.js): two cuts at its plan's heights */
  async function floorplan() {
    const { trace, sheet } = await import("@goals/world/floorplan.js"), r = B.r, box = [-r, -r, 2 * r, 2 * r], [low, high] = ep.plan || [B.y0 + 8, B.y0 + 20];
    const cut = (y, o) => trace((x, z) => (hypot(x, z) > r - 2 ? r - 2 - hypot(x, z) : clamp(hook.sdp(x, y, z), -1, 1) > -.99 ? clamp(hook.sdp(x, y, z), -1, 1) : -1), box, 1.5, { least: 12, tolerance: .5, ...o });
    return sheet(box, `${ep.title} floorplan`, [
      `<circle r="${r - 2}" style="fill:var(--room,#0a1826)"/>`,
      `<path d="${cut(low)}" style="fill:var(--faint,#7ea3bd55);stroke:var(--wall,#dcecf8)" fill-rule="evenodd" stroke-width="1.5" stroke-linejoin="round"/>`,
      `<path d="${cut(high, { least: 40, tolerance: .8 })}" style="fill:var(--faint,#7ea3bd55);stroke:var(--line,#7ea3bd)" fill-opacity=".5" fill-rule="evenodd" stroke-width=".7" stroke-dasharray="3 2"/>`,
    ]);
  }
  return hook;
}
