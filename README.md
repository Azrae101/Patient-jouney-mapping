# Two paths through mono

A patient journey map of my treatment for infectious mononucleosis (mono) in October 2021, made as an interactive A3 poster.

The calendar compares two lines. The solid line shows how I felt. The dotted line shows how it could have felt if the care had let me take part. The hatched area between them marks where better care could have made a difference. Below the calendar are a sensory heatmap and my sensory product, the Bedside Comfort Kit, with its mediation and Product Impact Tool analysis.

**Live version:** https://azrae101.github.io/Patient-jouney-mapping/

## Files

| File | What it holds |
|---|---|
| `index.html` | Page structure |
| `data.js` | **All text and data**: the days, both curves, senses, wishes, kit analysis and references |
| `script.js` | Builds the poster from `data.js`, places the graph labels, and handles Play, the view toggle and hover |
| `scenes.js` | Placeholders for the hand drawings in the graph |
| `style.css` | Layout (fixed A3 size, 2400 × 1697 px) and print styles |
| `fonts/` | Archivo and Caveat, stored locally so the exports always use them |
| `images/` | Hand drawings (see below) |
| `sketch-references/` | Reference pictures to copy for the hand drawings |
| `export.py` | Creates the PNG and the PDF |
| `patient-journey.png` / `.pdf` | Final exports |
| `backup/` | Original files from before the redesign |

## View it locally

Open `index.html` in a browser. Nothing has to be installed or built. On screen, the poster scales to fit the window.

## Edit the content

Change the text in `data.js`, not in the HTML. The graph labels place themselves: each one starts at the offset given in `CURVE_NOW` or `CURVE_NEXT` and moves the smallest distance needed to stay inside its calendar column and clear of the lines.

The page has almost no spare space. After adding text, run the export and check that nothing is cut off at the bottom.

## Hand drawings

Save drawings as PNG files with a white or transparent background. Each one replaces its dashed placeholder automatically:

| File | Where | Shape |
|---|---|---|
| `images/comfort-kit.png` | Comfort Kit panel | about 4 : 3, at least 1200 px wide |
| `images/sketch-home.png` | Graph, 11 Oct | about 4 : 1 (e.g. 700 × 180 px) |
| `images/sketch-gp.png` | Graph, 12 Oct | about 6 : 1 (e.g. 1000 × 180 px) |
| `images/sketch-ward.png` | Graph, 16 Oct | about 7 : 1 (e.g. 950 × 140 px) |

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

The website (layout, code and text editing) was made with Claude (Anthropic), an AI assistant, prompted step by step through conversation. It did not do anything independently; every change came from my prompts. The experiences, notes, decisions and drawings are my own.
