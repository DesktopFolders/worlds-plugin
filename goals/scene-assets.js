/* What can be added to the three scenes (canopy, meridian, mars), each about its episode's goal: a mesh, made once in its
   own meters (y up, standing at 0, facing -z), and a drawing for the Assets panel. goals/<story>/assets.csv lists them
   (the fields are world/README.md's). goals/scene.js places and draws them in the scene's own pass.
   A color is [r, g, b, w]: w above 0 is light of its own, in that color. */
import { Build } from "@goals/world/found.js";

const { sin, cos, PI } = Math;
const I = (x, y, z) => [x, y, z]; // a box's own place, unturned
const k = (r, g, b, w = 0) => () => [r, g, b, w];
const s = (d) => `<svg viewBox="0 0 92 50" aria-hidden="true">${d}</svg>`;

// A drone: a body, four arms with rotors, and a light of its own color
function drone(b, light, under) {
  b.box(I, [0, 0, 0], [.32, .09, .32], [.16, .18, .2]);
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2, x = cos(a) * .62, z = sin(a) * .62;
    b.tube([[0, 0, 0], [x, .05, z]], () => .035, k(.12, .13, .14));
    const f = b.v.length; b.ball([x, .1, z], .26, k(.55, .6, .62), 12); flatten(b, f, .1, .08); // the rotor's blur
    b.ball([x, .12, z], .05, k(...light, 3), 6);
  }
  under(b);
  return b;
}
// a ball flattened to a disc: its points' heights are scaled after it's made
const flatten = (b, from, y, by) => { for (let i = from; i < b.v.length; i += 10) b.v[i + 1] = y + (b.v[i + 1] - y) * by; return b; };

export const MODELS = {
  // ---- canopy: restoring tree cover
  sapling(b) {
    b.ball([0, 0, 0], .55, k(.24, .15, .08), 12); flatten(b, 0, 0, .25); // a mound of soil
    b.tube([[0, 0, 0], [.03, .6, 0], [-.02, 1.2, .02], [0, 1.55, 0]], (t) => .05 - t * .03, k(.36, .24, .13));
    for (const [x, y, z, r] of [[0, 1.6, 0, .32], [.22, 1.35, .1, .24], [-.2, 1.4, -.12, .26], [.05, 1.25, -.24, .2], [-.1, 1.2, .22, .2]]) b.ball([x, y, z], r, k(.2, .55, .18), 9, (n) => .12 * sin(n[0] * 9) * sin(n[2] * 7));
    for (const [x, z] of [[.6, .1], [-.5, .3], [.1, -.6]]) b.tube([[x, 0, z], [x, .5, z]], () => .02, k(.75, .65, .4)); // the stakes of its guard
    return b;
  },
  "planting-drone"(b) {
    return drone(b, [.5, 1, .45], (b) => {
      b.ball([0, -.24, 0], .18, k(.5, .38, .22), 10); // its seed pod, held below
      b.tube([[0, -.08, 0], [0, -.16, 0]], () => .03, k(.2, .2, .2));
    });
  },
  toucan(b) {
    b.tube([[0, 0, 0], [0, .9, 0]], (t) => .16 - t * .05, k(.33, .22, .12)); // a stump to perch on
    b.ball([0, 1.22, .04], .22, k(.05, .05, .06), 12); // body
    b.ball([0, 1.36, -.12], .12, k(.98, .9, .3), 10); // its yellow throat
    b.tube([[0, 1.43, -.2], [0, 1.4, -.42], [0, 1.33, -.6]], (t) => .07 - t * .05, k(1, .5, .08)); // its beak
    b.tube([[0, 1.12, .22], [0, .96, .42]], (t) => .08 - t * .05, k(.05, .05, .06)); // its tail
    for (const x of [-.07, .07]) b.ball([x, 1.46, -.17], .025, k(.2, .7, 1, 1.2), 5);
    return b;
  },
  // ---- meridian: high-speed internet
  "delivery-drone"(b) {
    return drone(b, [.3, .9, 1], (b) => { b.box(I, [0, -.3, 0], [.2, .16, .2], [.72, .55, .32]); b.box(I, [0, -.3, 0], [.205, .02, .205], [.3, .85, 1, 1.4]); });
  },
  mast(b) {
    b.tube([[0, 0, 0], [0, 12, 0]], (t) => .28 - t * .16, k(.55, .57, .6), 10);
    for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3, L = (x, y, z) => [x * cos(a) - z * sin(a), y, x * sin(a) + z * cos(a)]; b.box(L, [0, 10.6, .32], [.22, .7, .06], [.85, .86, .88]); b.box(L, [0, 10.6, .39], [.16, .5, .01], [1, .2, .7, 1.6]); }
    b.ball([0, 12.15, 0], .14, k(1, .15, .2, 3), 8); // a warning light
    b.box(I, [0, .3, 0], [.7, .3, .7], [.3, .31, .33]);
    return b;
  },
  "relay-node"(b) {
    b.box(I, [0, .8, 0], [.45, .8, .3], [.2, .22, .26]);
    for (let i = 0; i < 6; i++) b.box(I, [0, .3 + i * .22, -.305], [.34, .015, .005], [.25, .95, 1, 1.8]); // its fibers' lights
    b.tube([[0, 1.6, 0], [0, 2.1, 0], [.4, 2.3, .2]], () => .05, k(.95, .6, .15)); // a conduit
    return b;
  },
  // ---- mars: more livable zones
  dome(b) {
    const from = b.v.length; b.ball([0, 0, 0], 4, k(.86, .9, .93), 22); // the dome, its lower half flattened into the ground
    for (let i = from; i < b.v.length; i += 10) if (b.v[i + 1] < 0) b.v[i + 1] *= .05;
    b.tube(Array.from({ length: 33 }, (_, i) => [cos(i / 32 * 2 * PI) * 3.98, .8, sin(i / 32 * 2 * PI) * 3.98]), () => .12, k(.4, .9, 1, 1.4)); // its windows' band
    b.box(I, [0, .9, -4.1], [.7, .9, .6], [.7, .72, .74]); // the airlock
    b.box(I, [0, .9, -4.72], [.4, .7, .02], [1, .8, .4, 1.2]);
    return b;
  },
  rover(b) {
    b.box(I, [0, .75, 0], [.7, .25, 1.1], [.86, .86, .84]);
    for (const x of [-.85, .85]) for (const z of [-.8, 0, .8]) b.tube([[x - .12 * Math.sign(x), .38, z], [x + .12 * Math.sign(x), .38, z]], () => .36, k(.15, .15, .16), 14);
    b.tube([[.3, 1, -.7], [.3, 1.9, -.7]], () => .05, k(.6, .6, .62));
    b.box(I, [.3, 2, -.7], [.22, .12, .12], [.85, .85, .85]); b.box(I, [.3, 2, -.83], [.08, .05, .01], [.3, .8, 1, 2]);
    b.box(I, [0, 1.05, .2], [.85, .03, .7], [.08, .12, .3]); // its solar panel
    return b;
  },
  "solar-array"(b) {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 2.3, L = (px, py, pz) => [px, 1 + py * cos(.5) - pz * sin(.5), py * sin(.5) + pz * cos(.5)];
      b.tube([[x, 0, 0], [x, 1, 0]], () => .06, k(.6, .6, .6));
      b.box((px, py, pz) => { const q = L(px - x, py, pz); return [q[0] + x, q[1], q[2]]; }, [x, 0, 0], [1.05, .03, .8], [.05, .09, .26]);
    }
    return b;
  },
};

/** The mesh of a kind, in its own meters: 10 floats a vertex (position, normal, color with its light) */
export const meshOf = (id) => { const f = MODELS[id]; return f ? new Float32Array(f(new Build()).v) : null; };

export const DRAWINGS = {
  sapling: s('<ellipse cx="46" cy="44" rx="18" ry="4" fill="#5a3a1e"/><path d="M46 44V18" stroke="#6b4626" stroke-width="3"/><circle cx="46" cy="16" r="9" fill="#3c9a34"/><circle cx="37" cy="23" r="7" fill="#4fae3c"/><circle cx="55" cy="22" r="7" fill="#3c9a34"/><path d="M30 44V32M62 44V32" stroke="#c9b27a" stroke-width="1.6"/>'),
  "planting-drone": s('<rect x="36" y="16" width="20" height="7" rx="2" fill="#2a2e33"/><path d="M38 18 22 12M54 18l16-6" stroke="#2a2e33" stroke-width="2.4"/><ellipse cx="20" cy="11" rx="12" ry="2.4" fill="#9aa4aa"/><ellipse cx="72" cy="11" rx="12" ry="2.4" fill="#9aa4aa"/><circle cx="46" cy="32" r="6" fill="#8a6038"/><path d="M46 23v3" stroke="#333" stroke-width="2"/><circle cx="46" cy="19" r="1.6" fill="#7dff73"/><path d="M42 42c2 3 6 3 8 0" stroke="#7a5532" stroke-width="1.5" fill="none" stroke-dasharray="2 2"/>'),
  toucan: s('<path d="M46 48V30" stroke="#5a3a1e" stroke-width="6"/><ellipse cx="44" cy="20" rx="9" ry="11" fill="#111"/><circle cx="48" cy="13" r="5" fill="#f5df4d"/><path d="M52 11c10-1 20 2 26 7-8 1-18 0-26-2z" fill="#ff8a14"/><circle cx="50" cy="10" r="1.4" fill="#4fc3ff"/><path d="M38 28l-6 8" stroke="#111" stroke-width="4"/>'),
  "delivery-drone": s('<rect x="36" y="12" width="20" height="7" rx="2" fill="#2a2e33"/><path d="M38 14 22 8M54 14l16-6" stroke="#2a2e33" stroke-width="2.4"/><ellipse cx="20" cy="7" rx="12" ry="2.4" fill="#9aa4aa"/><ellipse cx="72" cy="7" rx="12" ry="2.4" fill="#9aa4aa"/><rect x="38" y="24" width="16" height="13" fill="#b88c52"/><path d="M38 30h16" stroke="#4fe0ff" stroke-width="1.4"/><path d="M46 19v5" stroke="#333" stroke-width="2"/>'),
  mast: s('<path d="M46 48 44 6h4z" fill="#8c9096"/><rect x="36" y="9" width="5" height="12" fill="#dfe1e4"/><rect x="51" y="9" width="5" height="12" fill="#dfe1e4"/><path d="M38.5 11v8M53.5 11v8" stroke="#ff3fb4" stroke-width="2"/><circle cx="46" cy="5" r="2" fill="#ff3046"/><rect x="40" y="44" width="12" height="4" fill="#4c4f54"/><path d="M30 10a18 18 0 0 1 0 12M62 10a18 18 0 0 0 0 12" stroke="#ff3fb4" fill="none" stroke-width="1.2"/>'),
  "relay-node": s('<rect x="34" y="10" width="24" height="36" rx="2" fill="#30353d"/><path d="M38 16h16M38 21h16M38 26h16M38 31h16M38 36h16M38 41h16" stroke="#4fe8ff" stroke-width="1.6"/><path d="M46 10V5h10" stroke="#f0a020" stroke-width="2.4" fill="none"/>'),
  dome: s('<path d="M14 44a32 32 0 0 1 64 0z" fill="#dfe6ea"/><path d="M17 37h58" stroke="#68e0ff" stroke-width="3"/><rect x="40" y="34" width="12" height="10" fill="#b4b8bb"/><rect x="43" y="36" width="6" height="8" fill="#ffd27a"/><path d="M8 44h76" stroke="#b5653a" stroke-width="2"/>'),
  rover: s('<rect x="26" y="20" width="40" height="11" rx="2" fill="#dcdcd8"/><path d="M24 18h44" stroke="#1a2350" stroke-width="3"/><path d="M58 20V8" stroke="#9a9a9c" stroke-width="2"/><rect x="53" y="4" width="10" height="5" fill="#d8d8d8"/><circle cx="31" cy="36" r="6" fill="#27282a"/><circle cx="46" cy="36" r="6" fill="#27282a"/><circle cx="61" cy="36" r="6" fill="#27282a"/><path d="M8 44h76" stroke="#b5653a" stroke-width="2"/>'),
  "solar-array": s('<path d="M10 26l14-10h18l-14 10zM34 26l14-10h18l-14 10zM58 26l14-10h14l-10 10z" fill="#172866" stroke="#5f79c8"/><path d="M20 26v18M44 26v18M68 26v18" stroke="#9a9a9a" stroke-width="2"/><path d="M6 44h80" stroke="#b5653a" stroke-width="2"/>'),
};
