/**
 * pathfinder.ts
 * 8-direction A* pathfinding over the Rogue Clone II 80x24 screen buffer.
 * Used by modern click-to-move with safe auto-stop on monsters, damage, or new messages.
 */

import { RogueCellData } from '../renderer/asciiRenderer';

export interface GridPos {
  col: number;
  row: number;
}

const WALKABLE_CHARS = new Set([
  '@', '.', '#', '+', '%', '<', '^', '*', ')', ']', '?', '!', '/', '=', ':', ',',
]);

const DIRS: Array<{ dx: number; dy: number; key: string }> = [
  { dx: 0, dy: -1, key: 'k' },
  { dx: 0, dy: 1, key: 'j' },
  { dx: -1, dy: 0, key: 'h' },
  { dx: 1, dy: 0, key: 'l' },
  { dx: 1, dy: -1, key: 'u' },
  { dx: 1, dy: 1, key: 'n' },
  { dx: -1, dy: 1, key: 'b' },
  { dx: -1, dy: -1, key: 'y' },
];

export function dirToKey(dx: number, dy: number): string | null {
  const sx = dx === 0 ? 0 : dx > 0 ? 1 : -1;
  const sy = dy === 0 ? 0 : dy > 0 ? 1 : -1;
  const found = DIRS.find((d) => d.dx === sx && d.dy === sy);
  return found ? found.key : null;
}

function getCellChar(cells: RogueCellData[][], col: number, row: number): string {
  if (row < 1 || row > 22 || col < 0 || col >= 80) return '';
  const code = cells[row]?.[col]?.ch ?? 0;
  if (code <= 0 || code >= 0x80) return '';
  return String.fromCharCode(code);
}

function isWalkable(cells: RogueCellData[][], col: number, row: number): boolean {
  const ch = getCellChar(cells, col, row);
  return WALKABLE_CHARS.has(ch);
}

/** Avoid stepping onto traps unless the user explicitly clicked the trap tile. */
function isPassable(
  cells: RogueCellData[][],
  col: number,
  row: number,
  goal: GridPos
): boolean {
  if (!isWalkable(cells, col, row)) return false;
  if (col === goal.col && row === goal.row) return true;
  const ch = getCellChar(cells, col, row);
  return ch !== '^';
}

export function isMonsterAt(cells: RogueCellData[][], col: number, row: number): boolean {
  const ch = getCellChar(cells, col, row);
  return ch.length === 1 && ch >= 'A' && ch <= 'Z';
}

export function countVisibleMonsters(cells: RogueCellData[][]): number {
  let count = 0;
  for (let r = 1; r <= 22; r++) {
    const row = cells[r];
    if (!row) continue;
    for (let c = 0; c < 80; c++) {
      const code = row[c]?.ch ?? 0;
      if (code >= 65 && code <= 90) count++;
    }
  }
  return count;
}

/**
 * Returns an array of Rogue movement keys ('h','j','k','l','y','u','b','n')
 * to travel from start to goal, or null if unreachable.
 */
export function findPathKeys(
  cells: RogueCellData[][],
  start: GridPos,
  goal: GridPos
): string[] | null {
  if (start.col === goal.col && start.row === goal.row) return [];
  if (!isWalkable(cells, goal.col, goal.row)) return null;

  const keyOf = (c: number, r: number) => `${c},${r}`;
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const cameFrom = new Map<string, { pos: GridPos; moveKey: string }>();
  const openSet = new Set<string>();
  const closedSet = new Set<string>();

  const heuristic = (a: GridPos, b: GridPos) =>
    Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));

  const startKey = keyOf(start.col, start.row);
  const goalKey = keyOf(goal.col, goal.row);

  gScore.set(startKey, 0);
  fScore.set(startKey, heuristic(start, goal));
  openSet.add(startKey);

  let iterations = 0;
  const maxIterations = 2500;

  while (openSet.size > 0 && iterations++ < maxIterations) {
    // Pick lowest fScore node
    let currentKey = '';
    let lowestF = Infinity;
    for (const k of openSet) {
      const f = fScore.get(k) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        currentKey = k;
      }
    }

    if (currentKey === goalKey) {
      const path: string[] = [];
      let cur = currentKey;
      while (cameFrom.has(cur)) {
        const entry = cameFrom.get(cur)!;
        path.push(entry.moveKey);
        cur = keyOf(entry.pos.col, entry.pos.row);
      }
      path.reverse();
      return path;
    }

    openSet.delete(currentKey);
    closedSet.add(currentKey);

    const [ccStr, crStr] = currentKey.split(',');
    const curCol = parseInt(ccStr, 10);
    const curRow = parseInt(crStr, 10);
    const curG = gScore.get(currentKey) ?? Infinity;

    for (const d of DIRS) {
      const nc = curCol + d.dx;
      const nr = curRow + d.dy;
      const nk = keyOf(nc, nr);

      if (closedSet.has(nk)) continue;
      if (!isPassable(cells, nc, nr, goal)) continue;

      // Match C can_move(): no diagonal movement into/out of a door,
      // and no cutting corners past walls, doors, or void tiles.
      if (d.dx !== 0 && d.dy !== 0) {
        const curCh = getCellChar(cells, curCol, curRow);
        const nextCh = getCellChar(cells, nc, nr);
        if (curCh === '+' || nextCh === '+') {
          continue;
        }
        const ch1 = getCellChar(cells, curCol + d.dx, curRow);
        const ch2 = getCellChar(cells, curCol, curRow + d.dy);
        const blocksCorner = (ch: string) =>
          ch === '' || ch === ' ' || ch === '-' || ch === '|' || ch === '+';
        if (blocksCorner(ch1) || blocksCorner(ch2)) {
          continue;
        }
      }

      const tentativeG = curG + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, { pos: { col: curCol, row: curRow }, moveKey: d.key });
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + heuristic({ col: nc, row: nr }, goal));
        openSet.add(nk);
      }
    }
  }

  return null;
}
