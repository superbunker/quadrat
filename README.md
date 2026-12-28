# quadrat

Seeded generator of square cover art for sound files. A quadrat is the square frame ecologists drop on the ground to sample whatever falls inside it. Sibling to brutalism.

**Use it here: https://superbunker.github.io/quadrat/**

Or open `index.html` on your own computer. There is nothing to install.

- **Seed**: any text; capitals make no difference. **New** or the right arrow draws another; the left arrow goes back.
- **Grid** (or G): 12, 48 or 120 new seeds as thumbnails. Tap one to open it, and Back returns to the grid. The star in the corner keeps it. New deals another grid, Back returns to the last one. The style and palette menus apply to the whole grid.
- **Star** in the seed box (or S) stars the picture on show.
- **Winners** (or W): everything starred. Tap a star again to drop one. **All** exports the lot, one PNG each; press Stop to end early.
- **Breed**: in Winners, press Breed (or B) and tap two pictures. You get a grid of their children, both parents first. Most have one drawing laid through the other; the rest swap crossings, layering, colors, crops or shapes. Children can be starred, mutated and bred again. A child's seed spells out both parents, as `[seed / style / palette] x [seed / style / palette] 12`, so it can be long.
- **Image**: in Winners, press Image (or drop or paste a picture) to add one of your own. It is redrawn in the palette's inks and becomes a winner, so Breed can mix it with a drawing. Some of the original always aims to stay readable. The picture never leaves your device: the browser keeps a small grey copy, and the seed holds only its name and a code made from the file, as `@coffee eeef2f14`. On another device such a seed draws a crossed box until the same file is added there. Safari may clear a site's storage after a week without a visit, so keep the originals. Pictures no winner has used for a month are dropped.
- **Copy** puts the winners on the clipboard as `seed, style, palette` lines. Paste such a list while Winners is open to bring it back. Winners live in this browser only, so the copied list is the backup.
- **Clear** empties the winners, after a second tap to be sure. While the list is empty the button is **Undo**, which brings the last cleared list back.
- **Mutate** (or M): a grid of relatives of the picture on show. Each has one or two things thrown out and started again: its shapes, the crop, what it is crossed with, what is laid over it, or its whole style. One in nine only drifts. Every thumbnail has a mutate icon in its left corner, so you can keep breeding. **Mutate** in a family grid deals another litter; Back returns to the one before. A relative's seed is its parent's plus `alt` and a number, so it can be starred, linked and exported like any other.
- **Style**: the seed decides, or pick Plate (engineering diagrams), Chart (topographic, weather and sea charts, tremors, counts, cores), Specimen (radiolaria, plants, and insect anatomy: joints, mouthparts, eyes, feet), Vista (architecture where it should not be), Spiro (fine line, some of it growing pores and spines) or Freakout (liquid bands).
- **Palette**: `?` lets the seed decide. The first seven are dry (paper stock and one good ink) and come up about four times in five.
- **Finish**: Print, Flat, Copier (a copy of a copy), two color copiers (swap prints each color in the wrong toner; slab boils the picture down to a few huge masses, one of them enlarged and turned, sometimes from a relative), Coarse (one screen of very large dots) or Edges (only where something changes). Pixels only. It is a setting, not part of a star, so the winners can all be tried in each.
- **Size**: 3000 x 3000 PNG by default (10 inches at 300 dpi). 1200 is quick; 6000 is for extremes. Each size is drawn afresh, never enlarged.
- **SVG**, in the same menu: flat color, no finish, one layer for each part of the picture (Sky, Sun, Land, Building, Curves 1 and so on). Works for a single picture or for all the winners.
- The recipe is in the address after `#`, so a picture can be bookmarked.

## Tracing a cover back
Drop a saved PNG or SVG on the page, or add it with **Image** in Winners. One file opens as its seed, style, palette and finish; several at once join the winners. The recipe is read from inside the file, or from the filename if an app has stripped it out. A file from version 0.9 or 0.9.1 opens on the 0.9.1 page. Versions before 0.9, and 0.10 itself, drew things differently, so those open but will not match.
The filename holds seed, style, palette and generator version. Past 90 letters the seed is cut short there and given a code. The PNG's Description field, and the SVG's `desc`, always hold the whole recipe.
A seed gives the same picture only for as long as the generator is unchanged, so raise `VERSION` in the engine whenever a change alters old seeds. Earlier versions are in git, and version 0.9.1 is still running at https://superbunker.github.io/quadrat/0.9.1/ for pictures starred before the shapes changed. It has Breed too, and draws old seeds as it always did. Both pages share one list of winners.

## Changing it
Edit the pieces in `src`, then run `python3 src/build.py` to make `index.html`. Do not edit `index.html` itself. `src/exact.py` compares two builds and says whether any picture changed, so a tidy-up can be proved harmless. The 0.9.1 page is a finished file with no pieces here.

## How it works
- Planning a picture is slow and printing it is quick. Each core remembers its last few plans, and the page keeps finished thumbnails (`shelf`), so nothing is drawn twice without a reason.
- The `engine` script block makes the picture and knows nothing about the page; the block after it runs the page.
- Everything is drawn in a unit square, so preview and export are the same drawing at different sizes.
- Drawing goes onto separate ink plates (key plus four colours), then `print` lays them on paper with slight misregistration and grain.
- `invent` makes the shapes. Each seed builds one solid by lumping, carving, folding or boring, and Plate, Specimen and Freakout draw slices of it, so the shapes in a picture are related. `inventions` and `growths` are the ways of drawing it.
- Lines have a weight on paper, not in the drawing: `finer` keeps them thin however close the crop is. Each seed has its own weight. Previews thicken the finest lines a little so they can be seen.
- The last digit of a relative's number says what was thrown out. See `RESET`.
- `breed` decides which parent each part of a child comes from. A part is one of `GENES`, and each gene is a stream of chance borrowed whole from a parent, so a child's inherited parts match the parent's exactly.
- `photo.js` handles your own pictures. `opening` finds the busiest square, removes grain and turns the tones into flat regions; `portrait` adds lines to make up the difference between a flat tone and the picture; `sitting` mixes one with a drawing in one of six ways, and `plain` scores how well the picture still reads, trying another way when it does not.
- Vista's buildings come from three places: a lathe (`turned`, a random outline spun round), a chisel (`carved`, one solid and one kind of cut), and seven drawn by hand. `STAGES` then decides whether the thing stands, floats, hangs from a ceiling, sits on a small planet, recedes in a row, fills the frame, is reflected in water, or is seen from inside a cave.
- Spiro favors many fine copies of one curve, each turned a little further, because the folds are where the beauty is. Line and ground always come from opposite halves of the palette, and rings are kept from filling in.
- The rule of the house: draw it completely straight, then break one thing and do not mention it. `overlay` does the breaking for any style, about one picture in three: the picture is laid over itself, turned. `cross` joins two styles in about two pictures in five: one over, behind or inside the other.
- `look` decides how close to stand: the whole thing, a detail at up to about 4x, or a detail repeated. More than half are the whole thing. `busy` finds a spot worth looking at, and sometimes settles for a quiet one. `VIEWS` sets the odds for each style.
- `styles.plate`, `styles.chart`, `styles.specimen`, `styles.vista`, `styles.spiro` and `styles.freakout` each return a list of drawing steps. Vista can borrow a Freakout sky or a Spiro sun.

## How the SVG is made
`svg(spec)` replays the same drawing steps with a pen that writes shapes instead of pixels. Long runs of points become smooth curves. Liquid, melt, swirl, kaleidoscope and checkerboard pictures have no shapes to begin with, so their color bands are traced. `part('Name')` in a style names the layer for the steps after it.

## Next phase: sound
`Quadrat.plan({ seed, style, palette, traits })` accepts `traits` of `energy`, `density` and `weight`, each 0 to 1.
The seed sets them for now. A sound file can supply them later without changes to the styles.
