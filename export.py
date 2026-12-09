"""Export the patient journey poster as an A3 PDF and a high-resolution PNG.

Usage:
    pip install playwright
    python -m playwright install chromium
    python export.py

Writes:
    patient-journey.pdf  A3 landscape (420 x 297 mm), vector text
    patient-journey.png  4800 x 3394 px (A3 at about 290 dpi)
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri() + "?export"
PAGE_W, PAGE_H = 2400, 1697  # layout size in CSS px (A3 ratio)


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # PNG: render at 2x for sharp text and illustrations.
        page = browser.new_page(viewport={"width": PAGE_W, "height": PAGE_H}, device_scale_factor=2)
        page.goto(URL)
        page.wait_for_function("window.__ready === true")  # fonts loaded, labels placed
        page.query_selector("#page").screenshot(path=str(ROOT / "patient-journey.png"))

        # PDF: the print stylesheet scales the 2400 px page to exactly 420 mm.
        page.emulate_media(media="print")
        page.pdf(
            path=str(ROOT / "patient-journey.pdf"),
            width="420mm",
            height="297mm",
            print_background=True,
            margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
        )
        browser.close()
    print("Wrote patient-journey.png and patient-journey.pdf")


if __name__ == "__main__":
    main()
