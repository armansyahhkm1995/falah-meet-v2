/*
 * Hand-drawn geometry for the sketch editor: every shape becomes a few slightly wobbly SVG paths.
 * A seeded PRNG keeps a shape's wobble stable between renders.
 */

export type ElementType = "rect" | "diamond" | "ellipse" | "arrow" | "line" | "free" | "text" | "image";

export interface SketchStyle {
  stroke: string;
  background: string;
  strokeWidth: 1 | 2 | 4;
  strokeStyle: "solid" | "dashed" | "dotted";
  sloppiness: 0 | 1 | 2;
  edges: "sharp" | "round";
  opacity: number; // 0-100
  fontFamily: "hand" | "normal" | "code" | "serif";
  fontSize: "S" | "M" | "L" | "XL";
  textAlign: "left" | "center" | "right";
  arrowType: "sharp" | "round" | "elbow";
  arrowhead: "none" | "arrow";
}

export interface SketchElement extends SketchStyle {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  /** Size (may be negative for lines and arrows, which run from (x, y) to (x + w, y + h)). */
  w: number;
  h: number;
  points?: [number, number][]; // free draw, relative to (x, y)
  text?: string;
  src?: string; // image
  seed: number;
}

export const FONT_SIZES = { S: 16, M: 22, L: 30, XL: 40 } as const;
export const FONT_FAMILIES = {
  hand: '"Bradley Hand", "Segoe Print", "Marker Felt", "Comic Sans MS", cursive',
  normal: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  code: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  serif: 'Georgia, "Times New Roman", serif',
} as const;

export const DEFAULT_STYLE: SketchStyle = {
  stroke: "#1e1e1e",
  background: "transparent",
  strokeWidth: 2,
  strokeStyle: "solid",
  sloppiness: 1,
  edges: "round",
  opacity: 100,
  fontFamily: "hand",
  fontSize: "M",
  textAlign: "left",
  arrowType: "round",
  arrowhead: "arrow",
};

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => Math.round(n * 100) / 100;

/** A wobbly stroke through the points: each pass is a smooth path with jittered vertices. */
function wobble(points: [number, number][], rough: number, rnd: () => number, closed: boolean) {
  const amp = rough === 0 ? 0 : rough === 1 ? 1.4 : 3;
  const jitter = (n: number) => n + (rnd() - 0.5) * 2 * amp;
  const pts = points.map(([x, y]) => [jitter(x), jitter(y)] as [number, number]);
  if (pts.length < 2) return "";
  const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  if (amp === 0) {
    for (let i = 1; i < pts.length; i++) d += `L${f(pts[i][0])} ${f(pts[i][1])}`;
    return closed ? d + "Z" : d;
  }
  for (let i = 1; i < pts.length; i++) {
    const m = mid(pts[i - 1], pts[i]);
    d += `Q${f(pts[i - 1][0] + (m[0] - pts[i - 1][0]) * 0.9 + (rnd() - 0.5) * amp)} ${f(pts[i - 1][1] + (m[1] - pts[i - 1][1]) * 0.9 + (rnd() - 0.5) * amp)} ${f(pts[i][0])} ${f(pts[i][1])}`;
  }
  return closed ? d + `L${f(pts[0][0])} ${f(pts[0][1])}` : d;
}

const rectPoints = (w: number, h: number, round: boolean, r: number): [number, number][] => {
  if (!round) return [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
  const c = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  return [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c], [c, 0]];
};

const ellipsePoints = (w: number, h: number): [number, number][] =>
  Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return [w / 2 + (w / 2) * Math.cos(a), h / 2 + (h / 2) * Math.sin(a)];
  });

const diamondPoints = (w: number, h: number): [number, number][] => [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2], [w / 2, 0]];

export interface RenderedPaths {
  /** Closed outline used to clip the hatch fill. */
  clip?: string;
  strokes: string[];
  fills: string[];
  head: string[];
}

function normalize(el: SketchElement) {
  const x = el.w < 0 ? el.x + el.w : el.x;
  const y = el.h < 0 ? el.y + el.h : el.y;
  return { x, y, w: Math.abs(el.w), h: Math.abs(el.h) };
}

export function elementBounds(el: SketchElement) {
  if (el.type === "line" || el.type === "arrow") {
    return { x: Math.min(el.x, el.x + el.w), y: Math.min(el.y, el.y + el.h), w: Math.abs(el.w), h: Math.abs(el.h) };
  }
  if (el.type === "free" && el.points?.length) {
    const xs = el.points.map((p) => p[0]);
    const ys = el.points.map((p) => p[1]);
    return { x: el.x + Math.min(...xs), y: el.y + Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  if (el.type === "text") {
    const size = FONT_SIZES[el.fontSize];
    const lines = (el.text ?? "").split("\n");
    const w = Math.max(...lines.map((l) => l.length), 1) * size * 0.55;
    return { x: el.x, y: el.y, w, h: lines.length * size * 1.25 };
  }
  return normalize(el);
}

/** Quadratic Bezier midpoint smoothing so freehand strokes look fluid instead of polygonal. */
function smoothFreehandPath(pts: [number, number][]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${f(pts[0][0])} ${f(pts[0][1])}l0.01 0`;
  if (pts.length === 2) return `M${f(pts[0][0])} ${f(pts[0][1])}L${f(pts[1][0])} ${f(pts[1][1])}`;

  let path = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i][0] + pts[i + 1][0]) / 2;
    const midY = (pts[i][1] + pts[i + 1][1]) / 2;
    path += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(midX)} ${f(midY)}`;
  }
  const last = pts[pts.length - 1];
  path += `L${f(last[0])} ${f(last[1])}`;
  return path;
}

export function buildPaths(el: SketchElement): RenderedPaths {
  const rnd = mulberry32(el.seed);
  const out: RenderedPaths = { strokes: [], fills: [], head: [] };
  const passes = el.sloppiness === 0 ? 1 : 2;

  if (el.type === "rect" || el.type === "diamond" || el.type === "ellipse") {
    const { x, y, w, h } = normalize(el);
    const base = el.type === "rect" ? rectPoints(w, h, el.edges === "round", Math.min(w, h) * 0.12 + 4) : el.type === "diamond" ? diamondPoints(w, h) : ellipsePoints(w, h);
    const shift = (pts: [number, number][]) => pts.map(([px, py]) => [px + x, py + y] as [number, number]);
    const pts = shift(base);
    for (let i = 0; i < passes; i++) out.strokes.push(wobble(pts, el.sloppiness, rnd, false));
    out.clip = wobble(pts, 0, rnd, true);
    if (el.background !== "transparent") {
      // Cross-hatch lines at 45° and -45° across the bounds
      const gap = Math.max(8, el.strokeWidth * 5);
      const amp = el.sloppiness === 0 ? 0 : 1.5;
      for (const dir of [1, -1]) {
        for (let k = -h; k < w + h; k += gap) {
          const x1 = dir === 1 ? x + k : x + w - k;
          const a = [x1, y + (dir === 1 ? 0 : 0)];
          const b = [x1 + dir * -h, y + h];
          out.fills.push(`M${f(a[0] + (rnd() - 0.5) * amp)} ${f(a[1])}L${f(b[0] + (rnd() - 0.5) * amp)} ${f(b[1])}`);
        }
      }
    }
    return out;
  }

  if (el.type === "line" || el.type === "arrow") {
    const x1 = el.x;
    const y1 = el.y;
    const x2 = el.x + el.w;
    const y2 = el.y + el.h;
    let route: [number, number][] = [[x1, y1], [x2, y2]];
    const end: [number, number] = [x2, y2];
    let before: [number, number] = [x1, y1];
    if (el.type === "arrow" && el.arrowType === "round") {
      const cx = (x1 + x2) / 2 + (y2 - y1) * -0.15;
      const cy = (y1 + y2) / 2 + (x2 - x1) * 0.15;
      route = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return [(1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2] as [number, number];
      });
      before = route[route.length - 2];
    } else if (el.type === "arrow" && el.arrowType === "elbow") {
      const mx = (x1 + x2) / 2;
      route = [[x1, y1], [mx, y1], [mx, y2], [x2, y2]];
      before = [mx, y2];
    }
    for (let i = 0; i < passes; i++) out.strokes.push(wobble(route, el.sloppiness, rnd, false));
    if (el.type === "arrow" && el.arrowhead === "arrow") {
      const angle = Math.atan2(end[1] - before[1], end[0] - before[0]);
      const len = 14 + el.strokeWidth * 3;
      for (const side of [-1, 1]) {
        const a = angle + Math.PI + side * 0.45;
        out.head.push(wobble([[end[0], end[1]], [end[0] + Math.cos(a) * len, end[1] + Math.sin(a) * len]], el.sloppiness, rnd, false));
      }
    }
    return out;
  }

  if (el.type === "free" && el.points) {
    const pts = el.points.map(([px, py]) => [px + el.x, py + el.y] as [number, number]);
    out.strokes.push(smoothFreehandPath(pts));
  }
  return out;
}

/** Distance from a point to a segment. */
const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
};

export function hitTest(el: SketchElement, px: number, py: number, pad = 6) {
  if (el.type === "line" || el.type === "arrow") return distToSegment(px, py, el.x, el.y, el.x + el.w, el.y + el.h) <= pad + el.strokeWidth;
  if (el.type === "free" && el.points) {
    return el.points.some(([ax, ay], i) => {
      const next = el.points![i + 1] ?? [ax, ay];
      return distToSegment(px, py, el.x + ax, el.y + ay, el.x + next[0], el.y + next[1]) <= pad + el.strokeWidth;
    });
  }
  const b = elementBounds(el);
  return px >= b.x - pad && px <= b.x + b.w + pad && py >= b.y - pad && py <= b.y + b.h + pad;
}