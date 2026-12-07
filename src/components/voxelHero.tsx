import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { buildModel, key, PIVOT, type Voxel } from "./voxelModel";

const hash = (x: number, y: number, z: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

export default function VoxelHero() {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // ── Renderer / scene ───────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
    const target = new THREE.Vector3(2, 10.5, 2);
    const viewDir = new THREE.Vector3(0.62, 0.5, 1).normalize();

    scene.add(new THREE.HemisphereLight(0xc0caf5, 0x1f2335, 1.0));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(26, 46, 30);
    sun.target.position.copy(target);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140,
    });
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.25;
    scene.add(sun, sun.target);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.ShadowMaterial({ opacity: 0.34 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    scene.add(ground);

    // ── Model ──────────────────────────────────────────────────
    const model = buildModel();
    const occupied = new Set<number>();
    Object.values(model).forEach((list) =>
      list.forEach((v) => occupied.add(key(v.x, v.y, v.z))),
    );
    const NEIGHBORS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    const exposed = (v: Voxel) =>
      NEIGHBORS.some(([a, b, c]) => !occupied.has(key(v.x + a, v.y + b, v.z + c)));

    const geo = new THREE.BoxGeometry(1, 1, 1);
    const lit = new THREE.MeshLambertMaterial();
    const flat = new THREE.MeshBasicMaterial();

    const makeMesh = (list: Voxel[], mat: THREE.Material, shaded: boolean) => {
      const vis = list.filter(exposed);
      const mesh = new THREE.InstancedMesh(geo, mat, vis.length);
      const m = new THREE.Matrix4();
      const col = new THREE.Color();
      vis.forEach((v, i) => {
        m.setPosition(v.x, v.y, v.z);
        mesh.setMatrixAt(i, m);
        col.set(v.c);
        if (shaded) col.multiplyScalar(0.93 + 0.14 * hash(v.x, v.y, v.z));
        mesh.setColorAt(i, col);
      });
      mesh.castShadow = shaded;
      mesh.receiveShadow = shaded;
      return { mesh, vis };
    };

    const body = makeMesh(model.body, lit, true);
    const headMesh = makeMesh(model.head, lit, true);
    const eyes = makeMesh(model.eyes, flat, false);
    const pupils = makeMesh(model.pupils, flat, false);
    const glow = makeMesh(model.glow, flat, false);

    // голова вращается вокруг «шеи»
    const headG = new THREE.Group();
    headG.position.set(PIVOT.x, PIVOT.y, PIVOT.z);
    [headMesh.mesh, eyes.mesh].forEach((m) => {
      m.position.set(-PIVOT.x, -PIVOT.y, -PIVOT.z);
      headG.add(m);
    });
    // зрачок чуть впереди радужки, чтобы не было z-fighting при сдвиге
    pupils.mesh.position.set(-PIVOT.x, -PIVOT.y, -PIVOT.z + 0.06);
    // центрируем зрачок в линзе, чтобы он мог ходить в обе стороны
    const pupilMatrix = new THREE.Matrix4();
    pupils.vis.forEach((v, i) => {
      pupilMatrix.setPosition(
        v.x + (v.x < 0 ? -0.5 : 0.5),
        v.y + 0.5,
        v.z,
      );
      pupils.mesh.setMatrixAt(i, pupilMatrix);
    });
    pupils.mesh.instanceMatrix.needsUpdate = true;
    headG.add(pupils.mesh);

    // root вращается вокруг вертикальной оси персонажа (x = -0.5)
    const inner = new THREE.Group();
    inner.position.set(0.5, 0, 0);
    inner.add(body.mesh, glow.mesh, headG);
    const root = new THREE.Group();
    root.position.set(-0.5, 0, 0);
    root.add(inner);
    scene.add(root);

    const setEyes = (closed: boolean) => {
      const c = new THREE.Color();
      eyes.vis.forEach((v, i) =>
        eyes.mesh.setColorAt(i, c.set(closed ? (v.alt ?? v.c) : v.c)),
      );
      if (eyes.mesh.instanceColor) eyes.mesh.instanceColor.needsUpdate = true;
    };

    // ── Size / framing ────────────────────────────────────────
    const render = () => renderer.render(scene, camera);
    const fit = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const need = 32; // мировых единиц, которые должны влезть по каждой оси
      const dist = Math.max(need / 2 / t, need / 2 / (t * camera.aspect));
      camera.position.copy(target).addScaledVector(viewDir, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    fit();

    // ── Animation ─────────────────────────────────────────────
    const pointer = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    let raf = 0;
    let running = false;
    let nextBlink = 2.5;
    let closedUntil = 0;
    let closed = false;

    const loop = (ms: number) => {
      const t = ms / 1000;
      cur.x += (pointer.x - cur.x) * 0.06;
      cur.y += (pointer.y - cur.y) * 0.06;

      root.rotation.y = 0.25 + cur.x * 0.3;
      headG.rotation.y = cur.x * 0.5;
      headG.rotation.x = cur.y * 0.28;
      headG.position.y = PIVOT.y + Math.sin(t * 2.2) * 0.12;

      // зрачок смотрит на курсор
      pupils.mesh.position.x = -PIVOT.x + cur.x * 0.45;
      pupils.mesh.position.y = -PIVOT.y - cur.y * 0.45;

      if (!closed && t > nextBlink) {
        closed = true;
        closedUntil = t + 0.14;
        setEyes(true);
        pupils.mesh.visible = false;
      } else if (closed && t > closedUntil) {
        closed = false;
        nextBlink = t + 2.5 + Math.random() * 3;
        setEyes(false);
        pupils.mesh.visible = true;
      }

      render();
      if (running) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || reduce) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    root.rotation.y = 0.25;
    render();

    let io: IntersectionObserver | undefined;
    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      io = new IntersectionObserver(
        ([entry]) => (entry.isIntersecting ? start() : stop()),
        { threshold: 0.05 },
      );
      io.observe(host);
    }

    return () => {
      stop();
      io?.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      geo.dispose();
      lit.dispose();
      flat.dispose();
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      [body, headMesh, eyes, pupils, glow].forEach((p) => p.mesh.dispose());
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduce]);

  return <div ref={hostRef} className="voxel-hero" aria-hidden="true" />;
}
