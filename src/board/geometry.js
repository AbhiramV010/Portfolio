import * as THREE from "three";

// Points around a rounded rectangle on the xz plane.
function roundedRing(w, d, r, y, steps = 6) {
  const pts = [];
  const hx = w / 2 - r;
  const hz = d / 2 - r;
  const corners = [[hx, hz, 0], [-hx, hz, 1], [-hx, -hz, 2], [hx, -hz, 3]];
  for (const [cx, cz, q] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = (q + i / steps) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
  }
  return pts;
}

// Skins a stack of rounded rectangles, bottom to top, and caps the top.
// Each ring is [width, depth, radius, y]. Used for keycaps, chips, cans and connectors.
export function loft(rings, steps = 6) {
  const loops = rings.map(([w, d, r, y]) => roundedRing(w, d, r, y, steps));
  const n = loops[0].length;
  const position = loops.flat(2);
  const index = [];
  for (let k = 0; k < loops.length - 1; k++) {
    for (let i = 0; i < n; i++) {
      const a = k * n + i;
      const b = k * n + ((i + 1) % n);
      index.push(a, a + n, b, b, a + n, b + n);
    }
  }
  const top = (loops.length - 1) * n;
  const centre = position.length / 3;
  position.push(0, rings.at(-1)[3], 0);
  for (let i = 0; i < n; i++) index.push(top + i, centre, top + ((i + 1) % n));

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// A flat-topped block with a fine bevel, so smooth shading doesn't bleed across the face.
export const slab = (w, d, r, h) =>
  loft([[w, d, r, 0], [w, d, r, 0.1], [w, d, r, h - 0.2], [w - 0.25, d - 0.25, r, h], [w - 1, d - 1, r, h]], 4);

// A moulded chip body: two drafted halves that meet at a parting line, with a soft top edge.
export function chipBody(w, d, h) {
  const mid = h * 0.45;
  return loft([
    [w - 0.9, d - 0.9, 0.3, 0.15],
    [w, d, 0.35, mid - 0.06],
    [w, d, 0.35, mid + 0.06],
    [w - 0.9, d - 0.9, 0.35, h - 0.22],
    [w - 1.05, d - 1.05, 0.35, h - 0.06],
    [w - 1.35, d - 1.35, 0.35, h],
    [w - 2.2, d - 2.2, 0.35, h],
  ], 3);
}

// A gull-wing lead, `reach` long, running out along +x from the chip's side.
export function gullWing(reach, rise, width) {
  const t = 0.34;
  const s = new THREE.Shape();
  s.moveTo(-0.6, rise);
  s.lineTo(reach * 0.3, rise);
  s.quadraticCurveTo(reach * 0.42, rise, reach * 0.47, rise * 0.7);
  s.lineTo(reach * 0.56, t + 0.2);
  s.quadraticCurveTo(reach * 0.6, t, reach * 0.7, t);
  s.lineTo(reach, t);
  s.lineTo(reach, 0);
  s.lineTo(reach * 0.62, 0);
  s.quadraticCurveTo(reach * 0.5, 0, reach * 0.45, 0.3);
  s.lineTo(reach * 0.36, rise * 0.7);
  s.quadraticCurveTo(reach * 0.33, rise - t, reach * 0.26, rise - t);
  s.lineTo(-0.6, rise - t);
  s.closePath();
  const geometry = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 4 });
  geometry.translate(0, 0, -width / 2);
  return geometry;
}

// The same polyline moved sideways by `offset`, with mitred corners.
export function offsetPath(path, offset) {
  const dirs = path.slice(1).map(([x, z], i) => {
    const dx = x - path[i][0];
    const dz = z - path[i][1];
    const l = Math.hypot(dx, dz);
    return [dx / l, dz / l];
  });
  return path.map(([x, z], i) => {
    const a = dirs[Math.max(0, i - 1)];
    const b = dirs[Math.min(dirs.length - 1, i)];
    const nx = -(a[1] + b[1]);
    const nz = a[0] + b[0];
    const l = Math.hypot(nx, nz);
    const miter = offset / ((nx / l) * -a[1] + (nz / l) * a[0]);
    return [x + (nx / l) * miter, z + (nz / l) * miter];
  });
}

// A raised copper ribbon along a polyline. `dist` runs along it so shaders can light part of it.
export function ribbon(path, width, height, y = 0) {
  const slope = height * 1.1;
  const rails = [
    [offsetPath(path, -(width / 2 + slope)), y],
    [offsetPath(path, -width / 2), y + height],
    [offsetPath(path, width / 2), y + height],
    [offsetPath(path, width / 2 + slope), y],
  ];
  const along = [0];
  for (let i = 1; i < path.length; i++) {
    along.push(along[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  }
  const position = [];
  const dist = [];
  const put = (r, i) => {
    const [pts, py] = rails[r];
    position.push(pts[i][0], py, pts[i][1]);
    dist.push(along[i]);
  };
  for (let i = 0; i < path.length - 1; i++) {
    for (let r = 0; r < 3; r++) {
      put(r, i); put(r, i + 1); put(r + 1, i);
      put(r + 1, i); put(r, i + 1); put(r + 1, i + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("dist", new THREE.Float32BufferAttribute(dist, 1));
  geometry.computeVertexNormals();
  if (geometry.attributes.normal.getY(6) < 0) {
    // Winding depends on the handedness of the offsets: keep the top face pointing up.
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      for (const attr of [p, geometry.attributes.dist]) {
        for (let c = 0; c < attr.itemSize; c++) {
          const tmp = attr.getComponent(i + 1, c);
          attr.setComponent(i + 1, c, attr.getComponent(i + 2, c));
          attr.setComponent(i + 2, c, tmp);
        }
      }
    }
    geometry.computeVertexNormals();
  }
  geometry.userData.length = along.at(-1);
  return geometry;
}

// One InstancedMesh from a list of [x, y, z, rotationY, scaleX?, scaleZ?].
export function scatter(geometry, material, items) {
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const o = new THREE.Object3D();
  items.forEach(([x, y, z, turn = 0, sx = 1, sz = 1], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, turn, 0);
    o.scale.set(sx, 1, sz);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Arc-length lookup on a polyline, rounded off so a camera can follow it. Runs past both ends.
export class Track {
  constructor(path, soften = 7) {
    this.path = path;
    this.soften = soften;
    this.at = [0];
    for (let i = 1; i < path.length; i++) {
      this.at.push(this.at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    }
    this.length = this.at.at(-1);
  }

  raw(s) {
    const { path, at } = this;
    let i = 1;
    while (i < path.length - 1 && s > at[i]) i++;
    const k = (s - at[i - 1]) / (at[i] - at[i - 1]);
    return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k];
  }

  point(s, soften = this.soften) {
    let x = 0;
    let z = 0;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const [px, pz] = this.raw(s + (i / (n - 1) - 0.5) * 2 * soften);
      x += px / n;
      z += pz / n;
    }
    return [x, z];
  }
}
