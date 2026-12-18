import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { INK, rng, V3 } from "./common";

/* ------------------------------------------------------------------ */
/*  Ocean: layered Gerstner waves (choppy, sharp crests), reflective   */
/*  water that mirrors the sky, scrolling ripple normals, patchy foam, */
/*  plus an optional rogue-wave wall. Everything is driven by frame.   */
/* ------------------------------------------------------------------ */

/** Big rogue-wave ridge: a steep wall travelling along +z toward the camera side. */
export type Wall = { amp: number; z: number; width?: number; xSpan?: number; fill?: boolean }; // fill: water stays high behind the front (a flood)

type Wave = { dx: number; dz: number; k: number; w: number; a: number; q: number; ph: number };

// Wind blows toward +z (toward camera). Long swell + shorter chop, spread ±70°.
const WAVES: Wave[] = (() => {
  const r = rng(1234);
  const lens = [42, 31, 23, 17, 12.5, 9.2, 6.8, 5.0, 3.7, 2.7, 2.0, 1.5];
  const N = lens.length;
  return lens.map((L, i) => {
    const ang = (r() - 0.5) * (i < 3 ? 0.9 : 2.4);
    const k = (2 * Math.PI) / L;
    const a = L * (i < 3 ? 0.011 : 0.0085);
    return {
      dx: Math.sin(ang),
      dz: Math.cos(ang),
      k,
      w: Math.sqrt(9.81 * k),
      a,
      q: 0.85 / (k * a * N), // choppiness: sharp crests, wide troughs
      ph: r() * Math.PI * 2,
    };
  });
})();

const wallHeight = (x: number, z: number, wall?: Wall) => {
  if (!wall || wall.amp <= 0) return 0;
  const d = z - wall.z;
  const w = wall.width ?? 6;
  const prof = d > 0 ? Math.exp(-(d * d) / (2 * (w * 0.42) ** 2)) : wall.fill ? 1 : Math.exp(-(d * d) / (2 * (w * 1.6) ** 2));
  const span = wall.xSpan ?? 60;
  const side = Math.exp(-(x * x) / (2 * span * span));
  let h = wall.amp * prof * side;
  if (d > 0) h -= wall.amp * 0.18 * Math.exp(-((d - w) ** 2) / (2 * (w * 0.8) ** 2)) * side;
  return h;
};

/** Surface height at (x, z) (vertical part only): used to float ships and props. */
export const seaHeight = (x: number, z: number, t: number, rough: number, wall?: Wall) => {
  let h = 0;
  for (const wv of WAVES) h += wv.a * Math.sin(wv.k * (wv.dx * x + wv.dz * z) - wv.w * t + wv.ph);
  return h * rough + wallHeight(x, z, wall);
};

/** Cheap deterministic value noise for foam patches. */
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/** Tileable ripple normal map, generated once. */
let rippleTex: THREE.DataTexture | null = null;
const getRipples = () => {
  if (rippleTex) return rippleTex;
  const S = 256;
  const r = rng(99);
  const comps = new Array(18).fill(0).map(() => ({
    fx: Math.round((r() - 0.5) * 16),
    fy: Math.round((r() - 0.3) * 16),
    a: 0.4 + r(),
    p: r() * 6.28,
  }));
  const hgt = new Float32Array(S * S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      let h = 0;
      for (const c of comps) h += (c.a / (1 + Math.hypot(c.fx, c.fy) * 0.25)) * Math.sin(((c.fx * x + c.fy * y) / S) * Math.PI * 2 + c.p);
      hgt[y * S + x] = h;
    }
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const hl = hgt[y * S + ((x - 1 + S) % S)], hr = hgt[y * S + ((x + 1) % S)];
      const hd = hgt[((y - 1 + S) % S) * S + x], hu = hgt[((y + 1) % S) * S + x];
      const nx = (hl - hr) * 0.9, ny = (hd - hu) * 0.9, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      const i = (y * S + x) * 4;
      data[i] = ((nx / l) * 0.5 + 0.5) * 255;
      data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  rippleTex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  rippleTex.wrapS = rippleTex.wrapT = THREE.RepeatWrapping;
  rippleTex.magFilter = THREE.LinearFilter;
  rippleTex.minFilter = THREE.LinearMipmapLinearFilter;
  rippleTex.generateMipmaps = true;
  rippleTex.needsUpdate = true;
  return rippleTex;
};

export type SeaHole = { x: number; z: number; ry: number; len: number; beam: number };
export const Ocean: React.FC<{
  size?: number;
  seg?: number;
  rough?: number;
  wall?: Wall;
  deep: string;
  crest: string; // lit / scattering colour on wave faces
  foam?: string;
  center?: V3;
  speed?: number;
  gloss?: number; // 0..1, higher = sharper sky reflections and sun glints
  /** cut the water out inside a floating hull (so the sea never shows inside a boat): centre x/z, heading, length, half-beam at the waterline */
  hole?: SeaHole;
}> = ({ size = 160, seg = 240, rough = 1, wall, deep, crest, foam = "#E9EEF0", center = [0, 0, 0], speed = 1, gloss = 0.8, hole }) => {
  const frame = useCurrentFrame();
  // Grid is denser near the centre (|u|^2 warp), so near water has fine chop and far water is cheap.
  const { geo, base } = useMemo(() => {
    const n = seg + 1;
    const pos = new Float32Array(n * n * 3);
    const uv = new Float32Array(n * n * 2);
    const base = new Float32Array(n * n * 2);
    const warp = (u: number) => Math.sign(u) * Math.pow(Math.abs(u), 2.1) * (size / 2);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        const bx = warp((i / seg) * 2 - 1);
        const bz = warp((j / seg) * 2 - 1);
        base[k * 2] = bx;
        base[k * 2 + 1] = bz;
        uv[k * 2] = (bx + center[0]) / 9;
        uv[k * 2 + 1] = (bz + center[2]) / 9;
      }
    const idx: number[] = [];
    for (let j = 0; j < seg; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * n * 3), 3));
    g.setIndex(idx);
    return { geo: g, base };
  }, [size, seg, center]);

  const cDeep = useMemo(() => new THREE.Color(deep), [deep]);
  const cCrest = useMemo(() => new THREE.Color(crest), [crest]);
  const cFoam = useMemo(() => new THREE.Color(foam), [foam]);

  const ripples = useMemo(() => getRipples(), []);
  // fine capillary ripples on a second normal channel (own repeat), for a more realistic surface
  const fine = useMemo(() => { const t = getRipples().clone(); t.repeat.set(4.6, 4.6); t.rotation = 0.7; t.needsUpdate = true; return t; }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.34 - gloss * 0.22,
        metalness: 0,
        ior: 1.333,
        specularIntensity: 1,
        envMapIntensity: 1.0,
        clearcoat: 0.6,
        clearcoatRoughness: 0.08,
        clearcoatNormalMap: fine,
        clearcoatNormalScale: new THREE.Vector2(0.55, 0.55),
        normalMap: ripples,
        normalScale: new THREE.Vector2(0.38, 0.38),
      }),
    [ripples, fine, gloss],
  );
  // optional hull cut-out: fragments inside the boat's waterline footprint are discarded
  const holeU = useMemo(() => ({ uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uHoleR: { value: new THREE.Vector2(1, 0) } }), []);
  useMemo(() => {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, holeU);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vHoleW;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvHoleW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vHoleW;\nuniform vec4 uHole;\nuniform vec2 uHoleR;")
        .replace(
          "void main() {",
          `void main() {
  if (uHole.z > 0.0) {
    vec2 hd = vHoleW.xz - uHole.xy;
    float lx = hd.x * uHoleR.x - hd.y * uHoleR.y;
    float lz = hd.x * uHoleR.y + hd.y * uHoleR.x;
    float hu = lx / uHole.z + 0.5;
    if (hu > 0.0 && hu < 1.0 && abs(lz) < uHole.w * pow(sin(3.14159265 * hu), 0.55)) discard;
  }`,
        );
    };
    mat.customProgramCacheKey = () => "ocean-hole";
    mat.needsUpdate = true;
  }, [mat, holeU]);
  useLayoutEffect(() => {
    if (hole) { holeU.uHole.value.set(hole.x, hole.z, hole.len, hole.beam); holeU.uHoleR.value.set(Math.cos(hole.ry), Math.sin(hole.ry)); }
    else holeU.uHole.value.set(0, 0, 0, 0);
  }, [hole, holeU]);

  useLayoutEffect(() => {
    const t = (frame / 30) * speed;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = geo.attributes.color as THREE.BufferAttribute;
    const P = pos.array as Float32Array;
    const C = col.array as Float32Array;
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
    const UV = uvAttr.array as Float32Array;
    const tmp = new THREE.Color();
    const n = base.length / 2;
    const cx = center[0], cz = center[2];
    for (let k = 0; k < n; k++) {
      const bx = base[k * 2], bz = base[k * 2 + 1];
      const x = bx + cx, z = bz + cz;
      let dx = 0, dz = 0, h = 0, comp = 0;
      for (const wv of WAVES) {
        const ph = wv.k * (wv.dx * x + wv.dz * z) - wv.w * t + wv.ph;
        const s = Math.sin(ph), c = Math.cos(ph);
        h += wv.a * s;
        dx -= wv.q * wv.a * wv.dx * c;
        dz -= wv.q * wv.a * wv.dz * c;
        comp += wv.q * wv.k * wv.a * s; // crest compression -> whitecaps
      }
      h *= rough;
      const wh = wallHeight(x, z, wall);
      const y = h + wh;
      P[k * 3] = bx + dx * rough;
      P[k * 3 + 1] = y;
      P[k * 3 + 2] = bz + dz * rough;
      // ripple UVs follow the surface up the rogue wall, so they don't smear into vertical streaks
      UV[k * 2] = x / 9;
      UV[k * 2 + 1] = (z - wh * 1.1) / 9;

      // colour: deep water, teal scattering on lifted faces, foam on compressed crests
      const lift = Math.min(1, Math.max(0, (h / (1.6 * rough) + 0.45)));
      tmp.copy(cDeep).lerp(cCrest, lift * lift * 0.9);
      const patch = vnoise(x * 0.35 + t * 0.15, z * 0.35 - t * 0.2) * 0.6 + vnoise(x * 1.3, z * 1.3 + t * 0.4) * 0.4;
      let foamK = Math.max(0, (comp * rough - 0.5) * 2.2) * Math.max(0, patch - 0.25) * 1.7;
      if (wall && wall.amp > 3) {
        const top = wh / wall.amp;
        // translucent teal glow through the rising face
        tmp.lerp(cCrest, Math.max(0, top * (1 - top) * 4) * 0.55);
        foamK += Math.max(0, (top - 0.8) / 0.2) * (0.5 + patch * 0.6); // breaking lip
        // foam marbling on the face: noise in (x, height) so it doesn't streak vertically
        const marb = vnoise(x * 0.45 + t * 0.1, y * 0.6 + t * 0.5) * 0.7 + vnoise(x * 1.6, y * 1.8) * 0.3;
        foamK += Math.max(0, top - 0.3) * Math.max(0, marb - 0.62) * 2.2;
      }
      tmp.lerp(cFoam, Math.min(1, foamK));
      C[k * 3] = tmp.r;
      C[k * 3 + 1] = tmp.g;
      C[k * 3 + 2] = tmp.b;
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    uvAttr.needsUpdate = true;
    geo.computeVertexNormals();
    // ripples drift with the wind, frame-locked
    ripples.offset.set(t * 0.012, -t * 0.035);
    fine.offset.set(-t * 0.05, -t * 0.08);
  }, [frame, geo, base, rough, wall, center, speed, cDeep, cCrest, cFoam, ripples]);

  return <mesh geometry={geo} material={mat} position={[center[0], center[1], center[2]]} frustumCulled={false} />;
};

/** Spray blown off a breaking crest (the rogue wall's lip, or around a hull). */
export const Spray: React.FC<{ wall?: Wall; count?: number; xSpan?: number; at?: V3; radius?: number; color?: string }> = ({
  wall,
  count = 600,
  xSpan = 40,
  at,
  radius = 3,
  color = "#F2F6F8",
}) => {
  const frame = useCurrentFrame();
  const seeds = useMemo(() => {
    const r = rng(555);
    return new Array(count).fill(0).map(() => [r(), r(), r(), r()]);
  }, [count]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const puff = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.4, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  useLayoutEffect(() => {
    const p = new Float32Array(count * 3);
    seeds.forEach((s, i) => {
      const life = ((s[3] + frame * 0.018) % 1 + 1) % 1; // 0..1 loop per particle
      if (wall) {
        const x = (s[0] - 0.5) * xSpan * 2;
        const crest = wall.z + 0.5;
        p[i * 3] = x + life * 1.5;
        p[i * 3 + 1] = wall.amp * 0.97 + life * 3.5 - life * life * 4 + s[1] * 1.2;
        p[i * 3 + 2] = crest + life * 5 + s[2] * 2;
      } else if (at) {
        const a = s[0] * Math.PI * 2;
        p[i * 3] = at[0] + Math.cos(a) * radius * (0.6 + life);
        p[i * 3 + 1] = at[1] + life * 2.2 - life * life * 2.6;
        p[i * 3 + 2] = at[2] + Math.sin(a) * radius * 0.5 * (0.6 + life);
      }
    });
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
  }, [frame, seeds, geo, wall, count, xSpan, at, radius]);
  return (
    <points geometry={geo}>
      <pointsMaterial map={puff} color={color} size={wall ? 3.4 : 0.8} transparent opacity={wall ? 0.16 : 0.28} depthWrite={false} toneMapped={false} />
    </points>
  );
};

/** Overcast sky dome with fbm clouds and a sun break; also feeds the water's reflections. */
export const Sky: React.FC<{
  top: string;
  horizon: string;
  glow?: string;
  glowX?: number;
  radius?: number;
  clouds?: number; // 0..1 cloud cover
  cloudColor?: string;
}> = ({ top, horizon, glow, glowX = 0.7, radius = 320, clouds = 0.75, cloudColor }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const tex = useMemo(() => {
    const W = 1024, H = 512;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(0.38, top);
    g.addColorStop(0.5, horizon);
    g.addColorStop(1, horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (glow) {
      const rg = ctx.createRadialGradient(W * glowX, H * 0.47, 2, W * glowX, H * 0.47, 210);
      rg.addColorStop(0, glow);
      rg.addColorStop(0.25, glow + "AA");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }
    // fbm clouds in the upper hemisphere (tileable in x)
    const img = ctx.getImageData(0, 0, W, H);
    const cc = new THREE.Color(cloudColor ?? horizon);
    const dark = new THREE.Color(top).multiplyScalar(0.7);
    for (let y = 0; y < H * 0.52; y++) {
      const lat = y / (H * 0.5); // 0 top .. 1 horizon
      for (let x = 0; x < W; x++) {
        const u = (x / W) * 12, v = lat * 5;
        let f = 0, amp = 0.55, fr = 1;
        for (let o = 0; o < 5; o++) {
          f += amp * vnoise(((u * fr) % (12 * fr)) + o * 17, v * fr * (1 + lat) + o * 9);
          amp *= 0.5;
          fr *= 2;
        }
        const cover = Math.max(0, Math.min(1, (f - (1 - clouds) * 0.9) * 2.2));
        const shade = 0.55 + 0.45 * vnoise(u * 2 + 3, v * 2);
        const i = (y * W + x) * 4;
        const k = cover * (0.25 + 0.75 * Math.min(1, lat * 1.4));
        const r = cc.r * shade + dark.r * (1 - shade), gg = cc.g * shade + dark.g * (1 - shade), b = cc.b * shade + dark.b * (1 - shade);
        img.data[i] = img.data[i] * (1 - k) + r * 255 * k;
        img.data[i + 1] = img.data[i + 1] * (1 - k) + gg * 255 * k;
        img.data[i + 2] = img.data[i + 2] * (1 - k) + b * 255 * k;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.mapping = THREE.EquirectangularReflectionMapping;
    return t;
  }, [top, horizon, glow, glowX, clouds, cloudColor]);

  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromEquirectangular(tex);
    scene.environment = rt.texture;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene, tex]);

  return (
    <mesh>
      <sphereGeometry args={[radius, 48, 24]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} fog={false} depthWrite={false} />
    </mesh>
  );
};

/** Chunky wooden sailing ship (low poly). Origin at waterline centre. */
export const Ship: React.FC<{ position: V3; rot?: V3; scale?: number; lantern?: boolean; sails?: string }> = ({
  position,
  rot = [0, 0, 0],
  scale = 1,
  lantern,
  sails = "#F2E6CF",
}) => {
  const frame = useCurrentFrame();
  return (
    <group position={position} rotation={rot} scale={scale}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[8, 1.6, 2.6]} />
        <meshStandardMaterial color="#6B3E22" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[4.6, 0.75, 0]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[2, 1.1, 2.1]} />
        <meshStandardMaterial color="#6B3E22" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 1.36, 0]}>
        <boxGeometry args={[8.2, 0.12, 2.8]} />
        <meshStandardMaterial color="#C98A4B" roughness={0.9} />
      </mesh>
      <mesh position={[-3.6, 1.9, 0]}>
        <boxGeometry args={[1.4, 1, 2.4]} />
        <meshStandardMaterial color="#7A4A2A" roughness={0.9} flatShading />
      </mesh>
      {[-1.4, 1.8].map((x, i) => (
        <group key={i} position={[x, 1.4, 0]}>
          <mesh position={[0, 3.2, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 6.4, 8]} />
            <meshStandardMaterial color="#4A2A17" />
          </mesh>
          <mesh position={[0, 3.6, 0.05]} rotation={[0, 0, Math.sin(frame * 0.05 + i) * 0.02]}>
            <planeGeometry args={[2.6, 3.6, 4, 4]} />
            <meshStandardMaterial color={sails} side={THREE.DoubleSide} roughness={1} />
          </mesh>
        </group>
      ))}
      {lantern ? (
        <group position={[-3.6, 2.6, 1.3]}>
          <mesh>
            <sphereGeometry args={[0.18, 12, 8]} />
            <meshBasicMaterial color="#FFD27A" toneMapped={false} />
          </mesh>
          <pointLight color="#FFB86B" intensity={6 + Math.sin(frame * 0.7) * 1.5} distance={14} decay={1.6} />
        </group>
      ) : null}
    </group>
  );
};

/** Wind-blown rain streaks (seeded, frame-driven). */
export const Rain: React.FC<{ count?: number; area?: V3; center?: V3; color?: string; speed?: number }> = ({
  count = 500,
  area = [30, 20, 30],
  center = [0, 8, 0],
  color = "#BFD3E6",
  speed = 1,
}) => {
  const frame = useCurrentFrame();
  const base = useMemo(() => {
    const r = rng(9);
    return new Array(count).fill(0).map(() => [r(), r(), r()]);
  }, [count]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    const pos = new Float32Array(count * 6);
    base.forEach((b, i) => {
      const y = (((b[1] - frame * 0.035 * speed) % 1) + 1) % 1;
      const x = center[0] + (b[0] - 0.5) * area[0] + y * 3;
      const yy = center[1] + (y - 0.5) * area[1];
      const z = center[2] + (b[2] - 0.5) * area[2];
      pos.set([x, yy, z, x - 0.25, yy + 0.9, z], i * 6);
    });
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  }, [frame, base, geo, count, area, center, speed]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color={color} transparent opacity={0.45} toneMapped={false} />
    </lineSegments>
  );
};

/** Ship-cabin style wooden rail, for the deck shot. */
export const Rail: React.FC<{ z: number; len?: number }> = ({ z, len = 8 }) => (
  <group position={[0, 0, z]}>
    <mesh position={[0, 1.0, 0]}>
      <boxGeometry args={[len, 0.12, 0.16]} />
      <meshStandardMaterial color="#8A532C" roughness={0.9} />
    </mesh>
    {new Array(Math.round(len / 0.7)).fill(0).map((_, i) => (
      <mesh key={i} position={[-len / 2 + 0.35 + i * 0.7, 0.5, 0]}>
        <boxGeometry args={[0.08, 1.0, 0.08]} />
        <meshStandardMaterial color="#6B3E22" roughness={0.9} />
      </mesh>
    ))}
    <mesh position={[0, 0.06, 0]}>
      <boxGeometry args={[len, 0.12, 0.2]} />
      <meshStandardMaterial color={INK} />
    </mesh>
  </group>
);
