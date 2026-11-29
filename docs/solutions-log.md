# Solutions Log

## 2026-04-13 — Scroll + cursor + video-view performance sweep

**Problem**
1. Scrolling not 100% smooth across site
2. Cursor "mouth" (ring) animation stutters during scroll and link hover
3. Cursor ring freezes / goes inactive when a video lightbox opens

**Root causes**
1. `html { scroll-behavior: smooth }` in `src/index.css` compounding with macOS momentum scroll and rAF listeners
2. `Navbar.jsx` scroll handler was not throttled and not `{ passive: true }` — every scroll tick ran `setScrolled()` synchronously
3. `CustomCursor.jsx` had a `MutationObserver` on `document.body` (childList + subtree) that re-attached hover listeners on every DOM mutation (carousel tick, IntersectionObserver class toggles, React re-renders). Primary cursor stutter source.
4. `.cursor-dot` had `transition: transform 0.05s ease` fighting the rAF-driven inline `style.transform`
5. Cross-origin video lightbox iframe (Vimeo / mediadelivery.net) captures mouse events — parent `document.mousemove` stops firing → ring appeared frozen
6. `BottomCTA` retro grid was animating `background-position` on a `perspective/rotateX/scaleY` element — paint-per-frame jank

**Fixes**
- Removed `html { scroll-behavior: smooth }` from `src/index.css`; replaced with JS `scrollIntoView({behavior:'smooth'})` handlers on the 3 anchor links (`Navbar.jsx` Work/Contact, `About.jsx` SEE WORKS). Logo `<a href="/">` is a full nav, unchanged.
- `Navbar.jsx`: scroll handler wrapped in `requestAnimationFrame` ticking throttle; `addEventListener('scroll', onScroll, { passive: true })`
- `CustomCursor.jsx`: removed `MutationObserver` entirely, replaced with delegated `document` `mouseover`/`mouseout` (guarded against child re-entry via `closest` ancestor comparison)
- `CustomCursor.jsx`: removed `.cursor-dot { transition: transform 0.05s ease }`
- `CustomCursor.jsx`: added cross-origin iframe dimming — `document.addEventListener('mouseleave', fn, true)` + `window.addEventListener('blur', fn)` set `insideIframe = true`; `document.mouseenter` capture + `window.focus` reset. Inside rAF loop, `ring.style.opacity` (and dot) set to `0.3` when `insideIframe`, `1` otherwise. Cached via `currentOpacity` to skip redundant writes.
- `BottomCTA.jsx`: split `.bottom-cta__grid-bg` into parent (static `perspective/rotateX/scaleY`) + child `.bottom-cta__grid-mover` (oversized by 60px top/bottom; animates `transform: translateY` via revised `@keyframes gridMove` — GPU composited).

**Files touched**
- `src/index.css`
- `src/components/Navbar.jsx`
- `src/components/CustomCursor.jsx`
- `src/components/About.jsx`
- `src/components/BottomCTA.jsx`

**Explicitly deferred (out of scope)**
- CLAUDE.md rule says Aileron is the only font. Project currently uses `'Inter', sans-serif` (loaded via Google Fonts in `index.css:1`). Not fixed in this pass — requires a font-swap decision + Aileron self-hosted file.
- Hero.jsx:10 has a `setTimeout` without cleanup in a `useEffect` — minor leak on unmount, not user-visible since Hero mounts once.

**Build check**
`npm run build` — 238.13 kB bundle, 515ms.

---

## 2026-11-29 — Cursor bugs around the video player

**Problems (all seen on the live site before the fix, except fullscreen)**
1. Cursor ring/dot and the player control bar never faded while a video played with the mouse resting on it
2. Ring stayed enlarged after closing a video with the ✕
3. No pointer at all in a desktop window 768px wide or narrower (custom cursor hidden, native arrow hidden too)
4. Ring did not grow over the filter words / About (they are `div[role="button"]`)
5. Fullscreen video had no pointer (reasoned from code; automated browsers cannot enter fullscreen)

**Root causes**
1. `VideoPlayer.jsx` `revealControls` timer closed over an outdated `playing` value, so a timer set before pressing play never hid anything. The cursor "stale" check in `CustomCursor.jsx` compared against a timestamp set two lines earlier in the same handler, so it could never be true
2. Hover state was added on `mouseover` and removed on `mouseout`. A removed element never fires `mouseout`
3. `* { cursor: none !important }` in `index.css` beat the mobile `body { cursor: auto }`; `CustomCursor` also bailed out permanently if the page loaded at 768px or less
4. Hover selector was `a, button, [data-cursor-hover]` only
5. `requestFullscreen()` is called on `.vl-player-wrap`; the cursor elements live outside it and are not drawn in fullscreen

**Fixes**
- `VideoPlayer.jsx`: timer reads `video.paused` directly; new `idle` state toggles `body.cursor-idle` after 2.5s of stillness on a playing video; `onPlay` starts the timer; the cursor only goes idle if the pointer is resting on the player (`:hover` check inside the timer), and leaving the player clears idle. First version set idle on any play, which hid the cursor when Space started playback with the pointer outside the player
- `CustomCursor.jsx`: `body.cursor-idle` fades dot + ring; dead stale check removed; a single `mouseover` handler toggles `hovering` from the current target (Chrome fires `mouseover` on whatever is under the pointer after a removal, which clears the stuck ring); added `[role="button"]`; removed the `innerWidth <= 768` early return (CSS already hides the cursor there)
- `index.css`: `@media (max-width: 768px) { * { cursor: auto !important } }`
- `VideoPlayer.css`: native arrow inside `:fullscreen` / `:-webkit-full-screen`, hidden again under `body.cursor-idle`. The two prefixes must stay in separate rules: one unknown selector in a list drops the whole rule

**Verified locally (measured, not screenshots):** idle fade on/off, reappear on move, on pause and on leaving the player; ring resets after ✕ without moving; ring grows on filter words; native cursor at 700px wide and custom cursor back at 1400px.
**Not verified:** fullscreen pointer, needs a real click in a real browser.
**Build note:** the CSS minifier folds the `:-webkit-full-screen` rules into `:fullscreen` (wrapped in `:is()` / `:-webkit-any()`), so the shipped file only has the standard form. Fine for Safari 16.4+; older Safari keeps the invisible pointer in fullscreen.

---

## 2026-11-29 — Browser Back reopened a closed video

**Problem:** open a project, close it, press Back: the same video popped open again. Every open/close added two history entries.
**Root cause:** `closeProject` in `FullscreenPortfolio.jsx` did `pushState('/')` on top of the project entry instead of leaving it.
**Fix:** if the current entry was created by `openProject` (`history.state.projectSlug`), call `history.back()` and let the existing `popstate` handler close it; otherwise (arrived on a direct project link) `replaceState('/')`.
**Verified:** two open/close rounds leave history length unchanged; Forward reopens, Back closes; direct link + Escape lands on `/` with no extra entry.
**Note:** the ✕ / control bar cut off in short wide windows was NOT fixed here. Uncommitted lightbox edits from another session already cap the player by height (`calc(84vh * var(--fp-ar))`), measured ✕ at 60px from top in a 1280x597 window. It goes live when those edits ship.

---

## 2026-11-29 — First-load weight and repeat-visit caching

**Problems**
1. Every visitor downloaded a 5.2 MB Young Nights still that no live code shows
2. Hashed files under `/assets` were served with `max-age=0, must-revalidate`, so repeat visits re-checked every script and stylesheet

**Root causes**
1. Leftover `<link rel="preload" as="image">` in `index.html` from the old design (only `Portfolio.jsx`, which is not imported anywhere, uses that image)
2. `vercel.json` had no caching rule; Vercel's default for static files is revalidate-every-time

**Fixes**
- `index.html`: removed the preload line
- `vercel.json`: `Cache-Control: public, max-age=31536000, immutable` on `/assets/(.*)` only. Safe because Vite puts a content hash in every filename there, so a new build means new filenames. `index.html`, `/favicon.svg` and `/young-nights-bts/*` are deliberately NOT covered: their names never change, so caching them for a year would pin old versions

---

## 2026-11-29 — Cursor circle jumped toward the top-left on every click

**Problem:** on mouse down the ring and dot leapt away from the pointer (toward the top-left corner, further the more right/down the pointer was) and snapped back on release. Smaller wobble when the ring grew over a clickable item.
**Root cause:** position was set with `transform: translate(x, y)` while the click shrink used the separate `scale: 0.75` property. `scale` is applied outside `transform`, so it also shrank the position by 25% (measured: ring centre 893,714 jumped to 672,538). The wobble: `.hovering` snapped `margin: -8px` instantly while width/height eased over 0.2s.
**Fix (`CustomCursor.jsx`):** position via the `translate` property instead of `transform` (`translate` sits outside `scale`, so the shrink happens around the circle's own centre); `margin` added to the ring's transition list.
**Verified (measured):** ring and dot centres stay exactly on the pointer through mouse down, release, hover grow and shrink. Not pushed yet.
**Don't retry:** combining `scale`/`rotate` properties with a `transform`-based position on the same element.
