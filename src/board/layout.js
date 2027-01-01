// The board is a three-key macropad. Units are roughly millimetres; x runs right, z runs
// towards the viewer, y is up. Two versions: one for wide screens, one for phones.

const WIDE = {
  board: { w: 204, d: 120 },
  name: { x: -56, z: -17, size: 56 },
  oled: { x: 21, z: -37, w: 66, d: 21 },
  keys: {
    projects: { x: 2, z: 5 },
    about: { x: 30, z: 5 },
    resume: { x: 58, z: 5 },
  },
  keySize: 24,
  chips: {
    projects: { x: 32, z: 40, w: 20, d: 27 },
    about: { x: 80, z: 36, w: 20, d: 27 },
    resume: { x: 80, z: -33, w: 20, d: 27 },
  },
  sticker: { x: -58, z: 40, w: 68, d: 26, turn: 0.025 },
  led: { x: -18, z: 52.5, text: 31 },
  usb: { x: -56, z: -58, turn: 0 },
  header: { x: 22, z: -55, count: 20, along: "x" },
  crystal: { x: -19, z: -36, turn: Math.PI / 2 },
  // The trace each key drives, from under the key to a pin on its chip.
  routes: {
    projects: [[2, -4], [2, -12], [-3, -17], [-8, -17], [-15, -10], [-15, 31], [-6, 40], [21, 40]],
    about: [[30, 12], [30, 17], [35, 22], [54, 22], [58, 26], [58, 32], [62, 36], [69, 36]],
    resume: [[58, -4], [58, -47], [61, -50], [63, -50], [66, -47], [66, -38], [68, -36], [69, -36]],
  },
  fills: [
    { path: [[-26, -28], [-21, -28], [-17, -32], [-14, -32]], n: 4, gap: 2.4 },
    { path: [[-80, 13], [-80, 18], [-85, 23], [-97, 23]], n: 5, gap: 2.2 },
    { path: [[-50, 13], [-50, 17], [-45, 22], [-29, 22], [-23, 28], [-23, 47]], n: 4, gap: 1.9 },
    { path: [[-60, -47], [-60, -54]], n: 4, gap: 2.4 },
    { path: [[-86, -18], [-92, -18], [-97, -23], [-97, -42]], n: 4, gap: 2 },
    { path: [[44, 43], [50, 43], [54, 47], [84, 47], [84, 52]], n: 2, gap: 2.2 },
    { path: [[93, -26], [96, -23], [96, 20], [93, 23]], n: 2, gap: 2.2 },
    { path: [[69, -26], [66, -23], [66, 2], [71, 7], [84, 7], [88, 11], [88, 20]], n: 2, gap: 2.2 },
  ],
  parts: [
    ["cap", -21.5, -8, 1], ["cap", -21.5, 0, 1], ["res", -93, 2, 1], ["res", -93, 9, 1],
    ["cap", -36, -53, 0], ["cap", -28, -53, 0], ["cap", -20, -53, 0], ["res", -4, 25, 0], ["res", -4, 30, 0],
    ["cap", 76, -12, 0], ["res", 84, -12, 0], ["cap", 11, 29, 1], ["res", 5, 29, 1],
    ["res", 48, 33, 1], ["cap", 48, 27, 0], ["big", 82, -1, 0], ["big", -76, -54, 1],
  ],
};

const TALL = {
  board: { w: 116, d: 232 },
  name: { x: -13, z: -79, size: 62 },
  oled: { x: -2, z: -27, w: 84, d: 25 },
  keys: {
    projects: { x: -36, z: 11 },
    about: { x: 0, z: 11 },
    resume: { x: 36, z: 11 },
  },
  keySize: 31,
  chips: {
    projects: { x: -24, z: 55, w: 18, d: 44 },
    about: { x: 26, z: 55, w: 18, d: 44 },
    resume: { x: 41, z: -77, w: 18, d: 44 },
  },
  sticker: { x: 0, z: 101, w: 84, d: 25, turn: -0.02 },
  led: { x: -31, z: 83.5, text: 52 },
  usb: { x: -13, z: -114, turn: 0 },
  header: null,
  crystal: { x: -42, z: -43.5, turn: 0 },
  routes: {
    projects: [[-38, 20], [-38, 30], [-46, 38], [-46, 62], [-42, 66], [-34, 66]],
    about: [[0, 20], [0, 62], [4, 66], [16, 66]],
    resume: [[41, 0], [41, -5], [50, -14], [50, -46], [53, -49], [53, -58]],
  },
  fills: [
    { path: [[-30, -45], [-30, -40.5]], n: 6, gap: 2.4 },
    { path: [[21, -84], [29, -84]], n: 5, gap: 2.6 },
    { path: [[-46, -84], [-49, -84], [-53, -80], [-53, 24]], n: 2, gap: 2 },
    { path: [[-12, 50], [-10, 50], [-6, 46], [-6, 32]], n: 2, gap: 2 },
    { path: [[38, 50], [43, 50], [50, 43], [50, 30]], n: 3, gap: 2 },
    { path: [[38, 66], [43, 66], [51, 74], [51, 98]], n: 3, gap: 2 },
    { path: [[-36, 46], [-38, 46], [-41, 43], [-41, 34]], n: 1, gap: 2 },
  ],
  parts: [
    ["cap", 26, -106, 0], ["cap", 34, -106, 0], ["cap", -51, -100, 1], ["res", -51, -93, 1],
    ["cap", 11, 38, 1], ["res", 11, 46, 1], ["cap", 49, -40, 1], ["res", -47, 78, 0], ["res", -47, 84, 0],
    ["big", -49, 98, 0],
  ],
};

export const KEYS = ["projects", "about", "resume"];
export const pickLayout = (aspect) => (aspect < 0.9 ? TALL : WIDE);
