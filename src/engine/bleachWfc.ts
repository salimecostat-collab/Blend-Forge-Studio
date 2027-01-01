/**
 * Lightweight constraint-based Wave Function Collapse (WFC) generator
 * for cohesive Japanese village, sanctuary, and metropolitan city districts.
 * Each tile defines directional edge sockets ('road' | 'plaza' | 'garden')
 * so streets, alleys, courtyards, and building blocks connect seamlessly.
 */

export type WfcSocket = 'road' | 'plaza' | 'garden';

export type WfcTileKind =
  | 'empty_garden'
  | 'road_straight_z'
  | 'road_straight_x'
  | 'road_cross'
  | 'road_corner_ne'
  | 'road_corner_nw'
  | 'road_corner_se'
  | 'road_corner_sw'
  | 'plaza_well'
  | 'house_block'
  | 'teahouse_block'
  | 'cottage_block'
  | 'tower_block';

export interface WfcTileRule {
  kind: WfcTileKind;
  weight: number;
  // North (-Z), East (+X), South (+Z), West (-X)
  n: WfcSocket;
  e: WfcSocket;
  s: WfcSocket;
  w: WfcSocket;
  rotY: number;
}

export const WFC_TILE_RULES: WfcTileRule[] = [
  { kind: 'empty_garden', weight: 1.8, n: 'garden', e: 'garden', s: 'garden', w: 'garden', rotY: 0 },
  { kind: 'road_straight_z', weight: 2.2, n: 'road', e: 'garden', s: 'road', w: 'garden', rotY: 0 },
  { kind: 'road_straight_x', weight: 2.2, n: 'garden', e: 'road', s: 'garden', w: 'road', rotY: Math.PI / 2 },
  { kind: 'road_cross', weight: 1.4, n: 'road', e: 'road', s: 'road', w: 'road', rotY: 0 },
  { kind: 'road_corner_ne', weight: 1.0, n: 'road', e: 'road', s: 'garden', w: 'garden', rotY: 0 },
  { kind: 'road_corner_nw', weight: 1.0, n: 'road', e: 'garden', s: 'garden', w: 'road', rotY: -Math.PI / 2 },
  { kind: 'road_corner_se', weight: 1.0, n: 'garden', e: 'road', s: 'road', w: 'garden', rotY: Math.PI / 2 },
  { kind: 'road_corner_sw', weight: 1.0, n: 'garden', e: 'garden', s: 'road', w: 'road', rotY: Math.PI },
  { kind: 'plaza_well', weight: 1.1, n: 'road', e: 'road', s: 'road', w: 'road', rotY: 0 },
  { kind: 'house_block', weight: 3.4, n: 'garden', e: 'garden', s: 'road', w: 'garden', rotY: 0 },
  { kind: 'house_block', weight: 2.6, n: 'road', e: 'garden', s: 'garden', w: 'garden', rotY: Math.PI },
  { kind: 'teahouse_block', weight: 1.8, n: 'garden', e: 'road', s: 'garden', w: 'garden', rotY: Math.PI / 2 },
  { kind: 'cottage_block', weight: 2.8, n: 'garden', e: 'garden', s: 'garden', w: 'road', rotY: -Math.PI / 2 },
  { kind: 'tower_block', weight: 1.6, n: 'garden', e: 'garden', s: 'road', w: 'garden', rotY: 0 },
];

export interface WfcCellResult {
  gx: number;
  gz: number;
  rule: WfcTileRule;
}

function makeRng(seed: number): () => number {
  let s = (seed * 1597334677) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a cohesive gridSize × gridSize Wave Function Collapse district.
 * Automatically biases tile weights for urban skyscraper districts vs traditional villages.
 */
export function generateWfcDistrict(
  gridSize: number,
  seed: number,
  isUrban: boolean,
): WfcCellResult[] {
  const rand = makeRng(seed);
  const rules = WFC_TILE_RULES.filter((r) => (isUrban ? r.kind !== 'cottage_block' : r.kind !== 'tower_block'));
  const total = gridSize * gridSize;

  // Each cell stores the indices of still-allowed rules (superposition)
  const domains: number[][] = Array.from({ length: total }, () => rules.map((_, idx) => idx));
  const collapsed = new Uint8Array(total);

  const idxOf = (gx: number, gz: number) => gz * gridSize + gx;

  // Seed central cell with a plaza/crossroads so every district has a lively focal hub
  const mid = Math.floor(gridSize / 2);
  const centerIdx = idxOf(mid, mid);
  const hubRuleIdx = rules.findIndex((r) => r.kind === 'plaza_well');
  if (hubRuleIdx >= 0) {
    domains[centerIdx] = [hubRuleIdx];
    collapsed[centerIdx] = 1;
  }

  const getSocket = (rIdx: number, dir: 0 | 1 | 2 | 3): WfcSocket => {
    const r = rules[rIdx];
    return dir === 0 ? r.n : dir === 1 ? r.e : dir === 2 ? r.s : r.w;
  };

  const opposite = (dir: 0 | 1 | 2 | 3): 0 | 1 | 2 | 3 => ((dir + 2) & 3) as 0 | 1 | 2 | 3;

  const propagate = (startIdx: number) => {
    const queue = [startIdx];
    const dirs: [number, number, 0 | 1 | 2 | 3][] = [
      [0, -1, 0],
      [1, 0, 1],
      [0, 1, 2],
      [-1, 0, 3],
    ];
    let guard = 0;
    while (queue.length > 0 && guard++ < 400) {
      const ci = queue.pop()!;
      const cx = ci % gridSize;
      const cz = Math.floor(ci / gridSize);
      const cDom = domains[ci];
      if (cDom.length === 0) continue;

      for (const [dx, dz, dir] of dirs) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= gridSize || nz >= gridSize) continue;
        const ni = idxOf(nx, nz);
        if (collapsed[ni]) continue;

        const opp = opposite(dir);
        const allowedSockets = new Set<WfcSocket>();
        for (const ri of cDom) allowedSockets.add(getSocket(ri, dir));

        const nextDom = domains[ni].filter((nr) => allowedSockets.has(getSocket(nr, opp)));
        if (nextDom.length > 0 && nextDom.length < domains[ni].length) {
          domains[ni] = nextDom;
          queue.push(ni);
        }
      }
    }
  };

  propagate(centerIdx);

  // Iterative lowest-entropy collapse
  for (let step = 0; step < total; step++) {
    let bestCell = -1;
    let bestEntropy = Infinity;
    for (let i = 0; i < total; i++) {
      if (collapsed[i]) continue;
      const ent = domains[i].length + rand() * 0.25;
      if (ent < bestEntropy) {
        bestEntropy = ent;
        bestCell = i;
      }
    }
    if (bestCell < 0) break;

    const dom = domains[bestCell];
    let totalW = 0;
    for (const ri of dom) {
      const mult = isUrban && rules[ri].kind === 'tower_block' ? 2.4 : 1.0;
      totalW += rules[ri].weight * mult;
    }
    let pick = rand() * totalW;
    let chosen = dom[0];
    for (const ri of dom) {
      const mult = isUrban && rules[ri].kind === 'tower_block' ? 2.4 : 1.0;
      pick -= rules[ri].weight * mult;
      if (pick <= 0) {
        chosen = ri;
        break;
      }
    }
    domains[bestCell] = [chosen];
    collapsed[bestCell] = 1;
    propagate(bestCell);
  }

  const out: WfcCellResult[] = [];
  for (let gz = 0; gz < gridSize; gz++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const ci = idxOf(gx, gz);
      const rIdx = domains[ci][0] ?? 0;
      out.push({ gx, gz, rule: rules[rIdx] });
    }
  }
  return out;
}
