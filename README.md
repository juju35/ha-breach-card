# ha-breach-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-breach-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-breach-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-breach-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-breach-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-breach-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-breach-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-breach-card)](https://github.com/juju35/ha-breach-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-breach-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/images/icon.svg" alt="Breach Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-breach-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://haveibeenpwned.com"><img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/images/haveibeenpwned.png" alt="Have I Been Pwned" height="48"></a>
</p>

An illustrated Lovelace card for **data breaches**: who is concerned in the family, what leaked, what to do about it, and the history — without ever showing an email address.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-breach-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Breaches](#screenshots) | `custom:breach-card` | A new breach first, with what leaked and the steps to take, then one line per address, and the history. |
| [Breaches mini](#breaches-mini) | `custom:breach-mini-card` | The new breaches, the steps left and the total, with a zoom to the full card. |

| A new breach | All clear |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-new.png" alt="A new breach" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-ok.png" alt="All clear" width="400"> |

## Features

- **New breach first**: its name, when it happened and when it was made public, how many accounts, and **what leaked** — password, bank details, identity papers, email, phone…
- **What to do**, step by step, from what leaked: change the password, change it where it was reused, turn on two-step sign-in, watch the bank statements, beware of messages. Tick the steps, then *Mark as handled* or *Remind me in a week*
- **On every device**: what is ticked is kept by Home Assistant with your user, so the phone and the computer agree
- **Addresses never shown**: each one has the name you give it, or a mask (`a•••@•••.com`)
- **One line per address**, a tap lists its breaches
- **History**, folded by default: the years of the breaches, one line per address, and the list
- **Illustrated header**: a study and its safe, closed with a green light when all is handled; open with its letters escaping when a breach is new; night with a dark theme
- **Mini card**, with a zoom to the full card in place
- Visual editor for both cards, light and dark themes, 22 languages, no external dependency

## Supported integrations

| | Integration | What the cards show |
|:---:|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/images/haveibeenpwned.png" alt="Have I Been Pwned" width="16"> | [Have I Been Pwned](https://www.home-assistant.io/integrations/haveibeenpwned/) (built in) | Every address set in it, found by itself: its breaches and the day each one was made public |

Any other sensor with the same attributes (`breach 1: "<title> <YYYY-MM-DD HH:MM:SS>"`…) can be named in `aliases`.

## Prerequisites

- Home Assistant 2024.8 or later
- The [Have I Been Pwned](https://www.home-assistant.io/integrations/haveibeenpwned/) integration, which needs a paid [API key](https://haveibeenpwned.com/API/Key)

```yaml
# configuration.yaml
sensor:
  - platform: haveibeenpwned
    api_key: !secret hibp_api_key
    email:
      - !secret my_email
```

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-breach-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-breach-card` — Type: **Dashboard**
3. Open **Breach Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-breach-card/ha-breach-card.js`.

### Manual

1. Download `ha-breach-card.js` and the `ha-breach-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-breach-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-breach-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

Every option is in the visual editor, except `aliases` and `only_aliases`. In YAML:

```yaml
# Every address found, masked
type: custom:breach-card

# With a name for each one
type: custom:breach-card
aliases:
  - entity: sensor.breaches_alex_example_com
    name: Me
  - entity: sensor.breaches_sam_example_com
    name: Teen
    icon: mdi:school

# The mini card
type: custom:breach-mini-card
```

| Option | Type | Default | Description |
|---|---|---|---|
| `aliases` | list | | YAML only: the addresses' `entity`, with a `name`, an `icon`, or `hide: true` |
| `only_aliases` | boolean | `false` | YAML only: show the addresses of `aliases` alone |
| `recent_days` | number | `90` | A breach made public longer ago counts as already handled |
| `details` | boolean | `true` | Show what leaked (see [How it works](#how-it-works)) |
| `history` | string | `folded` | The history: `folded`, `open` or `none` |
| `title` | string | `Data breaches` | Card title |
| `show_title` | boolean | `true` | Show the title |
| `show_subtitle` | boolean | `true` | The line under the title |
| `navigation_path` | string | | A tap on the header opens this dashboard path |
| `illustration` | boolean | `true` | The illustrated header (`false`: the classic header) |
| `illustration_theme` | string | `auto` | `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `animations` | boolean | `true` | The animations of the header. `false` stops everything that moves in this card, its transitions too |
| `zoom` | boolean | `true` | Mini card: the zoom button |
| `language` | string | Home Assistant's | Advanced: one of the [languages](#translations) |

Both cards take every option; the mini card uses the ones of its sections once zoomed in. Only `zoom` is its own.

Each item of `aliases` names an address:

| Key | Description |
|---|---|
| `entity` | The sensor of the address (`sensor.breaches_…`), or any sensor with the same attributes |
| `name` | The name shown in place of the mask |
| `icon` | Its icon |
| `hide` | `true`: left out |

### A notification when a breach is new

A card only shows while it is open: for a message on the phone, an automation next to it.

```yaml
automation:
  - alias: New data breach
    triggers:
      - trigger: state
        entity_id: sensor.breaches_alex_example_com
    conditions:
      - "{{ trigger.from_state.state | int(-1) >= 0 and trigger.to_state.state | int(0) > trigger.from_state.state | int(0) }}"
    actions:
      - action: notify.notify
        data:
          message: "An address is in a new data breach"
```

## Screenshots

| History | Narrow |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-history.png" alt="History" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-narrow.png" alt="Narrow" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-history-dark.png" alt="History, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-narrow-dark.png" alt="Narrow, dark" width="400"> |

| A new breach, dark | All clear, dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-new-dark.png" alt="A new breach, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-ok-dark.png" alt="All clear, dark" width="400"> |

### Animations

**Letters**: they leave the open safe while its light blinks. Still with `animations: false`, or when the system asks for reduced motion.

| Letters | Letters, dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-letters.gif" alt="Letters" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-letters-dark.gif" alt="Letters, dark" width="400"> |

### Breaches mini

The count of what is new, the steps left and the total. The button at the top right opens the full card in place; a second press folds it back.

| A new breach | All clear | Zoomed in |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-mini-new.png" alt="A new breach" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-mini-ok.png" alt="All clear" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-mini-zoom.png" alt="Zoomed in" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-mini-new-dark.png" alt="A new breach, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-mini-ok-dark.png" alt="All clear, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-breach-card/main/screenshots/breach-mini-zoom-dark.png" alt="Zoomed in, dark" width="320"> |

## How it works

- **Breaches**: read in the attributes of the integration's sensors (`breach 1`, `breach 2`…): the title and the day it was made public. The card never asks anything about an address by itself
- **What leaked**: the sensors do not say it. The browser asks haveibeenpwned.com for its **public list of all breaches**, the same file for everyone: no address, no key, no name of a breach is sent. It is kept a week in the browser, and only asked when a breach is to handle. With `details: false` nothing is asked, and the steps are those for a leaked password
- **New**: made public within `recent_days` days and not marked as handled
- **Ticked steps, handled, reminders**: kept in Home Assistant's own storage for your user (`frontend/set_user_data`), so another user of the house has their own
- **Privacy**: the names of the sensors hold the addresses. The card masks them and never opens the sensors' details, but they stay visible in Home Assistant's own pages
- **Source**: the data is from [Have I Been Pwned](https://haveibeenpwned.com), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); its link stays on the cards for that reason

## Development

```bash
npm install
npm run build        # stamps the version of package.json into dist/ha-breach-card.js
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests
npm run screenshots  # renders the cards with mock data into screenshots/ (and the GIFs, needs ffmpeg)
```

The source is split into ES modules under `src/shared/` (entry `src/shared/index.js`) and the card in `src/breach-card.js`; `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs them from. The screenshots are rendered by the **Screenshots** workflow on each pull request and committed to its branch by the screenshots bot.

### Releasing

1. Bump `version` in `package.json` and run `npm install` so that `package-lock.json` follows
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-breach-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `ha-breach-card.js` and its translation files

## Translations

The card's texts follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-breach-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
