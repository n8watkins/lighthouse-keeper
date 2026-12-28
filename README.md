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

- **70 levels in seven chapters.**
  Each chapter has its own thing to think about:
  1. Harbor Lights: follow the light.
  2. The Skerries: where the light must not go.
  3. Glass Reef: share the light out.
  4. The Old Nets: every pull does two things.
  5. Painted Water: the right color in the right order.
  6. Whale Road: count your turns.
  7. Twin Lights: two keepers, one plan.
- **Tonight's storm:** one new level a day, the same for everybody.
- **The long watch:** night after night on one clock. Every night you win adds
  some time back.

The levels get harder inside every chapter and from chapter to chapter.
Some mirrors start out right, so tapping all of them never works after the first few levels.

Each level has three stars: one for lighting every boat, one for doing it with half the clock left, and one for using the fewest turns.
A hint points at one mirror, and then the old keeper needs a while before the next one.
A level finished with help only earns the first star.
Settings can turn the storm clock off, and has simpler graphics for slower devices.

| Glass Reef | Painted Water | Twin Lights |
| --- | --- | --- |
| ![A level in green water, with the beam bouncing between mirrors around coral rocks](docs/reef.jpg) | ![A level in purple water, with rings of blue and red glass and a boat flying a red and a blue flag](docs/painted.jpg) | ![The last level, with two lighthouses, a shutter, a sleeping seal, and storm clouds closing in from every side](docs/storm.jpg) |

## Pieces

- **Mirrors** turn the beam. Tap to turn them.
- **Mirrors in stone** never turn.
- **Green glass** is a mirror that also lets light straight through, so it
  splits the beam in two.
- **Mirrors on a rope** all turn together.
- **Red and blue glass** color the light.
  Painted boats only follow their own color, and a boat with two flags needs red light and blue light.
- **Sleeping seals** need the dark.
  Light passes over them, but a level isn't won while a seal is awake.
- **The whale** stops the light, and swims between two spots every time a
  mirror turns.
- **The bell and the shutter:** a shutter stops the light until light from somewhere reaches the bell.
- **Rocks** stop the light.
- **Boats** let light pass, so one beam can reach several.

## Adding a level

Levels are plain text maps in the `CHAPTERS` list in `index.html`, with a key to the symbols just above it.
Add one to a chapter and it appears in the game.
Then run the tests, which need Node 20 or newer and nothing else:

```bash
node --test tests/levels.test.mjs
```

They solve every level with the game's own rules.
They also check that tapping every mirror once doesn't win, that always taking the turn that lights the most boats doesn't win either, that the clock leaves time to think, and that the levels keep getting harder.
The daily level and the long watch have to pass the same checks.

To see how hard each level is, and why:

```bash
node tests/difficulty.mjs
```

The number at the end of each line puts five things together: how many mirrors a careful player has to decide on, how many wrong ways come within one boat of the answer, how many mirrors serve two beams, how far off the obvious way ends up, and whether the whale can spoil a right answer.
`LK.check()` in the browser console lists the answers too.

## How it's made

There are no libraries and no picture or sound files. The models, the sea, the
weather and the instruments are all worked out in the browser while the game
loads. The music is eight short pieces, one for the title and one for each
chapter, and it builds as the storm gets closer.

## Fonts

The embedded lettering is a renamed subset of Londrina Solid and Alegreya Sans,
under the [SIL Open Font License 1.1](https://openfontlicense.org).
