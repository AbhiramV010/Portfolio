import { useLayoutEffect, useState } from "react";
import { PINS, pinAt } from "./pins";
import { routeBus } from "./routing";

// Layout position inside `root`. Ignores transforms, so entrance animations don't skew the routing.
function place(el, root) {
  let x = 0;
  let y = 0;
  for (let n = el; n && n !== root; n = n.offsetParent) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

const range = (from, to) => Array.from({ length: to - from }, (_, i) => from + i);

function layout(root, chipBox) {
  const chip = place(chipBox, root);
  const width = root.offsetWidth;
  const pinX = (i) => chip.x + pinAt(i) * chip.w;
  const pinY = (i) => chip.y + pinAt(i) * chip.h;
  const right = chip.x + chip.w;
  const bottom = chip.y + chip.h;

  const nets = [];
  const vias = [];

  // Bottom pins, in order, to the pads of each destination.
  const pads = [...root.querySelectorAll("[data-pad]")].map((el) => ({ net: el.dataset.pad, ...place(el, root) }));
  if (pads.length) {
    const pins = pads.map((_, i) => pinX(i + 1));
    const end = pads[0].y + pads[0].h / 2;
    const hero = place(root.querySelector(".hero"), root);
    const first = Math.max(16, hero.y + hero.h - bottom + 14); // clear of the text beside the chip
    const pitch = Math.min(8, (end - bottom - first - 26) / pads.length);
    routeBus({
      axis: "y",
      pins,
      targets: pads.map((p) => p.x + p.w / 2),
      start: bottom - 2,
      end,
      first,
      pitch,
    }).forEach((d, i) => nets.push({ net: pads[i].net, d }));
  }

  // Left pins to the display header, when the display sits beside the chip.
  const header = [...root.querySelectorAll("[data-oled-pad]")].map((el) => place(el, root));
  const beside = header.length > 0 && header[0].x < chip.x - 60;
  if (beside) {
    const from = PINS - 1 - header.length;
    routeBus({
      axis: "x",
      pins: header.map((_, i) => pinY(from + i)),
      targets: header.map((p) => p.y + p.h / 2),
      start: chip.x + 2,
      end: header[0].x + header[0].w / 2,
      first: 16,
      pitch: 9,
    }).forEach((d) => nets.push({ net: "oled", d }));
    range(2, 7).forEach((i) => {
      const x = chip.x - 18 - ((i * 13) % 34);
      nets.push({ net: "fill", d: `M${chip.x + 2} ${pinY(i)}H${x}` });
      vias.push([x, pinY(i)]);
    });
  }

  // Side pins with nothing to drive run off the board edge or stop at a via.
  const fanOut = (start, end, out) => {
    // Stacked on a phone, the lower fan stays level with the chip so it can't meet the bus below.
    for (const [group, shift] of [[range(0, 6), -64], [range(8, PINS), beside ? 58 : 20]]) {
      routeBus({
        axis: "x",
        pins: group.map(pinY),
        targets: group.map((i) => pinY(i) + shift),
        start: start - out * 2,
        end,
        first: 20,
        pitch: Math.min(11, (Math.abs(end - start) - 30) / 6),
      }).forEach((d) => nets.push({ net: "fill", d }));
    }
    range(6, 8).forEach((i) => {
      const x = start + out * (30 + (i - 6) * 18);
      nets.push({ net: "fill", d: `M${start - out * 2} ${pinY(i)}H${x}` });
      vias.push([x, pinY(i)]);
    });
  };
  if (width - right > 50) fanOut(right, width + 4, 1);
  if (!beside) fanOut(chip.x, -4, -1);

  // Top pins run up under the nav bar, unless the name is stacked above the chip.
  range(1, PINS - 1).forEach((i) => {
    if (i % 4 === 3) {
      const y = Math.max(8, chip.y - 16);
      nets.push({ net: "fill", d: `M${pinX(i)} ${chip.y + 2}V${y}` });
      vias.push([pinX(i), y]);
    } else if (beside) {
      nets.push({ net: "fill", d: `M${pinX(i)} ${chip.y + 2}V-4` });
    }
  });

  return { width, height: root.offsetHeight, nets, vias };
}

export function useTraces(boardRef, chipRef) {
  const [art, setArt] = useState(null);

  useLayoutEffect(() => {
    const root = boardRef.current;
    const measure = () => chipRef.current && setArt(layout(root, chipRef.current));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [boardRef, chipRef]);

  return art;
}
