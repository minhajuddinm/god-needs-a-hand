// A stand-in headset for desk checks: open /god?fakexr. It feeds the real headset code one eye and two tracked hands.
// It checks our code only. It says nothing about how well a real Quest tracks hands.
import { poseHand } from './hands.js'; import { THREE } from './world.js';
export const ctl = window.fakexr = { head: [0, 1.35, 0], pitch: -0.62, yaw: 0, hands: [{ x: -4, y: 4, z: 4, mode: 'cup' }, { x: 4, y: 4, z: 4, mode: 'cup' }], space: 'island' };
export function install(root) {
  const canvas = document.querySelector('canvas'), joints = [...Array(25).keys()];
  const headPose = () => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...ctl.head), new THREE.Quaternion().setFromEuler(new THREE.Euler(ctl.pitch, ctl.yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1)); return m; };
  const rigid = m => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); return { position: p, orientation: q, matrix: m.toArray(), inverse: { matrix: m.clone().invert().toArray() } }; };
  window.XRWebGLLayer = class { constructor() { this.framebuffer = null; this.framebufferWidth = innerWidth; this.framebufferHeight = innerHeight; this.ignoreDepthValues = false; } getViewport() { return { x: 0, y: 0, width: innerWidth, height: innerHeight }; } };
  class Session extends EventTarget {
    constructor() { super(); this.renderState = {}; this.environmentBlendMode = 'alpha-blend'; this.enabledFeatures = ['hand-tracking']; this.inputSources = ['left', 'right'].map((handedness, i) => ({ handedness, targetRayMode: 'tracked-pointer', targetRaySpace: {}, gripSpace: null, profiles: [], hand: new Map(joints.map(k => [k, { i, k, jointName: String(k) }])) })); }
    updateRenderState(s) { Object.assign(this.renderState, s); } async requestReferenceSpace() { return new EventTarget(); }
    requestAnimationFrame(f) { return requestAnimationFrame(t => { const J = ctl.hands.map((h, i) => h && poseHand(i, h, h.yaw || 0, h.mode)); f(t, { session: this, getPose: () => null,
      getViewerPose: () => { const c = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, 0.05, 200), tr = rigid(headPose()); return { transform: tr, views: [{ eye: 'none', projectionMatrix: c.projectionMatrix.elements, transform: tr }] }; },
      getJointPose: o => { const j = J[o.i]; if (!j) return null; const p = new THREE.Vector3(j[o.k * 3], j[o.k * 3 + 1], j[o.k * 3 + 2]); const h = ctl.hands[o.i]; if (ctl.space === 'room') p.sub(new THREE.Vector3(h.x, h.y, h.z)).multiplyScalar(0.04).add(new THREE.Vector3(h.x, h.y, h.z)); else root.localToWorld(p); return { transform: { position: p, orientation: new THREE.Quaternion(), matrix: new THREE.Matrix4().setPosition(p).toArray() }, radius: 0.008 }; } }); }); }
    cancelAnimationFrame(i) { cancelAnimationFrame(i); } async end() { this.dispatchEvent(new Event('end')); }
  }
  Object.defineProperty(navigator, 'xr', { configurable: true, value: { isSessionSupported: async m => m === 'immersive-ar', requestSession: async () => new Session(), addEventListener() {} } });
  HTMLCanvasElement.prototype.getContext && (WebGL2RenderingContext.prototype.makeXRCompatible = async () => {});
}
