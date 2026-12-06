import React, { useMemo } from "react";
import * as THREE from "three";
import { useStudioEnv } from "./Medal3D";

/* A smooth, solid royal crown: closed gold band with rims, eight rounded
   points tipped with pearls, inset rubies and sapphires, a velvet cap inside.
   r = head radius; the crown is built to sit snugly on a sphere of radius r. */

const geoCache = new Map<number, { band: THREE.BufferGeometry; rim: THREE.BufferGeometry; point: THREE.BufferGeometry; cap: THREE.BufferGeometry }>();

const buildGeo = (r: number) => {
  const hit = geoCache.get(r);
  if (hit) return hit;
  const ri = r * 0.78, ro = r * 0.85, h = r * 0.24;
  const band = new THREE.LatheGeometry(
    [new THREE.Vector2(ri, 0), new THREE.Vector2(ro, 0), new THREE.Vector2(ro, h), new THREE.Vector2(ri, h), new THREE.Vector2(ri, 0)],
    72,
  );
  band.computeVertexNormals();
  const rim = new THREE.TorusGeometry(ro, r * 0.035, 12, 72);
  const w = r * 0.42, hp = r * 0.32;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.quadraticCurveTo(-w * 0.32, hp * 0.55, 0, hp);
  s.quadraticCurveTo(w * 0.32, hp * 0.55, w / 2, 0);
  s.lineTo(-w / 2, 0);
  const point = new THREE.ExtrudeGeometry(s, { depth: r * 0.035, bevelEnabled: true, bevelThickness: r * 0.014, bevelSize: r * 0.014, bevelSegments: 3, curveSegments: 18 });
  point.translate(0, 0, -r * 0.0175);
  const cap = new THREE.SphereGeometry(ri * 0.985, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const g = { band, rim, point, cap };
  geoCache.set(r, g);
  return g;
};

export const Crown: React.FC<{ r: number; color?: string; velvet?: string }> = ({ r, color = "#E2B23C", velvet = "#8A1424" }) => {
  const env = useStudioEnv();
  const geo = buildGeo(r);
  const gold = useMemo(
    () => new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness: 0.24, envMap: env, envMapIntensity: 1.35, emissive: "#5A3A08", emissiveIntensity: 0.3 }),
    [color, env],
  );
  const pearl = useMemo(() => new THREE.MeshStandardMaterial({ color: "#FBF6EC", roughness: 0.2, metalness: 0.1, envMap: env, envMapIntensity: 0.9 }), [env]);
  const gems = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: "#C8142A", roughness: 0.08, metalness: 0.2, envMap: env, envMapIntensity: 1.2, emissive: "#5A0010", emissiveIntensity: 0.35 }),
      new THREE.MeshStandardMaterial({ color: "#1E4ED8", roughness: 0.08, metalness: 0.2, envMap: env, envMapIntensity: 1.2, emissive: "#081A5A", emissiveIntensity: 0.35 }),
    ],
    [env],
  );
  const ro = r * 0.85, h = r * 0.24, N = 8;
  return (
    <group>
      {/* velvet cap fills the crown so no head shows through */}
      <mesh geometry={geo.cap} scale={[1, 0.82, 1]}>
        <meshStandardMaterial color={velvet} roughness={0.92} />
      </mesh>
      <mesh geometry={geo.band} material={gold} castShadow />
      <mesh geometry={geo.rim} material={gold} rotation={[Math.PI / 2, 0, 0]} position={[0, r * 0.01, 0]} />
      <mesh geometry={geo.rim} material={gold} rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]} />
      {Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2;
        return (
          <group key={i} position={[Math.sin(a) * ro * 0.97, h, Math.cos(a) * ro * 0.97]} rotation={[0, a, 0]}>
            <group rotation={[-0.12, 0, 0]}>
              <mesh geometry={geo.point} material={gold} castShadow />
              <mesh position={[0, r * 0.335, 0]} material={pearl}>
                <sphereGeometry args={[r * 0.05, 16, 12]} />
              </mesh>
            </group>
          </group>
        );
      })}
      {Array.from({ length: N }, (_, i) => {
        const a = ((i + 0.5) / N) * Math.PI * 2;
        return (
          <group key={`g${i}`} position={[Math.sin(a) * (ro + r * 0.004), h * 0.5, Math.cos(a) * (ro + r * 0.004)]} rotation={[0, a, 0]}>
            <mesh material={gems[i % 2]} scale={[1, 1.15, 0.55]}>
              <sphereGeometry args={[r * 0.055, 16, 12]} />
            </mesh>
            <mesh material={gold} position={[0, 0, -r * 0.01]}>
              <torusGeometry args={[r * 0.06, r * 0.012, 8, 20]} />
            </mesh>
          </group>
        );
      })}
      {/* orb and cross on top */}
      <mesh position={[0, r * 0.66, 0]} material={gold}>
        <sphereGeometry args={[r * 0.065, 16, 12]} />
      </mesh>
      <mesh position={[0, r * 0.78, 0]} material={gold}>
        <boxGeometry args={[r * 0.03, r * 0.16, r * 0.03]} />
      </mesh>
      <mesh position={[0, r * 0.8, 0]} material={gold}>
        <boxGeometry args={[r * 0.1, r * 0.03, r * 0.03]} />
      </mesh>
    </group>
  );
};
