import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { DAY, makeHass, NOW, sensor } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

const LIST = [
  { Title: "Fitness App", Name: "FitnessApp", BreachDate: "2026-06-03", PwnCount: 4200000, DataClasses: ["Email addresses", "Passwords", "Phone numbers", "Dates of birth", "Browser user agent details"] },
  { Title: "Old Forum", Name: "OldForum", BreachDate: "2023-01-01", PwnCount: 1000, DataClasses: ["Email addresses"] },
];
let asked = [];
const fetchMock = async (url, opts) => {
  asked.push([url, opts]);
  return { ok: true, json: async () => LIST };
};
const br = load({ now: NOW, fetch: fetchMock });
const { cards } = br;
const json = (v) => JSON.parse(JSON.stringify(v));
const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
beforeEach(() => {
  br.window.localStorage.items = {};
  asked = [];
});

const make = async (tag, config = {}, hass = makeHass()) => {
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  await settle();
  return card;
};
const html = (card) => card.shadowRoot.innerHTML.replace(/<style>[\s\S]*?<\/style>/g, "");
const model = (hass, config = {}, notes = {}, catalogue = null) => json(br.brModel({ hass, config, notes, catalogue, now: NOW, tz: undefined, gone: br.ilGone }));

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["breach-card", "breach-mini-card"]) assert.ok(br.customElements.get(tag) && br.customElements.get(`${tag}-editor`), tag);
  assert.deepEqual(json(br.window.customCards.map((c) => c.type)), ["breach-card", "breach-mini-card"]);
});

test("an address is masked, in every place the card writes", async () => {
  assert.equal(br.brMask("alex.martin@example.co.uk"), "a•••@•••.uk");
  assert.equal(br.brMask("My box"), "My box");
  const card = await make("breach-card", { history: "open" });
  const seen = html(card).replace(/data-[\w-]+="[^"]*"/g, "");
  assert.ok(!/alex@|sam@|example\.com/.test(seen), "no address");
  assert.ok(seen.includes("s•••@•••.com"));
});

test("discovery: the sensors of the integration, named, added, hidden or alone", () => {
  const hass = makeHass();
  hass.states["sensor.other"] = { entity_id: "sensor.other", state: "3", attributes: {} };
  assert.equal(br.brDiscover(hass, {}).length, 2);
  const aliases = [{ entity: "sensor.breaches_sam_example_com", name: "Teen", icon: "mdi:school" }];
  assert.deepEqual(json(br.brDiscover(hass, { aliases })).map((a) => a.name), ["Teen", "a•••@•••.com"]);
  assert.equal(br.brDiscover(hass, { aliases, only_aliases: true }).length, 1);
  assert.equal(br.brDiscover(hass, { aliases: [{ entity: "sensor.breaches_sam_example_com", hide: true }] }).length, 1);
});

test("a breach: its title may end with digits; an unreadable attribute is left out", () => {
  const [a, b] = json(br.brList(sensor("sensor.x", "x", [["Site 2019 v2", 10], ["Old", 20]]), undefined));
  assert.deepEqual([a.title, b.title], ["Site 2019 v2", "Old"]);
  assert.deepEqual(json(br.brList({ attributes: { "breach 1": "nothing" } })), []);
});

test("new, old, handled, later", () => {
  const key = "sensor.breaches_sam_example_com|Fitness App";
  assert.equal(model(makeHass()).state, "new");
  assert.equal(model(makeHass(), { recent_days: 1 }).state, "ok", "older than the recent days");
  assert.equal(model(makeHass(), {}, { [key]: { done: 1 } }).state, "ok");
  const later = model(makeHass(), {}, { [key]: { until: NOW + DAY } });
  assert.deepEqual([later.state, later.later.length], ["ok", 1]);
  assert.equal(model(makeHass(), {}, { [key]: { until: NOW - DAY } }).state, "new", "the reminder is due");
  assert.equal(model(makeHass({ sensors: [] })).state, "none");
  assert.equal(model(makeHass({ sensors: [sensor("sensor.a", "a", [], "unavailable")] })).state, "offline");
});

test("what leaked gives the steps", () => {
  assert.deepEqual(json(br.brKinds(["Passwords", "Email addresses", "Purchases"])), { kinds: ["password", "email"], more: 1 });
  assert.deepEqual(json(br.brKinds(["IP addresses", "Usernames"])), { kinds: ["name"], more: 1 });
  assert.deepEqual(json(br.brSteps(null)), ["password", "reuse", "two"]);
  assert.deepEqual(json(br.brSteps(["email"])), ["phishing"]);
  assert.deepEqual(json(br.brSteps(["bank"])), ["bank"]);
});

test("the public list: asked once without anything about the user, kept, and not asked for old breaches", async () => {
  const card = await make("breach-card");
  assert.equal(asked.length, 1);
  assert.deepEqual([asked[0][0], asked[0][1].credentials, asked[0][1].referrerPolicy], ["https://haveibeenpwned.com/api/v3/breaches", "omit", "no-referrer"]);
  assert.match(html(card), /Birth date/);
  assert.match(html(card), /4\.2M accounts/);
  await make("breach-card");
  assert.equal(asked.length, 1, "kept in the browser");
  br.window.localStorage.items = {};
  await make("breach-card", { details: false });
  await make("breach-card", { recent_days: 1 });
  assert.equal(asked.length, 1);
});

test("until the user's notes are read, nothing is said to be new", async () => {
  const hass = makeHass();
  hass.callWS = () => new Promise(() => {});
  const card = await make("breach-card", {}, hass);
  assert.match(html(card), /Loading/);
  assert.ok(!html(card).includes("Fitness App"));
});

test("a step ticked is written with what another device wrote meanwhile", async () => {
  const hass = makeHass({ stored: { "breach-card": { "a|b": { done: 5 } } } });
  const card = await make("breach-card", {}, hass);
  hass.stored["breach-card"] = { ...hass.stored["breach-card"], "c|d": { done: 6 } };
  const key = "sensor.breaches_sam_example_com|Fitness App";
  await card._note(key, { steps: ["password"] });
  assert.deepEqual(json(hass.stored["breach-card"]), { "a|b": { done: 5 }, "c|d": { done: 6 }, [key]: { steps: ["password"] } });
  assert.match(html(card), /aria-checked="true" data-step="password"/);
  await card._note(key, { done: NOW });
  assert.match(html(card), /All clear/);
});

test("a write refused is said, and the tick stays on the device", async () => {
  const card = await make("breach-card", {}, makeHass({ fail: true }));
  await card._note("sensor.breaches_sam_example_com|Fitness App", { done: NOW });
  assert.match(html(card), /Not saved/);
  assert.match(html(card), /All clear/);
});

test("the source and its link are shown with the data, on both cards", async () => {
  for (const tag of ["breach-card", "breach-mini-card"]) assert.match(html(await make(tag)), /href="https:\/\/haveibeenpwned\.com"/, tag);
});

test("the scene follows the state and the theme; ids are unique to the card", () => {
  const draw = (state, night) => br.brScene(state, night, "u_");
  assert.match(draw("new", false).scene, /class="fly f1"/);
  assert.doesNotMatch(draw("ok", false).scene, /class="fly/);
  assert.notEqual(draw("ok", true).back, draw("ok", false).back);
  const ids = [...`${draw("new", false).scene}${draw("new", false).back}`.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test("every language draws both cards, without a hole nor a missing key", async () => {
  for (const language of Object.keys(br.BR_I18N)) {
    assert.deepEqual(Object.keys(br.BR_I18N[language]).sort(), Object.keys(br.BR_I18N.en).sort(), language);
    for (const tag of ["breach-card", "breach-mini-card"]) {
      const out = html(await make(tag, { language, history: "open" }));
      assert.doesNotMatch(out, /undefined|NaN|\[object|\{\w+\}|Invalid/, `${language} ${tag}`);
    }
  }
});

test("a name from the YAML or a title from the sensor is never read as HTML", async () => {
  const hass = makeHass({ sensors: [sensor("sensor.a", "a", [["<img src=x>", 1]])] });
  const card = await make("breach-card", { history: "open", title: "<b>x</b>", aliases: [{ entity: "sensor.a", name: "<i>y</i>" }] }, hass);
  assert.doesNotMatch(html(card), /<img|<b>x|<i>y/);
});

test("two breaches handled in a row are both kept", async () => {
  const hass = makeHass({ sensors: [sensor("sensor.breaches_a", "a@example.com", [["Fitness App", 2], ["Game Portal", 3]])] });
  const card = await make("breach-card", {}, hass);
  card._note("sensor.breaches_a|Fitness App", { done: NOW });
  card._note("sensor.breaches_a|Game Portal", { done: NOW });
  await settle();
  assert.deepEqual(Object.keys(hass.stored["breach-card"]).sort(), ["sensor.breaches_a|Fitness App", "sensor.breaches_a|Game Portal"]);
});

test("a class of data that only holds the letters of another is not taken for it", () => {
  assert.deepEqual(json(br.brKinds(["Political opinions", "Shipping addresses"])).kinds, []);
  assert.deepEqual(json(br.brKinds(["PINs", "Passwords"])).kinds, ["password"]);
});

test("a sensor without a name does not give the address away", () => {
  const hass = makeHass();
  const aliases = [{ entity: "sensor.breaches_kim_example_com" }];
  assert.equal(br.brDiscover(hass, { aliases, only_aliases: true })[0].name, "k•••");
});
