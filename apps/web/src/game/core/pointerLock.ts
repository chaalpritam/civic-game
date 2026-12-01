/** Pointer-lock helpers. The canvas is the lock target. */

export function gameCanvas(): HTMLCanvasElement | null {
  return document.querySelector<HTMLCanvasElement>("#civic-canvas canvas");
}

export async function requestLock(): Promise<boolean> {
  const canvas = gameCanvas();
  if (!canvas) return false;
  try {
    // Raw input avoids OS mouse acceleration where supported.
    await (canvas.requestPointerLock as (o?: { unadjustedMovement?: boolean }) => Promise<void> | void)
      .call(canvas, { unadjustedMovement: true });
    return true;
  } catch {
    try {
      await canvas.requestPointerLock();
      return true;
    } catch {
      return false;
    }
  }
}

export function isLocked(): boolean {
  return document.pointerLockElement === gameCanvas();
}

export function releaseLock() {
  if (document.pointerLockElement) document.exitPointerLock();
}
