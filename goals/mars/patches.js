// mars (Mars.html): what goals/scene.js needs from the scene, through window.SceneHook. Each find is in
// unminified/Mars.html. When the scene is exported again, find the same places there under their new names.
import { patch, ready } from "../patch.js";

export default [
  patch("const no = ia({ F: p, sdp: (t, e, r) => {", "const no = ia({ F: p, sdp: window.SceneHook.sdp = (t, e, r) => {",
    "the rock's density, for the fly-through's field (above 0 is rock)"),
  patch("if (p[Hn] += r, He) nr.step(r);\n    else {", "if (p[Hn] += r, He) nr.step(r);\n    else if (window.SceneHook.step(r)) ;\n    else {",
    "the fly-through moves the camera instead of the scene's own flying"),
  patch("const St = 0.6, xs = 0.1,", "let St = 0.6, xs = 0.1,", "the fly-through's zoom changes the field of view"),
  patch('document.addEventListener("pointerlockchange", () => $t(!document.pointerLockElement))',
    'document.addEventListener("pointerlockchange", () => $t(rt && !document.pointerLockElement))',
    "leaving mouse look doesn't pause the scene: the view is dragged instead, as in cave and kelp"),
  patch("h.draw(4, Ha), h.end(), h = C.beginRenderPass(ds)", "h.draw(4, Ha), window.SceneHook.draw(h), h.end(), h = C.beginRenderPass(ds)",
    "what's been added is drawn in the scene's own pass, behind what's in front of it"),
  patch('setTimeout(xt, 15e3, "marsLoad", ""), $t(true), requestAnimationFrame(',
    'setTimeout(xt, 15e3, "marsLoad", ""), $t(true), ' + ready({ F: "p", X: "ye", Y: "we", Z: "be", yaw: "Ot", pitch: "Gt", v: ["Ft", "It", "Wt"], poses: "Dt", look: "Mo", canvas: "tt", U: "ht", device: "X", format: "qe", depth: "nn", samples: "ct", tanh: "St", tan0: .6, menu: "rt", cine: "He", bounds: { r: 150, y0: -52, y1: 1.5 }, more: "sound: { muted: () => Xt, mute: () => _a() }, music: { on: () => (yn ? yn.on : true), toggle: () => Ua() }" }) + ", requestAnimationFrame(",
    "the scene's insides, once it's running"),
];
