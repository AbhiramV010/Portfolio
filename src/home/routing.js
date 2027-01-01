// Autorouter for the home board: every trace is three runs joined by 45-degree bends.
const BEND = 9;

const along = (axis, a, b) => (axis === "y" ? `${b} ${a}` : `${a} ${b}`);

// From (p, start) to (t, end), crossing over at `level`. `axis` is the direction of travel.
export function route(axis, p, t, start, end, level) {
  const pt = (main, cross) => along(axis, main, cross);
  const travel = Math.sign(end - start);
  const shift = Math.abs(t - p);
  if (shift < 0.5) return `M${pt(start, p)}L${pt(end, t)}`;
  const side = Math.sign(t - p);
  if (shift < BEND * 2) {
    return `M${pt(start, p)}L${pt(level, p)}L${pt(level + travel * shift, t)}L${pt(end, t)}`;
  }
  return [
    `M${pt(start, p)}`,
    `L${pt(level - travel * BEND, p)}`,
    `L${pt(level, p + side * BEND)}`,
    `L${pt(level, t - side * BEND)}`,
    `L${pt(level + travel * BEND, t)}`,
    `L${pt(end, t)}`,
  ].join("");
}

// A bus that never crosses itself: in each direction, the trace furthest ahead turns first.
export function routeBus({ axis, pins, targets, start, end, first, pitch }) {
  const travel = Math.sign(end - start);
  const rank = new Map();
  const wires = pins.map((p, i) => ({ i, p, t: targets[i] }));
  for (const side of [-1, 1]) {
    wires
      .filter((w) => (side < 0 ? w.t < w.p : w.t >= w.p))
      .sort((a, b) => (side < 0 ? a.p - b.p : b.p - a.p))
      .forEach((w, k) => rank.set(w.i, k));
  }
  return wires.map(({ i, p, t }) => route(axis, p, t, start, end, start + travel * (first + rank.get(i) * pitch)));
}
