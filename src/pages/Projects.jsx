import { useEffect, useMemo, useRef, useState } from "react";
import PageTitle from "../components/PageTitle";
import BackButton from "../components/BackButton";
import { Arrow, GridIcon, ListIcon, Play, Search, Trophy } from "../components/icons";
import Link from "../components/Link";
import { useReveal } from "../hooks/useReveal";
import { tilt } from "../hooks/tilt";
import { pathFor } from "../routes";
import { PROJECTS, YEARS } from "../data/projects";
import "./Projects.css";

const ALL = "All";

const KINDS = [
  { key: ALL, label: "All", test: () => true },
  { key: "podium", label: "Awards", test: (p) => p.podium },
  { key: "competition", label: "Competitions", test: (p) => p.competition },
  { key: "personal", label: "Personal", test: (p) => !p.competition },
];

const SORTS = [
  { key: "newest", label: "Newest", order: (list) => list },
  { key: "oldest", label: "Oldest", order: (list) => [...list].reverse() },
  { key: "az", label: "A–Z", order: (list) => [...list].sort((a, b) => a.name.localeCompare(b.name)) },
];

const NUMBER = new Map(PROJECTS.map((p, i) => [p.slug, i + 1]));
const pad = (n) => String(n).padStart(2, "0");

// Filters live outside the component so they survive a trip into a project and back.
const memory = { query: "", year: ALL, kind: ALL, sort: "newest" };

function useRemembered(key) {
  const [value, setValue] = useState(memory[key]);
  const set = (next) => {
    memory[key] = next;
    setValue(next);
  };
  return [value, set];
}

const VIEW_KEY = "projects-view";

function useLayoutPref() {
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });
  const set = (next) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* storage blocked: keep the choice for this visit only */
    }
  };
  return [view, set];
}

// Stack tags that match the search come first and light up.
function rankStack(stack = [], terms) {
  const hit = (tech) => terms.some((t) => tech.toLowerCase().includes(t));
  const tagged = stack.map((tech) => ({ tech, hit: terms.length > 0 && hit(tech) }));
  return [...tagged.filter((t) => t.hit), ...tagged.filter((t) => !t.hit)];
}

function Tags({ stack, terms, max }) {
  const ranked = rankStack(stack, terms);
  const shown = ranked.slice(0, max);
  const extra = ranked.length - shown.length;
  return (
    <>
      {shown.map(({ tech, hit }) => (
        <span key={tech} className={`tag${hit ? " tag--hit" : ""}`}>{tech}</span>
      ))}
      {extra > 0 && <span className="tag tag--more">+{extra}</span>}
    </>
  );
}

function Card({ project, index, terms, morph, onOpen }) {
  const { name, accolade, year, desc, place, thumb, mediaSrc, stack } = project;
  const [broken, setBroken] = useState(false);
  const [ref, visible] = useReveal(morph);

  return (
    <li ref={ref} className={`card-item reveal${visible ? " is-visible" : ""}`} style={{ "--n": index % 3 }}>
      <Link href={pathFor("project", project.slug)} className="card" onNavigate={onOpen} {...tilt}>
        <div className="card-media" style={{ viewTransitionName: morph ? "window" : undefined }}>
          {thumb && !broken ? (
            <img src={thumb} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
          ) : (
            <span className="card-tile" aria-hidden="true">
              <span>{name}</span>
            </span>
          )}
          <span className="card-no">{pad(NUMBER.get(project.slug))}</span>
          {place && (
            <span className="card-place">
              <Trophy title="Award" />
              <span>{place}</span>
            </span>
          )}
          {mediaSrc && (
            <span className="card-play" title="Has a demo video">
              <Play />
            </span>
          )}
        </div>

        <div className="card-body">
          <p className="card-meta">
            {year}
            {accolade && <span> · {accolade}</span>}
          </p>
          <div className="card-head">
            <h3 className="card-name">{name}</h3>
            <Arrow className="card-arrow" />
          </div>
          <p className="card-desc">{desc}</p>
          <div className="card-tags">
            <Tags stack={stack} terms={terms} max={2} />
          </div>
        </div>
      </Link>
    </li>
  );
}

function Stop({ project, index, first, last, terms, onOpen }) {
  const { name, accolade, podium, year, stack } = project;

  return (
    <li
      className={`stop${first ? " is-first" : ""}${last ? " is-last" : ""}`}
      style={{ "--n": index }}
    >
      <Link href={pathFor("project", project.slug)} className="stop-btn" onNavigate={onOpen}>
        <span className="stop-no">
          {pad(NUMBER.get(project.slug))}
          {podium && <Trophy className="stop-trophy" title="Award" />}
        </span>
        <span className="stop-marker" aria-hidden="true" />
        <span className="stop-name">{name}</span>
        <span className="stop-meta">{year}{accolade ? ` · ${accolade}` : ""}</span>
        <span className="stop-stack">
          <Tags stack={stack} terms={terms} max={2} />
        </span>
        <Arrow className="stop-arrow" />
      </Link>
    </li>
  );
}

function Chip({ label, count, pressed, onClick }) {
  return (
    <button
      type="button"
      className="chip"
      onClick={onClick}
      aria-pressed={pressed}
      disabled={!pressed && count === 0}
    >
      {label}
      <span className="chip-n">{count}</span>
    </button>
  );
}

export default function Projects({ morph, onBack, onOpenProject }) {
  const [query, setQuery] = useRemembered("query");
  const [year, setYear] = useRemembered("year");
  const [kind, setKind] = useRemembered("kind");
  const [sort, setSort] = useRemembered("sort");
  const [view, setView] = useLayoutPref();
  const searchRef = useRef(null);

  const terms = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query]);

  const { visible, yearCounts, kindCounts } = useMemo(() => {
    const kindTest = KINDS.find((k) => k.key === kind)?.test ?? KINDS[0].test;
    const inYear = (p, y) => y === ALL || String(p.year) === y;
    const found = PROJECTS.filter((p) => terms.every((t) => p.haystack.includes(t)));
    const order = SORTS.find((s) => s.key === sort)?.order ?? SORTS[0].order;

    return {
      visible: order(found.filter((p) => kindTest(p) && inYear(p, year))),
      // Each chip counts what it would show with the other filters kept.
      yearCounts: Object.fromEntries(
        [ALL, ...YEARS].map((y) => [y, found.filter((p) => kindTest(p) && inYear(p, y)).length])
      ),
      kindCounts: Object.fromEntries(
        KINDS.map((k) => [k.key, found.filter((p) => k.test(p) && inYear(p, year)).length])
      ),
    };
  }, [terms, year, kind, sort]);

  // A–Z reads as one list; the date sorts split into years.
  const groups = useMemo(() => {
    if (sort === "az") return [{ year: null, items: visible }];
    const out = [];
    for (const p of visible) {
      const last = out[out.length - 1];
      if (last?.year === p.year) last.items.push(p);
      else out.push({ year: p.year, items: [p] });
    }
    return out;
  }, [visible, sort]);

  const filtered = Boolean(terms.length) || year !== ALL || kind !== ALL;

  const reset = () => {
    setQuery("");
    setYear(ALL);
    setKind(ALL);
  };

  // "/" jumps to the search box from anywhere on the page.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement;
      if (el?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onSearchKey = (e) => {
    if (e.key !== "Escape") return;
    if (query) setQuery("");
    else e.currentTarget.blur();
  };

  const open = (p) => () => onOpenProject(p.slug);

  return (
    <>
      <PageTitle
        title="Projects"
        sub={`${PROJECTS.length} total projects`}
      />

      <div className="page">
        <BackButton onBack={onBack} />

        <div className="finder">
          <div className="finder-top">
            <label className="search">
              <Search className="search-icon" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onSearchKey}
                placeholder="Search name, tech or event"
                aria-label="Search projects"
                autoComplete="off"
                spellCheck={false}
              />
              {query ? (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  ×
                </button>
              ) : (
                <kbd className="search-key" aria-hidden="true">/</kbd>
              )}
            </label>

            <label className="sort">
              <span>Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </label>

            <div className="views" role="group" aria-label="Layout">
              <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")} title="Grid view">
                <GridIcon />
                <span className="sr-only">Grid view</span>
              </button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} title="List view">
                <ListIcon />
                <span className="sr-only">List view</span>
              </button>
            </div>
          </div>

          <div className="finder-filters">
            <div className="chips" role="group" aria-label="Filter by year">
              {[ALL, ...YEARS].map((y) => (
                <Chip key={y} label={y} count={yearCounts[y]} pressed={year === y} onClick={() => setYear(y)} />
              ))}
            </div>
            <div className="chips" role="group" aria-label="Filter by type">
              {KINDS.filter((k) => k.key !== ALL).map((k) => (
                <Chip
                  key={k.key}
                  label={k.label}
                  count={kindCounts[k.key]}
                  pressed={kind === k.key}
                  onClick={() => setKind(kind === k.key ? ALL : k.key)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="results">
          <p aria-live="polite">
            Showing <b>{pad(visible.length)}</b> of {PROJECTS.length}
          </p>
          {filtered && visible.length > 0 && (
            <button type="button" className="results-clear" onClick={reset}>
              Clear filters
            </button>
          )}
        </div>

        {visible.length === 0 ? (
          <div className="empty">
            <p>No projects match{terms.length ? ` "${query.trim()}"` : " those filters"}.</p>
            <button type="button" className="action" onClick={reset}>Clear filters</button>
          </div>
        ) : view === "grid" ? (
          <div className="years">
            {groups.map((g) => (
              <section key={g.year ?? "all"} className="year" aria-label={g.year ? String(g.year) : undefined}>
                {g.year && (
                  <h2 className="year-head">
                    <span className="year-num">{g.year}</span>
                    <span className="year-rule" aria-hidden="true" />
                    <span className="year-count">
                      {g.items.length} {g.items.length === 1 ? "project" : "projects"}
                    </span>
                  </h2>
                )}
                <ul className="cards">
                  {g.items.map((p) => (
                    <Card key={p.slug} project={p} index={visible.indexOf(p)} terms={terms} morph={morph === p.slug} onOpen={open(p)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <section className="board">
            <div className="board-cols" aria-hidden="true">
              <span>No.</span>
              <span />
              <span>Project</span>
              <span>Year/Event</span>
              <span className="col-stack">Stack</span>
              <span />
            </div>
            <ol className="stops">
              {visible.map((p, i) => (
                <Stop
                  key={p.slug}
                  project={p}
                  index={i}
                  first={i === 0}
                  last={i === visible.length - 1}
                  terms={terms}
                  onOpen={open(p)}
                />
              ))}
            </ol>
          </section>
        )}
      </div>
    </>
  );
}
