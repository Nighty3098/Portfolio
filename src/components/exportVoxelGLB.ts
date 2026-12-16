import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildModel, buildCup, key, PIVOT, ARM_PIVOT, ELBOW_PIVOT, LEG_PIVOT, KNEE_PIVOT, type Voxel } from "./voxelModel";

const FPS = 30;
type Channel = "position" | "quaternion" | "scale";
type Target = [THREE.Object3D, Channel];

const hash = (x: number, y: number, z: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const NEIGHBORS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];

function makePartMesh(name: string, list: Voxel[]) {
  const own = new Set(list.map((v) => key(v.x, v.y, v.z)));
  const flat = name === "eyes" || name === "pupils" || name === "glow";
  const base = new THREE.BoxGeometry(1, 1, 1);
  const geos: THREE.BufferGeometry[] = [];
  const col = new THREE.Color();
  for (const v of list) {
    if (!NEIGHBORS.some(([a, b, c]) => !own.has(key(v.x + a, v.y + b, v.z + c)))) continue;
    const g = base.clone();
    let x = v.x, y = v.y, z = v.z;
    if (name === "pupils") { x += v.x < 0 ? -0.5 : 0.5; y += 0.5; z += 0.06; }
    g.translate(x, y, z);
    col.set(v.c);
    if (!flat) col.multiplyScalar(0.93 + 0.14 * hash(v.x, v.y, v.z));
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i*3] = col.r; arr[i*3+1] = col.g; arr[i*3+2] = col.b; }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    geos.push(g);
  }
  const mesh = new THREE.Mesh(
    mergeGeometries(geos)!,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  );
  mesh.name = name;
  return mesh;
}

export function exportVoxelGLB() {
  const model = buildModel();
  const meshes: Record<string, THREE.Mesh> = {};
  for (const [name, list] of Object.entries(model)) meshes[name] = makePartMesh(name, list);
  meshes.cup = makePartMesh("cup", buildCup());

  const pivotGroup = (name: string, p: { x: number; y: number; z: number }, parts: string[]) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(p.x, p.y, p.z);
    for (const n of parts) {
      meshes[n].position.set(-p.x, -p.y, -p.z + (n === "pupils" ? 0.06 : 0));
      g.add(meshes[n]);
    }
    return g;
  };
  const headG = pivotGroup("headG", PIVOT, ["head", "eyes", "pupils"]);
  const armG = pivotGroup("armG", ARM_PIVOT, ["arm"]);
  const armLG = pivotGroup("armLG", { x: -1 - ARM_PIVOT.x, y: ARM_PIVOT.y, z: ARM_PIVOT.z }, ["armL"]);
  const elbowG = new THREE.Group();
  elbowG.name = "elbowG";
  elbowG.position.set(
    ELBOW_PIVOT.x - (-1 - ARM_PIVOT.x),
    ELBOW_PIVOT.y - ARM_PIVOT.y,
    ELBOW_PIVOT.z - ARM_PIVOT.z,
  );
  meshes.forearmL.position.set(-ELBOW_PIVOT.x, -ELBOW_PIVOT.y, -ELBOW_PIVOT.z);
  elbowG.add(meshes.forearmL);
  armLG.add(elbowG);
  const legG = pivotGroup("legG", LEG_PIVOT, ["legs"]);
  const kneeG = new THREE.Group();
  kneeG.name = "kneeG";
  kneeG.position.set(
    KNEE_PIVOT.x - LEG_PIVOT.x,
    KNEE_PIVOT.y - LEG_PIVOT.y,
    KNEE_PIVOT.z - LEG_PIVOT.z,
  );
  meshes.shins.position.set(-KNEE_PIVOT.x, -KNEE_PIVOT.y, -KNEE_PIVOT.z);
  kneeG.add(meshes.shins);
  legG.add(kneeG);
  const LAP = { x: 10, y: 3, z: 5 };
  const laptopG = pivotGroup("laptopG", LAP, ["laptop", "glow"]);

  const CUP_GROUND = new THREE.Vector3(11, 0, 11);
  const cupG = new THREE.Group();
  cupG.name = "cupG";
  cupG.add(meshes.cup);

  const inner = new THREE.Group(); inner.name = "inner"; inner.position.set(0.5, 0, 0);
  inner.add(meshes.body, headG, armG, armLG, legG, laptopG, cupG);
  const root = new THREE.Group(); root.name = "root";
  root.position.set(-0.5, 0, 0); root.rotation.y = 0.25;
  root.add(inner);
  const flight = new THREE.Group(); flight.name = "flight"; flight.add(root);
  const sceneRoot = new THREE.Group(); sceneRoot.name = "voxelHero"; sceneRoot.add(flight);

  const s = 0.45;
  const starParts = [[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([x, y]) => {
    const g = new THREE.BoxGeometry(s, s, s); g.translate(x * s, y * s, 0); return g;
  });
  const starGeo = mergeGeometries(starParts)!;
  const stars: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const star = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({
      color: 0x000000, emissive: i % 2 ? 0xf0c987 : 0xe0af68,
    }));
    star.name = `star${i}`;
    star.scale.setScalar(0.0001);
    sceneRoot.add(star);
    stars.push(star);
  }

  const bakeClip = (name: string, duration: number, targets: Target[], pose: (t: number) => void) => {
    const frames = Math.round(duration * FPS);
    const times: number[] = [];
    const values: number[][] = targets.map(() => []);
    const prevQ: (THREE.Quaternion | null)[] = targets.map(() => null);
    for (let f = 0; f <= frames; f++) {
      const t = f / FPS;
      times.push(t);
      pose(t);
      targets.forEach(([obj, ch], i) => {
        if (ch === "quaternion") {
          const q = obj.quaternion;
          const p = prevQ[i];
          if (p && p.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
          values[i].push(q.x, q.y, q.z, q.w);
          prevQ[i] = q.clone();
        } else if (ch === "position") {
          values[i].push(obj.position.x, obj.position.y, obj.position.z);
        } else {
          values[i].push(obj.scale.x, obj.scale.y, obj.scale.z);
        }
      });
    }
    const tracks = targets.map(([obj, ch], i) =>
      ch === "quaternion"
        ? new THREE.QuaternionKeyframeTrack(`${obj.name}.quaternion`, times, values[i])
        : new THREE.VectorKeyframeTrack(`${obj.name}.${ch}`, times, values[i]),
    );
    return new THREE.AnimationClip(name, frames / FPS, tracks);
  };

  const env = (p: number, k: number) => Math.max(0, Math.min(1, p * k, (1 - p) * k));
  const starTargets: Target[] = [];
  stars.forEach((st) => starTargets.push([st, "position"], [st, "quaternion"], [st, "scale"]));

  const cupLocalQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const cupOffset = new THREE.Vector3(-0.5, -3.5, 0.8);
  const cupHand = new THREE.Vector3();
  const cupRestQ = new THREE.Quaternion();
  const cupQ = new THREE.Quaternion();

  const clips = [
    bakeClip("Idle", 20 * Math.PI, [
      [inner, "position"], [headG, "position"], [headG, "quaternion"],
    ], (t) => {
      inner.position.set(0.5, Math.sin(t * 1.7) * 0.06, 0);
      headG.position.set(PIVOT.x, PIVOT.y + Math.sin(t * 2.2) * 0.12, PIVOT.z);
      headG.rotation.set(0, 0, 0);
    }),
    bakeClip("Wave", 1.4, [
      [armG, "quaternion"],
    ], (t) => {
      const e = env(t / 1.4, 5);
      armG.rotation.set(0, 0, e * (2.0 + Math.sin(t * 16) * 0.3));
    }),
    bakeClip("Dizzy", 10, [
      [headG, "quaternion"], [headG, "position"], ...starTargets,
    ], (t) => {
      const e = env(t / 10, 3);
      headG.rotation.set(0, 0, 0);
      headG.position.set(PIVOT.x, PIVOT.y, PIVOT.z);
      stars.forEach((star, i) => {
        const ang = t * 2.4 + (i / stars.length) * Math.PI * 2;
        const rr = 11.4 * (0.95 + Math.sin(t * 1.3 + i) * 0.08);
        star.position.set(-0.5 + Math.cos(ang) * rr, 22 + Math.sin(t * 2.2 + i) * 0.7, Math.sin(ang) * rr);
        star.rotation.set(0, 0, ang * 1.4);
        star.scale.setScalar(Math.max(0.0001, e * (0.8 + Math.sin(t * 5 + i) * 0.2)));
      });
    }),
    bakeClip("Coffee", 2.2, [
      [elbowG, "quaternion"], [cupG, "position"], [cupG, "quaternion"],
    ], (t) => {
      const u = Math.min(1, Math.max(0, t / 1.6));
      const p = u * u * (3 - 2 * u);
      elbowG.rotation.set(-1.0 * p, 0, 0);
      cupHand
        .copy(cupOffset)
        .applyQuaternion(elbowG.quaternion)
        .add(elbowG.position)
        .add(armLG.position);
      cupG.position.lerpVectors(CUP_GROUND, cupHand, p);
      cupG.position.y += Math.sin(Math.PI * p) * 5;
      cupG.position.z += Math.sin(Math.PI * p) * 2.5;
      cupQ.copy(elbowG.quaternion).multiply(cupLocalQ);
      cupG.quaternion.slerpQuaternions(cupRestQ, cupQ, p);
    }),
    bakeClip("FlyAway", 2, [
      [flight, "position"], [flight, "scale"],
      [laptopG, "position"], [laptopG, "quaternion"],
      [legG, "quaternion"], [kneeG, "quaternion"], [armG, "quaternion"], [armLG, "quaternion"],
    ], (t) => {
      const u = t / 2, q = u * u * (3 - 2 * u);
      flight.position.set(-5 * q, 8 * q, 0);
      flight.scale.setScalar(1 - 0.45 * q);
      laptopG.position.set(LAP.x + 6 * q, LAP.y + 10 * q, LAP.z + 2 * q);
      laptopG.rotation.set(0.7 * q, 1.6 * q, 2.6 * q);
      legG.rotation.set(1.35 * q, 0, 0);
      kneeG.rotation.set(0.25 * q, 0, 0);
      armG.rotation.set(0, 0, 0.9 * q);
      armLG.rotation.set(0, 0, -0.9 * q);
    }),
  ];

  inner.position.set(0.5, 0, 0); inner.rotation.set(0, 0, 0);
  headG.position.set(PIVOT.x, PIVOT.y, PIVOT.z); headG.rotation.set(0, 0, 0);
  armG.rotation.set(0, 0, 0); armLG.rotation.set(0, 0, 0); legG.rotation.set(0, 0, 0);
  elbowG.rotation.set(0, 0, 0);
  kneeG.rotation.set(0, 0, 0);
  laptopG.position.set(LAP.x, LAP.y, LAP.z); laptopG.rotation.set(0, 0, 0);
  cupG.position.copy(CUP_GROUND); cupG.quaternion.identity();
  flight.position.set(0, 0, 0); flight.rotation.set(0, 0, 0); flight.scale.setScalar(1);
  stars.forEach((st) => { st.position.set(0, 0, 0); st.rotation.set(0, 0, 0); st.scale.setScalar(0.0001); });

  // Keep only clips that actually produced tracks, and list them for verification.
  const exportable = clips.filter((clip) => clip.tracks.length > 0);
  console.info(
    "[voxel] GLB animations: " +
      exportable
        .map((c) => `${c.name} (${c.tracks.length} tracks, ${c.duration.toFixed(1)}s)`)
        .join(", "),
  );

  new GLTFExporter().parse(sceneRoot, (res) => {
    const url = URL.createObjectURL(new Blob([res as ArrayBuffer], { type: "model/gltf-binary" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "voxel-hero-animated.glb";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, console.error, { binary: true, animations: exportable, trs: true });
}
