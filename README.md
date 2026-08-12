# Triple C Makeup Artistry — website

A single-page site for a mother-and-daughter beauty and styling team. Static HTML,
CSS and vanilla JavaScript — no build step, no framework, no dependencies. Drop the
folder on any host and it runs.

---

## Running it

Open `index.html` directly, or serve the folder (recommended, so the video and fonts
load exactly as they will in production):

```bash
python -m http.server 5173
```

Then visit <http://localhost:5173>.

---

## What's in the folder

```
index.html                  the whole page
assets/css/style.css        design system + all layout
assets/js/main.js           scroll effects, menu, accordion, booking form
assets/video/               hero clips (wide + portrait, mp4 + webm)
assets/img/                 logo, posters, look-book crops, flyer, favicon
FLyer.jpg, logo.jpg,        original brand files, untouched
Landing page*.png,
Landing page video.mp4
```

---

## Brand

Colour and type were sampled directly from the logo and flyer.

| Token | Value | Where it came from |
|---|---|---|
| `--plum` | `#4A2027` | flyer headline ink |
| `--plum-soft` | `#6A3B44` | body copy |
| `--mauve` | `#754D68` | the purple in "Makeup" on the logo |
| `--gold` | `#A9705F` | rose-gold script on the flyer |
| `--rose` / `--blush` | `#C68F86` / `#E4BBB4` | flyer icon circles, petals |
| `--cream` / `--paper` | `#FCF4F2` / `#FEF8F6` | flyer background wash |

Type: **Cormorant Garamond** (display), **Jost** (UI/body — closest free match to the
logo's Century Gothic feel), **Parisienne** (script accents, echoing the logo).
Loaded from Google Fonts; system fallbacks are declared for all three.

---

## The hero video

The supplied clip needed three things done to it, all scripted with `ffmpeg`:

1. **The white sparkle watermark** in the bottom-right corner was removed with the
   `delogo` filter, which rebuilds that patch from the surrounding pixels. Against the
   soft bokeh there it is undetectable.
2. **The loop was made seamless.** The original hard-cuts back to the start. The last
   1.2s now cross-fades into the frame the clip begins on, so it cycles without a jump.
3. **A portrait cut was produced for phones** — a 9:16 crop centred on the face rather
   than a squeezed letterbox of the wide clip.

Both cuts ship as MP4 (H.264) and WebM (VP9); the whole hero is ~0.6–1.4 MB depending
on which the browser picks.

Browsers **ignore the `media` attribute on `<video><source>`** — it only works inside
`<picture>`. So the portrait/wide choice is made by a short inline script directly under
the `<video>` in `index.html`, which also calls `load()` (resource selection has already
committed by that point). `main.js` re-runs the same swap if the viewport crosses the
breakpoint. The condition is `(max-width: 760px) and (max-aspect-ratio: 2/3)` — deliberately
aligned with the mobile hero layout breakpoint, so a portrait tablet gets the wide cut
rather than a hugely zoomed phone crop. **If you change it, change it in all three places**
(the inline script, `main.js`, and the poster `<link rel="preload">`) — it's flagged in
a comment in each.

To regenerate the clips from a new source video:

```bash
ffmpeg -i source.mp4 -filter_complex "[0:v]delogo=x=1206:y=634:w=56:h=58[d];[d]split[a][b];[a]trim=start=1.2,setpts=PTS-STARTPTS[v1];[b]trim=start=0:end=1.2,setpts=PTS-STARTPTS[v2];[v1][v2]xfade=transition=fade:duration=1.2:offset=7.6[o]" -map "[o]" -an -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p master.mp4
```

```bash
ffmpeg -i master.mp4 -vf "crop=405:720:466:0,scale=608:1080:flags=lanczos" -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart -an assets/video/hero-mobile.mp4
```

---

## The booking form

There is no backend. On submit the form validates, then builds a filled-in message and
hands it off — either to WhatsApp (`wa.me`) or to the visitor's mail app (`mailto:`),
depending on which button they press. Nothing is stored or transmitted by the site
itself, which is what the note under the form says.

If you later want enquiries to arrive as email without the visitor's mail app opening,
add a form backend (Formspree, Netlify Forms, Basin) — point the `<form>` at it and
remove the `e.preventDefault()` in the submit handler in `main.js`.

---

## Before it goes live

- [ ] **Set the real domain** in the `<link rel="canonical">` and `og:image` tags at the
      top of `index.html`. `og:image` should be an absolute URL for social previews to work.
- [ ] **Confirm the FAQ answers** with the client. They're written to be safe — no prices,
      no deposit terms, no turnaround promises — but the wording on travel, trials and
      group bookings should be theirs.
- [ ] **Add real portfolio photos.** The look-book images are crops of the supplied
      brand imagery, not client work. Swap `assets/img/look-0*.jpg` for real before/afters
      when they're available — the grid takes any mix of portrait and landscape.
- [ ] **Consider adding reviews.** There's no testimonials section, deliberately: writing
      fake ones onto a live business site isn't something to ship. Once there are real
      ones, the natural home is between the look book and the FAQ.

---

## Notes for whoever picks this up next

- **Reveals are geometry-based, not `IntersectionObserver`.** An element clipped by
  `clip-path` (the mask reveal on images) can fail to report an intersection, and a hash
  jump can skip a section without ever producing an intersecting frame — either way that
  content would stay invisible permanently. A rect test can't get stuck. See the comment
  in `main.js`.
- **`is-in` is owned by the reveal system and is only ever added.** The scroll-progress
  dots on the process timeline use `is-live` for exactly this reason — anything that needs
  to toggle on *and off* with scroll position needs its own class.
- `prefers-reduced-motion` is honoured throughout: the intro curtain, parallax, custom
  cursor and reveals all switch off, and the hero video pauses.
- The look-book grid uses `grid-template-areas` rather than spans, so it tiles without
  holes at every breakpoint. Tile order in the HTML maps to areas `a`–`e`.
