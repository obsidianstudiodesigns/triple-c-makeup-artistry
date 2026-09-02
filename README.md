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
index.html                  the main page
terms.html                  Terms & Conditions
privacy.html                Privacy & POPIA notice
robots.txt, sitemap.xml
assets/css/style.css        design system + all layout (all three pages)
assets/css/fonts.css        self-hosted @font-face rules
assets/js/main.js           scroll effects, menu, accordion, lightbox, booking form
assets/js/legal.js          small companion script for the legal pages
assets/fonts/               woff2 files — no third-party font requests
assets/video/               hero clips (wide + portrait, mp4 + webm)
assets/img/                 logo, posters, flyer, favicon
assets/img/work/            look book photos (client work + hair + before/after)
assets/img/shop/            workshop collage photos
Log book/, Workshops/,      original client photos, untouched
Hair/, Makeup/,
Our Story.jpeg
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

## The logo

`New Logo.jpeg` is the brand's square card — a framed panel carrying a strapline, the
CCC monogram, the wordmark and a tagline. It is built for print and social, and at a
48px header height none of that micro-type survives. So the site uses two derivations
of it rather than the card itself:

- **`logo.png` / `logo.webp`** — a horizontal header lockup assembled from the card's
  own monogram and wordmark (4.36:1). Nothing is redrawn; the elements are lifted off
  the panel and set side by side, which is the usual primary/horizontal lockup pair.
- **`logo-badge.jpg` / `.webp`** — the whole card, border trimmed, inscribed in a circle
  on its own paper colour for the Our Story roundel. Nothing is cropped; only paper
  meets the circle's edge.
- **`logo-card.jpg` / `.webp`** — the square card, used for the Apple touch icon. The
  wide lockup would be wrong as a home-screen icon.

Lifting the ink off the panel is a luminance **and** saturation key: the black
letterforms come out on darkness, but the rose-gold C is a light mid-tone (~0.69) that
luminance alone leaves half transparent, so saturation carries it. Thresholds are taken
from the card's own histogram — the paper sits at ~0.85 luminance / ~0.13 saturation —
and the alpha floor is set at 0.30 because the monogram's drop shadow otherwise keys as
a faint grey rectangle around the mark. Edge pixels are unpremultiplied against the
measured paper beige, not white, or they pick up a pale halo on the site's cooler cream.

Regenerate with the script noted in the commit history if the card is ever reissued.

Type: **Cormorant Garamond** (display), **Jost** (UI/body — closest free match to the
logo's Century Gothic feel), **Parisienne** (script accents, echoing the logo).

The fonts are **self-hosted** in `assets/fonts/`, not loaded from Google. That removes
the only third-party request the site made — no visitor IP is sent to Google just to
read the page — which is also what lets the privacy notice say, truthfully, that nothing
is fetched from another company. It's faster too: 8 woff2 files, ~220 KB, latin and
latin-ext subsets only (Google serves variable fonts, so all the weights share files).

To regenerate after a font change: fetch the Google CSS with a modern browser
User-Agent, keep only the `latin` / `latin-ext` `@font-face` blocks, download each
`woff2` into `assets/fonts/`, and rewrite the `src:` URLs to `../fonts/<file>`.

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

## The look book

The 22 photos in `assets/img/work/` are the client's real work — the `Log book`
folder plus the `Hair` and `Makeup` sets. The `Makeup` ones are before/after diptychs
and carry a badge; the filter bar above the grid is built from those same categories. They're EXIF-rotated, resized to 1100px on the long edge and shipped as both
webp and jpg. One of them arrived letterboxed with solid black bars from a phone export;
those are detected and trimmed by row brightness rather than by a hardcoded crop, so the
same script survives the next batch.

The grid is an even 4:5 grid — four columns, three on tablets, two on phones — so it
reads as a tidy block rather than a ragged masonry.

Each tile is cropped **when the assets are built**, not by `object-fit` in the browser.
The sources run from 0.50 to 1.33 in aspect ratio, so a blind CSS crop would have taken
half the height off the tallest ones. Building the crop lets the window be chosen per
image: portraits are anchored near the top so heads and faces survive, landscapes are
centred. The before/after diptychs are never cropped hard — losing 29% of their width
would clip a face out of the pair — so they sit whole on a blush card at the tile ratio,
which also reads as a deliberate "before & after" treatment.

Every tile therefore has a companion `-full` file: the grid shows the crop, the viewer
opens the uncropped original, so nothing is actually lost. Clicking opens a lightbox with
keyboard nav (arrows, Escape), swipe on touch, focus trapping and neighbour preloading.
The viewer walks the *filtered* set, not all 22 — arrowing into a photo the visitor has
filtered out would be confusing.

Regenerate tiles and fulls together; they are produced by the same pass so the crop and
the original never drift apart.

Tiles turn in on scroll: each one hinges from its outer edge and swings from 62° to
flat. Which edge it hinges from is measured, not derived from DOM order, because CSS
columns reflow that order at every breakpoint. The measurement happens with the
transform temporarily switched off (`.gallery.is-measuring`) — `getBoundingClientRect`
reports the *transformed* box, and the tiles start rotated, so measuring them as-is
puts every hinge on the same side.

The lightbox picks webp via a **canvas feature test**, not by reading a thumbnail's
`currentSrc`. The gallery is lazy-loaded, so a thumbnail may not have resolved when the
first image opens — sniffing it cached the wrong answer for the whole session.

## Legal pages

`terms.html` and `privacy.html` are drafted to match what the site and the business
actually do, in plain language:

- The privacy notice can state that there are **no cookies, no analytics, no tracking and
  no third-party requests**, because that is genuinely true — the fonts are self-hosted
  and the enquiry form never transmits anything on its own.
- It covers POPIA specifics: responsible party, lawful bases, special personal
  information (allergies and skin conditions), cross-border transfer via WhatsApp/Meta,
  retention, data subject rights, children, PAIA, and complaints to the Information
  Regulator.
- The terms deliberately **do not invent** deposit amounts, cancellation windows or
  prices. Everywhere those would appear, the text says they're confirmed in writing at
  the time of booking. Fill them in once the client confirms their actual policy.

> **These were written in good faith, not by a lawyer.** They're accurate about how the
> site works and they're a solid starting point, but have someone qualified review them
> before the business relies on them — particularly the liability and cancellation
> clauses.

## Before it goes live

- [ ] **Set the real domain** in the `<link rel="canonical">` and `og:image` tags at the
      top of `index.html`. `og:image` should be an absolute URL for social previews to work.
- [ ] **Confirm the FAQ answers** with the client. They're written to be safe — no prices,
      no deposit terms, no turnaround promises — but the wording on travel, trials and
      group bookings should be theirs.
- [ ] **Have the legal pages reviewed**, and fill in the real deposit and cancellation
      terms where `terms.html` currently says "confirmed in writing at the time of booking".
- [ ] **Confirm photo consent** for the 15 look book images. The privacy notice promises
      we ask before publishing a recognisable client — that promise needs to be true for
      the photos already on the page.
- [ ] **Check the workshop details.** The copy says one-on-one and group sessions with
      snacks, drinks and a small gift included, per the brief. Minimum/maximum group
      sizes and pricing aren't stated anywhere and should be confirmed.
- [ ] **Consider adding reviews.** There's no testimonials section, deliberately: writing
      fake ones onto a live business site isn't something to ship. Once there are real
      ones, the natural home is between the look book and the FAQ.
- [ ] **Old stock look book images** (`assets/img/look-0*.jpg`) are still in the repo but
      no longer used on the page. Delete them once you're happy with the real photos.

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
