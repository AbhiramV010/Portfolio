// Tips an element towards the pointer. Spread the handlers on it and read --rx, --ry, --gx in CSS.
const MAX = 5;

const move = (e) => {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const box = el.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width - 0.5;
  const y = (e.clientY - box.top) / box.height - 0.5;
  el.style.setProperty("--ry", `${x * MAX * 2}deg`);
  el.style.setProperty("--rx", `${-y * MAX * 2}deg`);
  el.style.setProperty("--gx", `${x * 60}%`);
};

const leave = (e) => {
  for (const name of ["--rx", "--ry", "--gx"]) e.currentTarget.style.removeProperty(name);
};

export const tilt = { onPointerMove: move, onPointerLeave: leave };
