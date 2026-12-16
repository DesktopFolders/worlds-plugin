// meridian (City.html): what goals/scene.js needs from the scene, through window.SceneHook. Each find is in
// unminified/City.html. When the scene is exported again, find the same places there under their new names.
import { patch, ready } from "../patch.js";

export default [
  patch("const a1 = Hr({ F: _, sdp: (e, t, r) => so(e, t, r),", "const a1 = Hr({ F: _, sdp: window.SceneHook.sdp = (e, t, r) => so(e, t, r),",
    "the buildings' and ground's density, for the fly-through's field (above 0 is solid)"),
  patch("    {\n      if (Nt >= 0) {", "    if (!window.SceneHook.step(r)) {\n      if (Nt >= 0) {",
    "the fly-through moves the camera instead of the scene's own flying"),
  patch("const vt = 0.6, Ps = 0.1,", "let vt = 0.6, Ps = 0.1,", "the fly-through's zoom changes the field of view"),
  patch('document.addEventListener("pointerlockchange", () => Ft(!document.pointerLockElement))',
    'document.addEventListener("pointerlockchange", () => Ft(_0 && !document.pointerLockElement))',
    "leaving mouse look doesn't pause the scene: the view is dragged instead, as in cave and kelp"),
  patch("x.draw(4, Yi)), x.end(), x = b.beginRenderPass(Ts)", "x.draw(4, Yi)), window.SceneHook.draw(x), x.end(), x = b.beginRenderPass(Ts)",
    "what's been added is drawn in the scene's own pass, behind what's in front of it"),
  patch('setTimeout(ft, 15e3, "meridianLoad", ""), Ft(true), requestAnimationFrame(',
    'setTimeout(ft, 15e3, "meridianLoad", ""), Ft(true), ' + ready({ F: "_", X: "r0", Y: "i0", Z: "c0", yaw: "kt", pitch: "Ct", v: ["Pt", "It", "Lt"], poses: "C1", look: "Zt", canvas: "U0", U: "ct", device: "Be", format: "M0", depth: "Kt", samples: "j0", tanh: "vt", tan0: .6, menu: "_0", cine: "R0", bounds: { r: 150, y0: 1.6, y1: 172 }, more: "sound: { muted: () => vn, mute: () => nc() }, music: { on: () => f1, toggle: () => tc() }" }) + ", requestAnimationFrame(",
    "the scene's insides, once it's running"),
];
