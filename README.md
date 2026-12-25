# Lighthouse Keeper

A 3D puzzle game on a night-time sea. Turn the mirrors so the lighthouse beam
reaches every boat before the storm hits.

![The title screen: a red and white lighthouse on a small island at night, with its beam sweeping over the sea and fishing boats around it](docs/title.jpg)

## Play

**Play it at [lighthousekeeper.n8builds.dev](https://lighthousekeeper.n8builds.dev).**

Or open `index.html` in a browser. The whole game is that one file: there is
nothing to install or build, and it works offline. It needs WebGL 2, which
current browsers have.

- **Mouse or touch:** tap a mirror to turn it.
- **Keyboard:** arrow keys move between mirrors, Enter or Space turns one. Esc
  pauses, R starts the level again and H gives a hint.

Progress is saved in the browser.

## What's in it

- **70 levels in seven chapters.** Each chapter after the first adds something
  new: mirrors set in stone, glass that splits the light, mirrors tied together
  with rope, painted glass, a whale, and a second lighthouse.
- **Tonight's storm:** one new level a day, the same for everybody.
- **The long watch:** night after night on one clock. Every night you win adds
  some time back.

Each level has three stars: one for lighting every boat, one for doing it with
half the clock left, and one for using the fewest turns. Settings can turn the
storm clock off, and has simpler graphics for slower devices.

| Glass Reef | Painted Water | Twin Lights |
| --- | --- | --- |
| ![A level in green water, with the beam bouncing between mirrors around coral rocks](docs/reef.jpg) | ![A level in purple water, with paper lanterns floating around it and a ring of red glass](docs/painted.jpg) | ![The last level, with two lighthouses, lightning, and storm clouds closing in from every side](docs/storm.jpg) |

## Pieces

- **Mirrors** turn the beam. Tap to turn them.
- **Mirrors in stone** never turn.
- **Green glass** is a mirror that also lets light straight through, so it
  splits the beam in two.
- **Mirrors on a rope** all turn together.
- **Red and blue glass** colour the light. Painted boats only follow their own
  colour.
- **The whale** stops the light, and swims between two spots every time a
  mirror turns.
- **Rocks** stop the light.
- **Boats** let light pass, so one beam can reach several.

## Adding a level

Levels are plain text maps in the `CHAPTERS` list in `index.html`, with a key to
the symbols just above it. Add one to a chapter and it appears in the game. Then
check that it can be solved:

```bash
node tests/levels.test.mjs
```

This solves every level with the game's own rules. It needs Node 20 or newer,
and nothing else. `LK.check()` in the browser console lists the same results
for the levels.

## How it's made

There are no libraries and no picture or sound files. The models, the sea, the
weather and the instruments are all worked out in the browser while the game
loads. The music is eight short pieces, one for the title and one for each
chapter, and it builds as the storm gets closer.

## Fonts

The embedded lettering is a renamed subset of Londrina Solid and Alegreya Sans,
under the [SIL Open Font License 1.1](https://openfontlicense.org).
