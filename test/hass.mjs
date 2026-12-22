// A mock Home Assistant with the built-in Have I Been Pwned sensors, and callWS keeping the user's own data.
export const NOW = new Date(2026, 5, 20, 16, 12).getTime();
export const DAY = 24 * 60 * 60 * 1000;
const two = (n) => String(n).padStart(2, "0");
export const stamp = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:00`;
};

// `breaches`: [[title, days ago]…]
export const sensor = (id, address, breaches, state = String(breaches.length)) => ({
  entity_id: id,
  state,
  attributes: {
    friendly_name: `Breaches ${address}`,
    unit_of_measurement: "Breaches",
    attribution: "Data provided by Have I Been Pwned (HIBP)",
    ...Object.fromEntries(breaches.map(([title, ago], i) => [`breach ${i + 1}`, `${title} ${stamp(NOW - ago * DAY)}`])),
  },
});

export const SENSORS = [
  sensor("sensor.breaches_alex_example_com", "alex@example.com", [["Old Forum", 1200], ["Online Shop", 700]]),
  sensor("sensor.breaches_sam_example_com", "sam@example.com", [["Fitness App", 2], ["Old Forum", 1200]]),
];

export const makeHass = ({ sensors = SENSORS, stored = {}, fail = false, ...overrides } = {}) => {
  const hass = {
    language: "en",
    locale: { language: "en", time_format: "24" },
    config: {},
    themes: { darkMode: false },
    areas: {},
    devices: {},
    entities: {},
    states: Object.fromEntries(sensors.map((s) => [s.entity_id, s])),
    ws: [],
    stored,
    callService() {},
    ...overrides,
  };
  hass.callWS = async (msg) => {
    hass.ws.push(msg);
    if (fail) throw new Error("no answer");
    if (msg.type === "frontend/get_user_data") return { value: hass.stored[msg.key] ?? null };
    if (msg.type === "frontend/set_user_data") hass.stored[msg.key] = msg.value;
    return null;
  };
  return hass;
};
