export default function Traces({ art, active }) {
  if (!art) return null;

  return (
    <svg className="traces" width={art.width} height={art.height} aria-hidden="true">
      {art.nets.map(({ net, d }, i) => (
        <path key={i} className={`trace${net === active ? " is-live" : ""}`} d={d} />
      ))}
      {art.nets.map(({ net, d }, i) =>
        net === "fill" ? null : (
          <path
            key={`s${i}`}
            className={`signal${net === active ? " is-live" : ""}`}
            d={d}
            pathLength="100"
            style={{ "--i": i }}
          />
        )
      )}
      {art.vias.map(([x, y]) => (
        <circle key={`${x}-${y}`} className="via" cx={x} cy={y} r="4.5" />
      ))}
    </svg>
  );
}
