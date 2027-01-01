import { useEffect, useRef, useState } from "react";
import { HOME } from "../content";
import { pageChip } from "../board/pageChip";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Owns the 3D board: loads it, keeps it sized, and runs it only while it can be seen.
export function useStage(firstView) {
  const canvasRef = useRef(null);
  const scene = useRef(null);
  const view = useRef(firstView);
  const [state, setState] = useState("loading"); // loading | ready | flat

  useEffect(() => {
    let gone = false;
    const size = () => {
      const s = scene.current;
      if (!s) return;
      s.resize(document.documentElement.clientWidth, window.innerHeight, window.devicePixelRatio);
      if (!s.running) s.renderOnce();
    };

    const load = async () => {
      try {
        const { BoardScene } = await import("../board/scene");
        const made = await BoardScene.create(canvasRef.current, { ...HOME, pageChip });
        if (gone) return made.dispose();
        scene.current = made;
        made.view = view.current;
        size();
        made.place(view.current);
        if (view.current === "home") {
          if (calm()) made.start();
          else made.intro();
        }
        setState("ready");
      } catch {
        if (!gone) setState("flat"); // no WebGL: Home shows its plain version
      }
    };

    // A page opened directly doesn't need the board yet, so let it load first.
    const wait = view.current === "home" ? 0 : 900;
    const timer = setTimeout(load, wait);

    const onPointer = (e) => {
      if (e.pointerType !== "mouse") return;
      scene.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      gone = true;
      clearTimeout(timer);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onPointer);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  const [api] = useState(() => ({
    canFly: () => Boolean(scene.current) && !calm(),
    // Fly to a chip, or back out to the whole board. Resolves on landing.
    async go(to) {
      view.current = to;
      if (!scene.current) return;
      if (calm()) scene.current.place(to);
      else await scene.current.go(to);
    },
    skip: () => scene.current?.finish(),
    rest() {
      if (view.current !== "home") scene.current?.stop();
    },
    wake: () => scene.current?.start(),
    hover: (key) => scene.current?.setHover(key),
    onFrame(fn) {
      if (scene.current) scene.current.onFrame = fn;
    },
  }));

  return { canvasRef, state, stage: api };
}
