// Воксельная модель: чиби-хакер в худи.
// Чистые данные, без three.js. Оси: x вправо, y вверх, z к зрителю.
// Модель симметрична относительно x = -0.5 (зеркало: x -> -1 - x).

export interface Voxel {
  x: number;
  y: number;
  z: number;
  c: number; // цвет 0xRRGGBB
  alt?: number; // цвет при моргании (только для глаз)
}

export type Model = Record<
  "body" | "head" | "eyes" | "pupils" | "arm" | "armL" | "legs" | "laptop" | "glow",
  Voxel[]
>;

/** Плечо, вокруг которого вращается правая рука. */
export const ARM_PIVOT = { x: 4, y: 8, z: 0 };

/** Шарнир ног: вращаются вокруг него при взлёте. */
export const LEG_PIVOT = { x: -0.5, y: 2, z: 3.5 };

/** Шея: вокруг этой точки поворачивается голова. */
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
  frame: 0x16161e, // чёрная оправа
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
};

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
  // box + его зеркальная копия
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

// ── Причёска ────────────────────────────────────────────────
// Объём-«шапка» + рваный подол на затылке + длинная чёлка с пробором,
// боковые пряди у лица.
// Прядность: диагональные полосы тонов + редкие тёмные пряди.
function buildHair(h: ReturnType<typeof part>) {
  const cx = -0.5;
  const cz = -0.3;
  const hash = (a: number, b: number) => {
    const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  const tone = (x: number, y: number, z: number) => {
    // диагональные полосы прядей, сдвигаются с высотой
    const band = ((Math.floor(x * 0.9 + z * 0.55 - y * 0.45 + 40) % 4) + 4) % 4;
    // редкие тёмные пряди-проборы для объёма
    if (hash(x, z) > 0.87) return C.hairDark;
    if (y <= 10) return band % 2 === 0 ? C.hairMid : C.hairDark;
    return [C.hair, C.hairLight, C.hairMid, C.hairDark][band];
  };

  // длина прядей на затылке и висках: разная по колонкам = рваный край
  const LEN = [0, 2, 1, 3, 0, 2, 1];
  const hem = (x: number) => 8 + LEN[(((x + 10) % 7) + 7) % 7];

  for (let x = -10; x <= 9; x++)
    for (let y = 8; y <= 20; y++)
      for (let z = -8; z <= 8; z++) {
        const dx = x - cx;
        const dz = z - cz;
        // макушка: скруглённый «шлем», накрывает углы головы целиком
        const rho = ((Math.abs(dx) / 8.4) ** 4 + (Math.abs(dz) / 7.0) ** 4) ** 0.25;
        const dome =
          y >= 14 &&
          rho <= 1 &&
          y <= 13 + 6.8 * Math.sqrt(Math.max(0, 1 - rho ** 3));
        // затылок и виски: «стакан» со скруглёнными углами (только оболочка)
        const sq = (Math.abs(dx) / 8) ** 4 + (Math.abs(dz) / 6.8) ** 4;
        const curtain = y < 14 && z <= 2 && y >= hem(x) && sq <= 1 && sq >= 0.45;
        if (dome || curtain) h.set(x, y, z, tone(x, y, z));
      }

  // чёлка с пробором (нижняя граница пряди по колонкам), к кончику тоньше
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

  // боковые пряди, обрамляющие лицо (сужаются книзу)
  [-8, -7, 6, 7].forEach((x) => {
    for (let y = 9; y <= 13; y++) {
      const z0 = y >= 12 ? 3 : y >= 10 ? 4 : 5;
      for (let z = z0; z <= 5; z++) h.set(x, y, z, tone(x, y, z));
    }
  });

  // пучки прядей на макушке: только основание 2×2, без одиночных кубиков сверху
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

export function buildModel(): Model {
  const b = part(); // тело
  const h = part(); // голова
  const e = part(); // глаза (моргают)
  const p = part(); // радужка и зрачок (следят за курсором)
  const a = part(); // правая рука (машет)
  const al = part(); // левая рука (поднимается при взлёте)
  const lg = part(); // ноги (распрямляются при взлёте)
  const l = part(); // ноутбук
  const g = part(); // светящиеся пиксели

  // ── Ноги и кеды ─────────────────────────────────────────────
  // таз в штанах (сидит на полу), из него бёдра идут вперёд
  b.box(-4, 0, -3, 3, 2, 3, C.pants);
  b.box(-4, 2, -3, 3, 2, 3, C.pantsLight);
  lg.sbox(-4, 0, 4, -2, 2, 6, C.pants);
  lg.sbox(-4, 2, 4, -2, 2, 6, C.pantsLight);
  // кеды: стопа стоит «столбом» (носок вверх, пятка на полу),
  // подошва — плоская пластина, смотрит на зрителя
  lg.sbox(-5, 0, 7, -2, 4, 9, C.shoe);
  lg.sbox(-5, 4, 7, -2, 4, 9, C.shoeCap);
  lg.sbox(-5, 2, 7, -5, 2, 9, C.accent);
  lg.sbox(-2, 2, 7, -2, 2, 9, C.accent);
  lg.sbox(-5, 0, 10, -2, 4, 10, C.sole);
  lg.sbox(-4, 3, 10, -3, 3, 10, C.tread);
  lg.sbox(-4, 2, 10, -3, 2, 10, C.tread);

  // ── Торс, карман, капюшон, шнурки ───────────────────────────
  // худи лежит поверх таза; подол-резинка чуть нависает спереди
  b.box(-4, 3, -3, 3, 8, 2, C.hood);
  b.box(-4, 3, -3, 3, 3, 3, C.hoodDark);
  b.box(-3, 3, -5, 2, 8, -4, C.hoodDark);
  b.sbox(-2, 5, 3, -2, 7, 3, C.string);

  // ── Руки: правая машет, левая поднимается при взлёте ────────
  a.box(4, 3, -1, 5, 8, 1, C.hood);
  a.box(4, 2, -1, 5, 2, 1, C.hoodDark);
  a.box(4, 0, -1, 5, 1, 1, C.skin);
  al.box(-6, 3, -1, -5, 8, 1, C.hood);
  al.box(-6, 2, -1, -5, 2, 1, C.hoodDark);
  al.box(-6, 0, -1, -5, 1, 1, C.skin);

  // ── Ноутбук справа ─────────────────────────────────────────
  l.box(7, 0, 3, 13, 0, 8, C.lap);
  for (let x = 8; x <= 12; x++)
    for (let z = 5; z <= 7; z++) if ((x + z) % 2 === 0) l.set(x, 0, z, C.lapKey);
  l.box(7, 1, 3, 13, 6, 4, C.lap);
  l.box(7, 1, 2, 13, 6, 2, C.lap); // задняя крышка экрана, чтобы не просвечивал
  // экран утоплен: рамка на z=4, стекло на z=3, символы светятся
  const screen = ["C.GG.", ".C...", "C.G..", "..CC."]; // сверху вниз: y = 5..2
  screen.forEach((row, r) =>
    Array.from(row).forEach((ch, i) => {
      const x = 8 + i;
      const y = 5 - r;
      l.del(x, y, 4);
      if (ch === ".") l.set(x, y, 3, C.glass);
      else g.set(x, y, 3, ch === "C" ? C.cyan : C.green);
    }),
  );

  // ── Голова ─────────────────────────────────────────────────
  h.box(-7, 7, -5, 6, 16, 5, C.skin); // верхний ряд целиком под волосами
  // скругляем низ: убираем по крайнему вокселю слева и справа
  for (let z = -5; z <= 5; z++) {
    h.del(-7, 7, z);
    h.del(6, 7, z);
  }

  buildHair(h);

  // румянец и рот
  h.sbox(-6, 8, 5, -5, 8, 5, C.blush);
  h.box(-1, 8, 5, 0, 8, 5, C.mouth);

  // глаза в духе майнкрафта: ровный нейтральный фон без блика,
  // а роль зрачка играет квадрат 2×2
  const eyeCells: [number, number, number, number][] = [];
  for (const ex of [-5, 2])
    for (let x = ex; x < ex + 3; x++)
      for (let y = 10; y <= 12; y++)
        eyeCells.push([x, y, C.pantsLight, y === 12 ? C.lash : C.skin]);
  eyeCells.forEach(([x, y, c, alt]) => {
    h.del(x, y, 5);
    e.set(x, y, 5, c, alt);
  });

  // зрачок 2×2 на глаз, двигается за курсором
  const pupilCells: [number, number, number][] = [
    [-4, 11, C.hood], [-3, 11, C.hood], [-4, 10, C.hood], [-3, 10, C.hood],
    [3, 11, C.hood], [2, 11, C.hood], [3, 10, C.hood], [2, 10, C.hood],
  ];
  pupilCells.forEach(([x, y, c]) => p.set(x, y, 5, c));

  // очки: тонкая оправа вокруг глаз + переносица
  h.sbox(-6, 9, 6, -2, 13, 6, C.frame);
  [-5, -4, -3, 2, 3, 4].forEach((x) =>
    [10, 11, 12].forEach((y) => h.del(x, y, 6)),
  );
  h.box(-1, 11, 6, 0, 11, 6, C.frame);

  // голова (и глаза) сидят на шее: поднимаем на 2 вокселя над торсом
  const lift = (list: Voxel[]) => list.map((v) => ({ ...v, y: v.y + 2 }));
  return {
    body: b.list(),
    head: lift(h.list()),
    eyes: lift(e.list()),
    pupils: lift(p.list()),
    arm: a.list(),
    armL: al.list(),
    legs: lg.list(),
    laptop: l.list(),
    glow: g.list(),
  };
}
