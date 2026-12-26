# covers

Seeded generator of square cover art for sound files. Sibling to brutalism.

Open `index.html`. There is nothing to install.

- **Seed**: any text; capitals make no difference. **New** or the right arrow draws another; the left arrow goes back.
- **Grid** (or G): twelve new seeds at thumbnail size. Click one to open it. With the grid open, New deals twelve more.
- **Style**: the seed decides, or pick Vista, Spiro or Freakout.
- **Palette**: `?` lets the seed decide.
- **1200** saves the preview. **6000** redraws the same picture at 6000 x 6000 and saves that, marked 300 dpi (20 inches).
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
- `styles.vista`, `styles.spiro` and `styles.freakout` each return a list of drawing steps. Vista can borrow a Freakout sky or a Spiro sun.

## Next phase: sound
`Covers.plan({ seed, style, palette, traits })` accepts `traits` of `energy`, `density` and `weight`, each 0 to 1.
The seed sets them for now. A sound file can supply them later without changes to the styles.
