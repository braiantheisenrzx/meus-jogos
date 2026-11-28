import {
  getAnimDataUrl,
  getIdleSheetUrl,
  getPokeApiSpriteUrl,
  getWalkSheetUrl,
} from './constants';

export interface SpriteSheetMeta {
  cacheKey: string;
  dexId: string;
  isShiny: boolean;
  pokeApiSpriteId?: number;
  usedFallbackBaseForShiny: boolean;
  isSingleFrameFallback: boolean;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  image: HTMLImageElement;
  frameWidth: number;
  frameHeight: number;
  framesCount: number;
  rowsCount: number;
  durations: number[];
  totalTicks: number;
  status: 'loading' | 'ready' | 'failed';
  shadowCanvas?: HTMLCanvasElement | null;
}

interface ParsedAnimInfo {
  frameWidth: number;
  frameHeight: number;
  durations: number[];
}

class SpriteCollabManager {
  private cache = new Map<string, SpriteSheetMeta>();
  private readyCount = 0;
  private reducedMotion = false;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.retryFailedSheets();
      });
    }
  }

  public retryFailedSheets(): void {
    for (const [key, entry] of this.cache.entries()) {
      if (entry.status === 'failed') {
        this.cache.delete(key);
      }
    }
  }

  public setReducedMotion(enabled: boolean): void {
    this.reducedMotion = Boolean(enabled);
  }

  public isReducedMotion(): boolean {
    return this.reducedMotion;
  }

  public preload(dexIds: string[], isShiny = false): void {
    for (const id of dexIds) {
      this.getSheet(id, isShiny);
    }
  }

  public getLoadedCount(): number {
    return this.readyCount;
  }

  public getSheet(
    dexId: string,
    isShiny = false,
    pokeApiSpriteId?: number
  ): SpriteSheetMeta {
    const cacheKey = `${dexId}_${isShiny ? 'shiny' : 'normal'}_${pokeApiSpriteId ?? 'pmd'}`;
    const existing = this.cache.get(cacheKey);
    if (existing) return existing;

    const img = new Image();
    img.crossOrigin = 'anonymous';

    const entry: SpriteSheetMeta = {
      cacheKey,
      dexId,
      isShiny,
      pokeApiSpriteId,
      usedFallbackBaseForShiny: false,
      isSingleFrameFallback: false,
      cropX: 0,
      cropY: 0,
      cropW: 32,
      cropH: 32,
      image: img,
      frameWidth: 32,
      frameHeight: 32,
      framesCount: 4,
      rowsCount: 8,
      durations: [8, 8, 8, 8],
      totalTicks: 32,
      status: 'loading',
    };
    this.cache.set(cacheKey, entry);

    void this.loadSheetAndXml(entry);
    return entry;
  }

  private async loadSheetAndXml(entry: SpriteSheetMeta): Promise<void> {
    let xmlInfo: ParsedAnimInfo | null = null;

    // Fetch AnimData.xml (try shiny folder first if shiny, then base folder)
    const xmlUrls = entry.isShiny
      ? [getAnimDataUrl(entry.dexId, true), getAnimDataUrl(entry.dexId, false)]
      : [getAnimDataUrl(entry.dexId, false)];

    for (const url of xmlUrls) {
      try {
        const resp = await fetch(url, { mode: 'cors' });
        if (resp.ok) {
          const xmlText = await resp.text();
          xmlInfo = this.parseAnimDataXml(xmlText);
          if (xmlInfo) break;
        }
      } catch {
        // Continue to next URL or heuristic
      }
    }

    // Attempt PMDCollab sprite sheet URLs in priority order
    let loaded = false;
    if (entry.isShiny) {
      loaded = await this.loadImage(entry.image, getWalkSheetUrl(entry.dexId, true));
      if (!loaded) {
        loaded = await this.loadImage(entry.image, getIdleSheetUrl(entry.dexId, true));
      }
      if (!loaded) {
        loaded = await this.loadImage(entry.image, getWalkSheetUrl(entry.dexId, false));
        if (!loaded) {
          loaded = await this.loadImage(entry.image, getIdleSheetUrl(entry.dexId, false));
        }
        if (loaded) {
          entry.usedFallbackBaseForShiny = true;
        }
      }
    } else {
      loaded = await this.loadImage(entry.image, getWalkSheetUrl(entry.dexId, false));
      if (!loaded) {
        loaded = await this.loadImage(entry.image, getIdleSheetUrl(entry.dexId, false));
      }
    }

    // Fallback to official 96x96 pixel sprite from PokeAPI (used for Mega/Gigantamax forms without PMDCollab walk sheets)
    if (!loaded && entry.pokeApiSpriteId) {
      if (entry.isShiny) {
        loaded = await this.loadImage(
          entry.image,
          getPokeApiSpriteUrl(entry.pokeApiSpriteId, true)
        );
        if (!loaded) {
          loaded = await this.loadImage(
            entry.image,
            getPokeApiSpriteUrl(entry.pokeApiSpriteId, false)
          );
          if (loaded) {
            entry.usedFallbackBaseForShiny = true;
          }
        }
      } else {
        loaded = await this.loadImage(
          entry.image,
          getPokeApiSpriteUrl(entry.pokeApiSpriteId, false)
        );
      }

      if (loaded && entry.image.naturalWidth > 0 && entry.image.naturalHeight > 0) {
        entry.isSingleFrameFallback = true;
        const bounds = this.computeTrimmedBounds(entry.image);
        entry.cropX = bounds.x;
        entry.cropY = bounds.y;
        entry.cropW = bounds.w;
        entry.cropH = bounds.h;
        entry.frameWidth = bounds.w;
        entry.frameHeight = bounds.h;
        entry.framesCount = 1;
        entry.rowsCount = 1;
        entry.durations = [8];
        entry.totalTicks = 8;
        entry.status = 'ready';
        this.readyCount++;
        return;
      }
    }

    if (!loaded) {
      entry.status = 'failed';
      return;
    }

    const natW = entry.image.naturalWidth;
    const natH = entry.image.naturalHeight;
    if (natW <= 0 || natH <= 0) {
      entry.status = 'failed';
      return;
    }

    if (
      xmlInfo &&
      xmlInfo.frameWidth > 0 &&
      xmlInfo.frameHeight > 0 &&
      natW >= xmlInfo.frameWidth &&
      natH >= xmlInfo.frameHeight
    ) {
      entry.frameWidth = xmlInfo.frameWidth;
      entry.frameHeight = xmlInfo.frameHeight;
      entry.framesCount = Math.max(1, Math.floor(natW / xmlInfo.frameWidth));
      entry.rowsCount = Math.max(1, Math.floor(natH / xmlInfo.frameHeight));
      entry.durations =
        xmlInfo.durations.length === entry.framesCount
          ? xmlInfo.durations
          : Array.from({ length: entry.framesCount }, () => 8);
    } else {
      const rows = natH >= 128 && natH % 8 === 0 ? 8 : 1;
      const fh = Math.floor(natH / rows);
      const frames = Math.max(1, Math.round(natW / Math.max(16, fh)));
      const fw = Math.floor(natW / frames);
      entry.rowsCount = rows;
      entry.frameHeight = fh;
      entry.frameWidth = fw;
      entry.framesCount = frames;
      entry.durations = Array.from({ length: frames }, () => 8);
    }

    entry.totalTicks = Math.max(
      1,
      entry.durations.reduce((sum, d) => sum + Math.max(1, d), 0)
    );
    entry.status = 'ready';
    this.readyCount++;
  }

  private computeTrimmedBounds(img: HTMLImageElement): {
    x: number;
    y: number;
    w: number;
    h: number;
  } {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    try {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return { x: 0, y: 0, w, h };
      octx.drawImage(img, 0, 0);
      const data = octx.getImageData(0, 0, w, h).data;
      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      let found = false;

      for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
          const alpha = data[(py * w + px) * 4 + 3];
          if (alpha > 16) {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
            found = true;
          }
        }
      }

      if (found && maxX >= minX && maxY >= minY) {
        return {
          x: minX,
          y: minY,
          w: maxX - minX + 1,
          h: maxY - minY + 1,
        };
      }
    } catch {
      // Fallback to untrimmed image bounds if canvas readback fails
    }
    return { x: 0, y: 0, w, h };
  }

  private loadImage(img: HTMLImageElement, url: string): Promise<boolean> {
    return new Promise((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  }

  private parseAnimDataXml(xmlText: string): ParsedAnimInfo | null {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(xmlText, 'application/xml');
      const animNodes = Array.from(doc.querySelectorAll('Anim'));
      if (animNodes.length === 0) return null;

      const findAnimByName = (name: string) =>
        animNodes.find((n) => n.querySelector('Name')?.textContent?.trim() === name);

      let target = findAnimByName('Walk') ?? findAnimByName('Idle') ?? animNodes[0];
      const copyOf = target.querySelector('CopyOf')?.textContent?.trim();
      if (copyOf) {
        const referenced = findAnimByName(copyOf);
        if (referenced) target = referenced;
      }

      const fw = parseInt(target.querySelector('FrameWidth')?.textContent ?? '0', 10);
      const fh = parseInt(target.querySelector('FrameHeight')?.textContent ?? '0', 10);
      const durations = Array.from(target.querySelectorAll('Durations > Duration'))
        .map((d) => parseInt(d.textContent ?? '8', 10))
        .filter((n) => !Number.isNaN(n) && n > 0);

      if (fw > 0 && fh > 0) {
        return {
          frameWidth: fw,
          frameHeight: fh,
          durations: durations.length > 0 ? durations : [8, 8, 8, 8],
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  public directionFromVector(vx: number, vy: number): number {
    if (Math.hypot(vx, vy) < 0.01) return 0;
    const angle = Math.atan2(vy, vx);
    const rel = Math.PI / 2 - angle;
    const norm = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.round(norm / (Math.PI / 4)) % 8;
  }

  public getFrameIndex(sheet: SpriteSheetMeta, animTimeSec: number): number {
    if (sheet.framesCount <= 1) return 0;
    const tick = (animTimeSec * 44) % sheet.totalTicks;
    let accum = 0;
    for (let i = 0; i < sheet.durations.length; i++) {
      accum += Math.max(1, sheet.durations[i]);
      if (tick < accum) return i;
    }
    return 0;
  }

  public drawSprite(
    ctx: CanvasRenderingContext2D,
    dexId: string,
    x: number,
    y: number,
    dirRow: number,
    animTimeSec: number,
    scale: number,
    fallbackColor: string,
    fallbackRadius: number,
    hitFlash: boolean,
    isShiny = false,
    pokeApiSpriteId?: number
  ): void {
    const sheet = this.getSheet(dexId, isShiny, pokeApiSpriteId);

    if (sheet.status === 'ready') {
      if (sheet.isSingleFrameFallback) {
        // Normalize trimmed pixel sprite strictly to standard explorer height (even for Gigantamax forms!)
        const targetH = 31 * scale;
        const maxW = 35 * scale;
        const aspect = sheet.cropW / Math.max(1, sheet.cropH);
        let drawH = targetH;
        let drawW = drawH * aspect;
        if (drawW > maxW) {
          drawW = maxW;
          drawH = drawW / Math.max(0.25, aspect);
        }

        const hop = this.reducedMotion ? 0 : Math.abs(Math.sin(animTimeSec * 11)) * 3.0;
        const sway = this.reducedMotion ? 0 : Math.sin(animTimeSec * 11) * 0.055;
        const faceRight = dirRow === 1 || dirRow === 2 || dirRow === 3;

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(x), Math.round(y - hop));
        if (sway !== 0) {
          ctx.rotate(sway);
        }
        if (faceRight) {
          ctx.scale(-1, 1);
        }
        if (isShiny && sheet.usedFallbackBaseForShiny) {
          ctx.filter = 'hue-rotate(38deg) saturate(1.3) brightness(1.08)';
        }

        ctx.drawImage(
          sheet.image,
          sheet.cropX,
          sheet.cropY,
          sheet.cropW,
          sheet.cropH,
          Math.round(-drawW * 0.5),
          Math.round(-drawH * 0.62),
          Math.round(drawW),
          Math.round(drawH)
        );

        ctx.filter = 'none';
        if (hitFlash) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, -2, fallbackRadius * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }

      const frameIdx = this.reducedMotion ? 0 : this.getFrameIndex(sheet, animTimeSec);
      const row = Math.min(dirRow, sheet.rowsCount - 1);
      const sx = frameIdx * sheet.frameWidth;
      const sy = row * sheet.frameHeight;

      const drawW = sheet.frameWidth * scale;
      const drawH = sheet.frameHeight * scale;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (isShiny && sheet.usedFallbackBaseForShiny) {
        ctx.filter = 'hue-rotate(38deg) saturate(1.3) brightness(1.08)';
      }

      ctx.drawImage(
        sheet.image,
        sx,
        sy,
        sheet.frameWidth,
        sheet.frameHeight,
        Math.round(x - drawW * 0.5),
        Math.round(y - drawH * 0.58),
        Math.round(drawW),
        Math.round(drawH)
      );

      ctx.filter = 'none';
      if (hitFlash) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y - 2, fallbackRadius * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const bob = this.reducedMotion ? 0 : Math.sin(animTimeSec * 10) * 2.5;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.fillStyle = hitFlash ? '#FFFFFF' : fallbackColor;
    ctx.beginPath();
    ctx.arc(0, 0, fallbackRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isShiny ? '#FACC15' : '#0B1416';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const eyeOffsetX =
      dirRow === 2 || dirRow === 1 || dirRow === 3
        ? 4
        : dirRow === 6 || dirRow === 5 || dirRow === 7
          ? -4
          : 0;
    const eyeOffsetY = dirRow === 4 ? -4 : 1;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-4 + eyeOffsetX * 0.6, eyeOffsetY, 2.2, 0, Math.PI * 2);
    ctx.arc(4 + eyeOffsetX * 0.6, eyeOffsetY, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private getShadowCanvas(sheet: SpriteSheetMeta): HTMLCanvasElement | null {
    if (sheet.shadowCanvas !== undefined) {
      return sheet.shadowCanvas;
    }
    const w = sheet.image.naturalWidth;
    const h = sheet.image.naturalHeight;
    if (w <= 0 || h <= 0) {
      sheet.shadowCanvas = null;
      return null;
    }
    try {
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const sctx = off.getContext('2d');
      if (!sctx) {
        sheet.shadowCanvas = null;
        return null;
      }
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(sheet.image, 0, 0);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = '#050A0C';
      sctx.fillRect(0, 0, w, h);
      sheet.shadowCanvas = off;
      return off;
    } catch {
      sheet.shadowCanvas = null;
      return null;
    }
  }

  public drawSpriteShadow(
    ctx: CanvasRenderingContext2D,
    dexId: string,
    x: number,
    groundY: number,
    dirRow: number,
    animTimeSec: number,
    scale: number,
    isShiny = false,
    pokeApiSpriteId?: number
  ): boolean {
    if (this.reducedMotion) return false;
    const sheet = this.getSheet(dexId, isShiny, pokeApiSpriteId);
    if (sheet.status !== 'ready') return false;

    const shadowCanvas = this.getShadowCanvas(sheet);
    if (!shadowCanvas) return false;

    if (sheet.isSingleFrameFallback) {
      const targetH = 31 * scale;
      const maxW = 35 * scale;
      const aspect = sheet.cropW / Math.max(1, sheet.cropH);
      let drawH = targetH;
      let drawW = drawH * aspect;
      if (drawW > maxW) {
        drawW = maxW;
        drawH = drawW / Math.max(0.25, aspect);
      }

      const hop = Math.abs(Math.sin(animTimeSec * 11)) * 3.0;
      const hopShrink = 1 - hop * 0.025;
      const faceRight = dirRow === 1 || dirRow === 2 || dirRow === 3;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.38;
      ctx.translate(Math.round(x), Math.round(groundY));
      ctx.transform(1, 0, -0.22, 0.36, 0, 0);
      ctx.scale(faceRight ? -hopShrink : hopShrink, hopShrink);
      ctx.drawImage(
        shadowCanvas,
        sheet.cropX,
        sheet.cropY,
        sheet.cropW,
        sheet.cropH,
        Math.round(-drawW * 0.52),
        Math.round(-drawH * 0.88),
        Math.round(drawW * 1.04),
        Math.round(drawH)
      );
      ctx.restore();
      return true;
    }

    const frameIdx = this.getFrameIndex(sheet, animTimeSec);
    const row = Math.min(dirRow, sheet.rowsCount - 1);
    const sx = frameIdx * sheet.frameWidth;
    const sy = row * sheet.frameHeight;
    const drawW = sheet.frameWidth * scale;
    const drawH = sheet.frameHeight * scale;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.38;
    ctx.translate(Math.round(x), Math.round(groundY));
    ctx.transform(1, 0, -0.22, 0.36, 0, 0);
    ctx.drawImage(
      shadowCanvas,
      sx,
      sy,
      sheet.frameWidth,
      sheet.frameHeight,
      Math.round(-drawW * 0.52),
      Math.round(-drawH * 0.88),
      Math.round(drawW * 1.04),
      Math.round(drawH)
    );
    ctx.restore();
    return true;
  }
}

export const spriteCollab = new SpriteCollabManager();
