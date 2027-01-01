// Masked copper down both side margins. Hidden once the margins are too narrow to show it.
const BUS = [0, 1, 2, 3, 4, 5];
const ENDS = 3; // the first traces stop at vias; the rest run on

const wire = (i) => {
  const x = 24 + i * 13;
  const down = `M${x} 0V${230 + i * 5}l42 42`;
  return i < ENDS ? `${down}V${560 - i * 22}` : `${down}V${650 - i * 5}l-42 42V900`;
};

export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      {["left", "right"].map((side) => (
        <svg key={side} className={`backdrop-${side}`} viewBox="0 0 150 900" preserveAspectRatio="xMinYMin slice">
          {BUS.map((i) => (
            <path key={i} d={wire(i)} />
          ))}
          {BUS.slice(0, ENDS).map((i) => (
            <circle key={i} cx={66 + i * 13} cy={560 - i * 22} r="5" />
          ))}
        </svg>
      ))}
    </div>
  );
}
