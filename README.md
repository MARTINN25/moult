# MOULT — Rebranding studio

One-page website for a fictional rebranding studio, available in **English, German and Ukrainian**. It is my own redesign, inspired by a dark "creative agency" concept but with a new brand, palette, copy, imagery and interactions.

**Live:** https://martinn25.github.io/moult/

**Stack:** HTML5, CSS3 and vanilla JavaScript. There is no framework and no build step. The site works from a web server and also when opened straight from disk. Fonts are Hanken Grotesk, with Onest for Cyrillic, both from Google Fonts.

## Files
- `index.html`: markup and all styles.
- `js/i18n.js`: every text in EN / DE / UA, including case studies, journal notes and legal texts.
- `js/main.js`: language switching, animations, slider, brief builder, carousel, dialogs and cookie panel.
- `assets/video/`: the hero loop in two sizes. `assets/img/`: photos and case images. `assets/favicon.svg`.

## Languages
- Switch with the EN / DE / UA dropdown in the menu, or with the segmented control in the mobile menu.
- The choice is remembered in `localStorage`. On a first visit the language follows the browser.
- Direct links: `index.html?lang=en`, `?lang=de`, `?lang=ua`.
- Everything is translated: headings (lines are re-split for each language), buttons, aria labels, the page title and description, dates (formatted per locale), the brief sentence and the email it opens, case studies, journal notes and legal pages.

## Sections
1. Menu with the language dropdown; full-screen menu on mobile.
2. Hero with a looping ink-in-water video.
3. Numbers: an outlined 64 / 66 / 68 stack and three facts.
4. **Before / After** slider (mouse, touch and keyboard) with two cases.
5. Manifesto: a photo set inside a giant word.
6. Services: three tiles.
7. Marquee of client brands.
8. Process: a sticky title and four stacking cards.
9. Brief builder: chips build a sentence, and the button opens a pre-filled email.
10. Selected work rail. BERG and STUBE open their before/after case; Halden and NORDA open a case dialog.
11. Journal: four notes, each opening in a dialog.
12. Call-to-action block.
13. Footer with legal dialogs (Terms, Privacy, Imprint) and a cookie settings panel.

**Deep links:**
- Legal pages: `#terms`, `#privacy`, `#imprint`.
- Case dialogs: `#case-halden`, `#case-norda`.
- Journal notes: `#note-1` … `#note-4`.

## Motion
- Animations use only `transform` and `opacity`, with the easing `cubic-bezier(.23,1,.32,1)`.
- Parallax uses CSS scroll timelines, with no scroll-event scripts.
- `prefers-reduced-motion` is respected. The video is skipped when the user has reduced motion or Save-Data turned on.

## Assets
- Hero video: Pexels clip 7794279, trimmed to a seamless 14.5 s loop.
- Photos: Pexels. The mockups carry brand marks (BERG, STUBE, HALDEN, NORDA) baked in for this project, and the clay photo is duotoned.

## Notes
All brands, numbers, people, journal notes, contacts and legal details are demo content for a portfolio piece.

Developed by Maksym Martyniuk (MARTINM).
