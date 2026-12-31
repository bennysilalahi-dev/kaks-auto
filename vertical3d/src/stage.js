// Renderer, light rigs (time of day), sky, camera and the 2D finishing pass (glow, grade, captions).
import { THREE, V, clamp, lerp, smooth, rng } from './core.js';
export const W = 1080, H = 1920;

export class Stage {
  constructor(scale = 1) {
    this.k = scale; const cv = document.createElement('canvas'); cv.width = W * scale; cv.height = H * scale;
    this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); this.r.setPixelRatio(1); this.r.setSize(W * scale, H * scale, false);
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(34, W / H, 0.08, 400);
    this.sun = new THREE.DirectionalLight('#fff', 2.6); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(2048, 2048); sh.bias = -0.0006; sh.normalBias = 0.025; sh.radius = 2.2;
    this.scene.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight('#bfe0ff', '#9a7a50', 1.5); this.scene.add(this.hemi);
    this.lamp = new THREE.PointLight('#ffb765', 0, 9, 1.6); this.scene.add(this.lamp);
    this.scene.fog = new THREE.FogExp2('#cfe3ee', 0.012);
    // sky dome
    this.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, sunDir: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color() }, stars: { value: 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 top,mid,sunDir,sunCol; uniform float stars;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 n=normalize(d); float y=clamp(n.y,0.,1.); vec3 c=mix(mid,top,pow(smoothstep(0.,.62,y),.8)); float s=max(dot(n,sunDir),0.); c+=sunCol*(pow(s,5.)*.22+pow(s,40.)*.3);
        if(stars>0.&&n.y>.02){ vec2 q=vec2(atan(n.x,n.z)*60.,n.y*90.); vec2 g=floor(q); float r=h(g); vec2 f=fract(q)-.5; c+=stars*step(.955,r)*smoothstep(.16,.02,length(f))*(.4+r*.6); }
        gl_FragColor=vec4(c,1.); #include <colorspace_fragment> \n }`.replace('; #include', ';\n#include') }));
    this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: '#fff4d2', fog: false })); this.moon.visible = false; this.scene.add(this.moon);
    this.out = document.createElement('canvas'); this.out.width = W * scale; this.out.height = H * scale; this.g = this.out.getContext('2d', { alpha: false });
    this.small = document.createElement('canvas'); this.small.width = W / 8; this.small.height = H / 8; this.sg = this.small.getContext('2d', { willReadFrequently: false });
    this.span = 7; this.focus = 5; this.dof = 1; this.initDof();
  }
  // Depth of field like a real camera (Benny's reference reel): the subject the camera looks at stays sharp,
  // the background (and anything right in front of the lens) goes soft, more so the closer the shot.
  initDof() {
    const w = W * this.k, h = H * this.k;
    this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture: new THREE.DepthTexture(w, h) }); this.rt.texture.colorSpace = THREE.SRGBColorSpace;
    this.rtB = new THREE.WebGLRenderTarget(Math.round(w / 2), Math.round(h / 2)); this.rtB.texture.colorSpace = THREE.SRGBColorSpace;
    const U = { tCol: { value: this.rt.texture }, tDep: { value: this.rt.depthTexture }, tBlur: { value: this.rtB.texture }, near: { value: 0.08 }, far: { value: 400 }, focus: { value: 5 }, K: { value: 26 * this.k }, maxC: { value: 14 * this.k }, sc: { value: this.k }, px: { value: new THREE.Vector2(1 / w, 1 / h) } };
    const head = `#include <packing>
      uniform sampler2D tCol, tDep, tBlur; uniform float near, far, focus, K, maxC, sc; uniform vec2 px; varying vec2 vUv;
      float vz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDep, uv).x, near, far); }
      float coc(float z){ return min(maxC, K * abs(1. / focus - 1. / z)); }`;
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const quad = (fs) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return s; };
    // half-size gather blur: a sample counts if its own blur circle reaches us; things behind a sharp pixel never bleed onto it
    this.blurScene = quad(`${head}
      void main(){ float zc = vz(vUv), cc = coc(zc); vec3 acc = texture2D(tCol, vUv).rgb; float ws = 1., fa = cc;
        for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + .5) / 56.) * maxC, a = float(i) * 2.39996323; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
          float z = vz(uv), c = coc(z); if (z > zc) c = min(c, cc); float w = smoothstep(r - 1.5, r + .5, c);
          acc += texture2D(tCol, uv).rgb * w; ws += w; if (z < zc) fa = max(fa, c * w); }
        gl_FragColor = vec4(acc / ws, fa / maxC); }`);
    // full-size mix: sharp where in focus, blurred where not (or where a soft foreground spreads over)
    this.mixScene = quad(`${head}
      void main(){ vec3 s = texture2D(tCol, vUv).rgb; vec4 b = texture2D(tBlur, vUv); float c = max(coc(vz(vUv)), b.a * maxC);
        gl_FragColor = vec4(mix(s, b.rgb, smoothstep(.7, 2.6, c / sc)), 1.);
        #include <colorspace_fragment>
      }`);
    this.U = U; this.qcam = new THREE.Camera();
  }
  // rain falls in world space around whatever the camera sees; `dry` = [x0, x1, y1, z0, z1] keeps it out from under a roof
  rain(n, t, dry, col) {
    if (!this.rm) { if (!n) return; const N = 900, r = rng(77); this.rq = Array.from({ length: N }, () => [r(), r(), r(), r()]); this.rm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.011, 1, 0.011), new THREE.MeshBasicMaterial({ color: '#b9cdf2', transparent: true, opacity: 0.4, depthWrite: false }), N); this.rm.frustumCulled = false; this.rm.renderOrder = 6; this.ro = new THREE.Object3D(); }
    if (n && !this.rm.parent) this.scene.add(this.rm); if (!n) { if (this.rm.parent) this.scene.remove(this.rm); return; }
    const c = this.cam.position, f = new THREE.Vector3(); this.cam.getWorldDirection(f); const cx = c.x + f.x * 5.5, cy = c.y + f.y * 3, cz = c.z + f.z * 5.5, W = 13, H = 9, m = (a, b) => ((a % b) + b) % b, o = this.ro; let k = 0; const N = Math.min(this.rq.length, Math.round(this.rq.length * n)); this.rm.material.color.set(col || '#b9cdf2');
    for (let i = 0; i < N; i++) { const [a, b, d, e] = this.rq[i], sp = 11 + e * 4, y0 = cy - H / 2 + m(b * H - t * sp - cy, H), wx = (cy + H / 2 - y0) * 0.16; const x = cx - W / 2 + m(a * W - cx + W / 2, W) + wx * 0.0 - (y0 - cy) * 0.12, z = cz - W / 2 + m(d * W - cz + W / 2, W); if (dry && x > dry[0] && x < dry[1] && y0 < dry[2] && z > dry[3] && z < dry[4]) continue; const dx = x - c.x, dy = y0 - c.y, dz = z - c.z; if (dx * dx + dy * dy + dz * dz < 1.2) continue; o.position.set(x, y0, z); o.rotation.set(0, 0, 0.12); o.scale.set(1, 0.3 + e * 0.35, 1); o.updateMatrix(); this.rm.setMatrixAt(k++, o.matrix); } this.rm.count = k; this.rm.instanceMatrix.needsUpdate = true;
  }
  render() {
    const r = this.r, U = this.U; if (!(this.dof > 0)) { r.setRenderTarget(null); r.render(this.scene, this.cam); return; }
    U.near.value = this.cam.near; U.far.value = this.cam.far; U.focus.value = Math.max(0.3, this.focus); U.K.value = 26 * this.k * this.dof;
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(this.rtB); r.render(this.blurScene, this.qcam); r.setRenderTarget(null); r.render(this.mixScene, this.qcam);
  }
  env(e) {
    const el = THREE.MathUtils.degToRad(e.el), az = THREE.MathUtils.degToRad(e.az); this.dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    this.sun.color.set(e.sun); this.sun.intensity = e.sunI; this.hemi.color.set(e.sky); this.hemi.groundColor.set(e.ground); this.hemi.intensity = e.amb;
    this.skyU.top.value.set(e.top); this.skyU.mid.value.set(e.mid); this.skyU.sunDir.value.copy(this.dir); this.skyU.sunCol.value.set(e.glow || e.sun).multiplyScalar(e.glowI ?? 1); this.skyU.stars.value = e.stars || 0;
    this.scene.fog.color.set(e.fog || e.mid); this.scene.fog.density = e.fogD ?? 0.012; this.lamp.intensity = 0; this.moon.visible = !!e.moon; this.e = e; this.sky.visible = !e.noSky; this.scene.background = e.bg ? new THREE.Color(e.bg) : null;
  }
  camera(p, l, fov = 34, roll = 0) {
    const c = this.cam; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(l); if (roll) c.rotateZ(roll); c.fov = fov; c.updateProjectionMatrix(); this.sky.position.copy(p);
    const D = p.distanceTo(l), span = clamp(D * 1.25, 3.2, 26); const f = l.clone(); if (D > 12) f.lerp(p, 0.2);
    // snap the shadow box to its texels so the shadows do not swim
    const s = this.sun, sc = s.shadow.camera, tex = span * 2 / 2048; sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.near = 1; sc.far = 90;
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(this.dir, V(), V(0, 1, 0))), qi = q.clone().invert(); f.applyQuaternion(qi); f.x = Math.round(f.x / tex) * tex; f.y = Math.round(f.y / tex) * tex; f.applyQuaternion(q);
    s.target.position.copy(f); s.position.copy(f).addScaledVector(this.dir, 45); s.target.updateMatrixWorld(); sc.updateProjectionMatrix();
    if (this.moon.visible) { this.moon.position.copy(p).addScaledVector(this.e.moon ? V(...this.e.moon).normalize() : this.dir, 200); this.moon.lookAt(p); }
  }
  finish({ fade = 0, flash = 0, blurX = 0, prev = null, mixT = 1 } = {}) {
    this.render(); const g = this.g, w = W * this.k, h = H * this.k, e = this.e, src = this.r.domElement; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none';
    g.drawImage(src, 0, 0, w, h);
    if (e.nv) { // night-vision camera: green monochrome, lifted blacks, scan lines
      g.filter = 'grayscale(1) contrast(1.3) brightness(1.45)'; g.drawImage(src, 0, 0, w, h); g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#62ff78'; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'screen'; g.fillStyle = '#0c2e12'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(0,0,0,.22)'; const st = Math.max(2, Math.round(4 * this.k)); for (let y = 0; y < h; y += st * 2) g.fillRect(0, y, w, st); g.globalCompositeOperation = 'source-over'; }
    // glow: blurred highlights on top
    const s = this.sg; s.globalCompositeOperation = 'source-over'; s.filter = 'contrast(1.7) brightness(.72) blur(5px)'; s.drawImage(src, 0, 0, this.small.width, this.small.height); s.filter = 'none';
    g.globalCompositeOperation = 'screen'; g.globalAlpha = e.bloom ?? 0.2; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(this.small, 0, 0, w, h); g.globalAlpha = 1;
    // grade: warm light from the top, cooler deeper bottom, vignette
    if (e.grade) { g.globalCompositeOperation = 'soft-light'; const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, e.grade[0]); a.addColorStop(1, e.grade[1]); g.fillStyle = a; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'multiply'; const v = g.createRadialGradient(w / 2, h * 0.46, h * 0.28, w / 2, h * 0.5, h * 0.72); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, e.vig || 'rgb(178,160,160)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over'; if (flash) { g.fillStyle = `rgba(255,250,235,${flash})`; g.fillRect(0, 0, w, h); } if (fade) { g.fillStyle = `rgba(10,6,8,${fade})`; g.fillRect(0, 0, w, h); }
  }
}

// ---------- light rigs ----------
export const ENV = {
  day: { el: 38, az: 48, sun: '#ffe3b0', sunI: 2.75, sky: '#cfe6ff', ground: '#b98f58', amb: 1.55, top: '#3d8fd6', mid: '#cfe9f2', fog: '#cfe6ea', fogD: 0.011, bloom: 0.2, grade: ['rgba(235,232,215,.3)', 'rgba(150,96,70,.28)'] },
  morning: { el: 24, az: -58, sun: '#ffd79a', sunI: 2.8, sky: '#d7e6f5', ground: '#b98a58', amb: 1.45, top: '#6db0de', mid: '#fbeed2', fog: '#f1e6cc', fogD: 0.02, bloom: 0.26, grade: ['rgba(255,220,160,.5)', 'rgba(150,90,70,.3)'] },
  sore: { el: 20, az: 62, sun: '#ffbf78', sunI: 3.0, sky: '#c9c6ea', ground: '#b87b52', amb: 1.35, top: '#6f92cf', mid: '#ffd9a8', fog: '#f6d3a8', fogD: 0.017, bloom: 0.28, grade: ['rgba(255,196,130,.5)', 'rgba(130,60,80,.34)'] },
  senja: { el: 15, az: 78, sun: '#ffa865', sunI: 3.0, sky: '#e6c0d6', ground: '#c07a58', amb: 1.75, top: '#7a6bb8', mid: '#ffb67c', glow: '#ff9a50', glowI: 1.5, fog: '#f3ac84', fogD: 0.012, bloom: 0.34, grade: ['rgba(255,150,120,.45)', 'rgba(110,40,90,.36)'], vig: 'rgb(160,130,150)' },
  malam: { el: 42, az: -40, sun: '#a8c0ff', sunI: 1.7, sky: '#7288d0', ground: '#3f3d68', amb: 1.3, top: '#0d1636', mid: '#2d3d74', glowI: 0.2, fog: '#22305c', fogD: 0.02, stars: 0.9, bloom: 0.3, grade: ['rgba(60,80,170,.3)', 'rgba(20,16,60,.4)'], vig: 'rgb(120,120,160)' },
  mendung: { el: 40, az: 30, sun: '#d8dce6', sunI: 1.5, sky: '#c8d2dc', ground: '#8d7a68', amb: 1.7, top: '#8fa3b4', mid: '#d5dadb', fog: '#cfd4d3', fogD: 0.024, bloom: 0.12, grade: ['rgba(170,180,200,.3)', 'rgba(90,70,80,.35)'] },
  kamar: { el: 34, az: 158, sun: '#a9c0ff', sunI: 1.7, sky: '#8d92cc', ground: '#6a4656', amb: 1.25, top: '#0d1636', mid: '#2d3d74', fog: '#1d2348', fogD: 0.0, stars: 0.9, bloom: 0.34, grade: ['rgba(90,90,190,.28)', 'rgba(60,20,50,.35)'], vig: 'rgb(110,100,140)' },
  loteng: { el: 21, az: 180, sun: '#b4c4ff', sunI: 3.4, sky: '#5a64a0', ground: '#3a2a30', amb: 1.05, top: '#0d1636', mid: '#1d2548', fog: '#0e0b14', fogD: 0.0, noSky: true, bg: '#07060b', bloom: 0.38, grade: ['rgba(70,80,170,.3)', 'rgba(30,14,40,.4)'], vig: 'rgb(90,85,120)' },
  nv: { el: 50, az: -30, sun: '#ffffff', sunI: 1.2, sky: '#ffffff', ground: '#808080', amb: 1.9, top: '#2a2a2a', mid: '#4a4a4a', fog: '#3a3a3a', fogD: 0.03, bloom: 0.1, nv: true, vig: 'rgb(60,80,60)' },
  badai: { el: 46, az: 34, sun: '#9fb4ec', sunI: 1.25, sky: '#7f94d6', ground: '#464c76', amb: 1.6, top: '#0e1533', mid: '#2a3764', glowI: 0.1, fog: '#1f2b52', fogD: 0.018, bloom: 0.34, rain: 0.8, grade: ['rgba(60,80,170,.3)', 'rgba(16,16,56,.42)'], vig: 'rgb(112,114,156)' },
  hujan: { el: 48, az: 30, sun: '#cfd8e6', sunI: 1.25, sky: '#b9c6d6', ground: '#7a7468', amb: 1.5, top: '#7d8fa4', mid: '#b9c4cc', fog: '#b4c0c8', fogD: 0.022, bloom: 0.12, rain: 0.7, rainCol: '#dfe9f5', grade: ['rgba(150,170,200,.35)', 'rgba(70,64,84,.38)'], vig: 'rgb(150,150,168)' },
  terowongan: { el: 60, az: 0, sun: '#8fa4e0', sunI: 0.35, sky: '#7486c8', ground: '#40436a', amb: 1.5, top: '#0b1024', mid: '#22305a', fog: '#141b38', fogD: 0.03, bloom: 0.36, grade: ['rgba(50,70,160,.3)', 'rgba(12,12,44,.4)'], vig: 'rgb(100,102,146)' },
  salju: { el: 30, az: -40, sun: '#fff0dc', sunI: 2.1, sky: '#d9e8fa', ground: '#c3d0e2', amb: 1.75, top: '#7fb2dc', mid: '#e6f0f8', fog: '#e2ecf5', fogD: 0.02, bloom: 0.22, grade: ['rgba(215,232,250,.35)', 'rgba(110,120,170,.28)'], vig: 'rgb(178,184,206)' },
  studio: { el: 44, az: 30, sun: '#fff0d2', sunI: 2.5, sky: '#e6f4ff', ground: '#c99b70', amb: 1.7, top: '#59b4b0', mid: '#cdeedd', glowI: 0.2, fog: '#cdeedd', fogD: 0.0, bloom: 0.15, grade: ['rgba(255,240,200,.3)', 'rgba(120,70,60,.25)'] },
};
export function mixEnv(a, b, t) { const o = {}, c = new THREE.Color(), d = new THREE.Color(); for (const k of Object.keys(a)) { const x = a[k], y = b[k]; if (typeof x === 'number') o[k] = lerp(x, y ?? 0, t); else if (typeof x === 'string' && x[0] === '#') o[k] = '#' + c.set(x).lerp(d.set(y || x), t).getHexString(); else o[k] = t < 0.5 ? x : y; } o.stars = lerp(a.stars || 0, b.stars || 0, t); return o; }

// ---------- captions: short phrases, the spoken word lights up ----------
export function drawCaption(g, k, cap, t) {
  if (!cap) return; g.save(); g.scale(k, k); g.font = '800 66px Baloo'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const sp = 16, max = 930, lines = [[]]; let w = 0; for (const q of cap.words) { const m = g.measureText(q.w).width; if (w && w + sp + m > max) { lines.push([]); w = 0; } lines[lines.length - 1].push({ ...q, m }); w += (w ? sp : 0) + m; }
  const pop = lerp(0.94, 1, smooth((t - cap.s) / 0.1)); const y0 = 1430 - (lines.length - 1) * 40; g.translate(W / 2, y0); g.scale(pop, pop);
  lines.forEach((L, i) => { const tot = L.reduce((a, q) => a + q.m, 0) + sp * (L.length - 1); let x = -tot / 2; const y = i * 80;
    for (const q of L) { const on = t >= q.s - 0.02 && t < q.n; if (on) { g.fillStyle = cap.col || '#ffd43a'; g.beginPath(); g.roundRect(x - 13, y - 54, q.m + 26, 74, 16); g.fill(); g.fillStyle = '#1b1110'; g.fillText(q.w, x, y); } else { g.strokeStyle = 'rgba(20,12,12,.92)'; g.lineWidth = 13; g.strokeText(q.w, x, y); g.fillStyle = '#fff'; g.fillText(q.w, x, y); } x += q.m + sp; } });
  g.restore();
}
