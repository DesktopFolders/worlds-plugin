// canopy (jungle.html): what goals/scene.js needs from the scene, through window.SceneHook. Each find is in
// unminified/jungle.html. When the scene is exported again, find the same places there under their new names.
import { patch, ready } from "../patch.js";

export default [
  patch("const Xn = pi({ F: M, sdp: (e, t, i) => {", "const Xn = pi({ F: M, sdp: window.SceneHook.sdp = (e, t, i) => {",
    "the rock's density, for the fly-through's field (above 0 is rock)"),
  patch("if (M[vo] += i, lt) G0.step(i);\n    else {", "if (M[vo] += i, lt) G0.step(i);\n    else if (window.SceneHook.step(i)) ;\n    else {",
    "the fly-through moves the camera instead of the scene's own walking and flying"),
  patch("const nn = 0.6, gr = 0.1,", "let nn = 0.6, gr = 0.1,", "the fly-through's zoom changes the field of view"),
  patch('document.addEventListener("pointerlockchange", () => En(!document.pointerLockElement))',
    'document.addEventListener("pointerlockchange", () => En(St && !document.pointerLockElement))',
    "leaving mouse look doesn't pause the scene: the view is dragged instead, as in cave and kelp"),
  patch("R.draw(4, ea), R.end(), R = F.beginRenderPass(ir)", "R.draw(4, ea), window.SceneHook.draw(R), R.end(), R = F.beginRenderPass(ir)",
    "what's been added is drawn in the scene's own pass, behind what's in front of it"),
  patch('typeof Mn < "u" && Mn && (window.__j = { F: M, lookAt: go, RUS: ln, RUH: es, POSES: bt, game: Xn, RUC: Gt, RUB: en, RUZ: Dt, STREAM: $e, WF: Z });',
    ready({ F: "M", X: "Ne", Y: "Ue", Z: "Fe", yaw: "gn", pitch: "bn", v: ["xn", "Ut", "yn"], poses: "bt", look: "go", canvas: "pt", U: "Ht", device: "re", format: "nt", depth: "Cn", samples: "Mt", tanh: "nn", tan0: .6, menu: "St", cine: "lt", bounds: { r: 150, y0: -52, y1: -1.2 },
      more: "walk: (on) => { yt = on ? 1 : 0; R0 = yt ? 1.3 : 0; M[Ut] = 0; }, sound: { muted: () => on, mute: () => ia() }, music: { on: () => (jn ? jn.on : true), toggle: () => aa() }" }) + ";",
    "the scene's insides, once it's running (in place of its debug hook, window.__j)"),
];
