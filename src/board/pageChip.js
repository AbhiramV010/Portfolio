// Where the page's chip sits, in CSS pixels. The camera lands on exactly this rectangle, so
// these numbers must match .slab in index.css.
export function pageChip() {
  const view = document.documentElement.clientWidth;
  const width = view < 760 ? view - 44 : Math.min(1180, view - 160);
  return { left: (view - width) / 2, top: view < 760 ? 84 : 96, width };
}
