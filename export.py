"""Export the patient journey poster as an A3 PDF and a high-resolution PNG.

Usage:
    pip install playwright
    python -m playwright install chromium
    python export.py

Writes:
    patient-journey.pdf  A3 landscape (420 x 297 mm), vector text.
                         Page 1 is the scan of my handwritten notes, page 2 the poster.
    patient-journey.png  4800 x 3394 px (A3 at about 290 dpi)
"""
import base64
from io import BytesIO
from pathlib import Path

from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri() + "?export"
PAGE_W, PAGE_H = 2400, 1697  # layout size in CSS px (A3 ratio)
PAGE_W_MM = 420 / 25.4 * 96  # A3 width in CSS px (1587.4)
SCAN = ROOT / "images" / "Journey map Clara Holst.jpg"  # handwritten notes, first page of the PDF
A3 = dict(width="420mm", height="297mm", print_background=True,
          margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})


def scan_pdf(browser) -> bytes:
    """The scan of the handwritten notes, fitted onto one A3 landscape page."""
    img = base64.b64encode(SCAN.read_bytes()).decode()
    page = browser.new_page()
    page.set_content(f"""<style>@page{{size:420mm 297mm;margin:0}}html,body{{margin:0;height:100%;background:#fff}}
      body{{display:flex;align-items:center;justify-content:center}}
      img{{max-width:400mm;max-height:277mm}}</style><img src="data:image/jpeg;base64,{img}">""")
    page.wait_for_load_state()
    pdf = page.pdf(**A3)
    page.close()
    return pdf


def main() -> None:
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # PNG: render at 2x for sharp text and illustrations.
        page = browser.new_page(viewport={"width": PAGE_W, "height": PAGE_H}, device_scale_factor=2)
        page.goto(URL)
        page.wait_for_function("window.__ready === true")  # fonts loaded, labels placed
        page.query_selector("#page").screenshot(path=str(ROOT / "patient-journey.png"))

        # PDF: the print stylesheet scales the 2400 px page to exactly 420 mm.
        # Scale the finished 2400 px layout down to 420 mm instead of using the print
        # stylesheet's CSS zoom, which re-wraps the text and makes the poster taller.
        page.emulate_media(media="print")
        page.add_style_tag(content=".page { zoom: 1 !important; }")
        poster = page.pdf(**A3, scale=PAGE_W_MM / PAGE_W)
        notes = scan_pdf(browser)
        browser.close()

    out = PdfWriter()
    for part in (notes, poster):
        for pg in PdfReader(BytesIO(part)).pages:
            out.add_page(pg)
    with open(ROOT / "patient-journey.pdf", "wb") as f:
        out.write(f)
    print("Wrote patient-journey.png and patient-journey.pdf")


if __name__ == "__main__":
    main()
