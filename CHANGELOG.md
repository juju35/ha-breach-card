# Changelog

## 1.0.3 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.0.2 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- On the mini card, the status pill is placed with the zoom button counted in: it no longer changes place after a drawing.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.0.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.0.0 - 2026-12-22

### Features
- **Breach Card** (`custom:breach-card`): the data breaches of the family's addresses, from Have I Been Pwned. A new breach comes first, with **what leaked** and the **steps to take**, to tick one by one; then *Mark as handled* or *Remind me in a week*, kept by Home Assistant on every device.
- **Addresses never shown**: a name for each one, or a mask.
- **History**, foldable: the years of the breaches, one line per address, and the list.
- **Illustrated header**: a study and its safe, closed when all is handled, open with its letters escaping when a breach is new; night with a dark theme.
- **Breach Mini Card** (`custom:breach-mini-card`): the new breaches, the steps left and the total, with a zoom to the full card.
- Visual editor for both cards, light and dark themes, 22 languages.
