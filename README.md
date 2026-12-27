# quadrat

Seeded generator of square cover art for sound files. A quadrat is the square frame ecologists drop on the ground to sample whatever falls inside it. Sibling to brutalism.

**Use it here: https://superbunker.github.io/quadrat/**

Or open `index.html` on your own computer. There is nothing to install.

- **Seed**: any text; capitals make no difference. **New** or the right arrow draws another; the left arrow goes back.
- **Grid** (or G): 12, 48 or 120 new seeds as thumbnails. Tap one to open it, and Back returns to the grid. The star in the corner keeps it. New deals another grid, Back returns to the last one. The style and palette menus apply to the whole grid.
- **Star** in the seed box (or S) stars the picture on show.
- **Winners** (or W): everything starred. Tap a star again to drop one. **All** exports the lot, one PNG each; press Stop to end early.
- **Copy** puts the winners on the clipboard as `seed, style, palette` lines. Paste such a list while Winners is open to bring it back. Winners live in this browser only, so the copied list is the backup.
- **Mutate** (or M): a grid of relatives of the picture on show, near ones first, wild ones last. Every thumbnail has a mutate icon in its left corner, so you can keep breeding. **Mutate** in a family grid deals another litter; Back returns to the one before. A relative's seed is its parent's plus `alt` and a number, so it can be starred, linked and exported like any other.
- **Style**: the seed decides, or pick Plate (engineering diagrams), Chart (topographic, weather and sea charts, tremors, counts, cores), Specimen (radiolaria, plants, and insect anatomy: joints, mouthparts, eyes, feet), Vista (architecture where it should not be), Spiro (fine line, some of it growing pores and spines) or Freakout (liquid bands).
- **Palette**: `?` lets the seed decide. The first seven are dry (paper stock and one good ink) and come up about four times in five.
- **Finish**: Print, Flat, Copier (a copy of a copy), Coarse (one screen of very large dots) or Edges (only where something changes). Pixels only. It is a setting, not part of a star, so the winners can all be tried in each.
- **Size**: 3000 x 3000 PNG by default (10 inches at 300 dpi). 1200 is quick; 6000 is for extremes. Each size is drawn afresh, never enlarged.
- **SVG**, in the same menu: flat color, no finish, one layer for each part of the picture (Sky, Sun, Land, Building, Curves 1 and so on). Works for a single picture or for all the winners.
- The recipe is in the address after `#`, so a picture can be bookmarked.

## Tracing a cover back
The filename holds seed, style, palette and generator version. The PNG's Description field holds the same.
A seed gives the same picture only for as long as the generator is unchanged, so raise `VERSION` in the engine whenever a change alters old seeds. Earlier versions are in git.

## How it works
- The `engine` script block makes the picture and knows nothing about the page; the block after it runs the page.
- Everything is drawn in a unit square, so preview and export are the same drawing at different sizes.
- Drawing goes onto separate ink plates (key plus four colours), then `print` lays them on paper with slight misregistration and grain.
- Vista's buildings come from three places: a lathe (`turned`, a random outline spun round), a chisel (`carved`, one solid and one kind of cut), and seven drawn by hand. `STAGES` then decides whether the thing stands, floats, hangs from a ceiling, sits on a small planet, recedes in a row, fills the frame, is reflected in water, or is seen from inside a cave.
- Spiro favors many fine copies of one curve, each turned a little further, because the folds are where the beauty is. Line and ground always come from opposite halves of the palette, and rings are kept from filling in.
- The rule of the house: draw it completely straight, then break one thing and do not mention it. `overlay` does the breaking for any style, about two pictures in five: the picture is laid over itself, turned. `cross` joins two styles in about one picture in three: one over, behind or inside the other.
- `look` decides how close to stand: the whole thing, a detail at up to 9x, or a detail repeated. `busy` finds a spot worth looking at. `VIEWS` sets the odds for each style.
- `styles.plate`, `styles.chart`, `styles.specimen`, `styles.vista`, `styles.spiro` and `styles.freakout` each return a list of drawing steps. Vista can borrow a Freakout sky or a Spiro sun.

## How the SVG is made
`svg(spec)` replays the same drawing steps with a pen that writes shapes instead of pixels. Long runs of points become smooth curves. Liquid, melt, swirl, kaleidoscope and checkerboard pictures have no shapes to begin with, so their color bands are traced. `part('Name')` in a style names the layer for the steps after it.

## Next phase: sound
`Quadrat.plan({ seed, style, palette, traits })` accepts `traits` of `energy`, `density` and `weight`, each 0 to 1.
The seed sets them for now. A sound file can supply them later without changes to the styles.
