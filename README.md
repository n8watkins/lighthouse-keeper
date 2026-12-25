# Lighthouse Keeper

A short puzzle game in eight levels, played on a night-time sea chart. Tap the
mirrors to turn them so the lighthouse beam reaches every boat before the storm
hits.

## Play

**Play it at [lighthousekeeper.n8builds.dev](https://lighthousekeeper.n8builds.dev).**

Or open `index.html` in a browser. The whole game is that one file: there is
nothing to install or build, and it works offline.

- **Mouse or touch:** tap a mirror to flip it.
- **Keyboard:** arrow keys move between mirrors, Enter or Space flips one.

Progress is saved in the browser.

## Pieces

- **Mirrors** turn the beam. Tap to flip.
- **Fixed mirrors**, bolted to stone, never turn.
- **Splitters**, in green glass, send light straight on and to one side.
- **Rocks** stop the light.
- **Boats** let light pass, so one beam can reach several.

## Adding a level

Levels are plain text maps in the `LEVELS` list in `index.html`, with a key to
the symbols just above it. After adding one, run `LK.check()` in the browser
console to confirm that it can be solved.

## Fonts

The embedded lettering is a renamed subset of Londrina Solid and Alegreya Sans,
under the [SIL Open Font License 1.1](https://openfontlicense.org).
