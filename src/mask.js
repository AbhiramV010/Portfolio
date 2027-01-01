// Solder mask colour for the whole site. The values live in index.css as [data-mask].
export const MASKS = [
  { key: "green", label: "Green" },
  { key: "purple", label: "Purple" },
  { key: "blue", label: "Blue" },
  { key: "black", label: "Black" },
];

const KEY = "solder-mask";

export function readMask() {
  try {
    const saved = localStorage.getItem(KEY);
    if (MASKS.some((m) => m.key === saved)) return saved;
  } catch {
    /* storage blocked: use the default */
  }
  return MASKS[0].key;
}

export function applyMask(mask) {
  document.documentElement.dataset.mask = mask;
}

export function saveMask(mask) {
  applyMask(mask);
  try {
    localStorage.setItem(KEY, mask);
  } catch {
    /* storage blocked: the choice lasts for this visit only */
  }
}
