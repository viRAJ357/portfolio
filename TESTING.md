# Chrome edition — build and smoke tests

25 December 2026

- TypeScript and Vite production build: passed.
- Desktop Chromium 1440 × 900: opening monogram, GO LIVE, character and 3D N canvas, left/right stage moves, projects, category filter, modal / Escape, repository search and résumé route: passed.
- Mobile Chromium 390 × 844, reduced motion: no horizontal overflow, static artwork fallback, navigation opens.
- No JavaScript page errors or console errors in the full desktop/mobile smoke test.
- A contact-section reveal issue found by screenshot inspection was fixed; the contact section no longer starts transparent, and ScrollTrigger refreshes when filters/repository search alter layout. Final Chromium contact test confirmed heading opacity 1, correct scroll position, visible required form fields, stage-contact state, motion toggle and zero page errors.
- External demo and certificate links were not exhaustively checked on this pass. Contact uses the user's local email app; no external submission backend is configured.
- Three.js large-chunk warning remains. The 3D relief is not a freely rotatable full character model, and no soundtrack from the reference is included.
- The site has not yet been published to a hosting provider; a static deployment ZIP is supplied.
