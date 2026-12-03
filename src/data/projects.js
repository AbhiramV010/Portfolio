import PROJECTS_RAW from '../../projects.json';

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// `event` doubles as an award line and a bare year in the source data. Only the
// award case is worth surfacing as a separate label; a lone year is already
// covered by the year column.
function parseAccolade(event, year) {
  if (!event) return null;
  const trimmed = String(event).trim();
  const yr = String(year);
  if (trimmed === yr) return null;

  let label = trimmed;
  if (label.endsWith(yr)) {
    label = label.slice(0, -yr.length).trim().replace(/[-–—]$/, "").trim();
  }

  return label || null;
}

export const PODIUM = /\b(1st|2nd|3rd) place\b/i;

const PLACE = /\b(1st|2nd|3rd|first|second|third) place\b/i;
const PLACE_SHORT = { first: "1st", second: "2nd", third: "3rd" };

// Short badge text: "1st place" when the event names it, "Winner" for category prizes.
function placeFor(event, podium) {
  const match = String(event ?? "").match(PLACE);
  if (match) return `${PLACE_SHORT[match[1].toLowerCase()] ?? match[1]} place`;
  return podium ? "Winner" : null;
}

// Card image: an explicit `thumb` in projects.json wins, else a frame from the demo video.
function thumbFor({ thumb, mediaSrc = "" }) {
  if (thumb) return thumb;
  const yt = mediaSrc.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`;
  const drive = mediaSrc.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (drive) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w640`;
  return null;
}

// Newest year first; within a year, projects keep their order in projects.json.
export const PROJECTS = PROJECTS_RAW.map((p) => {
  const accolade = parseAccolade(p.event, p.year);
  // `podium: true` in projects.json forces a trophy for wins the regex misses (category prizes).
  const podium = p.podium ?? PODIUM.test(p.event ?? "");
  return {
    ...p,
    slug: slugify(p.name),
    accolade,
    podium,
    place: placeFor(p.event, podium),
    competition: Boolean(accolade),
    thumb: thumbFor(p),
    haystack: [p.name, p.event, p.year, ...(p.stack ?? []), p.desc].join(" ").toLowerCase(),
  };
}).sort((a, b) => b.year - a.year);

export const YEARS = [...new Set(PROJECTS.map((p) => String(p.year)))].sort().reverse();
