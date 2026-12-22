// ── Breaches ─────────────────────────────────────────────────────────────────
// The addresses watched by Have I Been Pwned: which sensors they are, their breaches, what leaked in each one, and what
// is left to do. Pure functions, shared by the full and the mini card, and read by the tests.
import { rcWall } from "./zone.js";

const BR_API = "https://haveibeenpwned.com/api/v3/breaches";
const BR_STORE = "breach-card:catalogue";
const BR_ATTR = /^breach \d+$/;
const BR_WEEK = 7 * 24 * 60 * 60 * 1000;
export const BR_SNOOZE = BR_WEEK;

// "Breaches alex@example.com" → "a•••@•••.com": an address is never shown whole, unless a `name` says otherwise.
export const brMask = (text) => String(text ?? "").replace(/([^\s@])[^\s@]*@[^\s@]*?(\.[^\s@.]+)?(?=\s|$)/g, (_, first, end) => `${first}•••@•••${end || ""}`);

// "LinkedIn 2016-05-21 21:35:40": the breach's title, and when Have I Been Pwned made it public (the server's time).
const brParse = (text, tz) => {
  const m = /^(.*) (\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)(?::\d\d)?$/.exec(String(text));
  return m && { title: m[1], at: rcWall(Number(m[2]), Number(m[3]) - 1, Number(m[4]), Number(m[5]), Number(m[6]), tz) };
};

const brIsSensor = (st) => /have i been pwned/i.test(st.attributes?.attribution || "") || Object.keys(st.attributes || {}).some((k) => BR_ATTR.test(k));

// The addresses: { id, name, icon }. `aliases` (YAML) names those found, adds others or hides some.
export const brDiscover = (hass, config) => {
  const wanted = (Array.isArray(config.aliases) ? config.aliases : []).filter((a) => a?.entity);
  const byId = new Map(wanted.map((a) => [a.entity, a]));
  const found = Object.values(hass.states).filter((st) => st.entity_id.startsWith("sensor.") && !hass.entities?.[st.entity_id]?.hidden && brIsSensor(st) && !byId.has(st.entity_id)).map((st) => st.entity_id);
  const rows = config.only_aliases ? wanted.map((a) => a.entity) : [...wanted.map((a) => a.entity), ...found.sort()];
  return rows
    .filter((id) => !byId.get(id)?.hide)
    .map((id) => {
      const own = byId.get(id) || {};
      // Without a name, the entity's id is the address too: only its first letter is shown.
      const label = String(hass.states[id]?.attributes?.friendly_name || id.slice(id.indexOf(".") + 1).replace(/^(breaches_)?(.).*$/, "$2•••")).replace(/^breaches\s+/i, "");
      return { id, name: own.name || (/@/.test(label) ? brMask(label) : label), icon: own.icon || "mdi:account" };
    });
};

// The breaches of a sensor, the latest first: { title, at }.
export const brList = (st, tz) =>
  Object.entries(st?.attributes || {})
    .filter(([k]) => BR_ATTR.test(k))
    .map(([, v]) => brParse(v, tz))
    .filter(Boolean)
    .sort((a, b) => b.at - a.at);

// What leaked, from the most to the least serious: [key, icon, colour, the catalogue's data classes].
export const BR_CLASSES = [
  ["password", "mdi:form-textbox-password", "red", /password|security question|\bpins?\b/i],
  ["bank", "mdi:credit-card-outline", "red", /credit card|bank|payment|financial/i],
  ["id", "mdi:card-account-details-outline", "red", /passport|social security|government|driver|national id/i],
  ["email", "mdi:email-outline", "amber", /email address/i],
  ["phone", "mdi:phone", "amber", /phone/i],
  ["address", "mdi:map-marker-outline", "amber", /physical address|geographic|postal/i],
  ["birth", "mdi:cake-variant", "amber", /date.* of birth|year.* of birth|^ages?$/i],
  ["name", "mdi:account-outline", "grey", /^names?$|usernames?/i],
];
// The kinds of data in a breach, and how many others there are.
export const brKinds = (classes) => {
  const kinds = BR_CLASSES.filter(([, , , re]) => classes.some((c) => re.test(c))).map(([key]) => key);
  return { kinds, more: classes.filter((c) => !BR_CLASSES.some(([, , , re]) => re.test(c))).length };
};

// The steps to take for a breach. What leaked is not known (no catalogue): as if a password had.
export const brSteps = (kinds) => {
  if (!kinds) return ["password", "reuse", "two"];
  return [...(kinds.includes("password") ? ["password", "reuse", "two"] : []), ...(kinds.includes("bank") ? ["bank"] : []), ...(kinds.includes("email") || kinds.includes("phone") ? ["phishing"] : [])];
};

// ── Catalogue ────────────────────────────────────────────────────────────────
// What leaked in each breach comes from the public list of all breaches, asked by the browser: the same file for
// everyone, so nothing says which address or which breach is looked at. Kept a week in the browser, trimmed.
let brPending = null;
let brFailedAt = 0;

const brStored = () => {
  try {
    return JSON.parse(localStorage.getItem(BR_STORE) || "null");
  } catch {
    return null;
  }
};

export const brCatalogue = (titles, now) => {
  const kept = brStored();
  // A title it does not know: a breach newer than the file, asked again at most once an hour.
  const fresh = kept?.rows && now - kept.at < BR_WEEK && (titles.every((t) => kept.rows[t]) || now - kept.at < BR_WEEK / 168);
  if (fresh) return Promise.resolve(kept.rows);
  if (now - brFailedAt < 10 * 60 * 1000) return Promise.resolve(kept?.rows ?? null);
  brPending ??= fetch(BR_API, { credentials: "omit", referrerPolicy: "no-referrer" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((list) => {
      const rows = Object.fromEntries(list.map((b) => [b.Title, { date: b.BreachDate, count: b.PwnCount, classes: b.DataClasses }]));
      try {
        localStorage.setItem(BR_STORE, JSON.stringify({ at: now, rows }));
      } catch {
        // Private browsing, or a full storage: asked again on the next page.
      }
      return rows;
    })
    .catch(() => {
      brFailedAt = now;
      return kept?.rows ?? null;
    })
    .finally(() => {
      brPending = null;
    });
  return brPending;
};

// ── Model ────────────────────────────────────────────────────────────────────
// Every address with its breaches, each one: old (made public before `recent_days`), handled, later (reminded after)
// or new. `notes` is what the user ticked: { "<sensor>|<title>": { done, until, steps } }.
export const brKey = (id, title) => `${id}|${title}`;

export const brModel = ({ hass, config, notes, catalogue, now, tz, gone }) => {
  const from = now - Math.max(1, Number(config.recent_days) || 90) * 24 * 60 * 60 * 1000;
  const people = brDiscover(hass, config).map((a) => {
    const st = hass.states[a.id];
    const breaches = gone(st)
      ? []
      : brList(st, tz).map((b) => {
          const note = notes[brKey(a.id, b.title)] || {};
          const info = catalogue?.[b.title];
          const data = info ? brKinds(info.classes) : null;
          const steps = brSteps(data?.kinds);
          const state = note.done ? "handled" : b.at < from ? "old" : note.until > now ? "later" : "new";
          return { ...b, who: a, state, info, data, until: note.until, steps: steps.map((key) => ({ key, done: !!note.steps?.includes(key) })) };
        });
    return { ...a, breaches, unknown: gone(st), fresh: breaches.filter((b) => b.state === "new") };
  });
  const all = people.flatMap((p) => p.breaches).sort((a, b) => b.at - a.at);
  const fresh = all.filter((b) => b.state === "new");
  const known = people.filter((p) => !p.unknown);
  const state = !people.length ? "none" : !known.length ? "offline" : fresh.length ? "new" : "ok";
  return { state, icon: state === "new" ? "mdi:shield-alert" : "mdi:shield-lock", people, all, fresh, later: all.filter((b) => b.state === "later") };
};
