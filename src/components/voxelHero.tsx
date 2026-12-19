import { useEffect } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { buildModel, buildCup, key, PIVOT, ARM_PIVOT, ELBOW_PIVOT, LEG_PIVOT, KNEE_PIVOT, type Voxel } from "./voxelModel";
import { exportVoxelGLB } from "./exportVoxelGLB";

const hash = (x: number, y: number, z: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

export default function VoxelHero({
  hostRef,
  heroRef,
  docked,
}: {
  hostRef: React.RefObject<HTMLDivElement | null>;
  heroRef: React.RefObject<HTMLElement | null>;
  docked: boolean;
}) {
  const forceFallback =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("no3d");
  const reduce = useReducedMotion();

  (window as any).exportVoxelGLB = exportVoxelGLB;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || forceFallback) return;
    const heroEl = heroRef.current;

    // ── Renderer / scene ───────────────────────────────────────
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // No WebGL: leave the hero empty instead of crashing the page.
      host.dataset.webgl = "unavailable";
      console.warn(
        "[voxel] WebGL is unavailable in this browser; the 3D hero is disabled. " +
          "Check chrome://gpu or enable hardware acceleration.",
      );
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = true;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
    const target = new THREE.Vector3(2, 10.5, 2);
    const viewDir = new THREE.Vector3(0.62, 0.5, 1).normalize();

    const hemi = new THREE.HemisphereLight(0xc0caf5, 0x1f2335, 1.0);
    scene.add(hemi);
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

    const groundMat = new THREE.ShadowMaterial({ opacity: 0.34 });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      groundMat,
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
    const glowMat = new THREE.MeshBasicMaterial({ transparent: true });

    const makeMesh = (list: Voxel[], mat: THREE.Material, shaded: boolean) => {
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
    const forearmLMesh = makeMesh(model.forearmL, lit, true);
    const legMesh = makeMesh(model.legs, lit, true);
    const shinMesh = makeMesh(model.shins, lit, true);
    const laptop = makeMesh(model.laptop, lit, true);
    const glow = makeMesh(model.glow, glowMat, false);
    const cup = makeMesh(buildCup(), lit, true);

    // Day palette: the hoodie and screen turn warm when the light theme is on.
    const glowTint = new THREE.Color(0xffffff);
    const dayColor = (c: number) => {
      switch (c) {
        case 0x7aa2f7:
          return 0xe0af68;
        case 0x3d59a1:
          return 0xb07d2c;
        case 0xc0caf5:
          return 0xfff1cf;
        default:
          return c;
      }
    };
    const recolor = (
      p: { mesh: THREE.InstancedMesh; vis: Voxel[] },
      map: (c: number) => number,
    ) => {
      const col = new THREE.Color();
      p.vis.forEach((v, i) => {
        col.set(map(v.c));
        col.multiplyScalar(0.93 + 0.14 * hash(v.x, v.y, v.z));
        p.mesh.setColorAt(i, col);
      });
      if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true;
    };
    const applyModelTheme = (light: boolean) => {
      const map = light ? dayColor : (c: number) => c;
      [body, headMesh, armMesh, armLMesh, legMesh, shinMesh, laptop].forEach((p) =>
        recolor(p, map),
      );
      glowTint.set(light ? 0xffd9a0 : 0xffffff);
      glowMat.color.copy(glowTint).multiplyScalar(0.85);
    };

    const headG = new THREE.Group();
    headG.position.set(PIVOT.x, PIVOT.y, PIVOT.z);
    [headMesh.mesh, eyes.mesh].forEach((m) => {
      m.position.set(-PIVOT.x, -PIVOT.y, -PIVOT.z);
      headG.add(m);
    });
    pupils.mesh.position.set(-PIVOT.x, -PIVOT.y, -PIVOT.z + 0.06);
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

    const inner = new THREE.Group();
    inner.position.set(0.5, 0, 0);

    const armG = new THREE.Group();
    armG.position.set(ARM_PIVOT.x, ARM_PIVOT.y, ARM_PIVOT.z);
    armMesh.mesh.position.set(-ARM_PIVOT.x, -ARM_PIVOT.y, -ARM_PIVOT.z);
    armG.add(armMesh.mesh);

    const armLPos = { x: -1 - ARM_PIVOT.x, y: ARM_PIVOT.y, z: ARM_PIVOT.z };
    const armLG = new THREE.Group();
    armLG.position.set(armLPos.x, armLPos.y, armLPos.z);
    armLMesh.mesh.position.set(-armLPos.x, -armLPos.y, -armLPos.z);
    armLG.add(armLMesh.mesh);

    const elbowG = new THREE.Group();
    elbowG.position.set(
      ELBOW_PIVOT.x - armLPos.x,
      ELBOW_PIVOT.y - armLPos.y,
      ELBOW_PIVOT.z - armLPos.z,
    );
    forearmLMesh.mesh.position.set(-ELBOW_PIVOT.x, -ELBOW_PIVOT.y, -ELBOW_PIVOT.z);
    elbowG.add(forearmLMesh.mesh);
    armLG.add(elbowG);

    const legG = new THREE.Group();
    legG.position.set(LEG_PIVOT.x, LEG_PIVOT.y, LEG_PIVOT.z);
    legMesh.mesh.position.set(-LEG_PIVOT.x, -LEG_PIVOT.y, -LEG_PIVOT.z);
    legG.add(legMesh.mesh);

    const kneeG = new THREE.Group();
    kneeG.position.set(
      KNEE_PIVOT.x - LEG_PIVOT.x,
      KNEE_PIVOT.y - LEG_PIVOT.y,
      KNEE_PIVOT.z - LEG_PIVOT.z,
    );
    shinMesh.mesh.position.set(-KNEE_PIVOT.x, -KNEE_PIVOT.y, -KNEE_PIVOT.z);
    kneeG.add(shinMesh.mesh);
    legG.add(kneeG);

    const LAPTOP_PIVOT = new THREE.Vector3(10, 3, 5);
    const laptopG = new THREE.Group();
    laptopG.position.copy(LAPTOP_PIVOT);
    [laptop.mesh, glow.mesh].forEach((m) => {
      m.position.set(-LAPTOP_PIVOT.x, -LAPTOP_PIVOT.y, -LAPTOP_PIVOT.z);
      laptopG.add(m);
    });

    const CUP_GROUND = new THREE.Vector3(11, 0, 11);
    const cupG = new THREE.Group();
    cupG.add(cup.mesh);
    cupG.visible = false;

    inner.add(body.mesh, headG, armG, armLG, legG, laptopG, cupG);

    const root = new THREE.Group();
    root.position.set(-0.5, 0, 0);
    root.add(inner);

    const flight = new THREE.Group();
    flight.add(root);
    scene.add(flight);

    const starGeo = new THREE.BoxGeometry(1, 1, 1);
    const starMats = [
      new THREE.MeshBasicMaterial({ color: 0xe0af68, transparent: true }),
      new THREE.MeshBasicMaterial({ color: 0xf0c987, transparent: true }),
    ];
    const starParts: [number, number][] = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const stars: THREE.Group[] = [];
    for (let i = 0; i < 7; i++) {
      const star = new THREE.Group();
      const mat = starMats[i % starMats.length];
      const s = 0.45;
      starParts.forEach(([x, y]) => {
        const cube = new THREE.Mesh(starGeo, mat);
        cube.position.set(x * s, y * s, 0);
        cube.scale.setScalar(s);
        star.add(cube);
      });
      star.visible = false;
      scene.add(star);
      stars.push(star);
    }

    // ── Size / framing ────────────────────────────────────────
    let rightShift = 7.5;
    // Exact left edge of the silhouette once the model is locked in place:
    // every voxel is rotated by the locked yaw and offset by root/inner.
    const LOCKED_YAW = 0.25 - 0.45;
    const yawCos = Math.cos(LOCKED_YAW);
    const yawSin = Math.sin(LOCKED_YAW);
    const silhouetteXs = Object.values(model)
      .flat()
      .map((v) => -0.5 + (0.5 + v.x) * yawCos + v.z * yawSin);
    const silhouetteMinX = Math.min(...silhouetteXs) - 0.5;
    const silhouetteMaxX = Math.max(...silhouetteXs) + 0.5;
    // Center of the silhouette in model space, used when the hero has no
    // project panel beside the character.
    const silhouetteCenterX = (silhouetteMinX + silhouetteMaxX) / 2;
    const render = () => {
      renderer.render(scene, camera);
    };
    // The drawing buffer never shrinks: reallocating it on every frame of a
    // resize animation stutters. The canvas is CSS-sized to the host, so a
    // larger buffer is simply downscaled, and camera.aspect keeps the
    // framing correct at any display size.
    let bufferW = 0;
    let bufferH = 0;
    const fit = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      if (w > bufferW || h > bufferH) {
        bufferW = Math.max(bufferW, w);
        bufferH = Math.max(bufferH, h);
        renderer.setSize(bufferW, bufferH, false);
      }
      camera.aspect = w / h;
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      // Same framing as before at stable sizes, but the breakpoints at
      // 1024/1920 are smoothed: a hard step made the character pop 10-15%
      // while the docking animation resized the host.
      const base = THREE.MathUtils.lerp(
        1,
        0.85,
        THREE.MathUtils.smoothstep(w, 900, 1024),
      );
      const extra = THREE.MathUtils.lerp(
        0.9,
        1,
        THREE.MathUtils.smoothstep(w, 1800, 1920),
      );
      const scale = base * extra;
      const need = 32 / scale;
      const dist = Math.max(need / 2 / t, need / 2 / (t * camera.aspect));
      // Keep the character near the right edge on wide screens (the project
      // panel lives on the left); center it when the panel is hidden or the
      // host is a small corner badge.
      const halfSpan = (need / 2) * Math.max(camera.aspect, 1);
      const wide = window.innerWidth >= 1000;
      const centerShift = target.x - silhouetteCenterX;
      const badge = Math.min(1, Math.max(0, (600 - w) / 400));
      rightShift = wide
        ? halfSpan * 0.58 + (centerShift - halfSpan * 0.58) * badge
        : centerShift;
      const pxPerUnit = w / (2 * halfSpan);
      const modelLeftPx = w / 2 + (silhouetteMinX + rightShift - target.x) * pxPerUnit;
      heroEl?.style.setProperty(
        "--model-left",
        `${Math.max(0, Math.min(1, modelLeftPx / w)) * 100}%`,
      );
      camera.position.copy(target).addScaledVector(viewDir, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    fit();

    // ── Coffee cup prop ───────────────────────────────────────
    let cupP = 0;
    let cupTarget = 0;
    const cupHand = new THREE.Vector3();
    const cupOffset = new THREE.Vector3();
    const cupLocalQ = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      Math.PI / 2,
    );
    const cupTargetQ = new THREE.Quaternion();
    const cupRestQ = new THREE.Quaternion();
    const placeCup = (p: number) => {
      const appear = Math.min(1, p / 0.35);
      const fly = Math.max(0, Math.min(1, (p - 0.3) / 0.7));
      const e = fly * fly * (3 - 2 * fly);
      cupOffset
        .set(-0.9, -3.9, 1.1)
        .applyQuaternion(elbowG.quaternion)
        .add(elbowG.position)
        .applyQuaternion(armLG.quaternion)
        .add(armLG.position);
      cupHand.copy(cupOffset);
      cupG.position.lerpVectors(CUP_GROUND, cupHand, e);
      cupG.position.y += Math.sin(Math.PI * e) * 5.0;
      cupG.position.z += Math.sin(Math.PI * e) * 2.5;
      cupG.scale.setScalar(appear);
      // The cup sits at 90 degrees to the forearm once it is in the hand.
      cupTargetQ
        .copy(armLG.quaternion)
        .multiply(elbowG.quaternion)
        .multiply(cupLocalQ);
      cupG.quaternion.slerpQuaternions(cupRestQ, cupTargetQ, e);
      cupG.visible = p > 0.01;
    };

    // ── Theme awareness ───────────────────────────────────────
    const rootEl = document.documentElement;
    const applyTheme = () => {
      const light = rootEl.getAttribute("data-theme") === "light";
      hemi.color.set(light ? 0xffffff : 0xc0caf5);
      hemi.groundColor.set(light ? 0x9aa5cc : 0x1f2335);
      hemi.intensity = light ? 1.3 : 1.0;
      sun.intensity = light ? 1.85 : 2.2;
      groundMat.opacity = light ? 0.16 : 0.34;
      applyModelTheme(light);
      cupTarget = light ? 0 : 1;
      if (reduce) {
        cupP = cupTarget;
        placeCup(cupP);
      }
      render();
    };
    applyTheme();
    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(rootEl, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const pointer = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    const headWorld = new THREE.Vector3();

    let raf = 0;
    let running = false;
    let last = 0;

    const el = renderer.domElement;
    const WAVE_TIME = 1.4;
    const DIZZY_TIME = 10;
    let dragging = false;
    let dragFrom = 0;
    let dragDist = 0;
    let spin = 0;
    let spinVel = 0;
    let waveT = 0;
    let dizzyT = 0;
    let clickEnergy = 0;
    let lastClick = 0;
    let shake = 0;
    let scrollTarget = 0;
    let scrollCur = 0;
    let blinkT = 2 + Math.random() * 3;
    let blinkPhase = 0;
    let idleFrame = 0;

    let lastMoveX: number | null = null;
    let lastMoveY = 0;
    let lastVX = 0;
    let lastVY = 0;

    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;

      if (!dragging && lastMoveX !== null) {
        const vx = e.clientX - lastMoveX;
        const vy = e.clientY - lastMoveY;
        const mag = Math.hypot(vx, vy);
        const prevMag = Math.hypot(lastVX, lastVY);
        if (mag > 20 && prevMag > 20) {
          const cos = (vx * lastVX + vy * lastVY) / (mag * prevMag);
          if (cos < -0.4) shake += mag;
        }
        lastVX = vx;
        lastVY = vy;
      }
      lastMoveX = e.clientX;
      lastMoveY = e.clientY;

      if (shake > 320) {
        shake = 0;
        dizzyT = Math.max(dizzyT, DIZZY_TIME);
      }
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      dragFrom = e.clientX;
      dragDist = 0;
      shake = 0;
      el.setPointerCapture(e.pointerId);
    };
    const onDrag = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - dragFrom;
      dragDist += Math.abs(dx);
      spinVel += dx * 0.02;
      dragFrom = e.clientX;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;

      // A press that turned into a drag is a rotation, not a click.
      if (e.type === "pointercancel" || dragDist > 6) return;

      const now = performance.now() / 1000;
      clickEnergy = now - lastClick < 0.5 ? clickEnergy + 1 : 1;
      lastClick = now;
      if (clickEnergy >= 3) {
        clickEnergy = 0;
        dizzyT = DIZZY_TIME;
      }
      waveT = WAVE_TIME;
    };

    const loop = (ms: number) => {
      const t = ms / 1000;
      const dt = last ? Math.min((ms - last) / 1000, 0.05) : 0.016;
      last = ms;

      cur.x += (pointer.x - cur.x) * 0.08;
      cur.y += (pointer.y - cur.y) * 0.08;

      let dizzyEnv = 0;
      if (dizzyT > 0) {
        dizzyT = Math.max(0, dizzyT - dt);
        const elapsed = DIZZY_TIME - dizzyT;
        // Quick pop in, quick fade out, independent of the total duration.
        dizzyEnv = Math.max(0, Math.min(1, elapsed / 0.25, dizzyT / 0.5));
      } else {
        shake = Math.max(0, shake - 80 * dt);
      }

      const progress = (window as unknown as { __heroProgress?: number })
        .__heroProgress;
      if (typeof progress === "number") {
        scrollTarget = Math.min(1, Math.max(0, progress));
      }
      scrollCur += (scrollTarget - scrollCur) * Math.min(1, 8 * dt);
      const q = scrollCur * scrollCur * (3 - 2 * scrollCur);
      // Spread the staging move (turn, slide, look at the cards) over more
      // scroll so the arrival does not feel snappy.
      const align = Math.min(1, q / 0.12);

      // Once the character has shrunk into the corner badge it is a small
      // widget again, so it goes back to following the cursor. Works both
      // directions because it is derived from the live host size.
      const badge = host.clientWidth < 320;
      const look = badge ? 0 : align;

      if (!dragging) spinVel *= Math.max(0, 1 - 3 * dt);
      spin += spinVel * dt;

      root.rotation.y =
        0.25 - align * 0.45 + (1 - align) * (spin + cur.x * 0.3);
      // Look left at the project cards once the sequence starts.
      headG.rotation.y = cur.x * 0.5 * (1 - look) - 0.45 * look;
      headG.rotation.x = cur.y * 0.28 * (1 - look) - 0.06 * look;
      headG.rotation.z = 0;
      headG.position.y = PIVOT.y + Math.sin(t * 2.2) * 0.12;

      if (waveT > 0) {
        waveT = Math.max(0, waveT - dt);
        const p = 1 - waveT / WAVE_TIME;
        const env = Math.max(0, Math.min(1, p * 5, (1 - p) * 5));
        armG.rotation.z = env * (2.0 + Math.sin(t * 16) * 0.3);
      } else {
        armG.rotation.z = 0;
      }
      inner.position.y = Math.sin(t * 1.7) * 0.06;

      // Settle back into the rest pose and drift to the right of the stage.
      flight.position.set(align * rightShift, 0, 0);
      flight.scale.setScalar(1);
      laptopG.position.set(LAPTOP_PIVOT.x, LAPTOP_PIVOT.y, LAPTOP_PIVOT.z);
      laptopG.rotation.set(0, 0, 0);
      legG.rotation.x = 0;
      kneeG.rotation.x = 0;
      armLG.rotation.z = 0;
      elbowG.rotation.x = -1.0 * Math.min(1, cupP / 0.6);

      pupils.mesh.position.x = -PIVOT.x + (cur.x * (1 - look) - 0.8 * look) * 0.45;
      pupils.mesh.position.y = -PIVOT.y - cur.y * (1 - look) * 0.45;

      // Blink: hide the eye voxels for a couple of frames; the skin behind
      // them reads as closed eyelids.
      if (blinkPhase > 0) {
        blinkPhase -= dt;
        const closed = blinkPhase > 0.05;
        eyes.mesh.visible = !closed;
        pupils.mesh.visible = !closed;
      } else if (blinkT > 0) {
        blinkT -= dt;
      } else {
        blinkPhase = 0.16;
        blinkT = 2.4 + Math.random() * 4;
      }

      cupP += (cupTarget - cupP) * Math.min(1, 3.5 * dt);
      placeCup(cupP);

      // Laptop screen: soft terminal-like pulse.
      glowMat.color
        .copy(glowTint)
        .multiplyScalar(0.78 + 0.22 * Math.sin(t * 2.6));
      glowMat.opacity = 0.8 + 0.2 * Math.sin(t * 7.3);

      starMats.forEach((m) => (m.opacity = dizzyEnv));
      if (dizzyEnv > 0) {
        headG.getWorldPosition(headWorld);
        const scale = flight.scale.x;
        const radius = 11.4 * scale;
        const cy = headWorld.y + 13 * scale;
        stars.forEach((star, i) => {
          const ang = t * 2.4 + (i / stars.length) * Math.PI * 2;
          const rr = radius * (0.95 + Math.sin(t * 1.3 + i) * 0.08);
          star.position.set(
            headWorld.x + Math.cos(ang) * rr,
            cy + Math.sin(t * 2.2 + i) * 0.7 * scale,
            headWorld.z + Math.sin(ang) * rr,
          );
          star.rotation.set(0, 0, ang * 1.4);
          star.scale.setScalar(dizzyEnv * (0.8 + Math.sin(t * 5 + i) * 0.2));
          star.visible = true;
        });
      } else {
        stars.forEach((s) => (s.visible = false));
      }

      // Mirror the hero lock so the fullscreen canvas does not swallow
      // pointer events while the sequence is pinned (the host lives outside
      // the hero on desktop).
      host.classList.toggle(
        "is-locked",
        !!heroEl?.classList.contains("is-locked"),
      );

      // Full rate while something is happening; half rate for the calm idle
      // sway (blink, breathe, glow), which stays smooth to the eye.
      const active =
        dragging ||
        waveT > 0 ||
        dizzyT > 0 ||
        scrollCur < 0.999 ||
        Math.abs(pointer.x - cur.x) > 0.02 ||
        Math.abs(pointer.y - cur.y) > 0.02 ||
        Math.abs(cupP - cupTarget) > 0.01;
      idleFrame = active ? 0 : idleFrame + 1;
      if (active || idleFrame % 2 === 0) render();
      if (running) raf = requestAnimationFrame(loop);
    };    const start = () => {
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
    let inView = true;
    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onDrag);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
      io = new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView) start();
          else stop();
        },
        { threshold: 0.05 },
      );
      io.observe(host);
    }

    // Stop rendering while the tab is hidden; resume when it is visible again.
    const onVisibility = () => {
      if (document.hidden) stop();
      else if (inView) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      io?.disconnect();
      ro.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onDrag);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      geo.dispose();
      starGeo.dispose();
      starMats.forEach((m) => m.dispose());
      lit.dispose();
      flat.dispose();
      glowMat.dispose();
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      [body, headMesh, eyes, pupils, armMesh, armLMesh, forearmLMesh, legMesh, shinMesh, laptop, glow, cup].forEach(
        (p) => p.mesh.dispose(),
      );
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduce, forceFallback, docked, heroRef, hostRef]);

  const host = <div ref={hostRef} className="voxel-hero" aria-hidden="true" />;
  // On desktop the host is portaled to <body>: the pinned hero gets a GSAP
  // transform, and any transformed ancestor would turn position: fixed into
  // "fixed inside the hero", making the character scroll away with the page.
  return docked ? createPortal(host, document.body) : host;
}
