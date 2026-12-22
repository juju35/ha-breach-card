/**
 * breach-card / breach-mini-card: the data breaches of the family's addresses, from Have I Been Pwned, illustrated. Who
 * is concerned (by an alias, never the address), what leaked in a new breach and what to do about it, and the history.
 * https://github.com/juju35/ha-breach-card
 */

// What the user ticked is kept by Home Assistant with the user's own data, so the phone and the computer agree.
const BR_NOTES = "breach-card";
const BR_LINK = "https://haveibeenpwned.com";
const BR_SHOWN = 8;

class BreachCard extends IlCard {
  static tag = "breach-card";
  static i18n = BR_I18N;
  static defaults = {
    recent_days: 90,
    details: true,
    only_aliases: false,
    history: "folded",
    illustration: true,
    illustration_theme: "auto",
    show_subtitle: true,
    animations: true,
  };

  getCardSize() {
    return 3 + (this._items?.people.length ?? 1) + (this._items?.fresh.length ? 4 : 0);
  }

  // The user's notes, read once; the list of what leaked, when a breach needs it.
  _load(titles) {
    const h = this._hass;
    if (h.callWS && !this._notesAsked) {
      this._notesAsked = true;
      h.callWS({ type: "frontend/get_user_data", key: BR_NOTES })
        .then((r) => {
          this._notes = { ...r?.value, ...this._notes };
        })
        .catch(() => {})
        .finally(() => {
          this._ready = true;
          this._again();
        });
    }
    if (this._config.details === false || !titles.length || typeof fetch !== "function") return;
    const key = titles.join("|");
    // Asked again after an hour: the network was down, or the breach was too new for the list.
    if (key === this._asked && Date.now() - this._askedAt < 60 * IL_MIN) return;
    this._asked = key;
    this._askedAt = Date.now();
    brCatalogue(titles, Date.now()).then((rows) => {
      this._catalogue = rows;
      this._again();
    });
  }

  // Written over what is stored now: another device may have ticked something since.
  // One after the other: two breaches handled in a row are both kept.
  _note(key, change) {
    const own = { ...this._notes?.[key], ...change };
    this._own = { ...this._own, [key]: own };
    this._notes = { ...this._notes, [key]: own };
    this._again();
    if (!this._hass.callWS) return;
    this._writing = (this._writing || Promise.resolve()).then(() => this._write(key, own));
    return this._writing;
  }

  async _write(key, own) {
    const h = this._hass;
    try {
      const now = await h.callWS({ type: "frontend/get_user_data", key: BR_NOTES });
      const value = { ...now?.value, [key]: own };
      await h.callWS({ type: "frontend/set_user_data", key: BR_NOTES, value });
      // What was ticked here meanwhile is still to be written.
      this._notes = { ...value, ...this._own };
      this._failed = false;
    } catch {
      this._failed = true;
    }
    this._again();
  }

  _collect() {
    const h = this._hass;
    const now = Date.now();
    const tz = rcZone(h);
    const m = brModel({ hass: h, config: this._config, notes: this._notes || {}, catalogue: this._catalogue, now, tz: h.config?.time_zone, gone: ilGone });
    // Until the notes are read, a breach already handled would show as new.
    m.wait = !!h.callWS && !this._ready;
    m.tz = tz;
    this._load([...new Set(m.all.filter((b) => b.state !== "old").map((b) => b.title))].sort());
    return m;
  }

  _scene(m, night, uid) {
    return brScene(m.wait ? "wait" : m.state, night, uid);
  }

  _status(m) {
    if (m.state === "none" || m.wait) return "";
    if (m.state === "offline") return this._t("st_offline");
    return m.state === "new" ? this._t("st_new", { n: this._fmt(m.fresh.length) }) : this._t("st_ok");
  }

  _sub(m) {
    if (m.state === "none" || m.state === "offline" || m.wait) return "";
    if (m.state === "new") return m.fresh.length === 1 ? `${m.fresh[0].title} · ${m.fresh[0].who.name}` : this._t("to_handle", { n: this._fmt(m.fresh.length) });
    return this._t("watched", { n: this._fmt(m.people.length) });
  }

  _day(t, m) {
    return this._date(t, { day: "numeric", month: "short", year: "numeric" }, m.tz);
  }

  // A new breach: what leaked, what to do, step by step, then done or later.
  _breach(b, m) {
    const key = rcEsc(brKey(b.who.id, b.title));
    const chips = b.data
      ? BR_CLASSES.filter(([k]) => b.data.kinds.includes(k)).map(([k, icon, tone]) => `<span class="chip2 t-${tone}"><ha-icon icon="${icon}"></ha-icon>${rcEsc(this._t(`d_${k}`))}</span>`)
      : [];
    if (b.data?.more) chips.push(`<span class="chip2 t-grey">${rcEsc(this._t("d_more", { n: this._fmt(b.data.more) }))}</span>`);
    // The day it happened, a plain date: read in UTC, so that no zone moves it.
    const when = b.info?.date ? this._t("happened", { d: this._date(Date.parse(b.info.date), { day: "numeric", month: "short", year: "numeric" }, "UTC") }) : "";
    const line = [when, this._t("public", { d: this._day(b.at, m) }), b.info?.count ? this._t("accounts", { n: ilIntl(Intl.NumberFormat, this._lang(), { notation: "compact", maximumFractionDigits: 1 }).format(b.info.count) }) : ""].filter(Boolean).join(" · ");
    const done = b.steps.filter((s) => s.done).length;
    const steps = b.steps.map(
      (s) => `<button class="step" role="checkbox" aria-checked="${s.done}" data-step="${s.key}" data-of="${key}" data-k="${s.key}|${key}"><ha-icon icon="${s.done ? "mdi:checkbox-marked-circle" : "mdi:checkbox-blank-circle-outline"}"></ha-icon><span class="cx"><span class="cn">${rcEsc(this._t(`s_${s.key}`))}</span><span class="mut">${rcEsc(this._t(`s_${s.key}_why`))}</span></span></button>`,
    );
    return `<div class="new"><div class="nt"><span class="cn">${rcEsc(b.title)}</span><span class="tag t-red">${rcEsc(b.who.name)}</span></div><div class="mut">${rcEsc(line)}</div>${chips.length ? `<div class="chips">${chips.join("")}</div>` : ""}</div>
      ${steps.length ? this._sec(this._t("todo"), this._t("done_of", { n: this._fmt(done), m: this._fmt(steps.length) })) : ""}<div class="steps">${steps.join("")}</div>
      <div class="btns"><button class="btn" data-done="${key}" data-k="done|${key}"><ha-icon icon="mdi:check"></ha-icon>${rcEsc(this._t("handled"))}</button><button class="btn" data-later="${key}" data-k="later|${key}"><ha-icon icon="mdi:bell-outline"></ha-icon>${rcEsc(this._t("remind"))}</button></div>`;
  }

  // One tile per address; a tap lists its breaches. Those with a new one first.
  _people(m) {
    const rows = [...m.people].sort((a, b) => b.fresh.length - a.fresh.length).map((p) => {
      const n = p.breaches.length;
      const later = p.breaches.find((b) => b.state === "later");
      const [state, tone] = p.unknown
        ? [this._t("p_unknown"), "grey"]
        : p.fresh.length
          ? [this._t("p_new", { n: this._fmt(p.fresh.length) }), "red"]
          : later
            ? [this._t("p_later", { d: this._day(later.until, m) }), "amber"]
            : [n ? this._t("p_breaches", { n: this._fmt(n) }) : this._t("p_none"), "green"];
      const open = this._person === p.id && n > 0;
      const end = p.unknown ? "" : `<ha-icon class="end t-${tone}" icon="${n ? (open ? "mdi:chevron-down" : "mdi:chevron-right") : "mdi:check-circle"}"></ha-icon>`;
      const tile = this._tile({ icon: p.icon, name: p.name, state, tone: tone === "grey" ? "grey" : tone === "red" ? "red" : "blue", stateTone: tone, attrs: n ? `data-person="${rcEsc(p.id)}" data-k="p|${rcEsc(p.id)}" aria-expanded="${open}"` : "", end });
      return tile + (open ? this._rows(p.breaches, m, false) : "");
    });
    return `${this._sec(this._t("family"), this._fmt(m.people.length))}<div class="stack">${rows.join("")}</div>`;
  }

  _rows(list, m, who) {
    const shown = this._all ? list : list.slice(0, BR_SHOWN);
    const rest = list.length - shown.length;
    return `<div class="rows">${shown.map((b) => `<div class="row"><span class="dot t-${b.state === "new" ? "red" : b.state === "later" ? "amber" : "blue"}"></span><span class="cn">${rcEsc(b.title)}</span><span class="mut">${rcEsc([who ? b.who.name : "", this._date(b.at, { month: "short", year: "numeric" }, m.tz)].filter(Boolean).join(" · "))}</span></div>`).join("")}${rest > 0 ? `<button class="btn" data-all data-k="all">${rcEsc(this._t("show_all", { n: this._fmt(rest) }))}</button>` : ""}</div>`;
  }

  // The years the breaches were made public, one line per address.
  _history(m) {
    if (!m.all.length) return "";
    return this._fold("history", this._t("history"), this._t("since", { n: this._fmt(m.all.length), y: rcParts(m.all.at(-1).at, m.tz).y }), () => {
      const year = (t) => rcParts(t, m.tz).y;
      const last = year(Date.now());
      const first = Math.min(year(m.all.at(-1).at), last - 4);
      const span = last - first;
      const x = (t) => ((year(t) - first) / span) * 100;
      const lines = m.people.filter((p) => p.breaches.length).map((p) => `<div class="hl"><span class="cn">${rcEsc(p.name)}</span><div class="ht">${p.breaches.map((b) => `<i class="t-${b.state === "new" ? "red" : "blue"}" style="left:${x(b.at).toFixed(1)}%" title="${rcEsc(`${b.title} · ${this._day(b.at, m)}`)}"></i>`).join("")}</div></div>`);
      const step = Math.max(1, Math.ceil(span / 5));
      const marks = [];
      for (let y = last; y >= first; y -= step) marks.push(`<span style="left:${(((y - first) / span) * 100).toFixed(1)}%">${y}</span>`);
      return `<div class="hist">${lines.join("")}<div class="hl"><span></span><div class="hx">${marks.join("")}</div></div></div>${this._rows(m.all, m, true)}`;
    });
  }

  // The licence of the data asks for its source, with a link, wherever it is shown.
  _source() {
    return `<div class="src"><a href="${BR_LINK}" target="_blank" rel="noopener noreferrer">${rcEsc(this._t("source"))}</a></div>`;
  }

  _body(m) {
    if (m.state === "none" || m.state === "offline") return `<div class="hint">${rcEsc(this._t(m.state === "none" ? "no_sensor" : "offline_hint"))}</div>`;
    if (m.wait) return `<div class="hint">${rcEsc(this._t("loading"))}</div>`;
    const n = m.fresh.length;
    const lead = this._lead(this._t("known"), this._fmt(m.all.length), "", n ? this._t("to_handle", { n: this._fmt(n) }) : this._t("nothing"), m.later.length ? this._t("later_n", { n: this._fmt(m.later.length) }) : this._t("last_days", { n: this._fmt(Number(this._config.recent_days) || 90) }), n ? "red" : "green");
    const failed = this._failed ? `<div class="hint">${rcEsc(this._t("not_saved"))}</div>` : "";
    return lead + failed + m.fresh.map((b) => this._breach(b, m)).join("") + this._people(m) + this._history(m) + this._source();
  }

  _parts(m) {
    return [m.state, m.wait, m.people.map((p) => [p.id, p.name, p.icon, p.unknown, p.breaches.map((b) => [b.title, b.at, b.state, b.until, !!b.info, b.steps])]), this._open_history, this._person, this._all, this._failed, this._night(), this._dark(), rcParts(Date.now(), m.tz).d];
  }

  _draw(m) {
    if (!this._changed(this._parts(m))) return;
    this._paint(m.wait ? "wait" : m.state, this._head(m, this._sub(m), this._status(m)) + this._body(m), "", this._dark() ? " dk" : "");
    this._fitPill();
  }

  _bindAfter(root) {
    super._bindAfter(root);
    this._bindClicks(root, "[data-step]", ({ step, of }) => {
      const steps = this._notes?.[of]?.steps || [];
      this._note(of, { steps: steps.includes(step) ? steps.filter((s) => s !== step) : [...steps, step] });
    });
    this._bindClicks(root, "[data-done]", ({ done }) => this._note(done, { done: Date.now(), until: undefined }));
    this._bindClicks(root, "[data-later]", ({ later }) => this._note(later, { until: Date.now() + BR_SNOOZE }));
    this._bindClicks(root, "[data-person]", ({ person }) => {
      this._person = this._person === person ? null : person;
      this._again();
    });
    this._bindClicks(root, "[data-all]", () => {
      this._all = true;
      this._again();
    });
  }

  static styles = `${IlCard.styles}
    ha-card.lvl-ok { --c: var(--green); } ha-card.lvl-new { --c: var(--red); }
    .banner { --g1: #d9b283; --g2: #b0834f; --n1: #7a5638; --n2: #4a3321; }
    .new { margin-top: 10px; padding: 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); box-shadow: inset 0 0 0 1px var(--red); }
    .nt { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-width: 0; } .nt .cn { font-size: 14px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px 12px; margin-top: 8px; }
    .chip2 { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 500; color: color-mix(in srgb, var(--t) 75%, var(--primary-text-color)); } .chip2 ha-icon { --mdc-icon-size: 16px; }
    .steps { display: flex; flex-direction: column; gap: 2px; }
    .step { all: unset; cursor: pointer; display: flex; align-items: center; gap: 10px; padding: 5px 2px; border-radius: 8px; } .step .cn, .step .mut { white-space: normal; }
    .step > ha-icon { flex: none; --mdc-icon-size: 22px; color: var(--secondary-text-color); } .step[aria-checked="true"] > ha-icon { color: var(--green); }
    .end { flex: none; --mdc-icon-size: 20px; color: var(--t); }
    .rows { display: flex; flex-direction: column; gap: 6px; padding: 2px 4px 4px; }
    .row { display: flex; align-items: center; gap: 8px; min-width: 0; } .row .cn { flex: 1; min-width: 0; font-weight: 500; } .row .mut { flex: none; }
    .dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--t); }
    .hist { display: flex; flex-direction: column; gap: 10px; margin: 4px 2px 12px; }
    .hl { display: grid; grid-template-columns: minmax(0, 84px) minmax(0, 1fr); align-items: center; gap: 12px; padding-right: 14px; }
    .ht { position: relative; height: 12px; } .ht::before { content: ""; position: absolute; left: 0; right: 0; top: 5px; height: 2px; border-radius: 1px; background: color-mix(in srgb, var(--primary-text-color) 14%, transparent); }
    .ht i { position: absolute; top: 0; width: 12px; height: 12px; margin-left: -6px; box-sizing: border-box; border-radius: 50%; background: var(--t); border: 2px solid var(--ha-card-background, var(--card-background-color, #fff)); }
    .hx { position: relative; height: 14px; } .hx span { position: absolute; transform: translateX(-50%); font-size: 11px; color: var(--secondary-text-color); }
    .src { margin: 12px 2px 0; font-size: 11px; } .src a { color: var(--secondary-text-color); }
    @keyframes br-fly { 0%, 100% { transform: translate(0, 0) rotate(0) } 50% { transform: translate(-3px, -4px) rotate(-5deg) } }
    @keyframes br-blink { 0%, 100% { opacity: 1 } 50% { opacity: .35 } }
    .fly { animation: br-fly 3s ease-in-out infinite; } .f2 { animation-delay: -1s; } .f3 { animation-delay: -2s; }
    .blink { animation: br-blink 1.5s ease-in-out infinite; }
  `;
}

const brSchema = (booleans) => (lang) => [
  { name: "title", selector: { text: {} } },
  { name: "navigation_path", selector: { navigation: {} } },
  ilNumber("recent_days", 1, 3650),
  ilSelect(BR_I18N, lang, "history", ["folded", "open", "none"], "fold"),
  ...rcBooleans(...booleans),
  ilSelect(BR_I18N, lang, "illustration_theme", ["auto", "day", "night"]),
  ...rcAdvanced(BR_I18N, lang, "language"),
];
const BR_HELPERS = ["recent_days", "details", "zoom", "language"];
const BR_BOOLEANS = ["show_title", "show_subtitle", "details", "illustration", "animations"];

rcRegister(BreachCard, rcEditor({ card: BreachCard, helpers: BR_HELPERS, schema: brSchema(BR_BOOLEANS) }), "Breach Card", "The family's addresses in data breaches: who is concerned, what leaked, what to do, and the history");

// ── Mini card ────────────────────────────────────────────────────────────────
// The new breaches, the steps left and the total; its zoom button opens the full card.
class BreachMiniCard extends rcMini(BreachCard, "breach-mini-card", "") {
  getCardSize() {
    return this._zoomed ? super.getCardSize() : 2;
  }

  _drawMini(m) {
    if (!this._changed(["mini", ...this._parts(m)])) return;
    const n = m.fresh.length;
    const left = m.fresh.reduce((a, b) => a + b.steps.filter((s) => !s.done).length, 0);
    const none = m.state === "none" || m.state === "offline" || m.wait;
    const row = none ? "" : `<div class="b3">${this._figure(this._t("m_new"), this._fmt(n), "", n ? "red" : "green")}${this._figure(this._t("m_todo"), this._fmt(left))}${this._figure(this._t("m_total"), this._fmt(m.all.length))}</div>${this._source()}`;
    const sub = m.state === "none" ? this._t("no_sensor") : this._sub(m);
    this._paint(m.wait ? "wait" : m.state, this._head(m, sub, this._status(m)) + row, "", `${this._dark() ? " dk" : ""}${row || this._config.illustration === false ? "" : " alone"}`);
    this._fitPill();
  }
}

rcRegister(BreachMiniCard, rcEditor({ card: BreachMiniCard, helpers: BR_HELPERS, schema: brSchema([...BR_BOOLEANS, "zoom"]) }), "Breach Mini Card", "The new data breaches at a glance, with a zoom to the full card");
