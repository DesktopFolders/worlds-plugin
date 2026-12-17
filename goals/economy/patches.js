// economy (Studio Square, from City Holiday Celebrations: Tech Square, ../cloudroot/project/goals/world/economy/scene.html, built from
// ../cloudroot/project/builder/atlanta-city-holiday-celebrations-scene/src): what goals/scene.js needs from it, through
// window.SceneHook, so it has what the other scenes have: the fly-through and its controls, the mouse (drag to look, a click
// for mouse look, the wheel to zoom in it), the Episodes, Hotspots and Assets panel, and things to add. Its start menu isn't
// shown: nav.js presses its Start (#d) once it's ready, and the menu opens from a fourth icon after the panel's, or Esc.
// build-goals.mjs joins its script from src/ as its tools/build.mjs does (each file as written, so the names here are the
// source's own, as in unminified/economy.html), checks that unpatched it's scene.html's, and applies these. A patch with script
// "html" is found in scene.html's markup instead. Each find has to be there exactly once, or the build stops and names it.
import { patch } from '../patch.js';

// Its solids, for the fly-through's field and the floorplan (above 0 is solid, about a meter either way): the ground (the
// square and streets, the lower road under the buildings, the stair down to it and the slope up to the west terrace), its
// buildings (each bld box, SOLID, the rooms of their ground floors left open), and the great tree as a cone.
const SDP = `const NEAR = SOLID.filter((b) => b[0] < 130 && b[1] > -130 && b[4] < 130 && b[5] > -130);
  const groundAt = (x, z) => {
    if (x > LOW.x0 && x < LOW.x1 && z > LOW.z0 && z < LOW.z1) return LOW.y;
    if (x > STAIR[0] && x < STAIR[1] && z > STAIR[2] && z < STAIR[3]) return LOW.y * (STAIR[3] - z) / (STAIR[3] - STAIR[2]);
    if (abs(x + 17.6) < 4 && z < NWS.z0) return nwY(z);
    return -.16;
  };
  window.SceneHook.sdp = (x, y, z) => {
    let d = groundAt(x, z) - y;
    for (let i = 0; i < NEAR.length; i++) { const b = NEAR[i], e = min(x - b[0], b[1] - x, y - b[2], b[3] - y, z - b[4], b[5] - z); if (e > d) d = e; }
    const r = hypot(x - TREE.x, z - TREE.z);
    if (r < 6 && y > .5 && y < TREE.h) d = max(d, min(5.5 * (1 - (y - .5) / (TREE.h - .5)) - r, y - .5, TREE.h - y));
    return clamp(d, -1, 1);
  };`;

// The icon for its menu: a snowflake
const MENU_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4l2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5"/></svg>';

// Its insides, once it runs: its camera cam ({ x, y, z, yaw, pitch, fov }, no velocity), its viewpoints POSES (each looks at a
// point 10 m ahead), and U, the view and projection and the eye, which the render patch fills. Its guided tour (T, and C here)
// stands in for a scene's cinematic mode (T, which nav.js and scene.js press for it: ownTour).
const READY = `const TAN0 = Math.tan(1.1 / 2);
  // a press off the menu closes it (not its own toggles, the icon and the toolbar's ☰); one on the scene does only that, and
  // isn't a click to fly or look (these go ahead of scene.js's, which it adds in ready)
  let offMenu = false;
  addEventListener('pointerdown', (e) => {
    offMenu = false;
    if (!S.menu || !S.started || e.target.closest?.('#menu, #economy-menu, #tbM')) return;
    hideMenu(); syncBody();
    if (e.target === cv) { offMenu = true; e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  for (const type of ['pointerup', 'click']) addEventListener(type, (e) => { if (offMenu) { e.stopImmediatePropagation(); if (type === 'click') offMenu = false; } }, true);
  window.SceneHook.ready({ F: cam, X: 'x', Y: 'y', Z: 'z', YAW: 'yaw', PITCH: 'pitch', V: [],
    poses: POSES.map((p) => [p.x, p.y, p.z, p.x + sin(p.yaw) * cos(p.pitch) * 10, p.y + sin(p.pitch) * 10, p.z - cos(p.yaw) * cos(p.pitch) * 10]),
    look: (a, b, c, d, e, f) => { const dx = d - a, dy = e - b, dz = f - c; cam.x = a; cam.y = b; cam.z = c; cam.yaw = atan2(dx, -dz); cam.pitch = atan2(dy, hypot(dx, dz)); S.tour = -1; },
    canvas: cv, U: GPU.U, device: GPU.dev, format: 'rgba16float', depth: 'depth24plus', samples: () => 4,
    zoom: (k) => { cam.fov = 2 * Math.atan(TAN0 / k); }, tan0: TAN0, menu: () => S.menu, cine: () => S.tour >= 0,
    bounds: { r: 110, y0: -5, y1: 60 },
    sound: { muted: () => !AU.on, mute: () => setSound(!AU.on) } });
  // its sound starts with the visitor's first press or key (nav.js pressed Start for them, before they did anything)
  const wake = () => { if (AU.on && AU.ctx && AU.ctx.state !== 'running') AU.ctx.resume(); };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  // its menu (viewpoints, the tour, Blizzard, sound, stats), from a fourth icon after the panel's (#worldIcons, which scene.js
  // makes once its field is ready): it opens the menu, and closes it again (as Esc does)
  const menuIcon = () => {
    const icons = $('worldIcons'); if (!icons) { setTimeout(menuIcon, 250); return; }
    const b = document.createElement('button'); b.type = 'button'; b.id = 'economy-menu'; b.className = 'world-icon';
    b.title = 'Viewpoints, tour, Blizzard and sound (Esc)'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', String(S.menu));
    b.innerHTML = ${JSON.stringify(MENU_ICON)};
    b.addEventListener('click', () => { if (S.menu) hideMenu(); else { const g = window.GoalsEpisodes; g?.panels?.hide(); g?.flight?.stop(); showMenu(); } });
    icons.append(b);
  };
  menuIcon();`;

// Its state as body's classes, which nav.js and scene.js read: m while its menu shows (once it's ready to start), on once
// it has started, cine while its tour has the camera, e if it couldn't start
const SYNC = `function syncBody() {
  const b = document.body.classList;
  if (b.contains('ready')) b.toggle('m', S.menu);
  b.toggle('on', S.started); b.toggle('cine', S.tour >= 0);
  $('economy-menu')?.setAttribute('aria-expanded', String(S.menu));
}
`;

export default [
  // ---- its markup
  patch('<div id="menu">', '<div id="menu" hidden>',
    "no start menu: nav.js presses its Start once it's ready, and the menu opens from its icon or Esc", 'html'),
  patch('<h1>City Holiday Celebrations</h1>', '<h1>Studio Square</h1>', "its menu's heading is the episode's name", 'html'),
  patch('<p>Tech Square on 5th Street,', '<p>Studio Square on 5th Street,', "and its first line names it too", 'html'),
  patch('<button id="start" class="main">Start</button>', '<button id="d" class="main">Start</button>', 'its start button is #d', 'html'),
  patch('<b>Mouse</b><span>Look (click the view to capture the pointer)</span>',
    '<b>Mouse</b><span>Drag to look, or click for mouse look. While flying, click where to go</span><b>Double-click</b><span>Stop all motion and sound, and again to go on</span>',
    'the mouse as in every scene (goals/scene.js), and a double-click stops all motion (world/controls.js)', 'html'),
  patch('<b>T</b><span>Guided tour</span>',
    '<b>T</b><span>Guided tour: click or drag to take over, flying. Hold Shift for faster</span><b>F</b><span>Fly-through</span><b>[ ]</b><span>Other episodes</span><b>P · G</b><span>Episodes · goals</span><b>O</b><span>Overview: Map/Plans</span><b>Shift T</b><span>Tour all episodes</span>',
    "the tour hands the camera to the fly-through (goals/scene.js), and the episodes' keys", 'html'),

  // ---- its renderer (10-gpu.js): what's added is drawn in its main pass, with its view and projection and the eye
  patch('  const vp = new Float32Array(16);', '  const vp = new Float32Array(16), SCENE_U = new Float32Array(36);',
    "its view and projection, and the eye, for what's added"),
  patch('    if (dsn) { p.setVertexBuffer(0, dSpr); p.draw(6, dsn); draws++; }\n    p.end();',
    '    if (dsn) { p.setVertexBuffer(0, dSpr); p.draw(6, dsn); draws++; }\n    for (let i = 0; i < 16; i++) SCENE_U[i] = vp[i];\n    SCENE_U[32] = ex; SCENE_U[33] = ey; SCENE_U[34] = ez; SCENE_U[35] = t;\n    window.SceneHook.draw(p);\n    p.end();',
    "what's added is drawn in its main pass"),
  patch('    dev, size, setStatic, render, ts, DCAP, SDCAP,', '    dev, size, setStatic, render, ts, DCAP, SDCAP, U: SCENE_U,', 'and handed over'),

  // ---- its world (40-world.js): each building's box, for its density
  patch('const bld = (x0, x1, z0, z1, y0, h, c, mat, sd, lyo = 0) => (FOOT.push(',
    'const SOLID = []; // each building box: x0, x1, y0, y1, z0, z1\nconst bld = (x0, x1, z0, z1, y0, h, c, mat, sd, lyo = 0) => (SOLID.push([min(x0, x1), max(x0, x1), y0, y0 + h, min(z0, z1), max(z0, z1)]), FOOT.push(',
    "its buildings' boxes, for its density"),

  // ---- its page (60-app.js)
  patch('function startTour(u0 = 0) {\n', 'function startTour(u0 = 0) {\n  const fl = window.GoalsEpisodes?.flight; fl?.stop(); fl?.setStill(false); // the tour takes the camera from the fly-through, and motion goes on\n',
    'its tour (T, the Tour and Blizzard buttons, B) stops the fly-through, and lets motion go on after a double-click stopped it'),
  patch('async function main() {', SYNC + 'async function main() {', "its state as body's classes"),
  patch("GPU = await makeRenderer(cv, msg); if (!GPU) { $('menu').hidden = true; return; }",
    "GPU = await makeRenderer(cv, msg); if (!GPU) { $('menu').hidden = true; document.body.classList.add('e'); return; }",
    "body.e when it can't start"),
  patch("  window.CH = API; document.body.classList.add('ready');",
    "  window.CH = API; document.body.classList.add('ready');\n  " + SDP + '\n  ' + READY,
    "its density and insides, once it's running"),
  patch('  if (S.tour >= 0) { S.tour += dt;', '  if (window.SceneHook.step(dt)) S.tour = -1;\n  else if (S.tour >= 0) { S.tour += dt;',
    "the fly-through moves the camera instead of the visitor's keys and its tour"),
  patch('  feature(S.tour, dt);', '  syncBody();\n  feature(S.tour, dt);', "its state as body's classes, each frame (they change only when it does)"),
  patch('    if (!e.repeat) S.keys.add(e.code);',
    "    if (!e.repeat && !e.target?.closest?.('input, select, textarea, [contenteditable]')) S.keys.add(e.code);",
    "typing in the panel's fields isn't its keys (without scene-nav.js: with it, scene-nav.js leaves fields alone)"),
  patch("      unlocked: () => { if (S.started && !S.frozen && !S.menuNoShow) showMenu(); S.menuNoShow = false; } });",
    "      unlocked: () => { S.menuNoShow = false; } });",
    "leaving mouse look doesn't open the menu with scene-nav.js either"),
  patch("  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.started && !S.frozen && !S.menuNoShow) showMenu(); S.menuNoShow = false; });\n",
    '', "leaving mouse look doesn't open the menu: the view is dragged instead, as in the scenes"),
  patch("  addEventListener('mousemove', e => { if (document.pointerLockElement === cv || (S.drag && !S.menu)) look(e.movementX, e.movementY); });",
    "  addEventListener('mousemove', e => { if (document.pointerLockElement === cv) look(e.movementX, e.movementY); });",
    "dragging to look is scene.js's (it would turn twice)"),
  patch("  $('start').addEventListener('click', () => { hideMenu(); if (matchMedia('(pointer: fine)').matches) lockPointer(cv); });",
    "  $('d').addEventListener('click', () => hideMenu());",
    "its start button is #d, and doesn't take the pointer: a click on the view does (scene.js)"),
  patch("$('start').textContent = S.started ? 'Resume' : 'Start';", "$('d').textContent = S.started ? 'Resume' : 'Start';", 'its start button is #d'),
];
