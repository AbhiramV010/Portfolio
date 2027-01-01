import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import About from "./pages/About";
import Resume from "./pages/Resume";
import NavBar from "./components/NavBar";
import Slab from "./components/Slab";
import { useStage } from "./hooks/useStage";
import { CHIP } from "./nav";
import { metaFor, parsePath, pathFor } from "./routes";
import { playClick } from "./sound";

const FADE_MS = 180;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const same = (a, b) => a.view === b.view && a.slug === b.slug;

export default function App() {
  const [initial] = useState(() => parsePath(window.location.pathname));
  const [place, setPlace] = useState(initial);
  const [phase, setPhase] = useState("still"); // still | leaving | flying | landed
  const [morph, setMorph] = useState(null); // project whose card turns into its page
  const { canvasRef, state, stage } = useStage(CHIP[initial.view]);
  const now = useRef(initial);
  const busy = useRef(null);
  const mainRef = useRef(null);
  const shown = useRef(initial);
  const listScroll = useRef(0);

  // Projects <-> detail stay on the same chip: the card's picture grows into the page.
  const swap = useCallback((to) => {
    const slug = to.slug ?? now.current.slug;
    if (now.current.view === "projects") listScroll.current = window.scrollY;
    now.current = to;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || still) {
      setPlace(to);
      return;
    }
    flushSync(() => setMorph(slug));
    const transition = document.startViewTransition(() => flushSync(() => setPlace(to)));
    transition.finished.finally(() => setMorph(null));
  }, []);

  // Everything else flies: fade the page off its chip, follow the trace, land on the next one.
  const fly = useCallback(
    async (to) => {
      if (now.current.view === "projects") listScroll.current = window.scrollY;
      now.current = to;
      const trip = {};
      busy.current = trip;
      stage.wake();
      setPhase("leaving");
      if (shown.current.view !== "home") await pause(FADE_MS);
      if (stage.canFly()) setPhase("flying");
      await stage.go(CHIP[to.view]);
      if (busy.current !== trip) return;
      setPlace(to);
      setPhase("landed");
      await pause(500);
      if (busy.current !== trip) return;
      busy.current = null;
      setPhase("still");
      stage.rest();
    },
    [stage]
  );

  const travel = useCallback(
    (to) => (CHIP[to.view] === CHIP[now.current.view] ? swap(to) : fly(to)),
    [swap, fly]
  );

  const navigate = (view, slug = null) => {
    const to = { view, slug };
    if (same(to, now.current)) return;
    playClick();
    window.history.pushState(null, "", pathFor(view, slug));
    travel(to);
  };

  // Canonicalise the URL we landed on (trailing slash, unknown project slug).
  useEffect(() => {
    window.history.replaceState(null, "", pathFor(initial.view, initial.slug));
  }, [initial]);

  useEffect(() => {
    const onPop = () => {
      const to = parsePath(window.location.pathname);
      if (!same(to, now.current)) travel(to);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [travel]);

  // Any click or key cuts a flight short.
  useEffect(() => {
    if (phase !== "flying") return;
    const skip = () => stage.skip();
    window.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [phase, stage]);

  // New page starts at the top, except back on the projects list from a project: that
  // returns to where the list was left. Then focus moves so screen readers announce it.
  useLayoutEffect(() => {
    const from = shown.current;
    document.title = metaFor(place.view, place.slug).title;
    if (same(from, place)) return;
    shown.current = place;
    window.scrollTo(0, from.view === "project" && place.view === "projects" ? listScroll.current : 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [place]);

  let page;
  if (place.view === "projects") {
    page = (
      <Projects morph={morph} onBack={() => navigate("home")} onOpenProject={(slug) => navigate("project", slug)} />
    );
  } else if (place.view === "project") {
    page = <ProjectDetail slug={place.slug} morph={morph} onBack={() => navigate("projects")} />;
  } else if (place.view === "about") {
    page = <About onBack={() => navigate("home")} />;
  } else if (place.view === "resume") {
    page = <Resume onBack={() => navigate("home")} />;
  }

  return (
    <div className={`site is-${phase} ${page ? "on-chip" : "on-board"}`}>
      <canvas ref={canvasRef} className={`stage is-${state}`} aria-hidden="true" />
      <NavBar current={CHIP[place.view]} onNavigate={navigate} />
      <main ref={mainRef} tabIndex={-1}>
        {page ? <Slab>{page}</Slab> : <Home state={state} stage={stage} onNavigate={navigate} />}
      </main>
    </div>
  );
}
