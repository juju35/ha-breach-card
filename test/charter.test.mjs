// The look every card shares: no filled button, tiles of 10 px, a 90 px header with its 10 px ground strip.
import assert from "node:assert/strict";
import { test } from "node:test";
import { source } from "./source.mjs";

const rule = (sel) => source.match(new RegExp(`(?:^|\\n)\\s*${sel.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";

test("buttons are outlined, their hover a light tint", () => {
  assert.match(rule(".btn"), /background: transparent/);
  assert.match(rule(".btn"), /border: 1px solid color-mix\(in srgb, var\(--primary-text-color\) 18%, transparent\)/);
  const tint = Number(rule(".btn:hover").match(/(\d+)%/)?.[1]);
  assert.ok(tint > 0 && tint <= 8, `${tint} %`);
});

test("tiles have a 10 px radius", () => assert.match(rule(".ct"), /border-radius: 10px/));

test("the banner is 90 px high, its ground 10 px", () => {
  assert.match(rule(".banner"), /height: 90px/);
  assert.match(rule(".banner .ground"), /height: 10px/);
});
