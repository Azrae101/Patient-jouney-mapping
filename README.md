# Two paths through mono

A patient journey map of my treatment for infectious mononucleosis (mono) in October 2021, made as an interactive A3 poster.

The calendar compares two lines. The solid line shows how I felt. The dotted line shows how it could have felt if the care had let me take part. The hatched area between them marks where better care could have made a difference. Below the calendar are a sensory heatmap and my sensory product, the Comfort Kit, with its mediation and Product Impact Tool analysis.

**Live version:** https://azrae101.github.io/Patient-jouney-mapping/

## Files

| File | What it holds |
|---|---|
| `index.html` | Page structure |
| `data.js` | **All text and data**: the days, both curves, senses, wishes, kit analysis and references |
| `script.js` | Builds the poster from `data.js`, places the graph labels, and handles Play, the view toggle and hover |
| `style.css` | Layout (fixed A3 size, 2400 × 1697 px) and print styles |
| `fonts/` | Archivo and Caveat, stored locally so the exports always use them |
| `images/` | The Comfort Kit drawing (see below) |
| `sketch-references/` | Reference picture to copy for the Comfort Kit drawing |
| `export.py` | Creates the PNG and the PDF |
| `patient-journey.png` / `.pdf` | Final exports |
| `backup/` | Original files from before the redesign |

## Game view: walk through Odense

`journey.html` shows the same journey as a small game. My Stardew Valley character walks through Odense Valley, the pixel-art Odense from `Odense Valley.html`, from home to my GP in the city centre, to OUH and back home. Meanwhile, both feeling lines draw themselves in a large graph underneath. A room scene shows where I was each day, as it was or as it could have been. It uses the same `data.js`, so text changes appear in both views.

- Play, pause and step through the days; click or drag on the graph to move through time. Keys: space, arrows, 1–3 for the views.
- "Follow me" keeps the camera on me; "Whole map" shows all of Odense. Drag to pan, scroll to zoom.
- The world (tiles, houses, trees, the doctor's office and OUH) comes from `Odense Valley.html`, copied into `valley.js` without its player and controls. If the world in that page changes, copy it into `valley.js` again.
- Places, routes and the room scene for each day are in the `GAME` section at the end of `data.js` (pixel positions in the 5664 × 3040 world). Routes are found in the world itself: along paths and roads where possible, across bridges, and never through water, a house, a roof or a tree. Days with a walk last long enough for a steady walking pace.
- The health and energy bars (`images/HealthBar.png`, top right of the map) fill and change colour (green, yellow, red) with the levels in `GAME.bars` (what happened) and `GAME.barsFuture` (the possible future) in `data.js`. In the possible future they still drop in hospital, but less, and energy returns sooner. In the "Both" view a dashed blue mark shows the possible-future level.
- The room scenes are drawn in code (`drawRoom` in `journey.js`), with my avatar shrunk to its sprite size (each small pixel takes the colour that covers most of its block, so eyes and outlines survive). The walk animation is built from my four character pictures.
- The Comfort Kit items are pixel pictures in `images/kit/`, made from the originals in `Comfort-kit-items/` (trimmed; the sleep mask's white background removed; the three lollies put side by side). On the poster they form the kit tray, labelled from `KIT` in `data.js` (`img`, `short`). In the game they appear in the possible-future hospital rooms and in the Comfort Kit toolbar on the map, which picks out the items used each day (`kit` in `GAME.days`).
- The character pictures are `images/me-front.png`, `me-back.png`, `me-left.png` and `me-right.png`.
- The pixel font is Pixelify Sans, with digits from Press Start 2P because Pixelify's 2, 5 and 8 look alike (both SIL Open Font License, see `fonts/*-OFL.txt`).

The autumn and winter versions of the world are recoloured in the browser when the page loads (about two seconds), separately for the ground and for the trees and houses on it.

## View it locally

Open `index.html` in a browser. Nothing has to be installed or built. On screen, the poster scales to fit the window.

## Edit the content

Change the text in `data.js`, not in the HTML. The graph labels place themselves: each one starts at the offset given in `CURVE_NOW` or `CURVE_NEXT` and moves the smallest distance needed to stay inside its calendar column and clear of the lines.

The page has almost no spare space. After adding text, run the export and check that nothing is cut off at the bottom.

## Comfort Kit drawing

Save the drawing as `images/comfort-kit.png`: a PNG with a white or transparent background, about 4 : 3 and at least 1200 px wide. It replaces the dashed placeholder automatically. `sketch-references/sketch-comfort-kit.png` shows the six items to draw.

## Export PNG and PDF

```
pip install playwright
python -m playwright install chromium
python export.py
```

This writes `patient-journey.pdf` (one A3 landscape page, with real text you can select) and `patient-journey.png` (4800 × 3394 px). Printing from the browser also gives A3 landscape.

## Publish on GitHub Pages

1. Push the repository to GitHub.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. After a minute the site appears at https://azrae101.github.io/Patient-jouney-mapping/.

## AI use

The website (layout, code and text editing) was made with Claude (Anthropic), an AI assistant, prompted step by step through conversation. It did not do anything independently; every change came from my prompts. The experiences, notes and decisions are my own, and the pixel art is either from Stardew Valley (© ConcernedApe) or inspired by it.
