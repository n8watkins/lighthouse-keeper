# Lighthouse Keeper

A 3D puzzle game at sea. Turn the mirrors so the lighthouse beam reaches every
boat before the storm hits.

![The title screen: a red and white lighthouse on a small island at night, with its beam sweeping over the sea and fishing boats around it](docs/title.jpg)

## Play

**Play it at [lighthousekeeper.n8builds.dev](https://lighthousekeeper.n8builds.dev).**

Or open `index.html` in a browser. The whole game is that one file: there is
nothing to install or build, and it works offline, with the music it writes
for itself. The recordings in `music/` play when the game is served by a web
server. It needs WebGL 2, which current browsers have.

- **Mouse or touch:** tap a mirror to turn it.
- **Keyboard:** arrow keys move between mirrors, Enter or Space turns one. Esc
  pauses, R starts the level again and H gives a hint.

Progress is saved in the browser.

## What's in it

- **150 levels in fifteen chapters.**
  The first seven get harder all the way to the great storm, and each has its own thing to think about:
  1. Harbor Lights: follow the light.
  2. The Skerries: where the light must not go.
  3. Glass Reef: share the light out.
  4. The Old Nets: every pull does two things.
  5. Painted Water: the right color in the right order.
  6. Whale Road: count your turns.
  7. Twin Lights: two keepers, one plan.

  After the storm come seven chapters with a new piece each: fog, lighthouses you can turn, moon pools, sleeping serpents, clear stones, tide rocks and weathervanes.
  Each of them starts easy again.
  The last chapter uses everything.
- **A different world for every level.**
  25 places, 24 skies, 20 kinds of weather, 13 drawing styles and 19 recordings, mixed so that no two levels are the same.
  Two levels in a row never share a place, a sky, a weather, a style or a kind of music.
  The storm at the end of the clock fits the weather, whether that is rain, snow, sand or a sky full of meteors.
- **Music that does not stop:** every place has a playlist of string quartets, solo piano, orchestra or Swedish folk fiddle that goes round for as long as you stay.
  The recordings are public domain, and [music/CREDITS.md](music/CREDITS.md) says who played what and where each one came from.
- **Ports of the world:** every port is another place, another time and another way of drawing, with its own lighthouse, boats, people and music.
  Nine so far: Tomonoura in 1859 (woodblock), Santa Monica today (pop art), New York in 1930 (poster), San Francisco in 1854 (engraving), Alexandria in 240 BC (mosaic), Dover in 1066 (embroidery), Singapore in 2219 (circuit board), Apia in 1895 (bark cloth) and Cascais in 1868 (painted tiles).
  Each one is played on the chart of a level from the first seven chapters.
  `?port=newyork` at the end of the address opens one directly.
  The others are `japan`, `santamonica`, `sanfrancisco`, `alexandria`, `dover`, `singapore`, `samoa` and `portugal`.
- **Grand harbors:** one large puzzle on four shores that you travel between.
  Every shore has a lamp for the ship in the middle, and the light for each lamp comes from another shore, so none of them can be solved alone.
  There is no clock, and the harbor is kept as you left it.
  The first is New York in 1935 (travel poster): mirrors, colored glass and a drawbridge at the Battery, mirrors on rails in Brooklyn, a revolving stage in Midtown, and splitting glass with a powerhouse at Liberty Island.
  `?harbor=newyork` opens it directly.
- **Tonight's storm:** one new level a day, the same for everybody.
- **The long watch:** night after night on one clock. Every night you win adds
  some time back.

The levels get harder inside every chapter.
Some mirrors start out right, so tapping all of them never works after the first few levels.

Each level has three stars: one for lighting every boat, one for doing it with half the clock left, and one for using the fewest turns.
A hint points at one mirror, and then the old keeper needs a while before the next one.
A level finished with help only earns the first star.

Settings can turn the storm clock off, open every chapter at once, and switch to simpler graphics for slower devices.

Nine of the 150:

<p>
<img src="docs/fair.jpg" width="32%" alt="The floating fair at night, with a moonlit rainbow over the big wheel, painted in oils">
<img src="docs/neon.jpg" width="32%" alt="Glowing giant mushrooms under northern lights, drawn in neon">
<img src="docs/comic.jpg" width="32%" alt="A sea of lava between volcanoes, drawn as a comic book">
<img src="docs/watercolour.jpg" width="32%" alt="Cherry blossom islands at dawn, painted in watercolor">
<img src="docs/pixels.jpg" width="32%" alt="Small planets and a rocket in a purple nebula, in chunky pixels">
<img src="docs/glass.jpg" width="32%" alt="Giant crystals on a violet sea made of stained glass">
<img src="docs/chalk.jpg" width="32%" alt="The harbor during an eclipse, drawn in chalk on a blackboard">
<img src="docs/ink.jpg" width="32%" alt="Desert islands before a sandstorm, drawn in ink">
<img src="docs/aurora.jpg" width="32%" alt="Icebergs in snowfall under green northern lights">
</p>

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
- **The whale** stops the light, and swims between two spots every time you turn something.
- **The bell and the shutter:** a shutter stops the light until light from somewhere reaches the bell.
- **Fog** swallows the light after a few squares.
  Every mirror or glass it reaches sends it on again.
- **Signal fires** catch when light reaches them, and shine out on the other three sides.
- **Turning lamps** are lighthouses you can tap, too.
- **Moon pools** come in pairs.
  Light that goes down one comes up out of the other.
- **Serpents** are the seals of the later chapters: asleep, and best left that way.
- **Clear stones** split plain light in two: red to the top or left, blue to the bottom or right.
- **Tide rocks** rise and sink with every turn.
- **Weathervane mirrors** can't be tapped.
  The wind flips them every time you turn something else.
- **Rocks** stop the light. So do lighthouses.
- **Boats** let light pass, so one beam can reach several.

## Adding a level

Levels are plain text maps in the `CHAPTERS` list in `index.html`, with a key to the symbols just above it.
Add one to a chapter and it appears in the game.
Give it a line in the `WORLDS` table, too: a place, a sky, a weather, a style and a tune.
Then run the tests, which need Node 20 or newer and nothing else:

```bash
node --test tests/levels.test.mjs
```

They solve every level with the game's own rules, and check that every world in the table exists and looks different from the one next door.
They also check that tapping every mirror once doesn't win, that always taking the turn that lights the most boats doesn't win either, that the clock leaves time to think, and that the first seven chapters keep getting harder.
The daily level and the long watch have to pass the same checks.

A new place needs music too: give it a line in the `PLACE_MUSIC` table, and run `node --test tests/music.test.mjs`.

To see how hard each level is, and why:

```bash
node tests/difficulty.mjs
```

The number at the end of each line puts five things together: how many mirrors a careful player has to decide on, how many wrong ways come within one boat of the answer, how many mirrors serve two beams, how far off the obvious way ends up, and whether the whale, the tide or the wind can spoil a right answer.
`LK.check()` in the browser console lists the answers too.

## How it's made

There are no libraries and no picture files. The models, the seas, the weather,
the sound effects and the instruments are all worked out in the browser, some of
them while the game loads and the rest when a level first needs them. The picture
on the loading screen is the title's own island, drawn once from the 3D scene and
kept as flat shapes, so that it is there right away.

The music is the recordings in `music/`, credited in
[music/CREDITS.md](music/CREDITS.md). Nothing is fetched before the first tap or
while the music slider is at nothing. A piece is fetched whole, and only the one
playing and the one after it are kept. If no recording can be had, as when
`index.html` is opened from a folder, the game plays the music it writes for
itself, which builds as the storm gets closer.

## Fonts

The embedded lettering is a renamed subset of Londrina Solid and Alegreya Sans,
under the [SIL Open Font License 1.1](https://openfontlicense.org).
