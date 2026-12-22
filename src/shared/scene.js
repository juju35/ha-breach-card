// ── Scene ────────────────────────────────────────────────────────────────────
// The illustrated header: a panelled study and its safe. Closed with a green light when every breach is handled, open
// with its letters escaping when one is new. By night (the dark theme) the room is dark and the lamp is on.
import { Ink } from "./ink.js";

// A sealed letter.
const brLetter = (k, x, y, turn, scale, seal = "#b8322a", cls = "") =>
  k.group({ t: `translate(${x} ${y}) rotate(${turn}) scale(${scale})` }, () =>
    k.group(cls ? { cls } : {}, () => {
      k.rect(1.2, 1.8, 24, 16, "#16202b", 1.6, { o: 0.18 });
      k.rect(0, 0, 24, 16, k.lg(["#fffefa", "#efe7d5"]), 1.4);
      k.path("M0 15L9.500 7.500M24 15L14.500 7.500", "none", { s: "#cdbf9f", w: 0.6 });
      k.path("M.4 .6L12 9.600L23.600 .6Z", k.lg(["#fffdf5", "#e6dbc2"]), { s: "#c6b793", w: 0.6, j: "round" });
      k.circle(12, 9, 2.7, seal);
      k.circle(11.4, 8.4, 1.1, "#fff", { o: 0.28 });
    }),
  );

const brPlant = (k, x, y) =>
  k.group({ t: `translate(${x} ${y}) scale(.92)` }, () => {
    const leaf = k.lg(["#6fb07a", "#2f7350"]);
    for (const [turn, l] of [[-62, 11], [-34, 14], [-8, 16], [20, 15], [48, 12], [75, 9]]) {
      k.path(`M0 0Q${-l * 0.28} ${-l * 0.6} 0 ${-l}Q${l * 0.28} ${-l * 0.6} 0 0Z`, leaf, { t: `rotate(${turn})` });
      k.line(`M0 0V${-l * 0.8}`, "#cfe8c9", 0.35, { o: 0.6, t: `rotate(${turn})` });
    }
    k.path("M-6 0H6L4.600 9H-4.600Z", k.lg(["#e7dccb", "#b7a58c"], { h: true }));
    k.rect(-6.6, -1, 13.2, 2.4, "#e7dccb", 1);
  });

const brWall = (night, uid) => {
  const k = new Ink(`${uid}w`);
  const [line, light] = night ? ["#31424f", "#3c505e"] : ["#c4d8d8", "#ffffff"];
  k.rect(0, 0, 380, 84, k.lg(night ? ["#141d28", "#22303d"] : ["#dfecec", "#f6faf8"]));
  k.rect(0, 56, 380, 28, night ? "#1d2a36" : "#d5e4e3", 0, { o: 0.85 });
  k.rect(0, 54.5, 380, 2.2, light, 0, { o: 0.7 });
  k.rect(0, 56.7, 380, 0.7, line);
  for (let x = -14; x < 380; x += 48) {
    k.rect(x, 61, 40, 18, "none", 1, { s: line, w: 0.9 });
    k.rect(x + 0.9, 61.9, 40, 18, "none", 1, { s: light, w: 0.6, o: 0.6 });
    k.rect(x, -6, 40, 54, "none", 1, { s: line, w: 0.8, o: 0.6 });
  }
  return k.svg();
};

// The safe, closed: its bevelled door, the brass wheel, the keypad and its light.
const brClosed = (k, night, calm) => {
  k.rect(300, 31, 62, 44, k.lg(night ? ["#6d8397", "#4a5e6e", "#30404d"] : ["#8fa5b7", "#5f7485", "#435563"]), 2.6, { s: "#1f2a33", w: 0.9 });
  k.rect(303.4, 34.4, 55.2, 37.2, "none", 1.6, { s: "#fff", w: 0.7, o: 0.35 });
  k.path("M301 32L330 32L312 74H301Z", "#fff", { o: 0.09 });
  for (const [x, y] of [[305.6, 36.6], [356.4, 36.6], [305.6, 69.4], [356.4, 69.4]]) k.circle(x, y, 1.1, "#dbe4ea");
  for (const y of [39, 61]) k.rect(296.6, y, 4.2, 8, k.lg(["#e7c27a", "#9a6f2c"], { h: true }), 1);
  k.circle(328, 53.8, 12.4, "#17212a", { o: 0.28 });
  k.circle(327.6, 53, 11, "none", { s: k.lg(["#f6dc9d", "#b27f2f"]), w: 2.4 });
  for (let a = 0; a < 180; a += 36) k.line("M-11 0H11", "#dcae58", 1.3, { t: `translate(327.6 53) rotate(${a})` });
  for (let a = 0; a < 360; a += 72) k.path("M13 -1.600a1.600 1.600 0 1 1 0 3.200a1.600 1.600 0 1 1 0 -3.200Z", "#f1d28c", { t: `translate(327.6 53) rotate(${a})` });
  k.circle(327.6, 53, 3.8, k.lg(["#fbe9bd", "#b98936"]));
  k.circle(326.6, 52, 1.1, "#fff", { o: 0.7 });
  k.rect(345, 43, 10.5, 13, "#1c2730", 1.6);
  k.rect(346.4, 44.4, 7.7, 3, calm ? "#5fe0a0" : "#8b98a5", 0.6);
  for (let i = 0; i < 9; i++) k.circle(347.4 + (i % 3) * 2.9, 50 + Math.floor(i / 3) * 2, 0.7, "#a9b8c4");
  k.rect(347, 60, 7, 2.2, k.lg(["#f0d08a", "#a5762d"]), 1.1);
};

// The same, open: what it keeps on two shelves, its thick door swung to the left, and the letters leaving it.
const brOpen = (k, night) => {
  k.rect(300, 31, 62, 44, k.lg(["#2a1a1c", "#0e1217"]), 2);
  k.oval(331, 38, 32, 16, k.glow("#ff7a5e", 0.5));
  for (const y of [52, 73.5]) k.rect(300, y, 62, 1.8, k.lg(["#8a9cab", "#4b5b68"]));
  brLetter(k, 306, 38, -3, 0.66);
  brLetter(k, 325, 39.5, 5, 0.62);
  for (const [x, y, w, h, c] of [[346, 38, 4, 14, "#b8893f"], [350.6, 40, 3.6, 12, "#4d7ea8"], [354.8, 37, 4, 15, "#8c4a52"]]) k.rect(x, y, w, h, c, 0.6);
  k.rect(306, 61, 17, 12.4, k.lg(["#d9a94e", "#97682a"]), 1.4);
  k.rect(306, 65, 17, 1, "#6f4a1b");
  k.circle(314.5, 66.5, 1.4, "#fff1c9");
  for (const [x, y, c] of [[328, 66, "#d8dfe6"], [329, 68.6, "#b2c0cc"], [327, 71.1, "#e8ecef"]]) k.rect(x, y, 24, 2.4, c, 0.6);
  k.path("M300 30L276 36V80.500L300 76Z", k.lg(["#8ea3b5", "#566b7c", "#364653"]));
  k.path("M276 36L272.500 35.200V79.400L276 80.500Z", k.lg(["#b9c7d2", "#6c7f8e"]));
  k.path("M297 34.600L280 39V76.200L297 72.800Z", "none", { s: "#dfe8ef", w: 0.7, o: 0.55 });
  for (const y of [43, 57, 71]) k.rect(268.6, y, 5, 2.6, k.lg(["#f3f6f8", "#8c9aa6"]), 1);
  k.oval(288.5, 56, 6, 8.6, "none", { s: "#d9aa4e", w: 1.7 });
  k.line("M288.500 47.500V64.500M283 52.500L294 59.500M283 59.500L294 52.500", "#e9c57a", 1);
  k.oval(288.5, 56, 1.8, 2.5, "#f4dca0");
  k.line("M300 40C278 14 258 34 248 60S232 78 226 80", night ? "#ff9c8c" : "#d9604f", 0.9, { da: "1 3.2", o: 0.8 });
  brLetter(k, 256, 13, -16, 0.82, undefined, "fly f1");
  brLetter(k, 246, 43, 14, 0.78, undefined, "fly f2");
  brLetter(k, 228, 66, -7, 0.8, undefined, "fly f3");
};

// `state`: new (open), ok (closed, green) or anything else (closed, its light off).
export const brScene = (state, night, uid) => {
  const k = new Ink(`${uid}s`);
  const open = state === "new";
  const led = open ? "#ff5344" : state === "ok" ? "#4fd592" : "#8b98a5";
  k.oval(318, 36, 92, 56, k.glow(open ? "#ff6a55" : night ? "#ffd796" : "#fff3cf", open ? 0.42 : 0.5));
  if (!open) {
    k.oval(276, 20, 26, 24, k.glow("#ffdf9e", 0.75));
    k.path("M271 12H281L284 21H268Z", k.lg(["#fff3cd", "#f3cf86"]));
    k.line("M276 21V27Q276 30 272 30", "#b58b3f", 1.4);
    k.circle(271, 30, 1.8, "#c99b48");
    // The side table, its sealed letters and the key.
    k.line("M251 68L249 84M281 68L283 84", "#7a5130", 2);
    k.rect(246, 65.5, 40, 3, k.lg(night ? ["#7d5838", "#573a24"] : ["#a87647", "#7a5130"]), 1);
    k.rect(249, 68.5, 34, 4.4, night ? "#64442a" : "#8f6239");
    k.circle(266, 70.7, 1, "#e2b65c");
    for (const [x, y, turn] of [[250, 53, -2], [252, 50, 3], [249.5, 46.5, -4]]) brLetter(k, x, y, turn, 0.86, "#2f8a66");
    k.line("M276 63.500h5.500m-1.600 0v2m-2 -2v1.500", "#d3a243", 1.1);
    k.circle(274.6, 63.4, 1.9, "none", { s: "#d3a243", w: 1.1 });
  }
  k.oval(331, 84, 44, 3.2, "#0a1118", { o: 0.35 });
  for (const x of [299, 352]) k.rect(x, 79, 11, 5.5, k.lg(["#3a4855", "#1a232b"]), 1.4);
  k.rect(294, 25, 74, 56, k.lg(night ? ["#5e7387", "#3d4f5e", "#222e39"] : ["#7d93a6", "#4c6071", "#2d3b47"]), 5);
  k.rect(294.6, 25.6, 72.8, 54.8, "none", 4.6, { s: "#fff", w: 0.8, o: 0.25 });
  if (open) brOpen(k, night);
  else brClosed(k, night, state === "ok");
  k.group({ cls: open ? "blink" : "led" }, () => {
    k.circle(355, 22, 13, k.glow(led, 0.75));
    k.path("M350.500 25V21.500A4.500 4.500 0 0 1 359.500 21.500V25Z", led);
  });
  k.rect(349, 24, 12, 1.8, "#28343e", 0.8);
  brPlant(k, 310, 16.6);
  for (const [x, y, w, c] of [[322, 22.4, 15, "#a4503f"], [323.4, 19.9, 13, "#3f6f8f"], [322.6, 17.5, 12, "#d9b46a"]]) k.rect(x, y, w, 2.6, c, 0.5);
  return { back: brWall(night, uid), scene: k.svg() };
};
