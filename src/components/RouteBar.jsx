import LineMark from "./LineMark";
import Link from "./Link";
import { ROUTE } from "../lines";
import { pathFor } from "../routes";

export default function RouteBar({ current, line, onNavigate, onResume }) {
  return (
    <header className="routebar">
      <div className="routebar-inner">
        <Link href="/" className="brand" onNavigate={() => onNavigate("home")} aria-label="Abhiram Vadali, home">
          <LineMark line={line} />
          <span className="brand-name">Abhiram Vadali</span>
        </Link>

        <nav aria-label="Site map">
          <ol className="routemap">
            {ROUTE.map((stop) => {
              const isCurrent = stop.key === current;
              const inner = (
                <>
                  <span className="rm-dot" aria-hidden="true" />
                  <span className="rm-label">{stop.label}</span>
                </>
              );

              return (
                <li key={stop.key} className={isCurrent ? "is-current" : undefined}>
                  {stop.modal ? (
                    <button type="button" className="rm-stop" onClick={onResume}>
                      {inner}
                    </button>
                  ) : (
                    <Link
                      href={pathFor(stop.key)}
                      className="rm-stop"
                      onNavigate={() => onNavigate(stop.key)}
                      aria-current={isCurrent ? "page" : undefined}
                    >
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}
