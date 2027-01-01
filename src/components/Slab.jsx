import { useEffect, useRef } from "react";

// The package every page is printed on: one long chip, leads down both sides.
export default function Slab({ children }) {
  const ref = useRef(null);

  // The leads' highlight is fixed to the light, not the metal, so it moves against the scroll.
  useEffect(() => {
    const el = ref.current;
    const onScroll = () => el.style.setProperty("--scroll", `${Math.max(0, window.scrollY - 96)}px`);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="slab" ref={ref}>
      <div className="leads leads-left" aria-hidden="true" />
      <div className="leads leads-right" aria-hidden="true" />
      <div className="slab-face">
        <span className="slab-dot" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
