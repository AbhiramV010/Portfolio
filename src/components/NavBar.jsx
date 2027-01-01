import Link from "./Link";
import { NAV } from "../nav";
import { pathFor } from "../routes";

export default function NavBar({ current, onNavigate, onResume }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="brand" onNavigate={() => onNavigate("home")} aria-label="Abhiram Vadali, home">
          <span className="brand-full">Abhiram Vadali</span>
          <span className="brand-short" aria-hidden="true">AV</span>
        </Link>

        <nav aria-label="Site map">
          <ol className="net">
            {NAV.map((stop) => {
              const isCurrent = stop.key === current;
              const inner = (
                <>
                  <span className="net-via" aria-hidden="true" />
                  <span>{stop.label}</span>
                </>
              );

              return (
                <li key={stop.key} className={isCurrent ? "is-current" : undefined}>
                  {stop.modal ? (
                    <button type="button" className="net-stop" onClick={onResume}>
                      {inner}
                    </button>
                  ) : (
                    <Link
                      href={pathFor(stop.key)}
                      className="net-stop"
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
