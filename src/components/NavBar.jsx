import Link from "./Link";
import { NAV } from "../nav";
import { pathFor } from "../routes";

export default function NavBar({ current, onNavigate }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="brand" onNavigate={() => onNavigate("home")} aria-label="Abhiram Vadali, home">
          <span className="brand-name">Abhiram Vadali</span>
        </Link>
        <nav aria-label="Site map">
          <ol>
            {NAV.map(({ key, label }) => (
              <li key={key}>
                <Link
                  href={pathFor(key)}
                  className="nav-stop"
                  onNavigate={() => onNavigate(key)}
                  aria-current={key === current ? "page" : undefined}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </header>
  );
}
