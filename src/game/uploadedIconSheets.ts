import type { GbaExtraTypeId, PokemonTypeId } from './types';

export const UPLOADED_SHEET_URLS = {
  flowers: '/assets/aistudio/6d08044c4f2c8a26a1ce66e0f1eb7e11_0e641dc4.jpg',
  berries: '/assets/aistudio/77c240eec6d05ba23cf4feb552bdb5f0_c3cbdcd6.jpg',
  types: '/assets/aistudio/ec2d64ffb3a8a9abf16c85e85420c47d_30673964.jpg',
  rpg: '/assets/aistudio/67dd453c216d9d36779a7bd277c77043_abe77b6f.jpg',
} as const;

export type UploadedTypeIconId = GbaExtraTypeId | 'fairy';

export type UploadedBerryId =
  | 'oran'
  | 'sitrus'
  | 'pecha'
  | 'cheri'
  | 'lum'
  | 'leppa'
  | 'chesto'
  | 'rawst'
  | 'persim'
  | 'pinap'
  | 'grepa'
  | 'bluk'
  | 'enigma';

export type UploadedRpgIconId =
  | 'orb'
  | 'hp'
  | 'star'
  | 'burst'
  | 'attack'
  | 'speed'
  | 'lightning'
  | 'shield'
  | 'range'
  | 'arcane'
  | 'stats'
  | 'ice'
  | 'skull'
  | 'fire'
  | 'target'
  | 'cooldown'
  | 'luck'
  | 'ghost';

const TYPE_GRID: readonly (readonly UploadedTypeIconId[])[] = [
  ['normal', 'fire', 'water'],
  ['grass', 'electric', 'flying'],
  ['ground', 'rock', 'fighting'],
  ['ice', 'poison', 'bug'],
  ['ghost', 'psychic', 'dragon'],
  ['dark', 'fairy', 'steel'],
];

const BERRY_COORDS: Record<UploadedBerryId, readonly [number, number]> = {
  oran: [4, 7],
  sitrus: [2, 1],
  pecha: [6, 5],
  cheri: [0, 3],
  lum: [3, 0],
  leppa: [0, 2],
  chesto: [5, 2],
  rawst: [4, 4],
  persim: [6, 0],
  pinap: [2, 3],
  grepa: [1, 8],
  bluk: [5, 4],
  enigma: [6, 6],
};

const RPG_COORDS: Record<UploadedRpgIconId, readonly [number, number]> = {
  orb: [0, 0],
  hp: [0, 1],
  star: [0, 2],
  burst: [0, 3],
  attack: [0, 4],
  speed: [0, 5],
  lightning: [0, 6],
  shield: [1, 2],
  range: [1, 3],
  arcane: [1, 4],
  stats: [1, 5],
  ice: [2, 2],
  skull: [2, 4],
  fire: [3, 3],
  target: [3, 6],
  cooldown: [4, 0],
  luck: [5, 1],
  ghost: [5, 3],
};

export interface ExtractedSprite {
  canvas: HTMLCanvasElement;
  dataUrl: string;
  width: number;
  height: number;
}

interface SheetStore {
  flowers: ExtractedSprite[];
  berries: Partial<Record<UploadedBerryId, ExtractedSprite>>;
  types: Partial<Record<UploadedTypeIconId, ExtractedSprite>>;
  rpg: Partial<Record<UploadedRpgIconId, ExtractedSprite>>;
}

const store: SheetStore = {
  flowers: [],
  berries: {},
  types: {},
  rpg: {},
};

const listeners = new Set<() => void>();
let initStarted = false;
let version = 0;

function notifyReady(): void {
  version++;
  for (const fn of listeners) {
    fn();
  }
}

export function getUploadedSheetsVersion(): number {
  return version;
}

export function subscribeUploadedSheets(listener: () => void): () => void {
  ensureUploadedSheetsLoaded();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function drawToCanvas(img: HTMLImageElement): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  imageData: ImageData;
} {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('2D context unavailable');
  }
  ctx.drawImage(img, 0, 0);
  return {
    canvas,
    ctx,
    imageData: ctx.getImageData(0, 0, canvas.width, canvas.height),
  };
}

function maxChannelDiff(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = Math.abs(r1 - r2);
  const dg = Math.abs(g1 - g2);
  const db = Math.abs(b1 - b2);
  return dr > dg ? (dr > db ? dr : db) : dg > db ? dg : db;
}

function findProjectionRuns(
  mask: Uint8Array,
  expectedCount: number,
  minSize: number
): Array<[number, number]> {
  const runs: Array<[number, number]> = [];
  let inRun = false;
  let start = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] && !inRun) {
      start = i;
      inRun = true;
    } else if (!mask[i] && inRun) {
      if (i - start >= minSize) {
        runs.push([start, i]);
      }
      inRun = false;
    }
  }
  if (inRun && mask.length - start >= minSize) {
    runs.push([start, mask.length]);
  }
  if (runs.length === expectedCount) {
    return runs;
  }
  return [];
}

function cropAndExport(
  cellData: Uint8ClampedArray,
  w: number,
  h: number,
  squarePadRatio = 0.06,
  targetSize?: number,
  pixelated = false
): ExtractedSprite | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    const rowOff = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (cellData[rowOff + x * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;

  const tmp = document.createElement('canvas');
  tmp.width = trimW;
  tmp.height = trimH;
  const tctx = tmp.getContext('2d');
  if (!tctx) return null;
  const trimmed = tctx.createImageData(trimW, trimH);
  for (let y = 0; y < trimH; y++) {
    const srcStart = ((minY + y) * w + minX) * 4;
    const dstStart = y * trimW * 4;
    trimmed.data.set(cellData.subarray(srcStart, srcStart + trimW * 4), dstStart);
  }
  tctx.putImageData(trimmed, 0, 0);

  const outSide = targetSize ?? Math.max(trimW, trimH);
  const pad = Math.round(outSide * squarePadRatio);
  const avail = Math.max(4, outSide - pad * 2);
  const scale = Math.min(avail / trimW, avail / trimH);
  const drawW = Math.max(1, Math.round(trimW * scale));
  const drawH = Math.max(1, Math.round(trimH * scale));

  const out = document.createElement('canvas');
  out.width = outSide;
  out.height = outSide;
  const octx = out.getContext('2d');
  if (!octx) return null;
  octx.imageSmoothingEnabled = !pixelated;
  const dx = Math.floor((outSide - drawW) * 0.5);
  const dy = Math.floor((outSide - drawH) * 0.5);
  octx.drawImage(tmp, dx, dy, drawW, drawH);

  return {
    canvas: out,
    dataUrl: out.toDataURL('image/png'),
    width: outSide,
    height: outSide,
  };
}

function floodFillRemoveBg(
  cellData: Uint8ClampedArray,
  w: number,
  h: number,
  isBg: (r: number, g: number, b: number) => boolean,
  softFringeCleanup?: (r: number, g: number, b: number) => boolean
): void {
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const off = idx * 4;
    if (isBg(cellData[off], cellData[off + 1], cellData[off + 2])) {
      visited[idx] = 1;
      cellData[off + 3] = 0;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    tryEnqueue(x + 1, y);
    tryEnqueue(x - 1, y);
    tryEnqueue(x, y + 1);
    tryEnqueue(x, y - 1);
  }

  // Optional 1-pixel fringe pass to soften JPEG edge halo without eating dark outlines
  if (softFringeCleanup) {
    const toClear: number[] = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const off = idx * 4;
        if (cellData[off + 3] === 0) continue;
        const touchesTransparent =
          cellData[(idx - 1) * 4 + 3] === 0 ||
          cellData[(idx + 1) * 4 + 3] === 0 ||
          cellData[(idx - w) * 4 + 3] === 0 ||
          cellData[(idx + w) * 4 + 3] === 0;
        if (
          touchesTransparent &&
          softFringeCleanup(cellData[off], cellData[off + 1], cellData[off + 2])
        ) {
          toClear.push(off);
        }
      }
    }
    for (let i = 0; i < toClear.length; i++) {
      cellData[toClear[i] + 3] = 0;
    }
  }
}

function extractCellPixels(
  src: ImageData,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): { data: Uint8ClampedArray; w: number; h: number } {
  const cx0 = Math.max(0, Math.floor(x0));
  const cy0 = Math.max(0, Math.floor(y0));
  const cx1 = Math.min(src.width, Math.ceil(x1));
  const cy1 = Math.min(src.height, Math.ceil(y1));
  const w = Math.max(1, cx1 - cx0);
  const h = Math.max(1, cy1 - cy0);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const srcStart = ((cy0 + y) * src.width + cx0) * 4;
    const dstStart = y * w * 4;
    out.set(src.data.subarray(srcStart, srcStart + w * 4), dstStart);
  }
  return { data: out, w, h };
}

async function processFlowersSheet(): Promise<void> {
  const img = await loadImage(UPLOADED_SHEET_URLS.flowers);
  const { imageData } = drawToCanvas(img);
  const { width: W, height: H, data } = imageData;
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  const rowMask = new Uint8Array(H);
  const colMask = new Uint8Array(W);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const off = (y * W + x) * 4;
      if (maxChannelDiff(data[off], data[off + 1], data[off + 2], bgR, bgG, bgB) > 26) {
        rowMask[y] = 1;
        colMask[x] = 1;
      }
    }
  }

  let rows = findProjectionRuns(rowMask, 3, 40);
  let cols = findProjectionRuns(colMask, 4, 40);

  if (rows.length !== 3) {
    const top = Math.round(H * 0.13);
    const bot = Math.round(H * 0.87);
    const step = (bot - top) / 3;
    rows = [0, 1, 2].map((r) => [Math.round(top + r * step), Math.round(top + (r + 1) * step)]);
  }
  if (cols.length !== 4) {
    const step = W / 4;
    cols = [0, 1, 2, 3].map((c) => [Math.round(c * step), Math.round((c + 1) * step)]);
  }

  const extracted: ExtractedSprite[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const pad = 4;
      const cell = extractCellPixels(
        imageData,
        cols[c][0] - pad,
        rows[r][0] - pad,
        cols[c][1] + pad,
        rows[r][1] + pad
      );
      floodFillRemoveBg(
        cell.data,
        cell.w,
        cell.h,
        (cr, cg, cb) => maxChannelDiff(cr, cg, cb, bgR, bgG, bgB) <= 30,
        (cr, cg, cb) => cr > 224 && cg > 224 && cb > 224
      );
      const sprite = cropAndExport(cell.data, cell.w, cell.h, 0.04, 48, true);
      if (sprite) extracted.push(sprite);
    }
  }
  store.flowers = extracted;
  notifyReady();
}

async function processBerriesSheet(): Promise<void> {
  const img = await loadImage(UPLOADED_SHEET_URLS.berries);
  const { imageData } = drawToCanvas(img);
  const { width: W, height: H, data } = imageData;

  const sampleRgb = (x: number, y: number): [number, number, number] => {
    const sx = Math.max(0, Math.min(W - 1, Math.round(x)));
    const sy = Math.max(0, Math.min(H - 1, Math.round(y)));
    const off = (sy * W + sx) * 4;
    return [data[off], data[off + 1], data[off + 2]];
  };

  // Sample the diagonal background tones directly from the sheet margins
  const bgSamples: Array<[number, number, number]> = [
    sampleRgb(6, 6), // light pink left
    sampleRgb(W * 0.85, 6), // warm deep amber
    sampleRgb(W - 6, H - 6), // right amber stripe
    sampleRgb(W * 0.72, H - 6), // mid-right amber
  ];

  const gridLeft = W * 0.044;
  const gridRight = W * 0.956;
  const gridTop = H * 0.036;
  const gridBottom = H * 0.964;
  const cellW = (gridRight - gridLeft) / 10;
  const cellH = (gridBottom - gridTop) / 7;

  const entries = Object.entries(BERRY_COORDS) as Array<
    [UploadedBerryId, readonly [number, number]]
  >;

  for (const [berryId, [row, col]] of entries) {
    const x0 = gridLeft + col * cellW - 2;
    const y0 = gridTop + row * cellH - 2;
    const x1 = gridLeft + (col + 1) * cellW + 2;
    const y1 = gridTop + (row + 1) * cellH + 2;
    const cell = extractCellPixels(imageData, x0, y0, x1, y1);

    // Also include non-dark corners of this cell for exact diagonal-edge matching
    const localBgs: Array<[number, number, number]> = [...bgSamples];
    const cornerCoords: Array<[number, number]> = [
      [1, 1],
      [cell.w - 2, 1],
      [1, cell.h - 2],
      [cell.w - 2, cell.h - 2],
    ];
    for (const [cx, cy] of cornerCoords) {
      const off = (cy * cell.w + cx) * 4;
      const r = cell.data[off];
      const g = cell.data[off + 1];
      const b = cell.data[off + 2];
      if (Math.max(r, g, b) > 130) {
        localBgs.push([r, g, b]);
      }
    }

    const matchesBg = (r: number, g: number, b: number, tol: number): boolean => {
      // Never erase dark outlines
      if (Math.max(r, g, b) < 110) return false;
      for (let i = 0; i < localBgs.length; i++) {
        const bg = localBgs[i];
        if (maxChannelDiff(r, g, b, bg[0], bg[1], bg[2]) <= tol) {
          return true;
        }
      }
      return false;
    };

    floodFillRemoveBg(
      cell.data,
      cell.w,
      cell.h,
      (r, g, b) => matchesBg(r, g, b, 36),
      (r, g, b) => matchesBg(r, g, b, 52)
    );

    const sprite = cropAndExport(cell.data, cell.w, cell.h, 0.06, 48, false);
    if (sprite) {
      store.berries[berryId] = sprite;
    }
  }
  notifyReady();
}

async function processTypesSheet(): Promise<void> {
  const img = await loadImage(UPLOADED_SHEET_URLS.types);
  const { imageData } = drawToCanvas(img);
  const { width: W, height: H, data } = imageData;

  const cellW = W / 3;
  const cellH = H / 6;

  // Detect each cell's pale ice-blue ring right/bottom bounds and unobstructed bottom width
  interface RingMeasure {
    row: number;
    col: number;
    typeId: UploadedTypeIconId;
    maxX: number;
    maxY: number;
    diam: number;
  }

  const measures: RingMeasure[] = [];
  const validDiams: number[] = [];

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 3; col++) {
      const x0 = Math.floor(col * cellW);
      const y0 = Math.floor(row * cellH);
      const x1 = Math.min(W, Math.ceil((col + 1) * cellW));
      const y1 = Math.min(H, Math.ceil((row + 1) * cellH));

      let maxX = x0;
      let maxY = y0;
      let minX = x1;

      for (let y = y0; y < y1; y++) {
        const rowOff = y * W * 4;
        for (let x = x0; x < x1; x++) {
          const off = rowOff + x * 4;
          const r = data[off];
          const g = data[off + 1];
          const b = data[off + 2];
          // Pale ice-blue circular ring color
          const isRing =
            r >= 170 && g >= 200 && b >= 210 && b >= r - 6 && Math.abs(g - b) <= 28;
          if (isRing) {
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
            if (x < minX) minX = x;
          }
        }
      }

      // Measure unobstructed horizontal span across lower ring half (row Y between maxY-45% and maxY-18%)
      const diam = maxX > minX ? maxX - minX : cellW * 0.64;
      if (diam > cellW * 0.5 && diam < cellW * 0.8) {
        validDiams.push(diam);
      }

      measures.push({
        row,
        col,
        typeId: TYPE_GRID[row][col],
        maxX,
        maxY,
        diam,
      });
    }
  }

  validDiams.sort((a, b) => a - b);
  const medianDiam =
    validDiams.length > 0 ? validDiams[Math.floor(validDiams.length * 0.5)] : cellW * 0.64;
  const ringR = medianDiam * 0.5;
  const innerR = ringR * 0.72;

  for (const m of measures) {
    const cx = m.maxX - ringR;
    const cy = m.maxY - ringR;
    const boxR = Math.ceil(innerR + 2);
    const x0 = Math.floor(cx - boxR);
    const y0 = Math.floor(cy - boxR);
    const x1 = Math.ceil(cx + boxR);
    const y1 = Math.ceil(cy + boxR);

    const cell = extractCellPixels(imageData, x0, y0, x1, y1);
    const localCx = cx - Math.max(0, x0);
    const localCy = cy - Math.max(0, y0);
    const innerRSq = innerR * innerR;

    // Mask out everything outside the inner circle (removes the pale ring & weakness dots completely)
    for (let y = 0; y < cell.h; y++) {
      const dy = y - localCy;
      for (let x = 0; x < cell.w; x++) {
        const dx = x - localCx;
        if (dx * dx + dy * dy > innerRSq) {
          const off = (y * cell.w + x) * 4;
          cell.data[off] = 0;
          cell.data[off + 1] = 0;
          cell.data[off + 2] = 0;
          cell.data[off + 3] = 0;
        }
      }
    }

    // Flood-fill pure black interior backdrop from outside the inner symbol
    floodFillRemoveBg(
      cell.data,
      cell.w,
      cell.h,
      (r, g, b) => Math.max(r, g, b) <= 24,
      (r, g, b) => Math.max(r, g, b) <= 36
    );

    const sprite = cropAndExport(cell.data, cell.w, cell.h, 0.08, 64, false);
    if (sprite) {
      store.types[m.typeId] = sprite;
    }
  }
  notifyReady();
}

async function processRpgSheet(): Promise<void> {
  const img = await loadImage(UPLOADED_SHEET_URLS.rpg);
  const { imageData } = drawToCanvas(img);
  const { width: W, height: H, data } = imageData;

  const off0 = (5 * W + 5) * 4;
  const bgR = data[off0];
  const bgG = data[off0 + 1];
  const bgB = data[off0 + 2];

  const rowMask = new Uint8Array(H);
  const colMask = new Uint8Array(W);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const off = (y * W + x) * 4;
      if (maxChannelDiff(data[off], data[off + 1], data[off + 2], bgR, bgG, bgB) > 22) {
        rowMask[y] = 1;
        colMask[x] = 1;
      }
    }
  }

  let rows = findProjectionRuns(rowMask, 6, 30);
  let cols = findProjectionRuns(colMask, 7, 30);

  if (rows.length !== 6) {
    const top = Math.round(H * 0.11);
    const bot = Math.round(H * 0.88);
    const step = (bot - top) / 6;
    rows = [0, 1, 2, 3, 4, 5].map((r) => [Math.round(top + r * step), Math.round(top + (r + 1) * step)]);
  }
  if (cols.length !== 7) {
    const left = Math.round(W * 0.09);
    const right = Math.round(W * 0.91);
    const step = (right - left) / 7;
    cols = [0, 1, 2, 3, 4, 5, 6].map((c) => [Math.round(left + c * step), Math.round(left + (c + 1) * step)]);
  }

  const entries = Object.entries(RPG_COORDS) as Array<
    [UploadedRpgIconId, readonly [number, number]]
  >;

  for (const [iconId, [row, col]] of entries) {
    const pad = 4;
    const cell = extractCellPixels(
      imageData,
      cols[col][0] - pad,
      rows[row][0] - pad,
      cols[col][1] + pad,
      rows[row][1] + pad
    );
    floodFillRemoveBg(
      cell.data,
      cell.w,
      cell.h,
      (r, g, b) => maxChannelDiff(r, g, b, bgR, bgG, bgB) <= 26,
      (r, g, b) => maxChannelDiff(r, g, b, bgR, bgG, bgB) <= 38
    );
    const sprite = cropAndExport(cell.data, cell.w, cell.h, 0.06, 48, true);
    if (sprite) {
      store.rpg[iconId] = sprite;
    }
  }
  notifyReady();
}

export function ensureUploadedSheetsLoaded(): void {
  if (initStarted || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  initStarted = true;
  void processFlowersSheet().catch(() => {});
  void processBerriesSheet().catch(() => {});
  void processTypesSheet().catch(() => {});
  void processRpgSheet().catch(() => {});
}

// ==================== ACCESSORS ====================

export function getUploadedFlowerSprite(index: number): ExtractedSprite | null {
  ensureUploadedSheetsLoaded();
  if (store.flowers.length === 0) return null;
  const safeIdx = ((index % store.flowers.length) + store.flowers.length) % store.flowers.length;
  return store.flowers[safeIdx] ?? null;
}

export function getUploadedBerrySprite(berry: UploadedBerryId): ExtractedSprite | null {
  ensureUploadedSheetsLoaded();
  return store.berries[berry] ?? null;
}

export function getUploadedTypeSprite(type: UploadedTypeIconId): ExtractedSprite | null {
  ensureUploadedSheetsLoaded();
  return store.types[type] ?? null;
}

export function getUploadedRpgSprite(icon: UploadedRpgIconId): ExtractedSprite | null {
  ensureUploadedSheetsLoaded();
  return store.rpg[icon] ?? null;
}

// Biome-matched flower & berry selections for environmental map decoration
const MEADOW_FLOWERS = [0, 1, 2, 3, 4, 5, 10, 11];
const VOLCANIC_FLOWERS = [3, 5, 8, 4, 11, 2];
const FROST_FLOWERS = [0, 7, 9, 1];
const MYSTIC_FLOWERS = [6, 7, 9, 8, 0];

const MEADOW_BERRIES: UploadedBerryId[] = ['oran', 'pecha', 'cheri', 'sitrus', 'lum', 'grepa'];
const VOLCANIC_BERRIES: UploadedBerryId[] = ['cheri', 'leppa', 'sitrus', 'pinap'];
const FROST_BERRIES: UploadedBerryId[] = ['rawst', 'oran', 'chesto', 'bluk'];
const MYSTIC_BERRIES: UploadedBerryId[] = ['bluk', 'chesto', 'persim', 'enigma', 'pecha'];

function classifyZoneTheme(zoneName: string): 'frost' | 'volcanic' | 'mystic' | 'meadow' {
  const z = zoneName.toLowerCase();
  if (
    z.includes('gelo') ||
    z.includes('neve') ||
    z.includes('glac') ||
    z.includes('congel') ||
    z.includes('cristal') ||
    z.includes('geada') ||
    z.includes('frio')
  ) {
    return 'frost';
  }
  if (
    z.includes('vulc') ||
    z.includes('lava') ||
    z.includes('brasa') ||
    z.includes('fogo') ||
    z.includes('cinza') ||
    z.includes('deserto') ||
    z.includes('duna') ||
    z.includes('forja') ||
    z.includes('outon')
  ) {
    return 'volcanic';
  }
  if (
    z.includes('somb') ||
    z.includes('fantas') ||
    z.includes('abism') ||
    z.includes('névoa') ||
    z.includes('nevoa') ||
    z.includes('cripta') ||
    z.includes('ruína') ||
    z.includes('ruina') ||
    z.includes('pântano') ||
    z.includes('pantano') ||
    z.includes('noite') ||
    z.includes('eclipse') ||
    z.includes('torre') ||
    z.includes('caverna')
  ) {
    return 'mystic';
  }
  return 'meadow';
}

export function pickAmbientFlowerForZone(
  zoneName: string,
  hash: number
): ExtractedSprite | null {
  ensureUploadedSheetsLoaded();
  if (store.flowers.length === 0) return null;
  const theme = classifyZoneTheme(zoneName);
  const pool =
    theme === 'frost'
      ? FROST_FLOWERS
      : theme === 'volcanic'
        ? VOLCANIC_FLOWERS
        : theme === 'mystic'
          ? MYSTIC_FLOWERS
          : MEADOW_FLOWERS;
  const idx = pool[Math.abs(hash) % pool.length];
  return store.flowers[idx] ?? store.flowers[0] ?? null;
}

export function pickAmbientBerryForZone(
  zoneName: string,
  hash: number
): ExtractedSprite | null {
  ensureUploadedSheetsLoaded();
  const theme = classifyZoneTheme(zoneName);
  const pool =
    theme === 'frost'
      ? FROST_BERRIES
      : theme === 'volcanic'
        ? VOLCANIC_BERRIES
        : theme === 'mystic'
          ? MYSTIC_BERRIES
          : MEADOW_BERRIES;
  const id = pool[Math.abs(hash) % pool.length];
  return store.berries[id] ?? null;
}

export const ALL_PLAYABLE_FILTER_TYPES: ReadonlyArray<{
  id: PokemonTypeId;
  label: string;
}> = [
  { id: 'electric', label: 'Elétrico' },
  { id: 'fire', label: 'Fogo' },
  { id: 'water', label: 'Água' },
  { id: 'grass', label: 'Planta' },
  { id: 'normal', label: 'Normal' },
  { id: 'fighting', label: 'Lutador' },
  { id: 'psychic', label: 'Psíquico' },
  { id: 'ghost', label: 'Fantasma' },
  { id: 'dark', label: 'Sombrio' },
  { id: 'dragon', label: 'Dragão' },
  { id: 'ice', label: 'Gelo' },
  { id: 'steel', label: 'Aço' },
  { id: 'ground', label: 'Terra' },
  { id: 'flying', label: 'Voador' },
  { id: 'bug', label: 'Inseto' },
];
