/**
 * Maps viewport client coordinates into untransformed stage coordinates.
 * When the game container is CSS-rotated 90deg clockwise to force true
 * landscape play on portrait devices, stageX = clientY and stageY = vw - clientX.
 */
export function clientToStage(
  clientX: number,
  clientY: number,
  rotated: boolean,
): { x: number; y: number } {
  if (!rotated) return { x: clientX, y: clientY };
  return {
    x: clientY,
    y: window.innerWidth - clientX,
  };
}

export function clientDeltaToStage(
  dx: number,
  dy: number,
  rotated: boolean,
): { dx: number; dy: number } {
  if (!rotated) return { dx, dy };
  return {
    dx: dy,
    dy: -dx,
  };
}

export function getElementStageCenter(
  el: HTMLElement,
  rotated: boolean,
): { x: number; y: number } {
  const rect = el.getBoundingClientRect();
  return clientToStage(rect.left + rect.width / 2, rect.top + rect.height / 2, rotated);
}
