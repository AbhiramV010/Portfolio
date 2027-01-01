import { PROJECTS } from "./data/projects";
import { NAV } from "./nav";

// Words on the home board. Shared by the 3D scene and the text read by screen readers.
const STARTED_CODING = 2019;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning!";
  if (hour < 17) return "Good afternoon!";
  return "Good evening!";
};

export const HOME = {
  name: "Abhiram Vadali",
  greeting: greeting(),
  phrases: ["High School Junior", "embedded systems", "software developer", "aspiring engineer"],
  status: "OPEN TO OPPORTUNITIES",
  statsTitle: "Abhiram's Stats",
  stats: [
    { value: new Date().getFullYear() - STARTED_CODING, label: "Years coding" },
    { value: PROJECTS.length, label: "Projects built" },
    { value: PROJECTS.filter((p) => String(p.event).trim() !== String(p.year)).length, label: "Competitions" },
    { value: PROJECTS.filter((p) => p.podium).length, label: "Awards" },
  ],
  labels: Object.fromEntries(NAV.map(({ key, label }) => [key, label])),
};
