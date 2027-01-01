import { useEffect, useRef, useState } from "react";
import Mcu from "../home/Mcu";
import Traces from "../home/Traces";
import { useTraces } from "../home/useTraces";
import Link from "../components/Link";
import { Arrow } from "../components/icons";
import { PROJECTS } from "../data/projects";
import { MASKS, readMask, saveMask } from "../mask";
import { pathFor } from "../routes";
import "./Home.css";

const ROLES = ["High School Junior", "Embedded systems", "Software developer", "Aspiring engineer"];
const ROLE_MS = 5000;
const STARTED_CODING = 2019;

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning!";
  if (hour < 17) return "Good afternoon!";
  return "Good evening!";
};

// A 128x32 display module, wired to the chip by its four header pads.
function Oled() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % ROLES.length), ROLE_MS);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="oled">
      <div className="oled-glass">
        <p className="oled-small">{getGreeting()}</p>
        <p className="oled-text" key={i}>{ROLES[i]}</p>
      </div>
      <ul className="oled-header" aria-hidden="true">
        {["GND", "VCC", "SCL", "SDA"].map((name) => (
          <li key={name}>
            {name}
            <span className="pad" data-oled-pad />
          </li>
        ))}
      </ul>
    </div>
  );
}

const STATS = [
  { value: new Date().getFullYear() - STARTED_CODING, label: "Years coding" },
  { value: PROJECTS.length, label: "Projects built" },
  { value: PROJECTS.filter((p) => p.competition).length, label: "Competitions" },
  { value: PROJECTS.filter((p) => p.podium).length, label: "Awards" },
];

function TestPoints() {
  return (
    <dl className="tps" aria-label="Stats">
      {STATS.map(({ value, label }, i) => (
        <div key={label} className="tp">
          <dt>{label}</dt>
          <dd>{value}</dd>
          <span className="tp-pad" aria-hidden="true" />
          <span className="tp-ref" aria-hidden="true">TP{i + 1}</span>
        </div>
      ))}
    </dl>
  );
}

function MaskPicker() {
  const [mask, setMask] = useState(readMask);
  const pick = (key) => {
    setMask(key);
    saveMask(key);
  };
  return (
    <fieldset className="masks">
      <legend>Board colour</legend>
      {MASKS.map(({ key, label }) => (
        <label key={key} data-mask={key} title={label}>
          <input type="radio" name="mask" checked={mask === key} onChange={() => pick(key)} />
          <span className="sr-only">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

const SOCIALS = [
  {
    label: "Email",
    href: "mailto:abhiram.vadali@gmail.com",
    paths: ["m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"],
    extra: <rect width="20" height="16" x="2" y="4" rx="2" />,
  },
  {
    label: "GitHub",
    href: "https://github.com/AbhiramV010/",
    paths: [
      "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4",
      "M9 18c-4.51 2-5-2-7-2",
    ],
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/abhiramv010/",
    paths: ["M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"],
    extra: (
      <>
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </>
    ),
  },
  {
    label: "Devpost",
    href: "https://devpost.com/AbhiramV010",
    paths: ["M6 2h7.5L18 12l-4.5 10H6V2zm5 15h2l2.5-5L13 7h-2v10z"],
  },
];

const PARTS = [
  { key: "projects", label: "Projects", refdes: "J1" },
  { key: "about", label: "About Me", refdes: "J2" },
  { key: "resume", label: "Resume", refdes: "J3" },
];
const PADS = [0, 1, 2, 3];
const FINGERS = [0, 1, 2, 3, 4, 5];

export default function Home({ onNavigate, onResume }) {
  const boardRef = useRef(null);
  const chipRef = useRef(null);
  const art = useTraces(boardRef, chipRef);
  const [active, setActive] = useState(null);

  return (
    <div className="home">
      <div className="board" ref={boardRef}>
        <Traces art={art} active={active} />

        <div className="board-inner">
          <div className="hero">
            <div className="hero-id">
              <h1>
                Abhiram <br />
                Vadali
              </h1>
              <Oled />
              <p className="status">
                <span className="led" aria-hidden="true" />
                Open to opportunities
              </p>
            </div>
            <div className="mcu-seat" ref={chipRef}>
              <Mcu />
            </div>
          </div>

          <div className="bus-run" />

          <nav className="parts" aria-label="Destinations">
            {PARTS.map(({ key, label, refdes }) => {
              const props = {
                className: "part",
                onPointerEnter: () => setActive(key),
                onPointerLeave: () => setActive(null),
                onFocus: () => setActive(key),
                onBlur: () => setActive(null),
              };
              const inner = (
                <>
                  <span className="part-pads" aria-hidden="true">
                    {PADS.map((n) => (
                      <span key={n} className="pad" data-pad={key} />
                    ))}
                  </span>
                  <span className="part-ref" aria-hidden="true">{refdes}</span>
                  <span className="part-label">{label}</span>
                  <Arrow />
                </>
              );
              return key === "resume" ? (
                <button key={key} type="button" onClick={onResume} {...props}>
                  {inner}
                </button>
              ) : (
                <Link key={key} href={pathFor(key)} onNavigate={() => onNavigate(key)} {...props}>
                  {inner}
                </Link>
              );
            })}
          </nav>

          <div className="board-foot">
            <TestPoints />
            <MaskPicker />
          </div>
        </div>
      </div>

      <ul className="edge" aria-label="Contact">
        {SOCIALS.map(({ label, href, paths, extra }) => (
          <li key={label}>
            <a
              className="finger-group"
              href={href}
              {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              <span className="finger-label">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {paths.map((d) => (
                    <path key={d} d={d} />
                  ))}
                  {extra}
                </svg>
                {label}
              </span>
              <span className="fingers" aria-hidden="true">
                {FINGERS.map((n) => (
                  <span key={n} />
                ))}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
