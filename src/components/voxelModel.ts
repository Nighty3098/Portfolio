
export interface Voxel {
  x: number;
  y: number;
  z: number;
  c: number;
  alt?: number;
}

export type Model = Record<
  "body" | "head" | "eyes" | "pupils" | "arm" | "armL" | "forearmL" | "legs" | "shins" | "laptop" | "glow",
  Voxel[]
>;

export const ARM_PIVOT = { x: 4, y: 8, z: 0 };

export const ELBOW_PIVOT = { x: -5.5, y: 4, z: 0 };

export const LEG_PIVOT = { x: -0.5, y: 2, z: 2.5 };

export const KNEE_PIVOT = { x: -0.5, y: 2, z: 7 };

export const PIVOT = { x: -0.5, y: 9, z: 0 };

export const key = (x: number, y: number, z: number) =>
  ((x + 32) * 64 + (y + 32)) * 64 + (z + 32);

const C = {
  hair: 0xbb9af7,
  hairDark: 0x9d7cd8,
  hairLight: 0xd2bdfb,
  hairMid: 0xaa8aeb,
  skin: 0xf2cdb8,
  blush: 0xf59fb0,
  mouth: 0xa8576b,
  frame: 0x16161e,
  eye: 0x1a1b26,
  lash: 0x1a1b26,
  shine: 0xffffff,
  hood: 0x7aa2f7,
  hoodDark: 0x3d59a1,
  string: 0xc0caf5,
  pants: 0x414868,
  pantsLight: 0x565f89,
  shoe: 0x24283b,
  sole: 0xc0caf5,
  shoeCap: 0x3b4261,
  accent: 0xf7768e,
  tread: 0x7a84b0,
  lap: 0x24283b,
  lapKey: 0x3b4261,
  glass: 0x16161e,
  cyan: 0x7dcfff,
  green: 0x9ece6a,
  hatRed: 0xe64553,
  hatRedDark: 0xa62a38,
  hatFur: 0xf3efe6,
  hatFurShade: 0xd8d0c2,
};

/**
 * The New Year hat is worn from mid-December (15th) through the end of
 * January, then the model goes back to its usual hair.
 */
export function isNewYearSeason(date = new Date()): boolean {
  const month = date.getMonth();
  if (month === 11) return date.getDate() >= 15;
  return month === 0;
}

function part() {
  const map = new Map<number, Voxel>();
  const set = (x: number, y: number, z: number, c: number, alt?: number) => {
    map.set(key(x, y, z), { x, y, z, c, alt });
  };
  const del = (x: number, y: number, z: number) => {
    map.delete(key(x, y, z));
  };
  const has = (x: number, y: number, z: number) => map.has(key(x, y, z));
  const box = (
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    c: number,
  ) => {
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++) set(x, y, z, c);
  };
  const sbox = (
    x0: number, y0: number, z0: number,
    x1: number, y1: number, z1: number,
    c: number,
  ) => {
    box(x0, y0, z0, x1, y1, z1, c);
    box(-1 - x1, y0, z0, -1 - x0, y1, z1, c);
  };
  return { set, del, has, box, sbox, list: () => Array.from(map.values()) };
}

function buildHair(h: ReturnType<typeof part>) {
  const cx = -0.5;
  const cz = -0.3;
  const hash = (a: number, b: number) => {
    const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  const tone = (x: number, y: number, z: number) => {
    const band = ((Math.floor(x * 0.9 + z * 0.55 - y * 0.45 + 40) % 4) + 4) % 4;
    if (hash(x, z) > 0.87) return C.hairDark;
    if (y <= 10) return band % 2 === 0 ? C.hairMid : C.hairDark;
    return [C.hair, C.hairLight, C.hairMid, C.hairDark][band];
  };

  const LEN = [0, 2, 1, 3, 0, 2, 1];
  const hem = (x: number) => 8 + LEN[(((x + 10) % 7) + 7) % 7];

  for (let x = -10; x <= 9; x++)
    for (let y = 8; y <= 20; y++)
      for (let z = -8; z <= 8; z++) {
        const dx = x - cx;
        const dz = z - cz;
        const rho = ((Math.abs(dx) / 8.4) ** 4 + (Math.abs(dz) / 7.0) ** 4) ** 0.25;
        const dome =
          y >= 14 &&
          rho <= 1 &&
          y <= 13 + 6.8 * Math.sqrt(Math.max(0, 1 - rho ** 3));
        const sq = (Math.abs(dx) / 8) ** 4 + (Math.abs(dz) / 6.8) ** 4;
        const curtain = y < 14 && z <= 2 && y >= hem(x) && sq <= 1 && sq >= 0.45;
        if (dome || curtain) h.set(x, y, z, tone(x, y, z));
      }

  const FR: Record<number, number> = {
    [-8]: 10, [-7]: 11, [-6]: 12, [-5]: 13, [-4]: 12, [-3]: 13, [-2]: 13,
    [-1]: 14, 0: 14, 1: 13, 2: 12, 3: 13, 4: 12, 5: 11, 6: 11, 7: 10,
  };
  Object.entries(FR).forEach(([xs, yb]) => {
    const x = Number(xs);
    for (let y = yb; y <= 14; y++) {
      h.set(x, y, 5, y === yb ? C.hairDark : tone(x, y, 5));
      if (y > yb) h.set(x, y, 6, tone(x, y, 6));
    }
  });

  [-8, -7, 6, 7].forEach((x) => {
    for (let y = 9; y <= 13; y++) {
      const z0 = y >= 12 ? 3 : y >= 10 ? 4 : 5;
      for (let z = z0; z <= 5; z++) h.set(x, y, z, tone(x, y, z));
    }
  });

  const top = (x: number, z: number) => {
    for (let y = 22; y >= 14; y--) if (h.has(x, y, z)) return y;
    return 14;
  };
  [[-3, -3], [1, -3], [3, 2], [-5, 2], [0, 3]].forEach(([x, z]) => {
    const y = Math.max(top(x, z), top(x + 1, z + 1));
    for (let dx = 0; dx < 2; dx++)
      for (let dz = 0; dz < 2; dz++)
        h.set(x + dx, y + 1, z + dz, tone(x + dx, y + 1, z + dz));
  });
}

/**
 * Red New Year hat: a white fur brim capping the crown, a tapering cone that
 * droops slightly back, and a pom-pom on the tip. It shares the head's voxel
 * grid, so it turns and wobbles together with the head.
 */
function buildHat(ht: ReturnType<typeof part>) {
  const cx = -0.5;
  const cz = -0.3;
  const RX = 8.4;
  const RZ = 7.0;
  const rho = (x: number, z: number, ox = cx, oz = cz) =>
    ((Math.abs(x - ox) / RX) ** 4 + (Math.abs(z - oz) / RZ) ** 4) ** 0.25;

  // Brim: two solid white rows over the crown.
  for (let x = -10; x <= 9; x++)
    for (let z = -8; z <= 7; z++) {
      const r = rho(x, z);
      if (r <= 1.08) ht.set(x, 16, z, r > 0.95 ? C.hatFurShade : C.hatFur);
      if (r <= 0.95) ht.set(x, 17, z, C.hatFur);
    }

  // Cone: shrinks and drifts back-right as it rises.
  for (let y = 18; y <= 23; y++) {
    const t = (y - 17) / 7;
    const k = 1 - 0.78 * t;
    const ox = cx + 2.4 * t * t;
    const oz = cz - 2.0 * t * t;
    for (let x = -10; x <= 9; x++)
      for (let z = -9; z <= 7; z++)
        if (rho(x, z, ox, oz) <= k)
          ht.set(x, y, z, z < oz ? C.hatRedDark : C.hatRed);
  }

  // Pom-pom at the tip.
  const px = Math.round(cx + 2.4);
  const pz = Math.round(cz - 2.0);
  for (let y = 23; y <= 24; y++)
    for (let x = px - 1; x <= px; x++)
      for (let z = pz - 1; z <= pz; z++) ht.set(x, y, z, C.hatFur);
}

const merge = (...lists: Voxel[][]): Voxel[] => {
  const m = new Map<number, Voxel>();
  for (const list of lists) for (const v of list) m.set(key(v.x, v.y, v.z), v);
  return Array.from(m.values());
};

export function buildModel({ hat = isNewYearSeason() }: { hat?: boolean } = {}): Model {
  const b = part();
  const h = part();
  const e = part();
  const p = part();
  const a = part();
  const al = part();
  const fl = part();
  const lg = part();
  const sn = part();
  const l = part();
  const g = part();
  const ht = part();
  if (hat) buildHat(ht);

  b.box(-3, 0, -3, 2, 1, 2, C.pants);
  lg.sbox(-4, 0, 3, -2, 2, 6, C.pants);
  lg.sbox(-4, 2, 3, -2, 2, 6, C.pantsLight);  sn.sbox(-5, 0, 7, -2, 4, 9, C.shoe);
  sn.sbox(-5, 4, 7, -2, 4, 9, C.shoeCap);
  sn.sbox(-5, 2, 7, -5, 2, 9, C.accent);
  sn.sbox(-2, 2, 7, -2, 2, 9, C.accent);
  sn.sbox(-5, 0, 10, -2, 4, 10, C.sole);
  sn.sbox(-4, 3, 10, -3, 3, 10, C.tread);
  sn.sbox(-4, 2, 10, -3, 2, 10, C.tread);

  b.box(-4, 2, -3, 3, 8, 2, C.hood);
  b.box(-4, 3, -3, 3, 3, 3, C.hoodDark);
  b.box(-3, 3, -5, 2, 8, -4, C.hoodDark);
  b.sbox(-2, 5, 3, -2, 7, 3, C.string);

  a.box(4, 3, -1, 5, 8, 1, C.hood);
  a.box(4, 2, -1, 5, 2, 1, C.hoodDark);
  a.box(4, 0, -1, 5, 1, 1, C.skin);
  al.box(-6, 4, -1, -5, 8, 1, C.hood);
  fl.box(-6, 3, -1, -5, 3, 1, C.hood);
  fl.box(-6, 2, -1, -5, 2, 1, C.hoodDark);
  fl.box(-6, 0, -1, -5, 1, 1, C.skin);

  l.box(7, 0, 3, 13, 0, 8, C.lap);
  for (let x = 8; x <= 12; x++)
    for (let z = 5; z <= 7; z++) if ((x + z) % 2 === 0) l.set(x, 0, z, C.lapKey);
  l.box(7, 1, 3, 13, 6, 3, C.lap);
  l.box(7, 1, 2, 13, 6, 2, C.lap);
  const screen = ["C.GG.", ".C...", "C.G..", "..CC."];
  screen.forEach((row, r) =>
    Array.from(row).forEach((ch, i) => {
      const x = 8 + i;
      const y = 5 - r;
      l.del(x, y, 3);
      if (ch === ".") l.set(x, y, 3, C.glass);
      else g.set(x, y, 3, ch === "C" ? C.cyan : C.green);
    }),
  );

  h.box(-7, 7, -5, 6, 16, 5, C.skin);
  for (let z = -5; z <= 5; z++) {
    h.del(-7, 7, z);
    h.del(6, 7, z);
  }

  buildHair(h);
  // The hat replaces the crown: drop the hair voxels above the brim so none
  // of them can poke through the cone.
  if (hat) h.list().forEach((v) => { if (v.y >= 18) h.del(v.x, v.y, v.z); });

  h.sbox(-6, 8, 5, -5, 8, 5, C.blush);
  h.box(-1, 8, 5, 0, 8, 5, C.mouth);

  const eyeCells: [number, number, number, number][] = [];
  for (const ex of [-5, 2])
    for (let x = ex; x < ex + 3; x++)
      for (let y = 10; y <= 12; y++)
        eyeCells.push([x, y, C.pantsLight, y === 12 ? C.lash : C.skin]);
  eyeCells.forEach(([x, y, c, alt]) => {
    h.del(x, y, 5);
    e.set(x, y, 5, c, alt);
  });

  const pupilCells: [number, number, number][] = [
    [-4, 11, C.hood], [-3, 11, C.hood], [-4, 10, C.hood], [-3, 10, C.hood],
    [3, 11, C.hood], [2, 11, C.hood], [3, 10, C.hood], [2, 10, C.hood],
  ];
  pupilCells.forEach(([x, y, c]) => p.set(x, y, 5, c));

  h.sbox(-6, 9, 6, -2, 13, 6, C.frame);
  [-5, -4, -3, 2, 3, 4].forEach((x) =>
    [10, 11, 12].forEach((y) => h.del(x, y, 6)),
  );
  h.box(-1, 11, 6, 0, 11, 6, C.frame);

  const lift = (list: Voxel[]) => list.map((v) => ({ ...v, y: v.y + 2 }));
  return {
    body: b.list(),
    head: lift(merge(h.list(), ht.list())),
    eyes: lift(e.list()),
    pupils: lift(p.list()),
    arm: a.list(),
    armL: al.list(),
    forearmL: fl.list(),
    legs: lg.list(),
    shins: sn.list(),
    laptop: l.list(),
    glow: g.list(),
  };
}

export function buildCup(): Voxel[] {
  const c = part();
  const cup = 0xf4efe6;
  const band = 0x1e9e6a;
  const lid = 0xd9cdb8;
  const coffee = 0x3b2416;

  for (let y = 0; y <= 3; y++)
    for (let x = -1; x <= 1; x++)
      for (let z = -1; z <= 1; z++)
        c.set(x, y, z, y === 2 ? band : cup);

  // A tiny mark on the green band, facing forward.
  c.set(0, 2, 1, cup);

  for (let x = -1; x <= 1; x++)
    for (let z = -1; z <= 1; z++) c.set(x, 4, z, lid);
  c.set(0, 4, 1, coffee);

  // Straw.
  c.set(1, 5, 0, band);
  c.set(1, 6, 0, band);

  return c.list();
}
