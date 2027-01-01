import { PINS, pinAt } from "./pins";

const SIDES = ["top", "right", "bottom", "left"];

function Passive({ x, y, turn = 0, kind }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} className={`passive passive--${kind}`}>
      <rect className="passive-pad" x="-11" y="-6" width="22" height="12" rx="1" />
      <rect className="passive-end" x="-9" y="-4.5" width="18" height="9" />
      <rect className="passive-body" x="-5.5" y="-4.5" width="11" height="9" />
    </g>
  );
}

// The microcontroller. Its pins drive the traces that useTraces routes to each destination.
export default function Mcu() {
  return (
    <svg className="mcu" viewBox="0 0 320 320" aria-hidden="true">
      {SIDES.flatMap((side) =>
        Array.from({ length: PINS }, (_, i) => {
          const c = pinAt(i) * 320;
          const upright = side === "top" || side === "bottom";
          const edge = side === "top" || side === "left" ? 0 : 284;
          const box = upright ? { x: c - 4, y: edge, width: 8, height: 36 } : { x: edge, y: c - 4, width: 36, height: 8 };
          return <rect key={`${side}${i}`} className="mcu-pin" {...box} rx="1.5" />;
        })
      )}
      <rect className="mcu-body" x="28" y="28" width="264" height="264" rx="5" />
      <rect className="mcu-face" x="36" y="36" width="248" height="248" rx="3" />
      <circle className="mcu-dot" cx="56" cy="56" r="7" />
      <text className="mcu-mark" x="160" y="158">AV-2028</text>
      <text className="mcu-sub" x="160" y="186">BRAMPTON, ON</text>
      <Passive kind="cap" x={10} y={10} turn={-45} />
      <Passive kind="cap" x={310} y={10} turn={45} />
      <Passive kind="cap" x={310} y={310} turn={-45} />
    </svg>
  );
}
