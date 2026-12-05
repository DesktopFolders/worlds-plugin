// For goals/<story>/patches.js: a patch that finds this exact text (in unminified/<file>'s script) and puts that in its place.
// build-goals.mjs stops when the text isn't there exactly once.
const literally = (s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
export const patch = (find, replace, why, script = 0) => ({ find: literally(find), replace: () => replace, why, script });

// What every scene hands window.SceneHook.ready() (goals/scene.js), as text, from its own names
export function ready(n) {
  return `window.SceneHook.ready({ F: ${n.F}, X: ${n.X}, Y: ${n.Y}, Z: ${n.Z}, YAW: ${n.yaw}, PITCH: ${n.pitch}, V: [${n.v.join(", ")}], poses: ${n.poses}, look: ${n.look}, canvas: ${n.canvas}, U: ${n.U}, device: ${n.device}, format: ${n.format}, depth: ${n.depth}, samples: () => ${n.samples}, zoom: (k) => { ${n.tanh} = ${n.tan0} / k; }, tan0: ${n.tan0}, menu: () => ${n.menu}, cine: () => ${n.cine}, bounds: ${JSON.stringify(n.bounds)}${n.more ? ", " + n.more : ""} })`;
}
