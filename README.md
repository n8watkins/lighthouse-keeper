# Lighthouse Keeper

A 3D puzzle game at sea. Turn the mirrors so the lighthouse beam reaches every
boat before the storm hits.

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

- **150 levels in fifteen chapters.** The first chapter teaches the basics.
  The next thirteen each add something new, from mirrors set in stone to
  lighthouses you can turn, moon pools, sleeping serpents and rocks that come
  and go with the tide. The last one uses everything.
- **A different world for every level.** 25 places, 24 skies, 20 kinds of
  weather, 13 drawing styles and 24 pieces of music, mixed so that no two levels
  are the same. The storm at the end of the clock fits the weather, whether that
  is rain, snow, sand or a sky full of meteors.
- **Ports of the world:** every port is another place, another time and another
  way of drawing, with its own lighthouse, boats, people and music. Nine so far:
  Tomonoura in 1859 (woodblock), Santa Monica today (pop art), New York in 1930
  (poster), San Francisco in 1854 (engraving), Alexandria in 240 BC (mosaic),
  Dover in 1066 (embroidery), Singapore in 2219 (circuit board), Apia in 1895
  (bark cloth) and Cascais in 1868 (painted tiles). `?port=newyork` at the end of
  the address opens one directly. The others are `japan`, `santamonica`,
  `sanfrancisco`, `alexandria`, `dover`, `singapore`, `samoa` and `portugal`.
- **Tonight's storm:** one new level a day, the same for everybody.
- **The long watch:** night after night on one clock. Every night you win adds
  some time back.

Each level has three stars: one for lighting every boat, one for doing it with
half the clock left, and one for using the fewest turns.

Settings can turn the storm clock off, open every chapter at once, and switch to
simpler graphics for slower devices.

Nine of the 150:

<p>
<img src="docs/fair.jpg" width="32%" alt="The floating fair at night, with a moonlit rainbow over the big wheel">
<img src="docs/neon.jpg" width="32%" alt="Glowing giant mushrooms under northern lights, drawn in neon">
<img src="docs/comic.jpg" width="32%" alt="A sea of lava between volcanoes, drawn as a comic book">
<img src="docs/watercolour.jpg" width="32%" alt="Cherry blossom islands at dawn, painted in watercolour">
<img src="docs/pixels.jpg" width="32%" alt="Small planets and a rocket in a purple nebula, in chunky pixels">
<img src="docs/glass.jpg" width="32%" alt="Giant crystals on a violet sea made of stained glass">
<img src="docs/chalk.jpg" width="32%" alt="The harbour during an eclipse, drawn in chalk on a blackboard">
<img src="docs/ink.jpg" width="32%" alt="Desert islands before a sandstorm, drawn in ink">
<img src="docs/aurora.jpg" width="32%" alt="Icebergs in snowfall under green northern lights">
</p>

## Pieces

- **Mirrors** turn the beam. Tap to turn them.
- **Mirrors in stone** never turn.
- **Green glass** is a mirror that also lets light straight through, so it
  splits the beam in two.
- **Mirrors on a rope** all turn together.
- **Red and blue glass** colour the light. Painted boats only follow their own
  colour, and violet boats want both.
- **The whale** stops the light, and swims between two spots every time you turn
  something.
- **Fog** swallows the light after a few squares. Every mirror or glass it
  reaches sends it on again.
- **Signal fires** catch when light reaches them, and shine out on the other
  three sides.
- **Turning lamps** are lighthouses you can tap, too.
- **Moon pools** come in pairs. Light that goes down one comes up out of the
  other.
- **Serpents** are asleep. The level can't be won while there is light on one.
- **Clear stones** split plain light in two: red to the top or left, blue to the
  bottom or right.
- **Tide rocks** rise and sink with every turn.
- **Weathervane mirrors** can't be tapped. The wind flips them every time you
  turn something else.
- **Rocks** stop the light. So do lighthouses.
- **Boats** let light pass, so one beam can reach several.

## Adding a level

Levels are plain text maps in the `CHAPTERS` list in `index.html`, with a key to
the symbols just above it. Add one to a chapter and it appears in the game. Give
it a line in the `WORLDS` table, too: a place, a sky, a weather, a style and a
tune. Then check it:

```bash
node tests/levels.test.mjs
```

This solves every level with the game's own rules and checks that every world in
the table exists. It needs Node 20 or newer, and nothing else. `LK.check()` in
the browser console lists the same results for the levels.

## How it's made

There are no libraries and no picture or sound files. The models, the seas, the
weather and the instruments are all worked out in the browser, some of them while
the game loads and the rest when a level first needs them. The music builds as
the storm gets closer. The picture on the loading screen is the title's own
island, drawn once from the 3D scene and kept as flat shapes, so that it is there
right away.

## Fonts

The embedded lettering is a renamed subset of Londrina Solid and Alegreya Sans,
under the [SIL Open Font License 1.1](https://openfontlicense.org).
