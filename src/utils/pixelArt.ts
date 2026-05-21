export function createDefaultShipPixels(shape: string, baseColor: number): number[] {
  const p = baseColor;
  const c = 0x88ccff; // cockpit
  const _ = -1; // transparent
  const e = 0xffa500; // engine

  let grid: number[][];

  if (shape === 'diamond') {
    grid = [
      [_, _, _, _, _, _, _, p, p, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, p, p, p, p, _, _, _, _, _, _],
      [_, _, _, _, _, p, p, c, c, p, p, _, _, _, _, _],
      [_, _, _, _, p, p, p, c, c, p, p, p, _, _, _, _],
      [_, _, _, p, p, p, p, p, p, p, p, p, p, _, _, _],
      [_, _, p, p, p, p, p, p, p, p, p, p, p, p, _, _],
      [_, p, p, p, p, p, p, p, p, p, p, p, p, p, p, _],
      [p, p, p, p, p, p, p, p, p, p, p, p, p, p, p, p],
      [_, p, p, p, p, p, p, p, p, p, p, p, p, p, p, _],
      [_, _, p, p, p, _, p, p, p, p, _, p, p, p, _, _],
      [_, _, _, p, p, _, p, p, p, p, _, p, p, _, _, _],
      [_, _, _, _, p, _, _, p, p, _, _, p, _, _, _, _],
      [_, _, _, _, _, _, _, p, p, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, p, p, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
    ];
  } else if (shape === 'hexagon') {
    grid = [
      [_, _, _, _, _, p, p, p, p, p, p, _, _, _, _, _],
      [_, _, _, _, p, p, c, c, c, c, p, p, _, _, _, _],
      [_, _, _, p, p, p, c, c, c, c, p, p, p, _, _, _],
      [_, _, p, p, p, p, p, p, p, p, p, p, p, p, _, _],
      [_, p, p, p, p, p, p, p, p, p, p, p, p, p, p, _],
      [p, p, p, p, p, p, p, p, p, p, p, p, p, p, p, p],
      [p, p, p, p, p, p, p, p, p, p, p, p, p, p, p, p],
      [p, p, p, p, p, p, p, p, p, p, p, p, p, p, p, p],
      [p, p, p, p, p, p, p, p, p, p, p, p, p, p, p, p],
      [p, p, p, p, p, p, p, p, p, p, p, p, p, p, p, p],
      [_, p, p, p, p, p, p, p, p, p, p, p, p, p, p, _],
      [_, _, p, p, p, p, p, p, p, p, p, p, p, p, _, _],
      [_, _, _, p, p, p, p, p, p, p, p, p, p, _, _, _],
      [_, _, _, _, p, p, _, p, p, _, p, p, _, _, _, _],
      [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
    ];
  } else {
    // Default / Triangle
    grid = [
      [_, _, _, _, _, _, _, p, p, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, p, c, c, p, _, _, _, _, _, _],
      [_, _, _, _, _, p, p, c, c, p, p, _, _, _, _, _],
      [_, _, _, _, _, p, p, p, p, p, p, _, _, _, _, _],
      [_, _, _, _, p, p, p, p, p, p, p, p, _, _, _, _],
      [_, _, _, p, p, p, p, p, p, p, p, p, p, _, _, _],
      [_, _, p, p, _, p, p, p, p, p, p, _, p, p, _, _],
      [_, p, p, _, _, p, p, p, p, p, p, _, _, p, p, _],
      [p, p, _, _, _, p, p, p, p, p, p, _, _, _, p, p],
      [p, p, _, _, _, p, p, p, p, p, p, _, _, _, p, p],
      [p, p, p, _, _, p, p, p, p, p, p, _, _, p, p, p],
      [_, p, p, p, p, p, p, p, p, p, p, p, p, p, p, _],
      [_, _, p, p, p, _, p, p, p, p, _, p, p, p, _, _],
      [_, _, _, p, _, _, _, p, p, _, _, _, p, _, _, _],
      [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
      [_, _, _, _, _, _, _, e, e, _, _, _, _, _, _, _],
    ];
  }

  return grid.flat();
}
