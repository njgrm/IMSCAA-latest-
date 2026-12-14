# IMSCCA — Presentation Slide Images

Ready-to-use 16:9 slides in the style of the group's existing deck (navy / green / orange, IMSCCA logo, wave footer). Text is real text rendered from HTML, so it is sharp at any projector size — these are not AI-generated images.

| File | Slide | Matches in the video script |
| --- | --- | --- |
| `01-cover.png` | Title slide with the group members | Segment 1 (0:00–0:40) |
| `02-project-overview.png` | Website + Android app, what the video covers | Segment 1 |
| `03-why-mobile-app.png` | Purpose of the mobile app | Segment 3 (2:10–2:45) |
| `04-platform-tools-technologies.png` | Platform, tools, technologies | Segment 7 (6:45–7:30) |
| `05-testing-challenges-solutions.png` | Testing, challenges, solutions | Segment 8 (7:30–8:30) |
| `06-conclusion-future.png` | Conclusion and future improvements | Segment 9 (8:30–9:15) |

All images are **1600 × 900** (16:9), which scales cleanly to 1280 × 720 or 1920 × 1080.

## Use them

- **PowerPoint / Google Slides / Canva:** insert each PNG as a full-slide picture, or use the cover as a template and paste the bullet text into new slides.
- The bullets are short on purpose — they are cues, not a script. The spoken script stays in [`../VIDEO_PRESENTATION.md`](../VIDEO_PRESENTATION.md).
- Slide 03 (why mobile) and slide 04 (tools) work well as the visual while the live app/website demo runs; you do not need to read them word for word.

## Edit the source

`slides.html` contains all six slides. Open it in a browser:

- `slides.html#cover`
- `slides.html#overview`
- `slides.html#why`
- `slides.html#tools`
- `slides.html#testing`
- `slides.html#conclusion`

Edit the HTML, then re-capture each slide at its native 1280 × 720 size. The PNGs here were captured at 1.25× device pixel ratio, hence 1600 × 900.

The logo in `assets/logo.png` is a copy of `../mobile/assets/brand/logo.png`. Replace it if the brand mark changes.
