import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { buildModel, key, PIVOT, ARM_PIVOT, LEG_PIVOT, type Voxel } from "./voxelModel";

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
    const NEIGHBORS = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];

    const geo = new THREE.BoxGeometry(1, 1, 1);
    const lit = new THREE.MeshLambertMaterial();
    const flat = new THREE.MeshBasicMaterial();

    const makeMesh = (list: Voxel[], mat: THREE.Material, shaded: boolean) => {
      // отсекаем только воксели, скрытые внутри этой же части: части
      // двигаются независимо, и чужие соседи не должны оставлять дыры
      const own = new Set<number>();
      list.forEach((v) => own.add(key(v.x, v.y, v.z)));
      const visible = (v: Voxel) =>
        NEIGHBORS.some(([a, b, c]) => !own.has(key(v.x + a, v.y + b, v.z + c)));
      const vis = list.filter(visible);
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
    const armMesh = makeMesh(model.arm, lit, true);
    const armLMesh = makeMesh(model.armL, lit, true);
    const legMesh = makeMesh(model.legs, lit, true);
    const laptop = makeMesh(model.laptop, lit, true);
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

    // рука вращается вокруг плеча
    const armG = new THREE.Group();
    armG.position.set(ARM_PIVOT.x, ARM_PIVOT.y, ARM_PIVOT.z);
    armMesh.mesh.position.set(-ARM_PIVOT.x, -ARM_PIVOT.y, -ARM_PIVOT.z);
    armG.add(armMesh.mesh);

    // левая рука: зеркальное плечо
    const armLPos = { x: -1 - ARM_PIVOT.x, y: ARM_PIVOT.y, z: ARM_PIVOT.z };
    const armLG = new THREE.Group();
    armLG.position.set(armLPos.x, armLPos.y, armLPos.z);
    armLMesh.mesh.position.set(-armLPos.x, -armLPos.y, -armLPos.z);
    armLG.add(armLMesh.mesh);

    // ноги вращаются вокруг шарнира у таза
    const legG = new THREE.Group();
    legG.position.set(LEG_PIVOT.x, LEG_PIVOT.y, LEG_PIVOT.z);
    legMesh.mesh.position.set(-LEG_PIVOT.x, -LEG_PIVOT.y, -LEG_PIVOT.z);
    legG.add(legMesh.mesh);

    // ноутбук летает отдельно от персонажа
    const LAPTOP_PIVOT = new THREE.Vector3(10, 3, 5);
    const laptopG = new THREE.Group();
    laptopG.position.copy(LAPTOP_PIVOT);
    [laptop.mesh, glow.mesh].forEach((m) => {
      m.position.set(-LAPTOP_PIVOT.x, -LAPTOP_PIVOT.y, -LAPTOP_PIVOT.z);
      laptopG.add(m);
    });

    inner.add(body.mesh, headG, armG, armLG, legG, laptopG);

    // root вращается вокруг вертикальной оси персонажа (x = -0.5)
    const root = new THREE.Group();
    root.position.set(-0.5, 0, 0);
    root.add(inner);

    // обёртка для улетания всей сцены при скролле
    const flight = new THREE.Group();
    flight.add(root);
    scene.add(flight);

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

    // ── Animation / интерактив ───────────────────────────────
    const pointer = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    let raf = 0;
    let running = false;
    let last = 0;
    let nextBlink = 2.5;
    let closedUntil = 0;
    let closed = false;

    // перетаскивание, инерция вращения и взмах рукой
    const el = renderer.domElement;
    const WAVE_TIME = 1.4;
    let dragging = false;
    let dragFrom = 0;
    let spin = 0;
    let spinVel = 0;
    let waveT = 0;
    let scrollTarget = 0;
    let scrollCur = 0;

    const onScroll = () => {
      const span = Math.max(1, window.innerHeight * 0.7);
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / span));
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      dragFrom = e.clientX;
      el.setPointerCapture(e.pointerId);
      waveT = WAVE_TIME;
      nextBlink = 0; // моргнуть в ближайшем кадре
    };
    const onDrag = (e: PointerEvent) => {
      if (!dragging) return;
      spinVel += (e.clientX - dragFrom) * 0.02;
      dragFrom = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    const loop = (ms: number) => {
      const t = ms / 1000;
      const dt = last ? Math.min((ms - last) / 1000, 0.05) : 0.016;
      last = ms;

      cur.x += (pointer.x - cur.x) * 0.08;
      cur.y += (pointer.y - cur.y) * 0.08;

      // инерция после перетаскивания
      if (!dragging) spinVel *= Math.max(0, 1 - 3 * dt);
      spin += spinVel * dt;

      root.rotation.y = 0.25 + spin + cur.x * 0.3;
      headG.rotation.y = cur.x * 0.5;
      headG.rotation.x = cur.y * 0.28;
      headG.rotation.z = Math.sin(t * 1.2) * 0.04;
      headG.position.y = PIVOT.y + Math.sin(t * 2.2) * 0.12;

      // взмах рукой и лёгкий наклон по клику
      if (waveT > 0) {
        waveT = Math.max(0, waveT - dt);
        const p = 1 - waveT / WAVE_TIME;
        const env = Math.max(0, Math.min(1, p * 5, (1 - p) * 5));
        armG.rotation.z = env * (2.0 + Math.sin(t * 16) * 0.3);
        inner.rotation.z = env * -0.06;
      } else {
        armG.rotation.z = 0;
        inner.rotation.z = 0;
      }
      // дыхание
      inner.position.y = Math.sin(t * 1.7) * 0.06;

      // при скролле персонаж и ноутбук улетают в разные стороны
      scrollCur += (scrollTarget - scrollCur) * Math.min(1, 8 * dt);
      const q = scrollCur * scrollCur * (3 - 2 * scrollCur);
      flight.position.set(-q * 5, q * 8, 0);
      flight.rotation.set(q * 0.6, 0, q * -0.8);
      flight.scale.setScalar(1 - q * 0.45);
      laptopG.position.set(
        LAPTOP_PIVOT.x + q * 6,
        LAPTOP_PIVOT.y + q * 10,
        LAPTOP_PIVOT.z + q * 2,
      );
      laptopG.rotation.set(q * 0.7, q * 1.6, q * 2.6);

      // при взлёте ноги распрямляются, руки поднимаются
      legG.rotation.x = q * 1.25;
      armG.rotation.z += q * 0.9;
      armLG.rotation.z = -q * 0.9;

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
      last = 0;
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
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onDrag);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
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
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onDrag);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      geo.dispose();
      lit.dispose();
      flat.dispose();
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      [body, headMesh, eyes, pupils, armMesh, armLMesh, legMesh, laptop, glow].forEach(
        (p) => p.mesh.dispose(),
      );
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduce]);

  return <div ref={hostRef} className="voxel-hero" aria-hidden="true" />;
}
