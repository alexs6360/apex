# Apex Exteriors — Design System

**Status: Homepage APPROVED FINAL** (2026-12-16). This document captures the
design system as it exists after that approval, for reuse on every remaining
page (Roof System, How It Works, Why Us, Storm History, Service Area hub,
Memphis city page, etc.). It describes what is already built in
`styles.css`/`script.js`/`index.html` — it is not aspirational. If a page you're
building needs something not covered here, extend the existing pattern rather
than inventing a parallel one, and update this doc when you do.

For the *why* behind many of these decisions, `CLAUDE.md` remains the source
of truth — this file is the *what/how*, organized for quick reference while
building new pages.

---

## 1. Brand tokens (`:root` in `styles.css`)

```css
--ink: #000000;           /* true black, primary dark surface + text-on-light */
--slate: #4b5563;         /* secondary text on light surfaces */
--mist: rgba(255,255,255,.58);  /* secondary text on dark surfaces */
--paper: #ffffff;
--signal: #ff8200;        /* the one brand accent color — orange */
--signal-dim: color-mix(in srgb, var(--signal) 85%, #000);   /* hover on dark */
--signal-light: color-mix(in srgb, var(--signal) 92%, #fff); /* hover on light */
--line-on-dark: rgba(255,255,255,.1);
--line-on-light: rgba(28,30,36,.1);

--font-display: "Inter", "Helvetica Neue", Arial, sans-serif;
--font-body: "Inter", "Helvetica Neue", Arial, sans-serif;  /* same family, both tokens */

--container: 1180px;
--gutter: clamp(1.25rem, 4vw, 3rem);
--nav-height: 111px;
--hx-ease: cubic-bezier(0.22, 0.9, 0.3, 1);
```

**Only four real colors exist**: black, white, slate gray, orange. Every other
color in the codebase is one of these at some alpha/mix — never introduce a
fifth hue. Inter is the only typeface, loaded as a true variable font
(`wght@300..900`) in every page's `<head>` — odd weights like 650/750 are real
cuts, not faked.

**Do not reintroduce** `--font-mono` or any monospace face — it was
deliberately removed sitewide (see the comment at the top of `styles.css`).

---

## 2. Typography scale

| Element | Rule |
|---|---|
| `h1,h2,h3` (shared) | `font-family: var(--font-display); font-weight:700; line-height:1.05; letter-spacing:-0.01em; text-wrap:balance;` |
| `h2` | `font-size: clamp(2rem, 4vw, 3rem); letter-spacing:-0.02em;` |
| `h3` | `font-size: 1.35rem;` |
| `.lede` (intro paragraph) | `font-size: clamp(1.05rem, 1.6vw, 1.25rem); color: var(--slate); max-width: 46ch;` |
| Body text | inherits `--font-body`, no shared utility class — set per-section |

`text-wrap: balance` is sitewide on every h1/h2/h3 — don't override it per
heading unless the heading is hand-broken into manual line spans already
(like the Hero's).

**Micro-label tiers** (component-consistency pass, 2026-12-19) — see §3 for
the full writeup. In short: a small-caps label introducing a block of content
is `font-size:11px; font-weight:700; letter-spacing:0.14em` ("Utility
Kicker"); a small-caps label captioning one photo/item within a gallery is
`font-size:10px; font-weight:700; letter-spacing:0.14em` ("Gallery Caption").
Both keep `text-transform:uppercase` and whatever color/margin/layout its own
context needs — only size/weight/spacing are shared.

---

## 3. The eyebrow / section-top-bar device

Two related but distinct patterns, both established and must not be
reinvented a third way:

**A. `.eyebrow`** — a simple inline label (icon-bar + text), used standalone:

```html
<p class="eyebrow">Label text</p>
```
```css
.eyebrow { display:flex; align-items:center; gap:14px; font-family:var(--font-body);
  font-weight:700; font-size:12px; letter-spacing:.16em; color:var(--signal); margin:0 0 1.1rem; }
.eyebrow::before { content:""; width:3px; height:1em; background:var(--signal); flex:none; }
```

**B. Section top-bar** — the richer, two-sided device used at the top of
Services/Founder/Area/Contact (brand+section name on the left, a location tag
on the right):

```html
<div class="{section}-top rv-eyebrow">
  <span class="{section}-top__brand"><i class="{section}-top__bar"></i> Apex Exteriors &nbsp;/&nbsp; <span class="{section}-top__code">Section Name</span></span>
  <span class="{section}-top__loc">Location text</span>
</div>
```
```css
.{section}-top { display:flex; justify-content:space-between; align-items:center; gap:16px;
  flex-wrap:wrap; margin-bottom:24-32px; font-family:var(--font-body); font-size:11px;
  font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:#000 (light surface) or var(--signal) (on photo/dark backgrounds, where it's large enough or backed by enough contrast to pass — never on a light surface, see §13); }
.{section}-top__brand { display:flex; align-items:center; }
.{section}-top__bar { display:inline-block; width:28px; height:2px; background:var(--signal); margin-right:12px; /* bar itself stays orange — it's a decorative, non-text accent, not subject to text-contrast rules */ }
.{section}-top__code { color: #000 (light surface) or var(--signal) (dark/photo); }
.{section}-top__loc { color: #4b5563 (light) or rgba(255,255,255,.75) (dark); }
```

**Known gotcha**: write the slash as `&nbsp;/&nbsp;`, never a bare ` / `. A
flex container trims ordinary leading/trailing whitespace from its anonymous
text nodes, silently collapsing the gap around a plain slash. This bit us
twice (Services, then Area) before being documented here — don't reintroduce
it on a new page.

**Second known gotcha (fixed 2026-12-16, see §13)**: `--signal` (#ff8200) is
~2.49:1 against white — it fails WCAG AA for small text on a light surface.
`.founder-top` and `.contact-top` both shipped with `color:var(--signal)` and
had to be corrected to `#000`. The *decorative* `__bar` accent is unaffected
(non-text, no contrast requirement) — only the text color changed. When
building a new page's section-top on a light surface, start from `#000`, not
`var(--signal)`.

**C. Micro-label tiers** (component-consistency pass, 2026-12-19) — a third,
smaller device, for a one-off label that isn't a full `.eyebrow` or
`.{section}-top` bar. Before this pass, nine of these existed across the
Homepage, each with its own independently hand-picked font-size/weight/
letter-spacing — no two identical. Consolidated into two shared rules (near
`.eyebrow` in `styles.css`); each consumer keeps only its own color + layout
properties (margin/gap/display), never its own size/weight/spacing:

```css
/* Tier 1 — "Utility Kicker": introduces a block of content (a card, a
   sub-section). */
.founder-kicker, .area-dir-label, .form-card-eyebrow {
  font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
}

/* Tier 2 — "Gallery Caption": captions one photo/project within a
   gallery/modal — one size down from Tier 1, matching its narrower,
   per-item role. */
.recent-work-modal-label, .featured-work__category, .featured-work__eyebrow-r {
  font-size: 10px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
}
```

**Deliberately NOT folded into either tier** — different roles, not missed
drift:
- **`.form-card-overline`** ("Start Here" / "Required *") — a single-use
  divider *inside* the form card, not a repeated label; forcing a one-off
  into a shared tier just to reduce the count would be the wrong kind of
  consistency.
- **`.hero .badge`** (the "Memphis · Germantown · ..." location line) — part
  of the Hero's own self-contained visual language, which is locked
  (`CLAUDE.md`); not touched by this or any future consistency pass without a
  direct instruction to open the Hero back up.

When a new page needs a small-caps label and it's introducing a block of
content, reach for Tier 1 first; if it's captioning one item in a gallery,
reach for Tier 2. Don't hand-pick a third set of numbers unless the role is
genuinely neither of these.

---

## 4. The architectural grid (`.apex-grid`)

A permanent part of the brand identity (inspired by architectural/construction
line drawings), not a hero-only effect.

```html
<div class="apex-grid [apex-grid--on-light] [apex-grid--fade-radial]" aria-hidden="true"></div>
```
— always the **first child** of the section, before real content.

```css
.apex-grid { --grid-line: rgba(255,255,255,.06); position:absolute; inset:0; z-index:-1;
  pointer-events:none; background-image: linear-gradient(var(--grid-line) 1px, transparent 1px),
  linear-gradient(90deg, var(--grid-line) 1px, transparent 1px); background-size:48px 48px; }
.apex-grid--on-light { --grid-line: rgba(0,0,0,.05); }  /* upper end of a 3-5% range, tuned live */
.apex-grid--fade-radial { --grid-fade-pos: 50% 42%; -webkit-mask-image/mask-image:
  radial-gradient(85% 80% at var(--grid-fade-pos), #000 0%, rgba(0,0,0,.45) 55%, transparent 100%); }
```

Override `--grid-fade-pos` per section to anchor the fade toward where real
content sits (e.g. `.founder .apex-grid { --grid-fade-pos: 72% 50%; }`).

**Mandatory partner rule**: any section using `.apex-grid` must also set
`isolation: isolate` on that section's own rule. Without it, the grid's
`z-index:-1` escapes to the document root and renders completely invisible —
not just faint, literally absent — unless the section already has an
accidental stacking context from something else. This has bitten multiple
sections (Services, Founder, Contact) and the Footer (a `<footer>`, which
unlike `<section>` gets no free `position:relative`, so it additionally needs
an explicit `position: relative` alongside `isolation: isolate`).

**Standing exception**: do NOT add `.apex-grid` to a section built around one
dominant full-bleed photograph with no real surrounding shell (Service Area's
bridge photo is the precedent) — the grid is for a section's shell, not for
competing with photography that's already the point.

48px cell size and the 6%/5% line alphas are fixed constants — don't
introduce a second grid density on a new page.

---

## 5. Scroll-reveal system (`.rv-*` + `.reveal`)

Two related mechanisms, both JS-gated via a `.js-reveal` class script.js adds
to `<html>` only if JS actually runs (fails open to fully-visible if JS is
disabled, blocked, or throws) — never hide content behind CSS alone.

**A. Whole-block reveal** — simplest, for a block that fades/rises as one
unit:
```html
<div class="reveal">...</div>
```
```css
.js-reveal .reveal { opacity:0; transform:translateY(18px); transition:opacity .7s ease, transform .7s ease; }
.js-reveal .reveal.is-visible { opacity:1; transform:none; }
```

**B. Granular reveal family** — for headlines (per-line), photos (clip +
scale), and eyebrows, each independently observed:
- `.rv-eyebrow`, `.rv-lede` — self-observable, hidden/shown directly.
- `.rv-line-wrap > .rv-line` — heading lines. The wrapper is plain
  `overflow:hidden` (always present, never hidden itself); the inner `.rv-line`
  translates up into view. Use `.rv-line--2` / `.rv-line--3` modifier classes
  (not `nth-child`) to stagger additional lines, since some headings have the
  accent span as a sibling rather than literally the 2nd DOM child.
- `.rv-photo-wrap > .rv-photo > img` — photos. Outer wrapper clips, `.rv-photo`
  itself clip-paths in, the `img` inside scales back down — two separately
  animated elements so a parallax transform (if present) on the image doesn't
  fight the reveal's own transform.

script.js's observer logic (`querySelectorAll('.rv-eyebrow, .rv-lede')` for
self-observable, `querySelectorAll('.rv-line-wrap, .rv-photo-wrap')` with a
per-wrapper `querySelector` for its one child) is fully generic — adding a new
instance of any of these on a new page requires **zero JS changes**, only the
matching HTML/CSS classes.

All reveal transitions respect `prefers-reduced-motion: reduce` (instant,
fully-visible, no transition) — every new animated element must have its own
reduced-motion override; grep `prefers-reduced-motion` in `styles.css` for the
~15 existing examples before writing a new one.

---

## 6. Buttons (`.btn`) and pills (`.pill`)

Two separate button families — don't cross-wire them.

**`.btn`** — rectangular, used in-page (forms, section CTAs):
```html
<a class="btn btn-solid btn-sans" href="#"><span class="tri"></span><span class="btn-label">Label</span></a>
```
- `.btn-solid` — orange fill, black text (hover: `--signal-light`).
- `.btn-outline` — orange border/text on transparent (hover: fills orange,
  black text). Add `.btn-outline--on-dark` (white idle text) or
  `.btn-outline--on-light` (black idle text) since bare orange-on-transparent
  fails contrast (~2.5:1) on both light and dark surfaces at idle state.
- `.btn-sans` — strips the default uppercase/tracked treatment for a plain
  sans label (used in-page, as opposed to `.btn`'s default nav-era styling).
- `.tri` — small triangle that slides in on hover/focus; purely decorative,
  `aria-hidden` implicitly via no text content.
- Hover lifts `translateY(-1px)`; active press is `translateY(0) scale(.97)`
  — both are automatic via the shared `.btn` rule, never write a per-button
  `:active` override.

**`.pill`** — rounded, used in the nav and Hero (`.pill--lg`, `.pill--ghost`
modifiers exist for size/transparency). Don't reuse `.pill` for ordinary
in-page CTAs — that's `.btn`'s job.

**Control radius token: `2px`.** Every rectangular button/control on the
Homepage — `.btn`, `.pill`, `.symptom-modal-submit`, and (as of the
component-consistency pass, 2026-12-19) `.service-cta` — uses `border-radius:
2px`. This is a real, binding standard now, not a coincidence: a new button
component must use `2px` unless it has a documented, specific reason not to
(the only such exception on the Homepage is `.storm-radar-pause` at `7px`,
matching the Phase-2-reference radar frame it sits inside — see §13).

**`.service-cta`** (Services' "Get a Free Inspection" button) was `5px`
before the consistency pass — brought to `2px` to match this standard. Height,
padding, font-size/weight, uppercase casing, and its white hover/focus fill
are unchanged; only the radius and a new focus-visible outline changed. That
outline uses `var(--signal-dim)`, not `.btn`'s own `var(--signal)` — because
`.service-cta`'s fill turns white on focus (unlike `.btn-solid`, which only
brightens), so the ring has to pass contrast against a white fill, not just a
dark section. Confirmed live: 3.39:1.

---

## 7. Layout rhythm

- **Section vertical padding is NOT a single shared value.** `.section-pad`
  (`padding-block: 116px`) is still declared in `styles.css` and still on
  Founder/Area/Contact's own `class` lists in `index.html`, but a later
  page-rhythm pass gave each of those three its own, different, deliberate
  override — `.section-pad`'s 116px has not actually applied to any of them
  for some time, and the comment that used to claim otherwise was corrected
  (component-consistency pass, 2026-12-19). The three *actual*, current,
  approved values:
  - **Founder**: flat `46px` top/bottom. Documented in its own rule as "a
    statement, not a chapter" — deliberately tighter than its neighbors.
  - **Service Area**: `clamp(28px, 4vw, 56px)`.
  - **Contact**: `clamp(40px, 5vw, 72px)`.
  None of these three match each other, and that's confirmed intentional
  (not an oversight to fix) — don't "correct" them to agree with each other
  or with `.section-pad`'s 116px. When building a new page's section, start
  from whichever of these three reads closest to that section's own content
  density, or from `.section-pad`'s 116px if the section has no reason to
  deviate — but if you do deviate, leave a comment saying why, the same way
  Founder's rule does, so the next audit doesn't have to reverse-engineer it.
- **Dark/light alternation**: the Homepage's approved rhythm is Hero(dark) →
  Storm Check(dark) → Featured Work(dark) → Services(dark) → Founder(light) →
  Service Area(dark) → Contact(light) → Footer(dark). Four dark sections in a
  row before Founder was flagged and explicitly approved as-is during final
  audit — each of those four uses a visually distinct device (video / weather
  radar / photo carousel / grid-and-tabs), which is what keeps it from reading
  as one flat dark block. When laying out a new page, don't assume strict
  alternation is a hard rule — the real rule is "don't let the page *read* as
  one continuous dark block," which four different *devices* can satisfy even
  while sharing a dark background.
- **Breakpoints in practice** (not custom per page — reuse these): `1240px`
  (the point where the two-column Hero-style grid starts compressing),
  `1199px`/`1200px` (nav links ↔ hamburger switch — do not lower this without
  re-measuring; 1199 is based on fitting 7 nav links + brand + CTA in one
  row), `1041px`/`1040px` (single-column collapse for two-column sections),
  `1020px`, `799px`/`800px`, `700px`/`640px` (mobile tightening tiers).

---

## 8. Forms

One shared `.field` system for every form on the site (Hero bar-form, Contact
card-form, modal forms):

```html
<div class="field">
  <label for="x">Label <span class="field-required" aria-hidden="true">*</span></label>
  <input id="x" name="x" type="text" required placeholder="...">
  <p class="field-error" id="x-error" hidden>Error message.</p>
</div>
```

- Required-field indicator is an explicit orange asterisk (`.field-required`),
  not reliance on the browser's native `required` styling (invisible until a
  field is actually left blank).
- Validation is inline, on-blur (not just on-submit) via a shared
  `validateField()` pattern: toggles `.is-invalid` on `.field`, shows the
  matching `.field-error`. The form itself carries `novalidate` so the
  browser's native validation popup never fights the custom one —
  `checkValidity()`/`.validity` still work fine with `novalidate` present.
- Submit buttons use a `.btn-spinner` + `.is-submitting` state (hides the
  label/triangle via `visibility:hidden`, keeping layout space so the button
  doesn't resize) rather than swapping to "Sending…" text.
- Every real lead-capture form must point at an actual destination
  (`action="/thanks"`, verified to return 200) — a missing `action` silently
  reloads the current page with no confirmation on success. Check this on any
  new form before shipping it.

**Field radius token: `4px`.** This is already the base `.field input/select/
textarea` rule's own declared value — not a new number. Contact's form card
had drifted to `7px` with no comment explaining why (component-consistency
pass, 2026-12-19: reconciled back to the shared `4px` by removing the
override rather than re-declaring it). A new page's boxed text field should
simply never declare its own `border-radius` and let it inherit `4px`.

**Two documented exceptions — do not "fix" these to 4px:**
- **Hero's fields (`.hero .field`, `8px`)** — matches `.hero .chips span`'s
  own `8px`, forming one self-consistent "glass" sub-system local to the
  Hero. The Hero is locked (`CLAUDE.md`); this radius is part of that.
- **Modal underline fields (`.symptom-modal-form .field input`, `0px`)** — a
  deliberate underline style (`border-bottom` only, no box) where a corner
  radius has nothing to apply to. Its focus state is the border-bottom itself
  widening and changing color (`var(--signal-dim)`, not `--signal` — see
  below), not an outline.

**Focus-indicator color, as a rule going forward**: any focus indicator
(outline *or* border-color change) on a light/white surface must use
`var(--signal-dim)`, never raw `var(--signal)` — raw signal measures
~2.49:1 against white and fails WCAG 1.4.11's 3:1 non-text minimum. This
already governs `.founder-ctas .btn`, `.form-card .form-submit`, and (as of
2026-12-19) `.service-cta` and the symptom modal's underline field. On a dark
surface, raw `--signal` is fine and is what `.btn`'s own default
`:focus-visible` rule uses — don't swap it to `--signal-dim` sitewide, only
on light/white-surface indicators.

---

## 9. Nav

Fixed, glass/blur header (`backdrop-filter: blur(14px) saturate(140%)` over a
translucent gradient) — the reference implementation of "glass over real
photography/video," the one glassmorphism concept CLAUDE.md sanctions (a
blurred/translucent panel over something real behind it, used with intent —
not decorative glass with no content reason to be there). The concept is
reused deliberately (Featured Work's chooser bar, Service Area's town
directory); the exact blur px/saturate values have drifted slightly between
instances in practice (Area's directory is `blur(10px) saturate(1.1)`, not an
exact match to the nav's `14px/140%`) — when building a new instance, start
from the nav's own values as the reference point rather than copying whichever
existing instance you saw most recently, and nudge only if the specific photo
behind it needs it.

- Firms up (more opaque) past 40px of scroll — mirrored as a `.scrolled` class
  on `<html>`.
- CTA swaps from "Call ___" to "Get A Free Inspection" once scrolled past the
  Hero (desktop only) — this is Hero-specific behavior; pages without a Hero
  just keep the plain nav.
- Scroll-spy active-link highlighting is automatic via IntersectionObserver —
  adding a new page section with a matching nav link needs no extra JS.
- `≤1199px`: nav links hide, hamburger (`.nav-toggle`) shows; mobile menu is a
  full-screen panel (`.mobile-menu`) with the same link list repeated plus the
  call CTA.

---

## 10. Photography & media conventions

- Real jobsite photography only — no stock images, no AI-generated imagery,
  anywhere on the site (standing rule, CLAUDE.md).
- The CSS-Grid "intrinsic aspect ratio blows out row height" bug class: never
  place a plain `<img>` with `width:100%;height:100%` as a **direct** grid
  item when its own intrinsic aspect ratio shouldn't drive the row's height.
  Fix: wrap it in a plain `position:relative` div (the actual grid item),
  make the `<img>` itself `position:absolute; inset:0; object-fit:cover`. Used
  at least 3 times already (Hero's video panel, Featured Work's art box,
  Services' stage image) — reach for this immediately rather than
  rediscovering the bug on a new page.
- Any `<img>` whose `src` is set dynamically and may take a visible moment to
  load (a modal/lightbox's main photo, especially) needs **both**: (a) a
  preload hint fired as early as plausible (`new Image().src = url`, kept
  referenced if the fetch is slow enough that GC could matter) **and** (b) a
  background-color placeholder on its container — don't rely on preloading
  alone. This site's static assets serve `cache-control: max-age=0,
  must-revalidate` and the CDN does not reliably honor conditional
  revalidation, so a prior fetch of the same URL does **not** guarantee a fast
  reload later. (This cache-control header is a real, site-wide property, not
  a one-off oversight — if a future page's own media feels slow to appear,
  check this before assuming it's new code's fault.)

---

## 11. Accessibility baseline (non-negotiable on every page)

- Every custom modal/dialog: focus moves to a sensible default-focused
  element on open, Escape closes it, Tab/Shift+Tab are trapped within it, and
  focus **returns to the element that opened it** on close.
- Every custom interactive widget (tabs, carousels, symptom selectors)
  supports real keyboard navigation (arrow keys at minimum), not just mouse.
- Every animation has a `prefers-reduced-motion` fallback that is instant and
  fully visible — never partially hidden.
- Auto-advancing/rotating content (Services' symptom selector) pauses on user
  interaction and exposes a visible pause control, not just a hover-pause.

---

## 12. What NOT to do (collected gotchas, so they aren't rediscovered)

1. Don't add a 5th color — only black/white/slate/orange exist.
2. Don't add a monospace font back.
3. Don't invent a second 48px-grid recipe — reuse `.apex-grid`.
4. Don't forget `isolation: isolate` (+ `position: relative` on non-`<section>`
   elements) wherever `.apex-grid` is used.
5. Don't write a bare ` / ` inside a flex-row eyebrow brand string — use
   `&nbsp;/&nbsp;`.
6. Don't let a plain `<img>` be a direct CSS Grid item when sizing matters —
   wrap it.
7. Don't assume a preloaded image URL will be served from cache on a repeat
   request — this site's CDN headers don't guarantee it; pair preloading with
   a visible placeholder for anything that matters.
8. Don't ship a lead-capture form without checking its actual `action`
   destination resolves (200, not a 404).
9. Don't invent a second glassmorphism blur recipe — reuse the nav's.
10. Don't lower the 1199px nav breakpoint without re-measuring real content
    width at that tier.
11. Don't give a new rectangular button its own `border-radius` — it's `2px`
    (§6), full stop, unless it has a documented reason like
    `.storm-radar-pause`'s.
12. Don't give a new boxed text field its own `border-radius` — it's `4px`
    (§8) via the shared `.field` rule; just don't declare one.
13. Don't hand-pick a new font-size/weight/letter-spacing for a small-caps
    label — it's Tier 1 or Tier 2 (§3C), unless the role is genuinely neither.
14. Don't use raw `var(--signal)` for a focus indicator (outline or
    border-color) on a light/white surface — it's `var(--signal-dim)` (§8).
15. **The general rule behind 11-14**: before writing a new rule for a
    button, field, or label, check whether an existing shared pattern already
    does that job. Reusing it is not optional polish — a new one-off is a
    design-system violation on this project, the same as introducing a 5th
    color would be. This is why the Homepage needed a dedicated
    consistency pass (§14) after shipping "approved" — nothing here was a
    visual mistake, it was N independent, reasonable-looking decisions with
    no shared source of truth behind any of them.

---

## 13. Accessibility & responsive corrections (quality-audit pass, 2026-12-16)

A read-only audit of the APPROVED FINAL Homepage found four small-text
contrast failures, one high-priority Hero line-wrap bug, and two
non-text-contrast focus-outline gaps. All were corrected as a targeted
technical/accessibility pass — no section composition, copy, layout, or
animation was changed. Verified live via `getComputedStyle` + the real WCAG
contrast formula, not estimated.

**Contrast fixes — all reused an existing token/value already proven
elsewhere, per the "no fifth color" rule in §1:**

| Element | Was | Now | Verified ratio | Precedent reused |
|---|---|---|---|---|
| `.founder-top` text | `var(--signal)` (~2.49:1) | `#000000` | 21:1 | matches `.contact-top__code`'s existing black |
| `.contact-top` text | `var(--signal)` (~2.49:1) | `#000000` | 21:1 | same |
| `.symptom-modal-eyebrow` | unset (inherited ~2.49:1) | `#414b53` | 8.91:1 | matches `.form-card-eyebrow`'s existing value |
| `.contact-side h2 .accent` ("answers.") | `var(--signal)` (~2.49:1) | `var(--signal-dim)` (#D96F00) | 3.39:1 (passes AA large-text, 45.9px/700) | `--signal-dim` already existed as a hover token (§1) — reused, not invented |

`.founder-top__bar` / `.contact-top__bar` (the decorative 2px accent bars)
were deliberately left on `var(--signal)` — they're non-text, not subject to
the 4.5:1/3:1 text-contrast rules. See §3's second gotcha for the general
rule this establishes for future pages.

**Focus-visible outlines (WCAG 1.4.11 non-text contrast, 3:1 minimum):** two
buttons on light surfaces (`.founder-ctas .btn`, `.form-card .form-submit`)
had a `:focus-visible` outline color that also failed on white. Both now use
`outline-color: var(--signal-dim)` — same token as the headline fix above,
confirmed live as `color(srgb 0.85 0.433333 0)` on focus.

**Hero headline line-wrap (high-priority visual fix):** `.hero h1`'s
`clamp()` ceiling was `4.2rem`, which let the second line ("Home's
Exterior") split onto a third line at wide-but-not-max desktop widths
(measured wrap range: clean at 1347px/1410px, wrapped to 3 lines at
1425px–1920px+, against the column's 495px cap). Ceiling lowered to `4rem` —
the *same* ceiling the short-viewport tier already used elsewhere in this
rule, not a new value. Re-verified post-fix at 1347/1410/1425/1440/1600/1920px
desktop and 390/414/768/834/1024/1180px tablet/mobile: exactly two lines at
every width, original 650ms/180ms staggered line-reveal animation, logo
entrance, video sizing, and form untouched.

**Founder CTA label:** the one inconsistent button (`Request A Free
Estimate`) now reads `Get A Free Inspection`, matching every other CTA on the
page. `href="#estimate"` and all behavior unchanged.

**Launch-readiness (non-visual):** a production `<link rel="canonical">` was
added (verified against the live, resolving production domain first); the
meta description's stray "estimate" was corrected to "inspection"; a
`preview-noindex.js` edge function now sets `X-Robots-Tag: noindex, nofollow`
on non-production deploy contexts only (production and the existing
coming-soon gate are untouched — see `netlify.toml`); `styles.css`/`script.js`
(the only two assets with a build-time content-hash query string) get
`Cache-Control: public, max-age=31536000, immutable`, applied only when the
request's own `?v=` matches that hash's exact shape and the response is a
plain 200 — every other asset (manually-versioned or unversioned CSS/JS, all
images/video) was deliberately left alone, since long-lived caching on a
swappable, non-hash-versioned URL would serve stale content indefinitely.

**Correction (same day):** that Cache-Control header is set directly inside
`preview-noindex.js`, not via the root `_headers` file originally shipped
with this pass. Root cause, confirmed live: both edge functions in
`netlify.toml` match `path = "/*"`, and Netlify's own docs are explicit that
custom headers never apply to a URL "handled by... an edge function" —
confirmed twice by deploy, including with a `_headers` file stripped to zero
comments, which still produced "No header rules processed." `_headers`
itself is kept in the repo as a documentation-only explanation of this,
not as active config — see its own comment for the full story. If a future
change ever narrows either edge function's path match so some asset is no
longer edge-function-handled, a `_headers` rule for it will work immediately.

LocalBusiness structured data remains an intentionally deferred follow-up
until real business details are confirmed — not implemented here.

---

## 14. Component-consistency pass (2026-12-19)

A full component-by-component audit (every button, field, label, panel, and
shadow across all eight Homepage sections, verified with live computed
styles at multiple breakpoints, not just read from source) found a handful
of components that had each independently drifted off an existing shared
standard — not a design problem, a *reuse* problem. Fixed, all covered above
in their own sections:

- `.service-cta` radius `5px → 2px` + new accessible focus-visible outline (§6).
- Contact form fields `7px → 4px`, reconciled to the existing shared default,
  not a new value (§8).
- Two new shared micro-label tiers replacing nine independent one-offs (§3C).
- `.section-pad`'s comment corrected — it no longer applies to
  Founder/Area/Contact, each of which has its own real, intentional value
  (§7).
- Modal field focus-indicator color `var(--signal)` → `var(--signal-dim)`
  (§8) — the same contrast failure already fixed on every outline-based
  focus indicator in the prior pass (§13), just implemented as a border
  instead, which is why it wasn't caught then.
- `.badge-card` removed — confirmed, repo-wide (every `.html` file, not just
  the Homepage), zero usage. `.badge-grid` (declared immediately above it)
  also appears unused but was left alone, out of scope for this pass.

**Explicitly reviewed and left unchanged** (confirmed intentional, not
drift — see each section above for why): Hero's `8px` field radius, the
modal's `0px` underline field, `.founder-ctas .btn`'s uppercase treatment,
`.storm-radar-panel`'s `18px` radius, `.hero .badge`, `.form-card-overline`,
Founder/Area/Contact's three different (and mutually different) section
paddings.

**Shadows/glass**: reviewed every `box-shadow`/`backdrop-filter` recipe on
the Homepage (8 distinct shadow recipes, blur values from 6px to 14px). None
were changed — each sits in a different context (light card vs. dark photo
panel vs. modal overlay vs. small dropdown) with a plausibly deliberate
difference in strength, and none were similar enough to merge without a real
risk of visibly flattening one of them. No shared elevation token was
introduced this pass; if a future page needs a shadow for a new panel,
reach for whichever of the existing 8 recipes is already used on the most
visually-similar existing panel, rather than inventing a 9th.

## 15. City/interior-page patterns (Service Area hub + Memphis, 2026-12-30)

Patterns below are extracted from `/service-areas/` and
`/service-areas/memphis-tn/` specifically so a future city page (or any
other interior page ending on a CTA-before-footer) can reuse them
without re-deriving. None of these touch `styles.css`, `script.js`, or
the shared `.footer`/`.area` rules — every one is scoped to the new
page's own CSS file, the same discipline `roof-system.css` already
follows.

**Scope every hero's `.apex-grid` fade focal point.** The shared
default (`--grid-fade-pos: 50% 42%`) is a reasonable fallback, not a
finished value — it was never meant to be left as-is on a new hero.
Every hero on the site scopes it toward its own headline (`.hero__grid`
at `25% 46%`, Roof System's `.rs-hero .apex-grid` at `32% 42%`,
`service-areas.css`'s `.sa-hero .apex-grid` at `27% 44%`, `memphis.css`'s
`.mt-hero .apex-grid` at `24% 42%`). Pick a position roughly over where
the copy column sits (usually left-weighted, since every hero on the
site is left-aligned, not centered), verify live via `getComputedStyle`
or a zoomed screenshot behind the actual headline text — not just
"grid div is present in the markup."

**Light CTA-before-footer, not a third dark section.** CLAUDE.md
already says not to stack dark sections back-to-back; a page's own
final CTA landing directly on the dark `.footer` is the same mistake
one level down (two dark blocks with no transition, even though the
footer is a separate element). Both `.contact` (Homepage) and the new
`.sa-final-cta`/`.mt-final-cta` use the same light recipe: `background:
#ffffff` plus a flat `rgba(0,0,0,0.03)` tint overlay, `color: #000000`,
and a `.apex-grid--on-light` + `--fade-radial` scoped toward the
section's own heading (`.contact .apex-grid` at `25% 68%`;
`.sa-final-cta`/`.mt-final-cta` at `22% 55%`). Do not touch the shared
`.footer` rule to build the transition — add a `::after` on the CTA
section's own bottom edge instead: a `clamp(28px,4vw,48px)` band,
`background: #000000` (the footer's own exact hex — check `.footer`'s
current value rather than assuming), masked with
`linear-gradient(to top, black 0%, rgba(0,0,0,.55) 30%, rgba(0,0,0,.18)
60%, transparent 100%)`. This is the same shape Roof System's
`.rs-cta::before` already uses for a dark-into-light seam, just run in
the opposite direction and attached to the opposite section — reused,
not reinvented.

**FAQ sections get the light grid too, kept plain.** A section built
entirely from body copy (no cards, no photography) still gets
`<div class="apex-grid apex-grid--on-light" aria-hidden="true">` as its
first child, same as `.sa-approach`/`.mt-issues` — just without
`--fade-radial`, since a uniform 4–5% texture across a mostly-empty
text column doesn't need a focal point the way a hero or CTA does. Omit
the grid only on sections built around one dominant visual element that
would fight with it (see §4's original Service Area photo-stage
exception) — never silently, by just forgetting the div.

**Inspection-dialog community indicator.** When a popup's hidden
`condition` field is used to carry non-obvious context (a selected
town, a specific page's fixed location), surface that same value
visibly inside the dialog too — a small chip (`.sa-inspection-community`
/ `.mt-inspection-community`: `rgba(255,130,0,.1)` fill, `rgba(255,130,0,.3)`
border, 4px radius) reading "Community: **{town}, {state}**" above the
form fields. Pair it with a dynamic address-field *placeholder* only
("Street address in {town}, {state}") — never set the field's `.value`,
and never remove its persistent `<label>`. The visible chip and the
hidden `condition` field should be kept in sync by the same function
(see `selectTown()` in `service-areas.js`) so they can't drift apart.

**A third focus-outline case: controls on an orange surface.** The
sitewide rule (§13/14: `--signal-dim` on light, raw `--signal` on
dark/photo) assumes the surface itself is light or dark — it has no
answer for a control sitting directly on `var(--signal)` itself (e.g.
`.mt-ribbon`'s orange wayfinding strip), since neither orange token
outlines visibly against an orange background. Raw `#000000` is the
deliberate, documented exception for exactly this case — leave a
one-line comment at the rule explaining why, the same way
`.mt-ribbon-inner a:focus-visible` does, so it reads as a considered
third case instead of a missed instance of the two-surface rule.

**Announce filtered-list result counts.** A search/filter control that
hides and shows items (the Service Area directory's town search +
region tabs) should update a visually-hidden `aria-live="polite"`
element with a plain count ("6 communities shown") on every filter
change — separate from any visible empty-state message, which only
covers the zero-results case. See `#townResultCount` in
`service-areas/index.html` and the `refreshTowns()` function in
`service-areas.js`.

### Component consistency checklist (use this before shipping any new page)

Before marking a new interior page (Roof System, How It Works, Why Us,
Storm History, Service Area hub, a city page, etc.) ready for review:

- [ ] Every rectangular button uses `border-radius: 2px` (§6), or has a
      one-line comment explaining why not.
- [ ] Every boxed text input/select/textarea uses `border-radius: 4px`
      (§8) — i.e., declares no `border-radius` of its own at all.
- [ ] Every focus indicator (outline or border-color) on a light/white
      surface uses `var(--signal-dim)`, confirmed live via
      `getComputedStyle`, not assumed from the CSS alone.
- [ ] Every small-caps label is `.eyebrow`, a `.{section}-top` bar, Tier 1
      "Utility Kicker," or Tier 2 "Gallery Caption" (§3) — not a new
      hand-picked font-size/weight/letter-spacing combination.
- [ ] Any new section's vertical padding either uses `.section-pad` as-is,
      or has a comment explaining its own value the way Founder/Area/
      Contact's do (§7).
- [ ] Any new panel's shadow/blur reuses the closest existing recipe (above)
      rather than inventing a new one, unless the visual context is
      genuinely different.
- [ ] Spot-check computed styles (not just source) for at least one instance
      of every repeated component family — two elements sharing a class name
      is not proof they render identically once per-section overrides are
      considered.

---

*Maintained alongside `styles.css`/`script.js`. When implementing a new page,
read this file first, then grep `styles.css` for the specific class names
referenced here to see the full rule (this doc intentionally summarizes
rather than duplicates every property).*
