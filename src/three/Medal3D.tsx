import { useThree } from "@react-three/fiber";
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FONT, useCanvasTexture } from "./common";

/* A real 3D gold medal: metal disc with a raised rim, engraved face, striped ribbon.
   It carries its own studio reflections so the gold reads as metal in any room. */

/** one PMREM env per WebGL context — a render target made in one context is black in another */
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
export const useStudioEnv = () => {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const hit = envCache.get(gl);
    if (hit) return hit;
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    envCache.set(gl, tex);
    return tex;
  }, [gl]);
};

export const Medal3D: React.FC<{ radius?: number; ribbon?: boolean; label?: [string, string] }> = ({ radius = 0.06, ribbon = true, label = ["PENROSE", "MEDAL"] }) => {
  const env = useStudioEnv();
  const face = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const g = ctx.createRadialGradient(200, 180, 30, 256, 256, 260);
      g.addColorStop(0, "#FFE9A6");
      g.addColorStop(0.55, "#E2B23C");
      g.addColorStop(1, "#A8771C");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = "#8A5E12";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(256, 256, 214, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(256, 256, 190, 0, Math.PI * 2);
      ctx.stroke();
      // embossed lettering: dark offset + light highlight
      ctx.textAlign = "center";
      ctx.font = `86px ${FONT}`;
      for (const [dx, col] of [[4, "#7A520E"], [-2, "#FFF4C8"], [0, "#D9A532"]] as const) {
        ctx.fillStyle = col;
        ctx.fillText(label[0], 256 + dx, 236 + dx);
        ctx.fillText(label[1], 256 + dx, 330 + dx);
      }
      ctx.fillStyle = "#8A5E12";
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(256 + Math.cos(a) * 202, 256 + Math.sin(a) * 202, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [label[0], label[1]],
  );
  face.center.set(0.5, 0.5);
  face.rotation = Math.PI / 2; // cylinder cap UVs are turned a quarter; keep the lettering upright
  const stripes = useCanvasTexture(
    128,
    256,
    (ctx) => {
      const cols = ["#1F3F8A", "#F2E6C8", "#1F3F8A", "#B8342E", "#1F3F8A"];
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect((i * 128) / cols.length, 0, 128 / cols.length + 1, 256);
      });
    },
    [],
  );
  const gold = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#E8B640", metalness: 0.92, roughness: 0.3, envMap: env, envMapIntensity: 1.6, emissive: "#4A3008", emissiveIntensity: 0.4 }),
    [env],
  );
  const faceMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: face, color: "#FFFFFF", metalness: 0.8, roughness: 0.34, envMap: env, envMapIntensity: 1.4, emissive: "#4A3008", emissiveIntensity: 0.3 }),
    [face, env],
  );
  const t = radius * 0.16;
  return (
    <group>
      {/* disc: faces point +z */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={[gold, faceMat, gold]} castShadow>
        <cylinderGeometry args={[radius, radius, t, 64]} />
      </mesh>
      <mesh material={gold} castShadow>
        <torusGeometry args={[radius, t * 0.55, 12, 64]} />
      </mesh>
      {/* loop + ribbon */}
      <mesh position={[0, radius * 1.08, 0]} material={gold}>
        <torusGeometry args={[radius * 0.14, radius * 0.05, 8, 20]} />
      </mesh>
      {ribbon ? (
        <mesh position={[0, radius * 1.85, -t * 0.2]} castShadow>
          <boxGeometry args={[radius * 0.9, radius * 1.4, t * 0.25]} />
          <meshStandardMaterial map={stripes} roughness={0.7} />
        </mesh>
      ) : null}
    </group>
  );
};
