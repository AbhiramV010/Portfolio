import * as THREE from "three";

const SILK = '"Jura"';
const DISPLAY = '"Doto"';

function canvas(w, h) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return [el, el.getContext("2d")];
}

function toTexture(el) {
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Jura is a light face: a hairline stroke gives it the weight of real print.
function print(ctx, text, x, y, size) {
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.045;
  ctx.strokeStyle = ctx.fillStyle;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

// Largest font size at which `text` fits `width`.
function fit(ctx, text, width, size, font) {
  ctx.font = font(size);
  return Math.min(size, (size * width) / ctx.measureText(text).width);
}

export const loadFonts = () =>
  Promise.all([
    document.fonts.load(`700 40px ${SILK}`, "Aa"),
    document.fonts.load(`600 40px ${SILK}`, "Aa"),
    document.fonts.load(`800 40px ${DISPLAY}`, "Aa"),
    document.fonts.load(`600 40px "Barlow"`, "Aa"),
  ]).catch(() => {});

// Grainy roughness for moulded plastic.
export function grain(size = 256, low = 150, high = 235) {
  const [el, ctx] = canvas(size, size);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = low + Math.random() * (high - low);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Laser marking: lines of text on a transparent plate. Each line is { text, size, weight, y }.
export function etch(w, h, lines, { color = "#c3c5c2", dot } = {}) {
  const scale = 1024 / Math.max(w, h);
  const [el, ctx] = canvas(Math.round(w * scale), Math.round(h * scale));
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (const { text, size, weight = 700, y } of lines) {
    const font = (s) => `${weight} ${s}px ${SILK}`;
    const px = fit(ctx, text, el.width * 0.86, size * scale, font);
    ctx.font = font(px);
    print(ctx, text, el.width / 2, y * scale, px);
  }
  if (dot) {
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(dot * scale, dot * scale, dot * 0.34 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(el);
}

// White board print, left aligned.
export function silkscreen(w, h, text) {
  const [el, ctx] = canvas(1024, Math.round((1024 * h) / w));
  const font = (s) => `700 ${s}px ${SILK}`;
  const px = fit(ctx, text, 1000, el.height * 0.9, font);
  ctx.font = font(px);
  ctx.fillStyle = "#f4f5ee";
  ctx.textBaseline = "middle";
  print(ctx, text, 8, el.height / 2, px);
  return toTexture(el);
}

// Keycap legend.
export function legend(text, color) {
  const [el, ctx] = canvas(512, 512);
  const words = text.split(" ");
  const font = (s) => `700 ${s}px ${SILK}`;
  const size = Math.min(...words.map((word) => fit(ctx, word, 450, 150, font)));
  ctx.font = font(size);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  words.forEach((word, i) => print(ctx, word, 256, 262 + (i - (words.length - 1) / 2) * size * 1.02, size));
  return toTexture(el);
}

// A printed label stuck to the board.
export function sticker(w, h, title, stats) {
  const s = 1280 / w;
  const [el, ctx] = canvas(1280, Math.round(h * s));
  const H = el.height;
  ctx.fillStyle = "#f1efe6";
  ctx.beginPath();
  ctx.roundRect(0, 0, 1280, H, 26);
  ctx.fill();
  ctx.fillStyle = "#1d1f1e";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 ${H * 0.16}px ${SILK}`;
  print(ctx, title, 56, H * 0.25, H * 0.16);
  ctx.fillRect(56, H * 0.33, 1280 - 112, 5);
  const col = (1280 - 112) / stats.length;
  stats.forEach(({ value, label }, i) => {
    const x = 56 + col * i;
    ctx.font = `700 ${H * 0.34}px ${SILK}`;
    print(ctx, String(value), x, H * 0.7, H * 0.34);
    const font = (px) => `600 ${px}px "Barlow"`;
    ctx.font = font(fit(ctx, label, col - 18, H * 0.118, font));
    ctx.fillText(label, x, H * 0.875);
  });
  return toTexture(el);
}

// The two-colour OLED: greeting in the yellow strip, current phrase in the blue area.
export function display(w, h) {
  const [el, ctx] = canvas(1408, Math.round((1408 * h) / w));
  const texture = toTexture(el);
  const H = el.height;

  // `shown` is how much of the phrase has been drawn, 0 to 1.
  const draw = (greeting, phrase, shown = 1) => {
    ctx.fillStyle = "#020303";
    ctx.fillRect(0, 0, el.width, H);
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffd04a";
    ctx.font = `800 ${H * 0.22}px ${DISPLAY}`;
    ctx.fillText(greeting, 64, H * 0.24);
    const font = (px) => `800 ${px}px ${DISPLAY}`;
    ctx.fillStyle = "#8fdcff";
    ctx.font = font(fit(ctx, "High School Junior", el.width - 128, H * 0.5, font));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, H * 0.4, 64 + Math.ceil(shown * 24) * ((el.width - 64) / 24), H * 0.6);
    ctx.clip();
    ctx.fillText(phrase, 64, H * 0.66);
    ctx.restore();
    texture.needsUpdate = true;
  };
  return { texture, draw };
}
