// ── Illustrated card ─────────────────────────────────────────────────────────
// What the full and the mini card share: the illustrated header with its status pill, the tiles, the foldable
// sections, the formats and the styles. A card gives its scene (`_scene`), its icon (`static icon`) and its states.
import { RcCard } from "./base-card.js";
import { rcEsc, rcT } from "./helpers.js";
import { rcOn } from "./in-place-redraw.js";

export const IL_MIN = 60 * 1000;
// The dates ("in 2 days") and the alerts are read again every minute.
const IL_TICK = IL_MIN;

// The Intl formats, made once per language and options (a render formats many numbers).
const ilIntlCache = new Map();
export const ilIntl = (Kind, lang, opts) => {
  const key = `${Kind.name}|${lang}|${JSON.stringify(opts)}`;
  if (!ilIntlCache.has(key)) ilIntlCache.set(key, new Kind(lang, opts));
  return ilIntlCache.get(key);
};

export const ilGone = (st) => !st || ["unavailable", "unknown", ""].includes(st.state);

// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
const ilTextWidth = (el) => {
  let w = 0;
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = range.getBoundingClientRect().width;
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};

// The status pill's place, decided by measurement after each render and each new width (the same rule on every
// card): on the title row, right after the title, only when the whole title and the pill's whole label fit there;
// otherwise on its own line under the subtitle (clamped to one line). When the label is still cut there, or the text
// block leaves the banner or runs over its ground strip, the pill keeps its dot alone, on the title row (its label
// stays in title and aria-label). A card of 200 px or less shows the dot alone anyway (CSS), beside the title.
const ilPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? ilTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (ilTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};

export class IlCard extends RcCard {
  static getStubConfig() {
    return {};
  }

  connectedCallback() {
    super.connectedCallback?.();
    this._timer ??= setInterval(() => this._tick(), IL_TICK);
    this._tick();
    // A new width: the status pill is fitted again (in the next frame, and only for a new width).
    if (typeof ResizeObserver !== "function") return;
    this._resize ??= new ResizeObserver((entries) => {
      const w = entries.at(-1).contentRect.width;
      if (w === this._fitWidth) return;
      this._fitWidth = w;
      cancelAnimationFrame(this._fitFrame);
      this._fitFrame = requestAnimationFrame(() => this._fitPill());
    });
    this._resize.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    clearInterval(this._timer);
    this._timer = undefined;
    this._resize?.disconnect();
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
  }

  // The time goes on without a new state; held during a press, as `hass` is.
  _tick() {
    if (this._pressing || this._dragging) this._deferred = true;
    else this._render();
  }

  // The same states read again (a section unfolded, an answer in).
  _again() {
    this._rev = (this._rev || 0) + 1;
    this._tick();
  }

  _fmt(v, digits = 0) {
    return ilIntl(Intl.NumberFormat, this._lang(), { maximumFractionDigits: digits }).format(v);
  }

  _date(t, opts, tz) {
    return ilIntl(Intl.DateTimeFormat, this._lang(), { ...opts, ...(tz ? { timeZone: tz } : {}) }).format(new Date(t));
  }

  _dark() {
    return !!this._hass.themes?.darkMode;
  }

  // The banner's night: forced by `illustration_theme`, else Home Assistant's dark theme alone.
  _night() {
    const theme = this._config.illustration_theme;
    if (theme === "night" || theme === "day") return theme === "night";
    return this._dark();
  }

  // Unique per card: the SVG ids of several cards on one page never clash.
  _id() {
    this._uid ||= `il${Math.random().toString(36).slice(2, 8)}_`;
    return this._uid;
  }

  // The header: illustrated, else the classic one. `status` is the pill, "" for none.
  _head(m, sub, status) {
    const c = this._config;
    const nav = c.navigation_path;
    const attrs = nav ? ' role="link" tabindex="0"' : "";
    const label = rcEsc(status);
    const line = c.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "";
    const icon = `<div class="badge"><ha-icon icon="${rcEsc(m.icon)}"></ha-icon></div>`;
    const title = `<div class="title">${rcEsc(c.title || this._t("title"))}</div>`;
    if (c.illustration === false) {
      const pill = status ? `<span class="pill" title="${label}" aria-label="${label}"><span class="pt">${label}</span></span>` : "";
      return `<div class="head${nav ? " nav" : ""}"${attrs}>${icon}<div class="tt"><div class="trow">${title}${pill}</div>${line}</div></div>`;
    }
    const pill = status ? `<span class="bpill" title="${label}" aria-label="${label}"><span class="bdot"></span><span class="bpt">${label}</span></span>` : "";
    const night = this._night();
    const { back, scene } = this._scene(m, night, this._id());
    return `
      <div class="banner${night ? " night" : ""}${c.animations === false ? " still" : ""}${c.zoom ? " hz" : ""}">
        <svg class="back" viewBox="0 0 380 84" preserveAspectRatio="none" aria-hidden="true">${back}</svg>
        <svg class="room" viewBox="196 0 184 84" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${scene}</svg>
        <div class="head${nav ? " nav" : ""}"${attrs}>${icon}<div class="tt"><div class="trow">${title}${pill}</div>${line}</div></div>
        <div class="ground"></div>
      </div>`;
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    // The mini card's zoom button takes its room on the title's row: there before the pill is measured.
    this._addZoom?.();
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The status pill's place, on the banner and on the classic header (see ilPlacePill).
  _measurePill() {
    for (const row of this.shadowRoot?.querySelectorAll?.(".trow") || []) {
      const banner = row.closest(".banner");
      ilPlacePill(banner || row.closest(".head"), row, banner?.querySelector(".ground"));
    }
  }

  _sec(title, right = "") {
    return `<div class="sh"><span class="sl">${rcEsc(title)}</span><span class="sr"><span class="srt">${rcEsc(right)}</span></span></div>`;
  }

  // A foldable section: its header, and `body()` once open. `key` is its option (folded, open or none).
  _fold(key, title, right, body) {
    const mode = this._config[key];
    if (mode === "none") return "";
    const open = this[`_open_${key}`] ?? mode === "open";
    return `<div class="sec"><button class="fold" data-fold="${key}" data-k="${key}" aria-expanded="${open}"><span class="sl">${rcEsc(title)}</span><span class="sr"><span class="srt">${rcEsc(right)}</span><ha-icon icon="${open ? "mdi:chevron-down" : "mdi:chevron-right"}"></ha-icon></span></button>${open ? `<div class="fb">${body()}</div>` : ""}</div>`;
  }

  _figure(name, value, unit = "", tone = "") {
    return `<div class="k"><span class="mut">${rcEsc(name)}</span><b${tone ? ` class="t-${tone} c"` : ""}>${rcEsc(value)}${unit ? ` <small>${rcEsc(unit)}</small>` : ""}</b></div>`;
  }

  // The big figure at the left, a smaller one at the right.
  _lead(name, value, unit, right, note, tone = "") {
    return `<div class="lead"><div><span class="mut">${rcEsc(name)}</span><div class="big">${rcEsc(value)}${unit ? ` <small>${rcEsc(unit)}</small>` : ""}</div></div>${right ? `<div class="rt"><b class="v${tone ? ` t-${tone} c` : ""}">${rcEsc(right)}</b><span class="mut">${rcEsc(note)}</span></div>` : ""}</div>`;
  }

  // One plain tile: a tinted pastille, the name in bold, the state line in its colour. `attrs` makes it a button.
  _tile({ icon, name, state, tone, stateTone = tone, attrs = "", end = "" }) {
    const inner = `<span class="ci t-${tone}"><ha-icon icon="${rcEsc(icon)}"></ha-icon></span><span class="cx"><span class="cn">${rcEsc(name)}</span><span class="cs t-${stateTone}">${rcEsc(state)}</span></span>`;
    return `<div class="ct">${attrs ? `<button class="cb" ${attrs}>${inner}</button>` : `<div class="cb">${inner}</div>`}${end}</div>`;
  }

  _bindClicks(root, sel, fn) {
    for (const b of root.querySelectorAll(sel) || []) rcOn(b, "click", () => fn(b.dataset));
  }

  _bindAfter(root) {
    this._bindClicks(root, "[data-fold]", ({ fold }) => {
      this[`_open_${fold}`] = !(this[`_open_${fold}`] ?? this._config[fold] === "open");
      this._again();
    });
  }

  static styles = `
    ha-card { --c: var(--rc-idle); --green: #2b8a3e; --amber: #d9480f; --blue: #1971c2; --red: #e03131; --violet: #7048e8; --cyan: #0c8599; }
    ha-card.dk { --green: #51cf66; --amber: #ffa94d; --blue: #4dabf7; --red: #ff6b6b; --violet: #9775fa; --cyan: #3bc9db; }
    .tt { flex: 1 1 0; min-width: 5ch; display: flex; flex-direction: column; }
    .tt .title { flex: none; }
    .subt { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    :host([hide-title]) .head .title { visibility: hidden; }
    .hint { margin-top: 10px; border-radius: 10px; padding: 10px 12px; font-size: 13px; color: var(--secondary-text-color); background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .mut { font-size: 12px; color: var(--secondary-text-color); }
    .t-green { --t: var(--green); } .t-amber { --t: var(--amber); } .t-blue { --t: var(--blue); } .t-red { --t: var(--red); } .t-violet { --t: var(--violet); } .t-cyan { --t: var(--cyan); } .t-grey { --t: var(--rc-idle); }
    .c { color: color-mix(in srgb, var(--t) 75%, var(--primary-text-color)); }
    .lead { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; margin: 12px 2px 0; }
    .big { font-size: 32px; font-weight: 700; line-height: 1.15; letter-spacing: -.02em; white-space: nowrap; color: var(--primary-text-color); } .big small { font-size: 16px; font-weight: 500; }
    .rt { display: flex; flex-direction: column; align-items: flex-end; min-width: 0; text-align: right; } .v { font-size: 15px; white-space: nowrap; } .v:not(.c) { color: var(--primary-text-color); }
    .b3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(86px, 1fr)); gap: 8px; margin-top: 10px; }
    .k { min-width: 0; box-sizing: border-box; padding: 9px 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .k .mut { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .k b { display: block; margin-top: 1px; font-size: 19px; letter-spacing: -.01em; white-space: nowrap; } .k b:not(.c) { color: var(--primary-text-color); }
    .k small { font-size: 12px; font-weight: 500; letter-spacing: 0; color: var(--secondary-text-color); }
    /* Tiles: calm, 10 px, a tinted pastille, the name in bold, the state line in its colour. */
    .stack { display: flex; flex-direction: column; gap: 8px; }
    .ct { min-width: 0; box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .cb { all: unset; flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; } button.cb { cursor: pointer; }
    .cb:focus-visible, .btn:focus-visible, .fold:focus-visible, .step:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .ci { flex: none; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; color: var(--t); background: color-mix(in srgb, var(--t) 16%, transparent); }
    .ci ha-icon { --mdc-icon-size: 19px; }
    .cx { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .cn { font-size: 13px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cs { font-size: 12px; font-weight: 500; margin-top: 1px; color: color-mix(in srgb, var(--t) 70%, var(--primary-text-color)); overflow-wrap: anywhere; }
    .tag { flex: none; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; white-space: nowrap; border: 1px solid currentColor; color: color-mix(in srgb, var(--t) 75%, var(--primary-text-color)); }
    /* Sections. */
    .sec { margin-top: 12px; }
    .sh { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 12px 2px 8px; }
    .sl { flex: none; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--secondary-text-color); }
    .sr { min-width: 0; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 500; color: var(--secondary-text-color); }
    .srt { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .sr ha-icon { flex: none; --mdc-icon-size: 18px; }
    .fold { all: unset; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 8px; width: calc(100% - 4px); min-height: 28px; margin: 0 2px; border-radius: 6px; }
    .fb { margin-top: 6px; }
    /* Actions: outlined, never filled. */
    .btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .btn { all: unset; flex: 1 1 auto; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; padding: 0 12px; box-sizing: border-box; border-radius: 999px;
           font-size: 12px; font-weight: 500; color: var(--primary-text-color); background: transparent; white-space: nowrap;
           border: 1px solid color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
    .btn ha-icon { --mdc-icon-size: 16px; }
    .btn:hover { background: color-mix(in srgb, var(--primary-text-color) 8%, transparent); }
    /* Illustrated header (banner): 90 px, edge to edge, the title at the left, the scene at the right, a 10 px strip at
       the bottom. The badge's icon is in the state's colour, grey when idle. */
    .banner { position: relative; height: 90px; margin: -12px -12px 0; overflow: hidden; --bt: #14283a; --bs: #3d5266; --ic: color-mix(in srgb, var(--c) 85%, #10283f); --sw: 175px; }
    .banner.night { --bt: #fff; --bs: rgba(255,255,255,.82); --ic: color-mix(in srgb, var(--c) 72%, #fff); }
    .banner .back { position: absolute; left: 0; top: 0; width: 100%; height: 80px; }
    .banner .room { position: absolute; right: 0; bottom: 10px; width: var(--sw); height: 80px; }
    /* Room for the mini card's button beside the scene. */
    .hz .room { right: 26px; }
    .banner .head { position: relative; z-index: 1; height: 72px; box-sizing: border-box; padding: 0 calc(var(--sw) * .78) 0 14px; flex-wrap: nowrap; }
    .banner.hz .head { padding-right: calc(var(--sw) * .78 + 26px); }
    .banner .head::after { content: none; }
    .banner .badge { color: var(--ic); background: rgba(255,255,255,.86); box-shadow: inset 0 0 0 1px rgba(13,42,69,.1); }
    .banner.night .badge { background: rgba(14,20,30,.62); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
    .banner .title { color: var(--bt); }
    .banner .subt { color: var(--bs); }
    .banner .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: linear-gradient(var(--g1), var(--g2)); box-shadow: inset 0 1px 0 rgba(255,255,255,.28); }
    .banner.night .ground { background: linear-gradient(var(--n1), var(--n2)); box-shadow: inset 0 1px 0 rgba(255,255,255,.1); }
    /* The mini card's expand / collapse button: 24 px, frosted, 5 px from the banner's top right corner. */
    .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; margin: 0; color: #33506b;
                    background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
    .banner.night .zoom { color: #fff; background: rgba(20,28,40,.5); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
    .banner .zoom:hover { background: rgba(255,255,255,.8); color: #33506b; }
    .banner.night .zoom:hover { background: rgba(60,70,90,.6); color: #fff; }
    .banner .tt { min-width: 0; flex: 1 1 auto; }
    /* Status pill right after the title (see ilPlacePill). */
    .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .trow > .title { flex: 0 1 auto; min-width: 0; }
    .trow > .bpill, .trow > .pill { flex: none; max-width: none; }
    .head:has(.trow) { flex-wrap: nowrap; }
    .head:has(.trow)::after { content: none; }
    .bpill { display: inline-flex; align-items: center; gap: 4px; min-width: 0; box-sizing: border-box; overflow: hidden;
             white-space: nowrap; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
             background: color-mix(in srgb, var(--c) 14%, rgba(255,255,255,.88)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
    .banner.night .bpill { background: color-mix(in srgb, var(--c) 26%, rgba(8,14,26,.7)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
    .bdot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    .bpt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    [data-wrap] .trow { display: contents; }
    [data-wrap] .trow > .bpill, [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; margin-top: 3px; }
    .banner[data-wrap] .trow > .bpill { max-width: calc(100cqw - 80px); }
    [data-dot] .bpill { padding: 0; background: none; }
    [data-dot] .bpt, [data-dot] .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    [data-dot] .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    [data-dot] .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    @container (max-width: 200px) {
      .bpill { padding: 0; background: none; }
      .bpt, .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
      .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    }
    ha-card.alone { padding-bottom: 0; }
    /* Narrower cards: the scene is drawn smaller (80 %, 62 %, then 45 %), its foot on the ground. */
    @container (max-width: 370px) { .banner { --sw: 140px; } }
    @container (max-width: 310px) { .banner { --sw: 108px; } }
    @container (max-width: 250px) { .banner { --sw: 78px; } }
    @media (prefers-reduced-motion: reduce) { .banner * { animation: none !important; } }
    .still * { animation: none !important; }
  `;
}

// The editor's fields every card has.
export const ilSelect = (i18n, lang, name, values, prefix = name) => ({ name, selector: { select: { mode: "dropdown", options: values.map((value) => ({ value, label: rcT(i18n, lang, `ed_${prefix}_${value}`) })) } } });
export const ilNumber = (name, min, max, unit) => ({ name, selector: { number: { min, max, step: 1, mode: "box", ...(unit ? { unit_of_measurement: unit } : {}) } } });
