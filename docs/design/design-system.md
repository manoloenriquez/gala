# Gala design system

Gala is a photo-first discovery app for BGC and Makati. The aim is a restrained, editorial look: the photography carries the page, and the interface stays quiet around it.

Guidance came from the **Apple Design** skill (fluid interfaces, materials, typography, reduced motion, the eight design principles) and Apple's Human Interface Guidelines. Xiaohongshu and Pinterest informed the information architecture: a masonry feed, image-first cards, and collections. The visual language, wordmark and icons are original.

Source of truth: `packages/brand/src/tokens.ts` (both apps). The web app mirrors the tokens as CSS custom properties in `apps/web/src/app/globals.css`.

## Principles

1. **Content first.** Photos are full-bleed or 12 px-rounded. Cards have no borders, shadows or gradients. Each card shows a place line, a two-line title, the author and the save count.
2. **Honest by default.** Sample content always carries a "Sample" badge and a plain-language note. Unverified prices and hours are labelled as unverified. Places with no hours show "Not listed yet" instead of an invented value.
3. **Quiet chrome.** Headers and tab bars are translucent (`backdrop-filter`, or `expo-blur` on native) and content scrolls underneath. The accent colour is reserved for primary actions and saved state.
4. **Native on each platform.** iOS gets a translucent tab bar, sheets and haptics on save. Android uses the same tokens with 48 dp targets. The web gets hover states, keyboard carousels and real links for every filter, so filter URLs can be shared.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| background | `#FBFAF7` warm paper | `#0E0D0C` | page |
| surface | `#FFFFFF` | `#171614` | sheets, raised panels |
| surfaceMuted | `#F3F1EC` | `#211F1C` | chips, fields, secondary buttons |
| label | `#1C1A17` ink | `#F4F1EC` | primary text |
| labelSecondary | `#6B665E` | `#A8A29A` | metadata |
| labelTertiary | `#9A948A` | `#77716A` | hints, credits |
| accent | `#C2452A` laterite | `#EE6A4C` | primary action, saved state, links |
| separator | ink at 8 % | paper at 10 % | hairlines (used sparingly) |

Text/background pairs meet WCAG AA. `prefers-contrast: more` strengthens separators and secondary text. `prefers-reduced-transparency` swaps the translucent chrome for solid backgrounds.

## Typography

- **Display and titles:** *Instrument Serif* (SIL OFL), loaded with `next/font` on web and `@expo-google-fonts/instrument-serif` on native. It is used only for page titles, post titles and the wordmark.
- **Everything else:** the platform system font (SF Pro on Apple platforms, Roboto on Android, system-ui on the web).
- Tracking tightens as size grows: display −0.02 em, title −0.015 em, body −0.006 em, eyebrow +0.06 em uppercase.
- Leading runs from 1.02 on display to 1.65 on captions. Hierarchy comes from weight, size and leading together.
- Dynamic Type stays enabled on native. On web, sizes are in `rem` and the layout reflows when text is zoomed.

| Style | Size / line | Weight |
|---|---|---|
| display | 40/44 (web clamps 36–64) | 400 serif |
| title1 | 30/34 | 400 serif |
| title2 | 22/28 | 600 |
| body | 16/24 | 400 |
| subhead | 14/19 | 500 |
| caption | 12/16 | 500 |

## Spacing, radii, layout

- Spacing uses a 4-pt grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Radii: image/card 12, chip pill, button 12, sheet 24.
- **Masonry:** 2 columns on phones, then 3, 4 and 5 at 768, 1024 and 1280 px. Cards go into the shortest column, using the known image aspect ratio (clamped to 0.62–1.25), so ranked order reads left to right and top to bottom with no layout shift.
- The page gutter is 16 px on phones and 32 px on desktop. Content is capped at 1440 px.
- Touch targets are at least 44 pt (iOS and web) and 48 dp (Android).

## Components

| Component | Notes |
|---|---|
| Post card | Image with a dominant-colour placeholder, a `1/n` badge for multi-photo posts, and a Sample badge. Below: place · neighbourhood, a two-line title, author avatar and name, and the save toggle with its count. |
| Save toggle | Optimistic. Shows a filled bookmark and accent colour when saved. Signed-out viewers are sent to sign in and brought back. Haptic on native. |
| Chips | Category, neighbourhood, occasion and budget filters. The active chip inverts (ink background). On the web they are real `<a>` links, so every filter combination is a shareable URL. |
| Carousel | Native scroll-snap, which gives momentum and rubber-banding for free. Arrow buttons and the arrow keys work on desktop, page dots show position, and a live region announces the photo number. The photo credit sits under the image. |
| Sheet | Built on `<dialog>` on web, which provides the focus trap, Esc to close and an inert background. It is a bottom sheet on phones and a centred panel on desktop, with a dimming scrim because sheets are modal tasks. |
| Place row | Pin tile, name, category · neighbourhood and a chevron. |
| Collection card | A mosaic of one hero image and two tiles, the title, and a public/private glyph with the post count. |
| Avatar | Photo, or initials on a deterministic muted tint. |
| Empty / error states | Icon in a soft circle, a one-line title, one sentence of guidance and one action (Retry, Clear filters, Create a post). |
| Skeletons | Masonry skeleton with the same column logic and a shimmer. The shimmer is disabled under reduced motion. |

## Iconography

`packages/brand/src/icons.ts` defines an original 24 × 24 line set: 1.75 stroke, round caps and joins, path data only. The same paths render with inline `<svg>` on the web and `react-native-svg` on native. Discover is a four-tile masonry glyph that echoes the feed. Saved uses a bookmark, filled when active.

## Motion

- Press feedback is `scale(0.97)` on **press-down** (CSS `:active`, or a Reanimated spring on native), never on release.
- The default spring is critically damped (damping 1.0, response 0.35 s). Bounce (damping about 0.82) is used only after a flick, such as a sheet drag or a carousel throw.
- Images fade in over 200 ms over their dominant-colour placeholder.
- `prefers-reduced-motion` (web) and `useReducedMotion` (native) turn slides and springs into instant changes or cross-fades. Skeleton shimmer stops.
- There are no autoplaying or looping animations.

## Interaction states

Every control has hover (web), pressed, focus-visible (2 px accent ring), disabled (50 % opacity, no pointer events) and loading ("Saving…", "Uploading…") states. Errors show inline under the field, with `aria-invalid` and `role="alert"`, and validation runs before submit. Every async list has loading, empty and error-with-retry states.

## Mockups

See `docs/design/mockups/index.html`. Every image is a real screenshot of the running app with seeded local data:

- **web:** 12 screens × 390 px and 1440 px × light and dark
- **mobile:** iOS Simulator captures, where they were generated

Regenerate with `pnpm mockups:web` (web dev server and local Supabase running), then `pnpm mockups:index`.
