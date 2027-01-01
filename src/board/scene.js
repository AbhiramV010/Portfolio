import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Track, chipBody, gullWing, loft, offsetPath, ribbon, scatter, slab } from "./geometry";
import { KEYS, pickLayout } from "./layout";
import { display, etch, grain, legend, loadFonts, silkscreen, sticker } from "./textures";

const FOV = 30;
const PIN_PITCH = 2.2;
const CHIP_H = 2.4;
const KEY_TRAVEL = 2.6;
const PHRASE_MS = 3600;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

const plane = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);

// Lights a stretch of a trace: one pulse while flying, a steady stream while a key is hovered.
const signalMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { head: { value: -99 }, flow: { value: 0 }, time: { value: 0 } },
    vertexShader: `
      attribute float dist;
      varying float d;
      void main() {
        d = dist;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float head, flow, time;
      varying float d;
      void main() {
        float pulse = smoothstep(head - 24.0, head - 1.0, d) * (1.0 - smoothstep(head - 1.0, head + 1.2, d));
        float idle = pow(fract((time * 34.0 - d) / 46.0), 9.0);
        float a = max(pulse * pulse * 0.9, idle * flow);
        gl_FragColor = vec4(mix(vec3(0.95, 0.62, 0.18), vec3(1.0, 0.93, 0.74), a), a);
      }`,
  });

export class BoardScene {
  constructor(el, copy) {
    this.copy = copy;
    this.renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#b4babd");
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 900);
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    this.hover = null;
    this.view = "home";
    this.flight = null;
    this.phrase = { i: 0, since: 0, shown: 1 };
    this.onFrame = null;
    this.running = false;
    this.materials = this.makeMaterials();
    this.sun = new THREE.DirectionalLight("#fff8ee", 2.6);
    this.scene.add(this.sun, this.sun.target);
    this.spark = new THREE.PointLight("#ffdca6", 0, 40, 1.7);
    this.scene.add(this.spark);
  }

  static async create(el, copy) {
    await loadFonts();
    return new BoardScene(el, copy);
  }

  makeMaterials() {
    const std = (o) => new THREE.MeshStandardMaterial({ dithering: true, ...o });
    const rough = grain();
    rough.repeat.set(3, 3);
    return {
      mask: std({ color: "#07583a", roughness: 0.4 }),
      edge: std({ color: "#9a9a5c", roughness: 0.8 }),
      copper: std({ color: "#1c8257", roughness: 0.34, metalness: 0.2 }),
      gold: std({ color: "#eec56a", roughness: 0.26, metalness: 1 }),
      tin: std({ color: "#c3c7ca", roughness: 0.34, metalness: 1 }),
      steel: std({ color: "#c9cdd0", roughness: 0.22, metalness: 1 }),
      epoxy: std({ color: "#222428", roughness: 0.95, roughnessMap: rough }),
      black: std({ color: "#17181a", roughness: 0.6 }),
      hole: std({ color: "#15130f", roughness: 1 }),
      ceramic: std({ color: "#b98f5e", roughness: 0.6 }),
      silk: std({ color: "#f2f3ec", roughness: 0.7 }),
      cap: std({ color: "#ece7d9", roughness: 0.62 }),
      accent: std({ color: "#ee6a35", roughness: 0.58 }),
      oledBoard: std({ color: "#173a78", roughness: 0.4 }),
      glass: std({ color: "#050607", roughness: 0.08, metalness: 0.2 }),
      desk: std({ color: "#b4babd", roughness: 0.95 }),
      led: new THREE.MeshBasicMaterial({ color: "#9dffb4", toneMapped: false }),
    };
  }

  /* ---------- Building ---------- */

  build(layout) {
    this.layout = layout;
    if (this.root) {
      this.scene.remove(this.root);
      this.root.traverse((o) => o.geometry?.dispose());
    }
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.keys = {};
    this.tracks = {};
    this.signals = {};
    this.chipLabels = {};

    this.buildBoard();
    this.buildCopper();
    this.buildNameChip();
    for (const key of KEYS) this.buildChip(key);
    for (const key of KEYS) this.buildKey(key);
    this.buildDisplay();
    this.buildParts();
    this.buildLabels();

    const { w, d } = layout.board;
    const reach = Math.hypot(w, d) * 0.56;
    this.sun.position.set(-w * 0.42, 150, -d * 0.5);
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 20, far: 340 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.12;
    this.sun.shadow.radius = 5;
    this.sun.castShadow = true;
    this.renderer.shadowMap.needsUpdate = true;
  }

  add(geometry, material, x = 0, y = 0, z = 0, turn = 0, parent = this.root) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // A printed or etched plate lying on a surface.
  decal(texture, w, d, x, y, z, turn = 0, options = {}) {
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      roughness: 0.75,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      ...options,
    });
    const mesh = this.add(plane(w, d), material, x, y, z, turn);
    mesh.castShadow = false;
    return mesh;
  }

  buildBoard() {
    const { w, d } = this.layout.board;
    const r = 7;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -d / 2);
    s.lineTo(w / 2 - r, -d / 2);
    s.absarc(w / 2 - r, -d / 2 + r, r, -Math.PI / 2, 0);
    s.lineTo(w / 2, d / 2 - r);
    s.absarc(w / 2 - r, d / 2 - r, r, 0, Math.PI / 2);
    s.lineTo(-w / 2 + r, d / 2);
    s.absarc(-w / 2 + r, d / 2 - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-w / 2, -d / 2 + r);
    s.absarc(-w / 2 + r, -d / 2 + r, r, Math.PI, Math.PI * 1.5);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (w / 2 - 7), b * (d / 2 - 7)]);
    for (const [x, z] of corners) {
      const hole = new THREE.Path();
      hole.absarc(x, z, 2.2, 0, Math.PI * 2, true);
      s.holes.push(hole);
    }
    const slab = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false, curveSegments: 20 });
    slab.rotateX(Math.PI / 2);
    this.add(slab, [this.materials.mask, this.materials.edge]);

    const ring = new THREE.RingGeometry(2.2, 3.9, 40).rotateX(-Math.PI / 2);
    this.root.add(scatter(ring, this.materials.gold, corners.map(([x, z]) => [x, 0.06, z])));

    const desk = this.add(plane(1400, 1400), this.materials.desk, 0, -7, 0);
    desk.castShadow = false;
  }

  buildCopper() {
    const { routes, fills } = this.layout;
    const copper = [];
    const vias = [];

    for (const key of KEYS) {
      const path = routes[key];
      for (const offset of [-PIN_PITCH, 0, PIN_PITCH]) copper.push(ribbon(offsetPath(path, offset), 0.95, 0.16));
      this.tracks[key] = new Track(path);
      const material = signalMaterial();
      const mesh = new THREE.Mesh(ribbon(path, 1.05, 0.2, 0.02), material);
      this.signals[key] = material.uniforms;
      this.root.add(mesh);
    }

    for (const { path, n, gap } of fills) {
      for (let i = 0; i < n; i++) {
        const line = offsetPath(path, (i - (n - 1) / 2) * gap);
        copper.push(ribbon(line, 0.8, 0.14));
        vias.push([...line.at(-1)], [...line[0]]);
      }
    }
    const merged = mergeGeometries(copper);
    const mesh = this.add(merged, this.materials.copper);
    mesh.castShadow = false;

    const at = vias.map(([x, z]) => [x, 0.17, z]);
    this.root.add(scatter(new THREE.RingGeometry(0.42, 1, 20).rotateX(-Math.PI / 2), this.materials.gold, at));
    this.root.add(scatter(new THREE.CircleGeometry(0.44, 16).rotateX(-Math.PI / 2), this.materials.hole, at));
  }

  // Leads down the left and right sides, and optionally front and back.
  leads(x, z, w, d, h, allSides) {
    const wing = gullWing(3.2, h * 0.52, 1.1);
    const items = [];
    const run = (length) => {
      const n = Math.floor((length - 3) / PIN_PITCH);
      return Array.from({ length: n + 1 }, (_, i) => (i - n / 2) * PIN_PITCH);
    };
    for (const o of run(d)) items.push([x + w / 2, 0.16, z + o, 0], [x - w / 2, 0.16, z + o, Math.PI]);
    if (allSides) for (const o of run(w)) items.push([x + o, 0.16, z + d / 2, -Math.PI / 2], [x + o, 0.16, z - d / 2, Math.PI / 2]);
    this.root.add(scatter(wing, this.materials.tin, items));
  }

  buildNameChip() {
    const { x, z, size } = this.layout.name;
    const h = 3.6;
    this.leads(x, z, size, size, h, true);
    this.add(chipBody(size, size, h), this.materials.epoxy, x, 0.2, z);
    const [first, last] = this.copy.name.toUpperCase().split(" ");
    const face = size - 4;
    const texture = etch(face, face, [
      { text: first, size: 11.5, y: face * 0.47 },
      { text: last, size: 11.5, y: face * 0.68 },
    ], { dot: 5 });
    this.decal(texture, face, face, x, h + 0.22, z, 0, { roughness: 0.9 });
  }

  buildChip(key) {
    const { x, z, w, d } = this.layout.chips[key];
    this.leads(x, z, w, d, CHIP_H);
    this.add(chipBody(w, d, CHIP_H), this.materials.epoxy, x, 0.2, z);
    const label = this.copy.labels[key];
    const texture = etch(w - 2, d - 2, [{ text: label, size: 3.6, y: (d - 2) * 0.54 }], { dot: 2 });
    this.chipLabels[key] = this.decal(texture, w - 2, d - 2, x, CHIP_H + 0.22, z, 0, { roughness: 0.9 }).material;
  }

  buildKey(key) {
    const { x, z } = this.layout.keys[key];
    const s = this.layout.keySize;
    const housing = loft([[s * 0.8, s * 0.8, 1, 0], [s * 0.8, s * 0.8, 1, 3.4], [s * 0.66, s * 0.66, 1, 5.4], [s * 0.6, s * 0.6, 1, 5.6]], 3);
    this.add(housing, this.materials.black, x, 0, z);

    const cap = new THREE.Group();
    cap.position.set(x, 3.6, z);
    const t = s * 0.76;
    const top = s * 0.43;
    this.add(
      loft([
        [s - 0.3, s - 0.3, 1.5, 0],
        [s, s, 1.7, 0.4],
        [s * 0.93, s * 0.93, 1.9, top * 0.34],
        [s * 0.845, s * 0.845, 2.3, top * 0.72],
        [t + 0.9, t + 0.9, 2.8, top - 0.75],
        [t + 0.3, t + 0.3, 2.8, top - 0.22],
        [t - 0.7, t - 0.7, 2.7, top],
        [t - 1.9, t - 1.9, 2.4, top - 0.06],
        [t * 0.5, t * 0.5, 2, top - 0.2],
      ], 8),
      key === "projects" ? this.materials.accent : this.materials.cap,
      0, 0, 0, 0, cap
    );
    const face = t * 0.9;
    const mark = new THREE.Mesh(
      plane(face, face),
      new THREE.MeshStandardMaterial({
        map: legend(this.copy.labels[key], key === "projects" ? "#fff6ea" : "#26282a"),
        transparent: true,
        roughness: 0.7,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      })
    );
    mark.position.y = top + 0.03;
    mark.receiveShadow = true;
    cap.add(mark);
    this.root.add(cap);
    this.keys[key] = { cap, rest: 3.6, y: 0, target: 0, half: s / 2, top };
  }

  buildDisplay() {
    const { x, z, w, d } = this.layout.oled;
    const lift = 3;
    this.add(slab(w, d, 1.2, 1.2), this.materials.oledBoard, x, lift, z);
    const pin = new THREE.BoxGeometry(0.8, lift + 2.4, 0.8);
    const pads = [-1.5, -0.5, 0.5, 1.5].map((i) => [x - w / 2 + 3, (lift + 2.4) / 2, z + i * 3.4]);
    this.root.add(scatter(pin, this.materials.gold, pads));
    this.root.add(scatter(new THREE.CylinderGeometry(1.25, 1.25, 0.16, 20), this.materials.gold, pads.map(([a, , b]) => [a, lift + 1.26, b])));

    const gw = w - 9.5;
    const gd = d - 2.6;
    const gx = x + 3;
    this.add(slab(gw, gd, 0.5, 1.5), this.materials.glass, gx, lift + 1.2, z);
    this.screen = display(gw - 2, gd - 3);
    const face = new THREE.Mesh(plane(gw - 2, gd - 3), new THREE.MeshBasicMaterial({ map: this.screen.texture, toneMapped: false }));
    face.position.set(gx, lift + 2.74, z);
    this.root.add(face);
    this.screen.draw(this.copy.greeting, this.copy.phrases[this.phrase.i]);
  }

  buildParts() {
    const { parts, crystal, header, usb } = this.layout;
    const m = this.materials;
    const of = (kind) => parts.filter((p) => p[0] === kind).map(([, x, z, t]) => [x, z, t ? Math.PI / 2 : 0]);

    const chips = [...of("cap").map((p) => [...p, m.ceramic]), ...of("res").map((p) => [...p, m.black])];
    for (const material of [m.ceramic, m.black]) {
      const items = chips.filter((c) => c[3] === material).map(([x, z, t]) => [x, 0.95, z, t]);
      if (items.length) this.root.add(scatter(new THREE.BoxGeometry(2.4, 1.5, 2), material, items));
    }
    const ends = chips.flatMap(([x, z, t]) => [-1, 1].map((s) => [x + Math.cos(t) * s * 1.6, 0.96, z - Math.sin(t) * s * 1.6, t]));
    this.root.add(scatter(new THREE.BoxGeometry(0.9, 1.56, 2.06), m.tin, ends));
    this.root.add(scatter(plane(2, 2.8), m.gold, chips.flatMap(([x, z, t]) => [-1, 1].map((s) => [x + Math.cos(t) * s * 1.9, 0.07, z - Math.sin(t) * s * 1.9, t]))));

    for (const [x, z] of of("big")) {
      this.add(slab(9, 9, 1, 1.4), m.black, x, 0, z);
      const can = new THREE.CylinderGeometry(4, 4, 8, 40);
      this.add(can, m.steel, x, 5.2, z);
      this.add(new THREE.CylinderGeometry(3.6, 4, 0.5, 40), m.steel, x, 9.4, z);
    }

    this.add(loft([[12, 5.4, 2.6, 0], [12, 5.4, 2.6, 0.5], [11, 4.4, 2.1, 0.6], [11, 4.4, 2.1, 3.2], [10.4, 3.8, 1.8, 3.6]], 8), m.steel, crystal.x, 0.1, crystal.z, crystal.turn);

    if (header) {
      const at = Array.from({ length: header.count }, (_, i) => header.x + (i - (header.count - 1) / 2) * 2.54);
      this.root.add(scatter(new THREE.BoxGeometry(2.4, 2.5, 2.5), m.black, at.map((x) => [x, 1.25, header.z])));
      this.root.add(scatter(new THREE.BoxGeometry(0.64, 11, 0.64), m.gold, at.map((x) => [x, 4, header.z])));
    }

    const shell = new THREE.Shape();
    shell.absarc(-4.6, 1.9, 1.9, Math.PI / 2, Math.PI * 1.5);
    shell.absarc(4.6, 1.9, 1.9, -Math.PI / 2, Math.PI / 2);
    shell.closePath();
    const usbBody = new THREE.ExtrudeGeometry(shell, { depth: 11, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, curveSegments: 14 });
    this.add(usbBody, m.steel, usb.x, 0.2, usb.z - 3);

    // Plugged in, with the lead running off the desk. On phones it would cross the nav.
    if (!header) return;
    const rubber = new THREE.MeshStandardMaterial({ color: "#2b2d30", roughness: 0.78 });
    const plug = loft([[12, 15, 2.4, 0], [13.4, 16.4, 2.9, 0.7], [13.4, 16.4, 2.9, 4.1], [12, 15, 2.4, 5]], 6);
    this.add(plug, rubber, usb.x, -0.3, usb.z - 12);
    const lead = new THREE.CatmullRomCurve3(
      [[0, 2.2, -18], [0, 2, -27], [-3, -3, -40], [-14, -5, -58], [-20, -5, -84], [-6, -5, -120], [10, -5, -170]].map(
        ([x, y, z]) => new THREE.Vector3(usb.x + x, y, usb.z + z)
      )
    );
    this.add(new THREE.TubeGeometry(lead, 90, 1.9, 14), rubber);
  }

  buildLabels() {
    const { sticker: st, led, name, chips } = this.layout;
    const label = this.decal(sticker(st.w, st.d, this.copy.statsTitle, this.copy.stats), st.w, st.d, st.x, 0.26, st.z, st.turn, { roughness: 0.5 });
    label.receiveShadow = true;

    // Power LED and its silkscreen.
    this.add(new THREE.BoxGeometry(2.2, 1.3, 2), this.materials.led, led.x, 0.7, led.z);
    this.root.add(scatter(new THREE.BoxGeometry(0.8, 1.1, 2.1), this.materials.tin, [[led.x - 1.5, 0.6, led.z], [led.x + 1.5, 0.6, led.z]]));
    this.decal(silkscreen(led.text, 4.4, this.copy.status), led.text, 4.4, led.x + 4.4 + led.text / 2, 0.24, led.z);
    const glow = new THREE.PointLight("#7dffa0", 26, 20, 1.8);
    glow.position.set(led.x, 3.4, led.z);
    this.root.add(glow);

    // Silkscreen corner marks around every chip.
    const marks = [{ ...name, w: name.size, d: name.size, all: true }, ...KEYS.map((k) => chips[k])];
    const silk = marks.flatMap(({ x, z, w, d, all }) => {
      const a = w / 2 + (all ? 4.6 : -1);
      const b = d / 2 + (all ? 4.6 : 1.6);
      return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) =>
        ribbon([[x + sx * (a - 4), z + sz * b], [x + sx * a, z + sz * b], [x + sx * a, z + sz * (b - (all ? 4 : 1.4))]], 0.34, 0.04, 0.01)
      );
    });
    const mesh = this.add(mergeGeometries(silk), this.materials.silk);
    mesh.castShadow = false;
  }

  /* ---------- Camera ---------- */

  resize(width, height, dpr) {
    this.size = { width, height };
    this.renderer.setPixelRatio(Math.min(dpr, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    const layout = pickLayout(width / height);
    if (layout !== this.layout) this.build(layout);
    this.homePose = this.fitHome();
    this.renderer.shadowMap.needsUpdate = true;
  }

  pose(eye, target, fov = FOV) {
    const m = new THREE.Matrix4().lookAt(eye, target, new THREE.Vector3(0, 1, 0));
    return { pos: eye.clone(), quat: new THREE.Quaternion().setFromRotationMatrix(m), fov };
  }

  // Whole board in frame, seen from in front and above.
  fitHome() {
    const { w, d } = this.layout.board;
    const tall = d > w;
    const pitch = THREE.MathUtils.degToRad(tall ? 68 : 57);
    const yaw = THREE.MathUtils.degToRad(tall ? -2 : -9);
    const { width, height } = this.size;
    const pad = { x: tall ? 10 : width * 0.05, top: tall ? 66 : 74, bottom: tall ? 92 : 74 };
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const target = new THREE.Vector3();
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3((a * w) / 2, 0, (b * d) / 2));
    let dist = 300;
    for (let i = 0; i < 24; i++) {
      this.apply(this.pose(target.clone().addScaledVector(dir, dist), target));
      const pts = corners.map((c) => c.clone().project(this.camera));
      const xs = pts.map((p) => ((p.x + 1) / 2) * width);
      const ys = pts.map((p) => ((1 - p.y) / 2) * height);
      const box = { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
      const scale = Math.max((box.r - box.l) / (width - pad.x * 2), (box.b - box.t) / (height - pad.top - pad.bottom));
      const perPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / height;
      const dx = ((box.l + box.r) / 2 - width / 2) * perPx;
      const dy = ((box.t + box.b) / 2 - (pad.top + (height - pad.top - pad.bottom) / 2)) * perPx;
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      target.addScaledVector(right, dx).add(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(dy / Math.sin(pitch)));
      dist *= 1 + (scale - 1) * 0.8;
    }
    return { dir, target, dist };
  }

  home(sway = true) {
    const { dir, target, dist } = this.homePose;
    const eye = target.clone().addScaledVector(dir, dist);
    if (sway) {
      const right = new THREE.Vector3(dir.z, 0, -dir.x).normalize();
      eye.addScaledVector(right, this.pointer.sx * dist * 0.03);
      eye.y += this.pointer.sy * dist * 0.022;
    }
    return this.pose(eye, target);
  }

  // Straight down on a chip, sized so its body lands exactly on the page's own chip.
  over(key) {
    const { x, z, w, d } = this.layout.chips[key];
    const { left, top, width } = this.copy.pageChip();
    const perPx = w / width;
    const dist = (this.size.height * perPx) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    const cx = x + (this.size.width / 2 - (left + width / 2)) * perPx;
    const cz = z - d / 2 + (this.size.height / 2 - top) * perPx;
    return {
      pos: new THREE.Vector3(cx, 0.2 + CHIP_H * 0.45 + dist, cz), // the package is widest at its parting line
      quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
      fov: FOV,
    };
  }

  // Low over the trace at distance `s`, drifting with its direction rather than turning with it.
  follow(key, s) {
    const track = this.tracks[key];
    const [x, z] = track.point(s);
    const [ax, az] = track.point(s + 9, 12);
    const [bx, bz] = track.point(s - 9, 12);
    const dx = (ax - bx) / 18;
    const dz = (az - bz) / 18;
    const lift = this.layout.board.d > this.layout.board.w ? 46 : 31;
    const eye = new THREE.Vector3(x - dx * 9, lift, z + lift * 0.95 - dz * 5);
    const pose = this.pose(eye, new THREE.Vector3(x + dx * 7, 0, z + dz * 5 - 2), 38);
    const bank = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -dx * 0.07);
    pose.quat.multiply(bank);
    return pose;
  }

  mix(a, b, t) {
    return {
      pos: a.pos.clone().lerp(b.pos, t),
      quat: a.quat.clone().slerp(b.quat, t),
      fov: a.fov + (b.fov - a.fov) * t,
    };
  }

  apply({ pos, quat, fov }) {
    this.camera.position.copy(pos);
    this.camera.quaternion.copy(quat);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  poseAlong(key, u, start) {
    const length = this.tracks[key].length;
    const s = -8 + ease(clamp01((u - 0.1) / 0.68)) * (length + 10);
    this.signals[key].head.value = u > 0.99 ? -99 : s + 10;
    const [lx, lz] = this.tracks[key].point(Math.min(s + 8, length), 2);
    this.spark.position.set(lx, 3.2, lz);
    this.spark.intensity = 62 * smooth(0.08, 0.2, u) * (1 - smooth(0.74, 0.86, u));
    this.chipLabels[key].opacity = 1 - smooth(0.8, 0.96, u);
    const low = this.mix(start, this.follow(key, s), smooth(0, 0.36, u));
    return this.mix(low, this.over(key), smooth(0.64, 1, u));
  }

  /* ---------- Moving between views ---------- */

  press(key) {
    const k = this.keys[key];
    k.target = KEY_TRAVEL;
    setTimeout(() => (k.target = 0), 170);
  }

  // First look: close on the name, then pull back to the whole board.
  intro() {
    const { x, z, size } = this.layout.name;
    const eye = new THREE.Vector3(x - 6, size * 1.05, z + size * 0.72);
    this.start();
    return new Promise((resolve) => {
      this.flight = { intro: this.pose(eye, new THREE.Vector3(x, 0, z + 1)), ms: 2100, t0: performance.now(), resolve };
    });
  }

  // Resolves once the destination fills the screen. Going home plays the same path backwards.
  go(to) {
    this.finish();
    if (to === this.view) return Promise.resolve();
    const from = this.view;
    const key = to === "home" ? from : to;
    const start = to === "home" || from === "home" ? null : this.over(from);
    const length = this.tracks[key].length;
    const ms = to === "home" ? 1250 : 1750 + length * 4.5;
    this.start();
    return new Promise((resolve) => {
      this.flight = { key, start, ms, back: to === "home", t0: performance.now(), resolve };
      this.view = to;
      if (to !== "home") this.press(to);
    });
  }

  finish() {
    if (!this.flight) return;
    const { resolve, key } = this.flight;
    this.flight = null;
    if (key) this.signals[key].head.value = -99;
    this.spark.intensity = 0;
    for (const k of KEYS) this.chipLabels[k].opacity = k === this.view ? 0 : 1;
    resolve();
  }

  // Jump without a flight, e.g. when the site opens on a page.
  place(view) {
    this.finish();
    this.view = view;
    for (const k of KEYS) this.chipLabels[k].opacity = k === view ? 0 : 1;
  }

  setPointer(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
  }

  setHover(key) {
    this.hover = key;
  }

  /* ---------- Frame loop ---------- */

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  renderOnce() {
    this.apply(this.view === "home" ? this.home(false) : this.over(this.view));
    this.renderer.render(this.scene, this.camera);
  }

  stop() {
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;

    const p = this.pointer;
    p.sx += (p.x - p.sx) * Math.min(1, dt * 4);
    p.sy += (p.y - p.sy) * Math.min(1, dt * 4);

    let moved = false;
    for (const key of KEYS) {
      const k = this.keys[key];
      const target = k.target || (this.hover === key && !this.flight ? 0.7 : 0);
      if (Math.abs(target - k.y) > 0.004) {
        k.y += (target - k.y) * Math.min(1, dt * (target > k.y ? 34 : 16));
        k.cap.position.y = k.rest - k.y;
        moved = true;
      }
      const s = this.signals[key];
      s.time.value = now / 1000;
      const flow = this.hover === key ? 1 : 0.34;
      s.flow.value += ((this.flight ? 0 : flow) - s.flow.value) * Math.min(1, dt * 6);
    }
    if (moved) this.renderer.shadowMap.needsUpdate = true;

    this.tickDisplay(now);

    const f = this.flight;
    if (f) {
      const t = clamp01((now - f.t0) / f.ms);
      if (f.intro) {
        this.apply(this.mix(f.intro, this.home(), smooth(0.06, 1, t)));
      } else {
        this.apply(this.poseAlong(f.key, f.back ? 1 - t : t, f.start ?? this.home()));
        if (f.back) {
          this.signals[f.key].head.value = -99;
          this.spark.intensity = 0;
        }
      }
      if (t >= 1) this.finish();
    } else {
      this.apply(this.view === "home" ? this.home() : this.over(this.view));
    }
    this.renderer.render(this.scene, this.camera);
    this.onFrame?.(this);
  }

  tickDisplay(now) {
    const ph = this.phrase;
    ph.since ||= now;
    if (now - ph.since > PHRASE_MS) {
      ph.i = (ph.i + 1) % this.copy.phrases.length;
      ph.since = now;
      ph.shown = 0;
    }
    if (ph.shown < 1) {
      ph.shown = Math.min(1, (now - ph.since) / 420);
      this.screen.draw(this.copy.greeting, this.copy.phrases[ph.i], ph.shown);
    }
  }

  // Where a keycap sits on screen, in CSS pixels, for the real link laid over it.
  keyRect(key) {
    const { cap, half, top } = this.keys[key];
    const { x, y, z } = cap.position;
    const box = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
    const v = new THREE.Vector3();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const k of [0, 1]) {
      const in_ = k ? 0.78 : 1;
      v.set(x + sx * half * in_, y + k * top, z + sz * half * in_).project(this.camera);
      const px = ((v.x + 1) / 2) * this.size.width;
      const py = ((1 - v.y) / 2) * this.size.height;
      box.l = Math.min(box.l, px); box.r = Math.max(box.r, px);
      box.t = Math.min(box.t, py); box.b = Math.max(box.b, py);
    }
    return box;
  }

  dispose() {
    this.stop();
    this.finish();
    this.renderer.dispose();
  }
}
