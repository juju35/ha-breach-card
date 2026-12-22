// The mock data of the screenshots and animations: four addresses, their breaches (none is real), the user's own notes
// and the public list. The clock is fixed, so that a capture only changes when the card does.
const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 5, 20, 16, 12).getTime();
const two = (n) => String(n).padStart(2, "0");

const PEOPLE = [
  ["me", "Me", "mdi:account", [["Photo Share", 2016], ["Old Forum", 2018], ["Travel Club", 2019], ["Music Box", 2020], ["Job Board", 2021], ["Online Shop", 2024]]],
  ["partner", "Partner", "mdi:account-heart", [["Old Forum", 2018], ["Travel Club", 2019], ["Recipe Book", 2021], ["Garden Store", 2023]]],
  ["teen", "Teen", "mdi:school", [["Game Portal", 2024]]],
  ["shared", "Shared mailbox", "mdi:email-multiple", [["Travel Club", 2019]]],
];
const NEW = "Fitness App";
const CATALOGUE = [{ Title: NEW, BreachDate: "2026-06-03", PwnCount: 4200000, DataClasses: ["Email addresses", "Passwords", "Dates of birth", "Phone numbers"] }];

// `scene`: new (a breach to handle, one step done), ok (all handled).
export const setup = (s) => {
  const states = {};
  for (const [id, , , list] of PEOPLE) {
    const rows = list.map(([title, year]) => [title, new Date(year, 4, 12, 9, 30).getTime()]);
    if (s.scene === "new" && id === "teen") rows.push([NEW, NOW - DAY]);
    const text = (t) => {
      const d = new Date(t);
      return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:00`;
    };
    states[`sensor.breaches_${id}`] = {
      entity_id: `sensor.breaches_${id}`,
      state: String(rows.length),
      attributes: { friendly_name: `Breaches ${id}@example.com`, attribution: "Data provided by Have I Been Pwned (HIBP)", ...Object.fromEntries(rows.map(([title, t], i) => [`breach ${i + 1}`, `${title} ${text(t)}`])) },
    };
  }
  return {
    hass: { language: "en", locale: { language: "en", time_format: "24" }, config: {}, areas: {}, devices: {}, entities: {}, states },
    config: { aliases: PEOPLE.map(([id, name, icon]) => ({ entity: `sensor.breaches_${id}`, name, icon })), ...s.config },
    open: s.open,
  };
};

export const pageScript = () => `(() => {
  const N = ${NOW};
  const R = Date;
  window.Date = class extends R {
    constructor(...a) { super(...(a.length ? a : [N])); }
    static now() { return N; }
  };
  window.fetch = async () => ({ ok: true, json: async () => (${JSON.stringify(CATALOGUE)}) });
  const stored = { "sensor.breaches_teen|${NEW}": { steps: ["password"] } };
  window.__ws = async (msg) => (msg.type === "frontend/get_user_data" ? { value: stored } : null);
})();`;
