// Plays a list of shots: each shot = place + light + camera move + acting, all pure functions of time.
import { THREE, V, clamp, lerp, smooth, easeIO, easeOut, step01, wob, canvasTex } from './core.js';
import { Stage, ENV, mixEnv, drawCaption, W, H } from './stage.js';
import * as SETS from './sets.js'; import { cast } from './cast.js';

const vlerp = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
// over-the-shoulder: F (near, at the frame edge) looks at T (the one we watch)
export function ots(F, T, { side = 1, back = 1.8, ang = 0.35, shift = 0.075, h = 1.5, ty = 1.15, fov = 44, push = 0 } = {}) {
  const dx = T[0] - F[0], dz = T[1] - F[1], D = Math.hypot(dx, dz), d = [dx / D, dz / D], n = [d[1] * side, -d[0] * side]; let a = 0, b = 4; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, f = Math.atan(m / back) - Math.atan(m / (back + D)); if (f < ang && m < Math.sqrt(back * (back + D))) a = m; else b = m; }
  const p = [F[0] - d[0] * (back - push) + n[0] * a, h, F[1] - d[1] * (back - push) + n[1] * a], q = [T[0] - p[0], T[1] - p[2]], sg = Math.sign((F[0] - p[0]) * q[1] - (F[1] - p[2]) * q[0]), c = Math.cos(shift), s = Math.sin(shift) * sg; return { p, l: [p[0] + q[0] * c + q[1] * s, ty, p[2] + q[1] * c - q[0] * s], fov, raw: true };
}
export class Director {
  constructor(story, timing, scale = 1) { this.story = story; this.T = timing; this.st = new Stage(scale); this.sets = {}; this.actors = {}; this.cur = null; this.shots = story.shots; }
  set(name) { return this.sets[name] ||= name === 'bedroom' ? SETS.bedroom(this.portrait()) : SETS[name](); }
  actor(n) { if (!this.actors[n]) { this.actors[n] = cast[n.replace(/\d$/, '')](); } return this.actors[n]; }
  portrait() { return canvasTex(256, 330, (g, w, h) => { g.fillStyle = '#3f86a8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7b51d'; g.beginPath(); g.ellipse(w / 2, h + 30, 100, 110, 0, 0, 7); g.fill(); g.strokeStyle = '#1d1210'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#f0b27c'; g.beginPath(); g.arc(w / 2, 170, 72, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#251a3a'; g.beginPath(); g.ellipse(w / 2 - 8, 98, 88, 44, -0.1, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#17131a'; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(w / 2 + s * 34 - 27, 146, 54, 34, 13); g.fill(); } g.fillRect(w / 2 - 12, 154, 24, 6); g.beginPath(); g.moveTo(w / 2 - 22, 206); g.quadraticCurveTo(w / 2 + 6, 222, w / 2 + 26, 200); g.stroke(); }); }
  // focus on a face: the one nearest the middle of the frame (the speaker wins ties), if it is about as far as what we look at
  autoFocus(act, t, k) {
    const cam = this.st.cam; cam.updateMatrixWorld(); let best = null, bs = -1e9;
    for (const n in act) { const A = this.actors[n]; if (!A || !A.head) continue; A.root.updateMatrixWorld(true); const w = A.head.getWorldPosition(new THREE.Vector3()), c = w.clone().project(cam);
      if (c.z > 1 || c.z < -1 || Math.abs(c.x) > 0.85 || c.y > 0.98 || c.y < -0.85) continue; const d = w.distanceTo(cam.position); if (d < 0.45 * k || d > 1.7 * k) continue;
      const sp = this.T.speakers.some(([who, a, b]) => who === n.replace(/\d$/, '') && t >= a && t < b), sc = -Math.hypot(c.x, c.y * 0.6) + (sp ? 0.35 : 0); if (sc > bs) { bs = sc; best = d; } }
    return best; }
  talk(who, t) { if (!this.T.speakers.some(([s, a, b]) => s === who && t >= a && t < b)) return 0; const f = Math.floor(t * this.T.fps), L = this.T.level; return clamp(((L[f] || 0) * 2 + (L[f - 1] || 0) + (L[f + 1] || 0)) / 4 * 1.05); }
  shotAt(t) { const S = this.shots; let i = S.length - 1; while (i > 0 && S[i].a > t + 1e-6) i--; return i; }
  frame(f) {
    const t = f / this.T.fps, i = this.shotAt(t), s = this.shots[i], b = this.shots[i + 1] ? this.shots[i + 1].a : this.T.end, d = b - s.a, x = t - s.a, u = clamp(x / d); const st = this.st;
    const set = this.set(s.set); if (this.cur !== set) { if (this.cur) st.scene.remove(this.cur.root); st.scene.add(set.root); this.cur = set; }
    const q = { t, x, u, d, S: set, D: this }; const env = typeof s.env === 'function' ? s.env(q) : typeof s.env === 'object' ? s.env : ENV[s.env || 'sore']; st.env(env);
    set.set({ t, ...(s.o ? (typeof s.o === 'function' ? s.o(q) : s.o) : {}) });
    const act = s.act ? s.act(q) : {}; for (const n in this.actors) if (!act[n]) st.scene.remove(this.actors[n].root);
    for (const n in act) { const A = this.actor(n), o = act[n]; if (A.root.parent !== st.scene) st.scene.add(A.root); A.fid = f; const tk = this.talk(n.replace(/\d$/, ''), t); const face = { ...(o.face || {}) }; if (tk > 0.05 && !o.mute) { face.talk = Math.max(face.talk || 0, tk); if (face.mouth === 'laugh') delete face.mouth; } A.set({ t, ...o, face }); if (o.props) o.props(A); }
    for (const n in this.actors) this.actors[n].arms.forEach((A, k) => { const h = this.actors[n].held[k ? 'L' : 'R']; if (h) h.visible = !!(act[n] && ((act[n].hold && act[n].hold[k ? 'L' : 'R']) || h.userData.shown === f)); });
    let c = s.cam; if (typeof c === 'function') c = c(q); else { const e = c.ease === 'lin' ? u : c.ease === 'out' ? easeOut(u) : c.ease === 'io' ? smooth(u) : lerp(u, smooth(u), 0.5); c = { p: c.p1 ? vlerp(c.p, c.p1, e) : c.p, l: c.l1 ? vlerp(c.l, c.l1, e) : c.l, fov: lerp(c.fov ?? 34, c.fov1 ?? c.fov ?? 34, e), roll: lerp(c.roll ?? 0, c.roll1 ?? c.roll ?? 0, e), shake: c.shake, raw: c.raw, focus: c.focus, dof: c.dof }; }
    const sh = c.shake || 0, hh = 0.006; const P = V(...c.p), L = V(...c.l), k = P.distanceTo(L); P.x += wob(t * 0.9, 1) * hh * k * 0.35 + wob(t * 19, 2) * sh; P.y += wob(t * 0.8, 4) * hh * k * 0.35 + wob(t * 23, 5) * sh; L.x += wob(t * 0.7, 7) * hh * k * 0.3; const f0 = c.fov ?? 34, fv = c.raw || s.raw ? f0 : f0 <= 40 ? f0 * 1.3 : f0 <= 46 ? f0 * 1.15 : f0; st.camera(P, L, fv, c.roll || 0); st.rain(env.rain || 0, t, s.dry, env.rainCol); st.focus = c.focus ?? s.focus ?? this.autoFocus(act, t, k) ?? k; st.dof = c.dof ?? s.dof ?? 1;
    if (env.lampAt || s.lamp) { const lp = s.lamp || env.lampAt; st.lamp.position.set(...(lp === true ? set.lamp : lp)); st.lamp.intensity = s.lampI ?? 9; }
    const fd = typeof s.fade === 'function' ? s.fade(q) : 0, fl = s.flash ? s.flash * Math.max(0, 1 - x / 0.22) : 0; st.finish({ fade: fd, flash: fl });
    if (!window.__nocap) { const cap = this.T.captions.find((c) => t >= c.s && t < c.e); drawCaption(st.g, st.k, cap, t); } return st.out;
  }
}
