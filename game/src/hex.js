// Hex math (axial q,r on a 9x7 board, pointy-top) + pathfinding.
export const COLS = 9, ROWS = 7, HEX = 43;
export const ORIGIN = { x: 86, y: 150 };
export const DIRS = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
export const key = (q, r) => q + ',' + r;
export const inBoard = (q, r) => q >= 0 && q < COLS && r >= 0 && r < ROWS;
export function hexToPixel(q, r) {
  return { x: ORIGIN.x + HEX * Math.sqrt(3) * (q + r / 2), y: ORIGIN.y + HEX * 1.5 * r };
}
export function pixelToHex(x, y) {
  const px = (x - ORIGIN.x) / HEX, py = (y - ORIGIN.y) / HEX;
  const q = Math.sqrt(3) / 3 * px - py / 3, r = 2 / 3 * py;
  // cube round
  let cx = q, cz = r, cy = -cx - cz;
  let rx = Math.round(cx), ry = Math.round(cy), rz = Math.round(cz);
  const dx = Math.abs(rx - cx), dy = Math.abs(ry - cy), dz = Math.abs(rz - cz);
  if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
  return { q: rx, r: rz };
}
export const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
export const neighbours = (q, r) => DIRS.map(([dq, dr]) => ({ q: q + dq, r: r + dr })).filter(h => inBoard(h.q, h.r));
export function hexesInRange(center, range) {
  const out = [];
  for (let q = 0; q < COLS; q++) for (let r = 0; r < ROWS; r++)
    if (dist(center, { q, r }) <= range) out.push({ q, r });
  return out;
}
// Dijkstra movement: costFn(q,r) returns terrain cost (99 = impassable), occupied = Set of keys.
export function reachable(start, movePoints, costFn, occupied) {
  const best = new Map([[key(start.q, start.r), 0]]);
  const prev = new Map();
  const queue = [{ q: start.q, r: start.r, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > best.get(key(cur.q, cur.r))) continue;
    for (const n of neighbours(cur.q, cur.r)) {
      const step = costFn(n.q, n.r);
      if (step >= 99 || occupied.has(key(n.q, n.r))) continue;
      const nc = cur.c + step;
      if (nc <= movePoints && nc < (best.get(key(n.q, n.r)) ?? 99)) {
        best.set(key(n.q, n.r), nc); prev.set(key(n.q, n.r), cur);
        queue.push({ q: n.q, r: n.r, c: nc });
      }
    }
  }
  return { costs: best, prev };
}
export function pathTo(reach, goal) {
  const path = []; let cur = goal;
  while (cur) { path.unshift({ q: cur.q, r: cur.r }); cur = reach.prev.get(key(cur.q, cur.r)); }
  return path;
}
