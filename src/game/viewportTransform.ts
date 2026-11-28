import type { StageRotationAngle } from './displaySettings';

/**
 * Utilities for mapping screen pointer coordinates and layout sizes
 * when the game stage is rotated (0°, 90°, 180°, or 270°).
 */
export function getStageRotation(el: Element | null): StageRotationAngle {
  if (!el) return 0;
  const host = el.closest('[data-stage-rotation]');
  if (host) {
    const raw = host.getAttribute('data-stage-rotation');
    if (raw === '90') return 90;
    if (raw === '180') return 180;
    if (raw === '270') return 270;
    return 0;
  }
  return el.closest('.mobile-force-landscape') !== null ? 90 : 0;
}

export function isForcedLandscapeActive(el: Element | null): boolean {
  const rot = getStageRotation(el);
  return rot === 90 || rot === 270;
}

/**
 * Returns the logical (unrotated CSS layout) width and height of an element.
 * When rotated by 90° or 270°, getBoundingClientRect() swaps width and height,
 * whereas clientWidth/clientHeight always preserve logical layout coordinates.
 */
export function getLogicalElementSize(
  el: HTMLElement | null,
  fallbackW: number,
  fallbackH: number
): { width: number; height: number } {
  if (!el) {
    return { width: fallbackW, height: fallbackH };
  }
  const cw = el.clientWidth;
  const ch = el.clientHeight;
  if (cw > 0 && ch > 0) {
    return { width: cw, height: ch };
  }
  const rect = el.getBoundingClientRect();
  if (isForcedLandscapeActive(el)) {
    return {
      width: rect.height || fallbackH,
      height: rect.width || fallbackW,
    };
  }
  return {
    width: rect.width || fallbackW,
    height: rect.height || fallbackH,
  };
}

/**
 * Converts viewport client coordinates (PointerEvent / MouseEvent / Touch)
 * into an element's logical (unrotated) coordinate space across 0/90/180/270° rotations.
 */
export function clientToElementLocal(
  el: HTMLElement,
  clientX: number,
  clientY: number
): { x: number; y: number; width: number; height: number } {
  const rect = el.getBoundingClientRect();
  const rot = getStageRotation(el);

  if (rot === 90) {
    const logicalW = el.clientWidth || rect.height || 1;
    const logicalH = el.clientHeight || rect.width || 1;
    const scaleX = rect.height > 0 ? logicalW / rect.height : 1;
    const scaleY = rect.width > 0 ? logicalH / rect.width : 1;
    return {
      x: (clientY - rect.top) * scaleX,
      y: (rect.right - clientX) * scaleY,
      width: logicalW,
      height: logicalH,
    };
  }

  if (rot === 270) {
    const logicalW = el.clientWidth || rect.height || 1;
    const logicalH = el.clientHeight || rect.width || 1;
    const scaleX = rect.height > 0 ? logicalW / rect.height : 1;
    const scaleY = rect.width > 0 ? logicalH / rect.width : 1;
    return {
      x: (rect.bottom - clientY) * scaleX,
      y: (clientX - rect.left) * scaleY,
      width: logicalW,
      height: logicalH,
    };
  }

  if (rot === 180) {
    const logicalW = el.clientWidth || rect.width || 1;
    const logicalH = el.clientHeight || rect.height || 1;
    const scaleX = rect.width > 0 ? logicalW / rect.width : 1;
    const scaleY = rect.height > 0 ? logicalH / rect.height : 1;
    return {
      x: (rect.right - clientX) * scaleX,
      y: (rect.bottom - clientY) * scaleY,
      width: logicalW,
      height: logicalH,
    };
  }

  const logicalW = el.clientWidth || rect.width || 1;
  const logicalH = el.clientHeight || rect.height || 1;
  const scaleX = rect.width > 0 ? logicalW / rect.width : 1;
  const scaleY = rect.height > 0 ? logicalH / rect.height : 1;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
    width: logicalW,
    height: logicalH,
  };
}

/**
 * Converts viewport client coordinates (PointerEvent / MouseEvent / Touch)
 * into the canvas's logical (unrotated) coordinate space across 0/90/180/270° rotations.
 */
export function clientToCanvasLocal(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number
): { x: number; y: number; width: number; height: number } {
  return clientToElementLocal(canvas, clientX, clientY);
}
