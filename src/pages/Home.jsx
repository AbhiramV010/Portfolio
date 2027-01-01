import { useEffect, useRef } from "react";
import Link from "../components/Link";
import { KEYS } from "../board/layout";
import { HOME } from "../content";
import { pathFor } from "../routes";
import "./Home.css";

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

// The board itself is drawn in 3D. Here are the real links laid over its keycaps, the same words
// for screen readers, and the contact links. Without WebGL this markup becomes the page.
export default function Home({ state, stage, onNavigate }) {
  const keys = useRef({});

  useEffect(() => {
    if (state !== "ready") return;
    stage.onFrame((scene) => {
      for (const key of KEYS) {
        const el = keys.current[key];
        if (!el) continue;
        const { l, t, r, b } = scene.keyRect(key);
        el.style.transform = `translate(${l}px, ${t}px)`;
        el.style.width = `${r - l}px`;
        el.style.height = `${b - t}px`;
      }
    });
    return () => {
      stage.onFrame(null);
      stage.hover(null);
    };
  }, [state, stage]);

  return (
    <div className={`home is-${state}`}>
      <div className="home-words">
        <p>{HOME.greeting}</p>
        <h1>{HOME.name}</h1>
        <ul>
          {HOME.phrases.map((phrase) => (
            <li key={phrase}>{phrase}</li>
          ))}
        </ul>
        <p>{HOME.status}</p>
        <section aria-label="Stats">
          <h2>{HOME.statsTitle}</h2>
          <dl>
            {HOME.stats.map(({ value, label }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <nav className="home-keys" aria-label="Destinations">
        {KEYS.map((key) => (
          <Link
            key={key}
            href={pathFor(key)}
            className="home-key"
            ref={(el) => {
              keys.current[key] = el;
            }}
            onNavigate={() => onNavigate(key)}
            onPointerEnter={() => stage.hover(key)}
            onPointerLeave={() => stage.hover(null)}
            onFocus={() => stage.hover(key)}
            onBlur={() => stage.hover(null)}
          >
            <span>{HOME.labels[key]}</span>
          </Link>
        ))}
      </nav>

      <ul className="socials">
        {SOCIALS.map(({ label, href, paths, extra }) => (
          <li key={label}>
            <a
              className="social"
              href={href}
              {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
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
              <span>{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
