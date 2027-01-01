// Perspective, palette and artwork adapted from the supplied Avangarda illustrations.
// These canvas painters have no game rules, DOM listeners, data sources or animation loops.
const tau = Math.PI * 2;
const pad = (value) => String(value).padStart(2, "0");
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
function flat(ctx) {
  const poly = (arr, c, stroke = 0) => {
      ctx.beginPath();
      arr.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.fillStyle = c;
      ctx.strokeStyle = c;
      ctx.lineWidth = stroke || 1;
      stroke ? ctx.stroke() : ctx.fill();
    },
    box = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    },
    oval = (x, y, w, h, c) => {
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0, 0, tau);
      ctx.fillStyle = c;
      ctx.fill();
    },
    label = (name, x, y, h, c, font = "DM Mono") => {
      ctx.fillStyle = c;
      ctx.font = "bold " + h + 'px "' + font + '",monospace';
      ctx.textAlign = "center";
      ctx.fillText(name, x, y);
    };
  return [poly, box, oval, label];
}
const colors = {};
function shade(c, t) {
  let key = c + t;
  if (!colors[key])
    colors[key] =
      "#" +
      [1, 3, 5]
        .map((i) =>
          clamp(Math.floor(parseInt(c.slice(i, i + 2), 16) * t), 0, 255)
            .toString(16)
            .padStart(2, "0")
        )
        .join("");
  return colors[key];
}
export function drawChamber(
  x,
  w,
  h,
  time,
  { night, angle, previous, target, walkAt, idx, last, compliance, community, female }
) {
  const [p, b, o] = flat(x),
    si = Math.sin(angle),
    co = Math.cos(angle),
    sc = Math.min(w / 12.05, h / 9.54);
  const go = clamp((time - walkAt) / 930, 0, 1),
    step = go < 1 ? Math.sin(go * 24) * 0.21 : 0;
  const sky = night ? "#101b32" : "#152322",
    gold = "#ffcb2c",
    light = night ? "#d7e6f0" : "#ffdc94",
    white = "#f2e2bc",
    ink = "#192322",
    maroon = "#b95333",
    slate = night ? "#425a7d" : "#455855",
    chalk = night ? "#8ea4c7" : "#a8a890";
  b(0, 0, w, h, sky);
  x.save();
  x.translate(w / 2, h * 0.638);
  x.scale(sc, sc);
  const proj = (u, v, z) => [co * u - si * v, (si * u + co * v) * 0.49 - z * 0.88],
    q = (u, v) => si * u + co * v;
  function cube(u, v, z, s, t, H, c, k = 1) {
    const U = u - s / 2,
      V = v - t / 2,
      A = U + s,
      B = V + t,
      T = z + H,
      side = si < 0 ? U : A,
      end = co < 0 ? V : B;
    if (H > 0) {
      p([proj(side, V, z), proj(side, B, z), proj(side, B, T), proj(side, V, T)], shade(c, 0.62 * k));
      p([proj(U, end, z), proj(A, end, z), proj(A, end, T), proj(U, end, T)], shade(c, 0.84 * k));
    }
    p([proj(U, V, T), proj(A, V, T), proj(A, B, T), proj(U, B, T)], shade(c, 1.11 * k));
  }
  const shadow = (u, v, r, s) => o(...proj(u, v, 0.001), r, s, "#07121a56");
  let objects = [],
    obj = (u, v, fn, offset = 0) => objects.push([q(u, v) + offset, fn]);
  o(0.12, 0.85, 5.66, 2.65, "#050a113f");
  cube(0, 0, -0.34, 8.72, 6.6, 0.31, night ? "#36415b" : "#79573f");
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 10; i++)
      cube(
        (i - 4.5) * 0.864,
        (j - 3.5) * 0.817,
        -0.018,
        0.854,
        0.806,
        0.01,
        night
          ? ["#344768", "#36496a", "#384869"][(i * 5 + j) % 3]
          : ["#785843", "#806049", "#87674f"][(i + j * 3) % 3]
      );
  if (night) {
    for (let i = -4; i <= 4; i++) {
      let height = 2 + (((i + 7 + idx) * 5) % 4) * 0.5;
      cube(i * 0.95, -3, 0, 0.94, 0.62, height, "#273751");
      cube(i * 0.95, -3, height, 0.95, 0.66, 0.07, "#526583");
      for (let j = 0; j < 3; j++)
        for (let k = -1; k <= 1; k++)
          cube(
            i * 0.95 + k * 0.25,
            -2.675,
            0.52 + j * 0.51,
            0.15,
            0.02,
            0.28,
            (i * k + idx + j + 7) % 4 == 0 ? "#ffcc83" : "#17263b"
          );
    }
    for (let i = 0; i < 7; i++) cube(-3.3 + i * 1.08, 2.1, 0, 0.58, 0.08, 0, "#d9cca4");
    for (let u of [-3.7, 3.7]) {
      cube(u, -1.8, 0, 0.09, 0.09, 3.12, ink);
      cube(u, -1.8, 3.12, 0.5, 0.5, 0.36, "#ffcb73");
      cube(u, -1.8, 3.48, 0.65, 0.65, 0.09, ink);
      o(...proj(u, -1.8, 3.26), 0.54, 0.54, "#fecc5e33");
      o(...proj(u, -1.8, 0), 1.2, 0.65, "#f0c45929");
    }
    for (let i = 0; i < 2; i++) {
      let u = -1 + i * 1.65;
      cube(u, -2.25, 0, 1.55, 0.64, 0.45, slate);
      cube(u, -2.25, 0.45, 1.62, 0.68, 0.06, chalk);
    }
  } else {
    cube(0, -3.2, 0, 8.64, 0.18, 3.6, "#3c605c");
    cube(0, -3.2, 3.6, 8.71, 0.25, 0.09, "#ad9370");
    for (let u of [-3.35, -1.97, 1.97, 3.35]) {
      cube(u, -3.08, 0.55, 1.12, 0.13, 2.65, "#192b2c");
      for (let j of [-1, 1])
        for (let k of [0, 1])
          cube(
            u + 0.244 * j,
            -3,
            0.69 + k * 1.21,
            0.424,
            0.04,
            1.15,
            idx < 5 ? (k ? light : "#d9a958") : idx < 10 ? (k ? "#ef9964" : "#ae6856") : k ? "#497082" : "#3b5164"
          );
      p(
        [proj(u - 0.5, -3, 0), proj(u + 0.5, -3, 0), proj(u - 0.8, 0.8, 0), proj(u - 1.82, 0.8, 0)],
        idx < 5 ? "#ffd36e42" : idx < 10 ? "#fa96512f" : "#72b7ee20"
      );
    }
    cube(0, -3, 1.25, 2, 0.08, 1.92, "#233d3e");
    cube(0, -2.94, 1.44, 1.7, 0.06, 1.55, "#426360");
    for (let i = 0; i < 5; i++)
      cube((i - 2) * 0.22, -2.89, 1.85, 0.09, 0.05, 0.58, i < (idx < 5 ? 5 : idx < 10 ? 3 : 1) ? gold : slate);
    cube(0, -2.86, 2.47, 1.18, 0.09, 0.1, gold);
    for (let u of [-4.05, -1.27, 1.27, 4.05]) {
      cube(u, -2.93, 0, 0.18, 0.26, 3.44, "#d9be8d");
      cube(u, -2.93, 3.39, 0.31, 0.39, 0.13, "#f4da9e");
    }
    cube(0, -1.95, 0, 6.8, 1.64, 0.23, "#795030");
    cube(0, -0.93, 0, 3.5, 0.42, 0.13, "#aa7746");
    cube(0, 1.22, 0, 1.65, 3.85, 0.007, "#ab4e35");
    for (let u of [-0.72, 0.72]) cube(u, 1.22, 0.01, 0.038, 3.8, 0.002, "#e9ab50");
  }
  function person(u, v, base, coat, hair, skin, me = false, f = false, front = true, id = 0) {
    shadow(u, v, 0.36, 0.18);
    obj(u, v, () => {
      const face = front ? 1 : -1,
        shift = (me ? Math.abs(step) * 0.35 : 0) + 0.012 * Math.sin(time * 0.003 + id),
        Z = base + shift;
      for (let side of [-1, 1]) {
        cube(u + side * 0.103, v + side * (me ? step : 0), base, 0.164, 0.2, 0.42, night ? "#172439" : "#292e36");
        cube(u + side * 0.103, v + face * 0.046 + side * (me ? step : 0), base, 0.17, 0.253, 0.1, "#181923");
      }
      cube(u, v, Z + 0.39, 0.43, 0.29, 0.49, coat);
      cube(u, v + 0.154 * face, Z + 0.52, 0.054, 0.017, 0.31, me ? "#543218" : "#ebd6b4");
      cube(u, v, Z + 0.86, 0.2, 0.19, 0.14, skin);
      if (f) cube(u, v - face * 0.122, Z + 0.85, 0.478, 0.24, 0.59, hair);
      cube(u, v - face * 0.118, Z + 0.98, 0.411, 0.18, 0.37, hair);
      if (front) cube(u, v + 0.063, Z + 0.98, 0.366, 0.269, 0.34, skin);
      cube(u, v, Z + 1.29, 0.443, 0.39, 0.155, hair);
      cube(u - 0.07, v + face * 0.175, Z + 1.235, 0.27, 0.049, 0.097, hair);
      for (let side of [-1, 1]) {
        cube(u + 0.086 * side, v + 0.207, Z + 1.125, 0.04, 0.018, 0.058, front ? ink : hair);
        let lift = (me && side > 0 && last === 0 && go > 0.7) || (night && idx % 2 && side < 0 && id == 2);
        cube(
          u + side * 0.281,
          v - side * (me ? step * 0.68 : 0),
          Z + (lift ? 0.78 : 0.47),
          0.139,
          0.216,
          0.38,
          coat
        );
        cube(
          u + side * 0.281,
          v - side * (me ? step * 0.68 : 0),
          Z + (lift ? 1.15 : 0.365),
          0.137,
          0.165,
          0.124,
          skin
        );
      }
      if (me) {
        let [mx, my] = proj(u, v, Z + 1.61 + Math.sin(time * 0.004) * 0.045);
        p(
          [
            [mx, my],
            [mx - 0.127, my - 0.205],
            [mx + 0.127, my - 0.205],
          ],
          gold
        );
      }
    });
  }
  const coats = ["#c66c5b", "#435469", "#468b82", "#e5e1cc", "#985047", "#4c88a0"],
    skins = ["#f2b385", "#cb835a", "#f1cda2", "#a26749"];
  if (!night) {
    for (let i = -1; i <= 1; i++)
      person(i * 1.83, -2.31, 0.23, i ? "#252e39" : "#ecdebf", ink, skins[i + 1], false, i < 0, true, i);
    for (let j = -1; j <= 1; j++) {
      let u = j * 1.88;
      obj(u, -1.66, () => {
        cube(u, -1.66, 0.22, 1.855, 0.68, 0.73, "#79472c");
        cube(u, -1.66, 0.95, 1.875, 0.7, 0.09, "#b07547");
        cube(u, -1.66, 1.04, 0.55, 0.34, 0.017, white);
        cube(u + 0.43, -1.66, 1.04, 0.05, 0.05, 0.28, ink);
        cube(u + 0.43, -1.66, 1.32, 0.08, 0.09, 0.08, maroon);
      });
    }
    for (let j = 0; j < 2; j++)
      for (let i of [-3, -2, 2, 3]) {
        let u = i * 1.03,
          v = 0.12 + j * 1.55,
          id = (i + 3 + j) % 6;
        obj(u, v + 0.4, () => {
          cube(u, v + 0.4, 0.12, 0.89, 0.18, 0.69, "#603924");
          cube(u, v + 0.4, 0.81, 0.89, 0.18, 0.06, "#c69964");
        });
        if (idx > 4 && i < 0 && j === 1 && compliance > 25) continue;
        person(u, v, 0, coats[id], id % 2 ? "#382a26" : "#1d2e2b", skins[id % 4], false, i == 2, false, id);
      }
  } else {
    let positions = [
      [-3.1, 0.6],
      [-2.5, -0.6],
      [-1.4, -0.99],
      [1.45, -1.3],
      [2.57, -0.77],
      [3, 0.48],
      [-0.34, -1.29],
    ];
    positions.forEach(([u, v], i) => {
      if (idx > 0 && i < 8 - community) return;
      person(u, v, 0, coats[i % 6], i % 3 ? "#242339" : "#ad693b", skins[i % 4], false, i % 2 == 0, true, i);
    });
    for (let i of [-1, 1])
      obj(i * 3.64, 1.21, () => {
        cube(i * 3.64, 1.21, 0, 0.61, 0.61, 0.53, "#793e2c");
        cube(i * 3.64, 1.21, 0.53, 0.83, 0.83, 0.72, "#337267");
        cube(i * 3.64, 1.21, 1.25, 0.53, 0.53, 0.35, "#3c846c");
      });
  }
  let u = previous[0] + (target[0] - previous[0]) * go,
    v = previous[1] + (target[1] - previous[1]) * go;
  o(...proj(u, v, 0.02), 0.55, 0.265, "#ffcf3959");
  person(u, v, 0.012, gold, "#332325", "#efad7c", true, female, true);
  objects.sort((a, b) => a[0] - b[0]).forEach((a) => a[1]());
  x.restore();
}
export function drawWaiting(x, w, h, t, { day, queue, departed, walkAt }) {
  let [p, b, o, l] = flat(x);
  const c = ["#0d2526", "#25433f", "#406152", "#698459", "#a5b76a", "#dcdf9c", "#f8e9ac", "#fbc133"],
    sc = Math.min(w / 292, h / 161);
  b(0, 0, w, h, c[0]);
  x.save();
  x.translate((w - 280 * sc) / 2, (h - 153 * sc) / 2);
  x.scale(sc, sc);
  b(0, 0, 280, 153, c[1]);
  b(3, 3, 274, 69, c[4]);
  b(3, 57, 274, 15, c[2]);
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 18; i++) b(i * 15 + 5, 73 + j * 10, 14.5, 9.5, c[(i + j) % 2 ? 3 : 4]);
  for (let i = 0; i < 3; i++) {
    let u = 14 + i * 76;
    b(u, 14, 63, 48, c[0]);
    b(u + 2, 16, 59, 44, c[2]);
    b(u + 4, 18, 55, 40, c[1]);
    b(u + 4, 18, 55, 6, c[3]);
    l("0" + (i + 1), u + 31, 23, 6, c[6]);
    b(u + 5, 25, 52, 24, c[0]);
    b(u + 27, 30, 10, 10, c[5]);
    b(u + 25, 28, 14, 6, c[2]);
    b(u + 23, 41, 18, 9, c[3]);
    b(u + 6, 28, 8, 2, c[3]);
    b(u + 6, 32, 12, 2, c[3]);
    b(u + 1, 47, 61, 7, c[0]);
    b(u + 2, 47, 59, 3, c[6]);
    b(u + 5, 55, 55, 8, c[2]);
    b(u + 14, 57, 36, 2, c[3]);
    b(u + 19, 7, 27, 3, c[6]);
  }
  for (let i = 0; i < 4; i++) {
    b(246 - 2 * i, 13 + i * 2, 13 + 4 * i, 24 - i * 4, c[1]);
    b(246 - 2 * i, 15 + i * 2, 13 + 4 * i, 20 - i * 4, c[6]);
  }
  let a = t * 0.001 + day;
  for (let j = 0; j < 8; j++)
    b(252 + Math.round(Math.sin(a) * j), 24 - Math.round(Math.cos(a) * j), 1.5, 1.5, c[0]);
  b(248, 24, 5, 2, c[0]);
  b(232, 42, 39, 19, c[0]);
  l(pad(queue), 251, 57, 16, c[7]);
  function actor(u, v, id, m = 0) {
    const color = id == 9 ? 7 : id % 2 ? 2 : 5;
    u = Math.round(u);
    v = Math.round(v);
    b(u - 7, v - 1, 14, 3, c[2]);
    b(u - 5, v - 7, 4, 7 - m, c[0]);
    b(u + 1, v - 7, 4, 7 + m, c[0]);
    b(u - 7, v - 14, 14, 10, c[0]);
    b(u - 6, v - 13, 12, 7, c[color]);
    b(u - 6, v - 23, 12, 11, c[0]);
    b(u - 7, v - 20, 14, 6, c[0]);
    b(u - 5, v - 19, 10, 6, c[6]);
    b(u - 5, v - 23, 10, 5, c[id == 9 ? 0 : 1]);
    b(u - 3, v - 17, 1.5, 2, c[1]);
    b(u + 2, v - 17, 1.5, 2, c[1]);
    if (id == 9) {
      b(u - 6, v - 23, 12, 2, c[7]);
      b(u + 3, v - 11, 6, 5, c[6]);
      p(
        [
          [u, v - 25],
          [u - 4, v - 30],
          [u + 4, v - 30],
        ],
        c[7]
      );
    }
  }
  for (let j of [0, 1])
    for (let i = 0; i < 5; i++) {
      let u = 15 + j * 154 + i * 22;
      b(u, 101, 19, 25, c[1]);
      b(u + 2, 103, 15, 18, c[2]);
      b(u + 1, 117, 17, 3, c[5]);
      if ((i + j) % 3 != 1 && i >= Math.floor(departed.length / 2)) actor(u + 8, 122, i + j);
    }
  actor(37, 86, 2);
  actor(189, 85, 5);
  actor(60, 96, 1);
  let r = 1 - clamp((t - walkAt) / 1440, 0, 1),
    progress = 1 - Math.abs(r * 2 - 1);
  actor(143 - progress * 22, 135 - progress * 56, 9, r ? Math.sign(Math.sin(t * 0.022)) : 0);
  b(222, 131, 53, 16, c[0]);
  b(224, 133, 49, 12, c[6]);
  l("№ 47", 249, 143, 11, c[0]);
  x.restore();
}
export const spots = [
    [285, 102],
    [362, 216],
    [218, 231],
    [102, 201],
    [77, 97],
    [185, 62],
  ],
  routeStart = [236, 288];
export function drawAtlas(x, w, h, t, { damage, points, visits, focus, walkAt }) {
  const [p, b, o, l] = flat(x),
    scale = Math.min(w / 464, h / 322);
  b(0, 0, w, h, "#183831");
  x.save();
  x.translate((w - 460 * scale) / 2, (h - 320 * scale) / 2);
  x.scale(scale, scale);
  for (let j = 0; j < 34; j++) {
    let row = [];
    for (let i = -450; i < 900; i += 5)
      row.push([i, j * 13 + 13 * Math.sin(i * 0.03 + j * 0.71) + 17 * Math.cos(i * 0.02 + j * 0.16) - 52]);
    p(row, "#36574a", 0.8);
  }
  for (let [u, v, k] of [
    [280, 164, 150],
    [159, 174, 95],
    [348, 150, 78],
    [252, 166, 90],
  ]) {
    p(
      [
        [u - k * 0.72, v],
        [u, v - k],
        [u + k * 0.72, v],
      ],
      "#587251"
    );
    p(
      [
        [u - k * 0.72, v],
        [u, v - k],
        [u - k * 0.12, v - k * 0.53],
        [u + 0.07 * k, v - k * 0.45],
        [u - k * 0.35, v],
      ],
      "#91a66d"
    );
    p(
      [
        [u - k * 0.31, v - k * 0.57],
        [u, v - k],
        [u + k * 0.26, v - k * 0.64],
        [u + 0.1 * k, v - k * 0.68],
        [u + 0.06 * k, v - k * 0.53],
        [u - k * 0.105, v - k * 0.69],
      ],
      "#e2deb5"
    );
  }
  const water = [
    [448, -16],
    [400, 44],
    [424, 104],
    [373, 144],
    [386, 193],
    [353, 237],
    [305, 264],
    [287, 336],
  ];
  p(water, damage > 55 ? "#9b8056" : "#5599a1", 10);
  p(water, damage > 55 ? "#c5bb97" : "#9fccba", 2);
  if (damage > 5) {
    let road = [
      [55, 334],
      [97, 237],
      [134, 203],
      [216, 208],
      [258, 163],
      [285, 115],
    ];
    p(road.slice(0, 2 + Math.floor(damage / 24)), "#a87a47", 4 + damage * 0.22);
  }
  for (let i = 0; i < 124; i++) {
    let u = ((i * 83 + 37) % 441) + 7,
      v = ((i * 1497) % 263) + 35;
    if ((v < 152 && u > 110 && u < 380) || Math.abs(u - 420 + v * 0.27) < 19) continue;
    if ((i * 37 + 11) % 100 < damage * 0.73) {
      o(u, v, 5, 2, "#764d36");
      b(u - 2, v - 4, 4, 4, "#c29566");
      continue;
    }
    let k = 6 + (i % 10);
    p(
      [
        [u - k * 0.45, v],
        [u, v - k * 1.6],
        [u + k * 0.45, v],
      ],
      "#102f2a"
    );
    p(
      [
        [u - k * 0.45, v],
        [u, v - k * 1.6],
        [u, v],
      ],
      i % 3 ? "#719560" : "#426e4a"
    );
  }
  for (let [u, v] of [spots[2], spots[4], spots[5]])
    for (let i = 0; i < 3; i++) {
      let a = u + i * 18 - 32,
        c = v - 18 - (i % 2) * 12;
      b(a, c, 14, 12, "#d6d2a7");
      p(
        [
          [a - 3, c],
          [a + 7, c - 9],
          [a + 17, c],
        ],
        "#ca693f"
      );
      b(a + 4, c + 4, 4, 8, "#634733");
    }
  let trail = [routeStart, spots[2], spots[3], spots[4], spots[5], spots[0], spots[1], spots[2], spots[0]];
  x.setLineDash([4, 5]);
  p(trail, "#c6c79b", 1.7);
  x.setLineDash([]);
  let way = visits,
    dest = [routeStart, ...way.map((i) => spots[i])];
  if (dest.length > 1) p(dest, "#facc32", 3);
  let prog = clamp((t - walkAt) / 880, 0, 1),
    A = dest.at(-2) || routeStart,
    B = dest.at(-1);
  spots.forEach(([u, v], i) => {
    let actionable = points.includes(i),
      r = 20 + Math.sin(t * 0.004) * 2;
    if (actionable) {
      o(u, v, r, r, "#ffcf3166");
      o(u, v, 18, 18, focus === i ? "#fff" : "#e6b427");
    }
    o(u, v, 15, 15, "#0c241e");
    o(u, v, 13, 13, actionable ? "#ffd236" : way.includes(i) ? "#b9ccb0" : "#f4edd9");
    l(!actionable && way.includes(i) ? "✓" : pad(i + 1), u, v + 4, 12, "#102323", "Inter");
  });
  let u = A[0] + (B[0] - A[0]) * prog,
    v = A[1] + (B[1] - A[1]) * prog - 2 - (prog < 1 ? Math.abs(Math.sin(prog * 18)) * 4 : 0);
  o(u, v, 10, 4, "#0006");
  b(u - 6, v - 16, 12, 13, "#fcbd24");
  b(u - 8, v - 16, 4, 11, "#cd562d");
  b(u - 5, v - 5, 4, 6, "#13211e");
  b(u + 1, v - 6, 4, 6, "#13211e");
  o(u, v - 20, 6, 6, "#ffdf9a");
  b(u - 6, v - 27, 12, 6, "#cb5133");
  b(u - 7, v - 23, 16, 3, "#903222");
  x.restore();
}
