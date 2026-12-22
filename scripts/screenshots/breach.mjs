// Renders the breach cards with mock addresses and breaches, and saves the README screenshots.
// Usage: npm install && npm run build && node scripts/screenshots/breach.mjs
// Renders breach-new, breach-ok, breach-history, breach-narrow, breach-mini-new, breach-mini-ok and
// breach-mini-zoom, each with its -dark twin (the GIFs: animations.mjs).
import { pair, shoot } from "./harness.mjs";
import { pageScript, setup } from "./mock.mjs";

// Stills: animations: false, so a capture only changes when the card does.
const still = (file, s) => pair(file, { ...s, config: { animations: false, ...s.config } });
await shoot({
  prefix: "breach",
  tag: "breach-card",
  shots: [...still("new", { scene: "new" }), ...still("ok", { scene: "ok" }), ...still("history", { scene: "ok", config: { history: "open" } }), ...still("narrow", { scene: "new", width: 300 })],
  setup,
  ws: pageScript(),
});
await shoot({ prefix: "breach-mini", tag: "breach-mini-card", shots: [...still("new", { scene: "new" }), ...still("ok", { scene: "ok" }), ...still("zoom", { scene: "new", open: ".zoom" })], setup, ws: pageScript() });
