"""
OpenPath Handwritten-Style Classroom Notebook PDF Generator.

Produces light-cream ruled A4 notebook PDFs using embedded TrueType handwriting
and monospace fonts with selectable text, vector diagrams, expected output boxes,
and plain-text per-page manifests for OpenPath search, Read Aloud, and AI RAG.
"""

import json
import os
import textwrap
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

FONT_HAND = "/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf"
FONT_BODY = "/System/Library/Fonts/Supplemental/Comic Sans MS.ttf"
FONT_BODY_BOLD = "/System/Library/Fonts/Supplemental/Comic Sans MS Bold.ttf"
FONT_CODE = "/System/Library/Fonts/Supplemental/Andale Mono.ttf"

_FONTS_REGISTERED = False


def register_fonts():
    global _FONTS_REGISTERED
    if _FONTS_REGISTERED:
        return
    pdfmetrics.registerFont(TTFont("HandHeading", FONT_HAND))
    pdfmetrics.registerFont(TTFont("HandBody", FONT_BODY))
    pdfmetrics.registerFont(TTFont("HandBodyBold", FONT_BODY_BOLD))
    pdfmetrics.registerFont(TTFont("CodeMono", FONT_CODE))
    _FONTS_REGISTERED = True


# Colors (0-1 RGB)
CREAM_BG = (1.0, 0.992, 0.953)        # #FFFDF3
RULED_BLUE = (0.855, 0.905, 0.955)    # subtle horizontal rule
MARGIN_RED = (0.875, 0.46, 0.46)      # vertical left margin rule
HEAD_NAVY = (0.06, 0.16, 0.35)        # main underlined headings
TEAL_PRIMARY = (0.055, 0.31, 0.29)    # #0E4F4A accent
GREEN_SUB = (0.06, 0.42, 0.26)        # green subheadings
INK_BLUE = (0.08, 0.22, 0.44)         # dark blue body explanation
RED_IMPORTANT = (0.65, 0.12, 0.17)    # red key points & pitfalls
CODE_BG = (0.945, 0.965, 0.96)
CODE_BORDER = (0.78, 0.84, 0.83)
CODE_INK = (0.07, 0.18, 0.24)
OUT_BG = (0.91, 0.96, 0.937)          # #E8F5EF
OUT_BORDER = (0.055, 0.31, 0.29)
FORMULA_BG = (1.0, 0.975, 0.78)       # highlight strip
MUTED_GRAY = (0.38, 0.43, 0.41)


def _draw_notebook_chrome(c, w, h, course_title, page_spec, page_num, total_pages):
    # Cream paper
    c.setFillColorRGB(*CREAM_BG)
    c.rect(0, 0, w, h, fill=1, stroke=0)

    # Subtle horizontal ruled lines across writing region
    c.setStrokeColorRGB(*RULED_BLUE)
    c.setLineWidth(0.55)
    y = h - 98
    while y >= 54:
        c.line(18, y, w - 18, y)
        y -= 18

    # Double red left margin
    c.setStrokeColorRGB(*MARGIN_RED)
    c.setLineWidth(1.1)
    c.line(50, 38, 50, h - 30)
    c.setLineWidth(0.5)
    c.line(53, 38, 53, h - 30)

    # Top running header
    c.setFont("HandBody", 8.5)
    c.setFillColorRGB(*TEAL_PRIMARY)
    c.drawString(62, h - 34, f"OpenPath · {course_title}  |  Chapter {page_spec['chapter']}: {page_spec['chapter_title']}")
    c.drawRightString(w - 28, h - 34, "Handwritten-Style Study Notes")
    c.setStrokeColorRGB(*TEAL_PRIMARY)
    c.setLineWidth(0.6)
    c.line(62, h - 40, w - 28, h - 40)

    # Main underlined title
    c.setFont("HandHeading", 16.5)
    c.setFillColorRGB(*HEAD_NAVY)
    title_text = f"{page_num}. {page_spec['title']}"
    c.drawString(62, h - 68, title_text)
    title_w = min(w - 92, c.stringWidth(title_text, "HandHeading", 16.5) + 8)
    c.setStrokeColorRGB(*HEAD_NAVY)
    c.setLineWidth(1.3)
    c.line(62, h - 73, 62 + title_w, h - 73)

    # Level / page tag
    c.setFont("HandBodyBold", 8)
    c.setFillColorRGB(*MUTED_GRAY)
    c.drawRightString(w - 28, h - 67, f"Page {page_num} of {total_pages}")

    # Bottom footer with honest attribution
    c.setStrokeColorRGB(*RULED_BLUE)
    c.setLineWidth(0.7)
    c.line(62, 40, w - 28, 40)
    c.setFont("HandBody", 7.8)
    c.setFillColorRGB(*MUTED_GRAY)
    c.drawString(62, 26, "Original OpenPath handwritten-style study material (selectable accessible PDF, not scanned handwriting).")
    c.setFont("HandBodyBold", 8.5)
    c.setFillColorRGB(*HEAD_NAVY)
    c.drawRightString(w - 28, 26, f"{page_num} / {total_pages}")


def _draw_wrapped(c, text, x, y, max_chars, font_name, font_size, color_rgb, leading=14.5):
    c.setFont(font_name, font_size)
    c.setFillColorRGB(*color_rgb)
    lines = []
    for para in str(text).split("\n"):
        if not para.strip():
            lines.append("")
            continue
        lines.extend(textwrap.wrap(para, width=max_chars) or [""])
    for line in lines:
        c.drawString(x, y, line)
        y -= leading
    return y, lines


def _draw_diagram(c, diagram, x, y, width):
    """Draw neat vector diagrams with arrows & boxes using ReportLab primitives."""
    dtype = diagram.get("type", "flow")
    nodes = diagram.get("nodes", [])
    caption = diagram.get("caption", "")
    box_h = 26
    pad_top = 18
    total_h = 62 if dtype != "layers" else (len(nodes) * 26 + 28)

    # Diagram container
    c.setFillColorRGB(1.0, 0.998, 0.975)
    c.setStrokeColorRGB(0.72, 0.80, 0.78)
    c.setLineWidth(0.9)
    c.roundRect(x, y - total_h, width, total_h, 6, fill=1, stroke=1)

    if caption:
        c.setFont("HandBodyBold", 8.5)
        c.setFillColorRGB(*TEAL_PRIMARY)
        c.drawString(x + 10, y - 13, f"Diagram: {caption}")

    if dtype == "layers" and nodes:
        cur_y = y - 24
        for idx, label in enumerate(nodes):
            lw = width - 48
            lx = x + 24
            c.setFillColorRGB(0.91, 0.96, 0.94) if idx % 2 == 0 else c.setFillColorRGB(0.97, 0.95, 0.88)
            c.setStrokeColorRGB(*TEAL_PRIMARY)
            c.setLineWidth(0.9)
            c.roundRect(lx, cur_y - 18, lw, 18, 4, fill=1, stroke=1)
            c.setFont("HandBodyBold", 8.5)
            c.setFillColorRGB(*HEAD_NAVY)
            c.drawCentredString(lx + lw / 2, cur_y - 12.5, str(label))
            if idx < len(nodes) - 1:
                ax = lx + lw / 2
                c.setStrokeColorRGB(*RED_IMPORTANT)
                c.line(ax, cur_y - 18, ax, cur_y - 25)
            cur_y -= 24
    elif nodes:
        n = len(nodes)
        gap = 18
        usable = width - 20 - gap * max(0, n - 1)
        bw = max(62, usable / max(1, n))
        bx = x + 10
        by = y - pad_top - box_h - 6
        for i, node in enumerate(nodes):
            c.setFillColorRGB(0.91, 0.96, 0.94) if i % 2 == 0 else c.setFillColorRGB(0.99, 0.96, 0.86)
            c.setStrokeColorRGB(*HEAD_NAVY)
            c.setLineWidth(1.0)
            c.roundRect(bx, by, bw, box_h, 4, fill=1, stroke=1)
            c.setFont("HandBodyBold", 8.2)
            c.setFillColorRGB(*INK_BLUE)
            short = str(node)[:22]
            c.drawCentredString(bx + bw / 2, by + 9.5, short)
            if i < n - 1:
                ax1 = bx + bw + 2
                ax2 = bx + bw + gap - 2
                ay = by + box_h / 2
                c.setStrokeColorRGB(*RED_IMPORTANT)
                c.setLineWidth(1.2)
                c.line(ax1, ay, ax2, ay)
                c.line(ax2 - 4, ay + 3, ax2, ay)
                c.line(ax2 - 4, ay - 3, ax2, ay)
            bx += bw + gap

    return y - total_h - 8


def build_course_pdf(course_title, out_pdf_path, pages):
    """Render all pages into out_pdf_path and write <out_pdf_path>.pages.json."""
    register_fonts()
    os.makedirs(os.path.dirname(out_pdf_path), exist_ok=True)
    w, h = A4
    c = canvas.Canvas(out_pdf_path, pagesize=A4)
    c.setTitle(f"{course_title} — Handwritten-Style Study Notes")
    c.setAuthor("OpenPath Curriculum Team")

    total = len(pages)
    extracted_pages = []
    left_x = 64
    content_w = w - left_x - 28  # ~503 pt

    for idx, p in enumerate(pages, start=1):
        _draw_notebook_chrome(c, w, h, course_title, p, idx, total)
        y = h - 94
        page_text_parts = [f"Chapter {p['chapter']}: {p['chapter_title']} - {p['title']}"]

        # Section 1: Concept Explanation
        c.setFont("HandHeading", 12)
        c.setFillColorRGB(*GREEN_SUB)
        c.drawString(left_x, y, "Concept & Intuition")
        y -= 15
        y, lines = _draw_wrapped(c, p["concept"], left_x, y, 82, "HandBody", 10.2, INK_BLUE, leading=13.8)
        page_text_parts.append("Concept & Intuition: " + p["concept"])
        y -= 4

        # Highlighted formula / rule pill if provided
        if p.get("formula"):
            fh = 22
            c.setFillColorRGB(*FORMULA_BG)
            c.setStrokeColorRGB(0.82, 0.72, 0.25)
            c.setLineWidth(0.9)
            c.roundRect(left_x, y - fh, content_w, fh, 4, fill=1, stroke=1)
            c.setFont("HandBodyBold", 9.6)
            c.setFillColorRGB(*HEAD_NAVY)
            c.drawString(left_x + 8, y - 14.5, f"Key Rule / Syntax: {p['formula'][:88]}")
            page_text_parts.append("Key Rule: " + p["formula"])
            y -= fh + 7

        # Real-world analogy
        if p.get("analogy"):
            c.setFont("HandHeading", 11.5)
            c.setFillColorRGB(*GREEN_SUB)
            c.drawString(left_x, y, "Real-World Example")
            y -= 14
            y, _ = _draw_wrapped(c, p["analogy"], left_x, y, 84, "HandBody", 9.8, INK_BLUE, leading=13.2)
            page_text_parts.append("Real-World Example: " + p["analogy"])
            y -= 4

        # Optional vector diagram
        if p.get("diagram") and y > 350:
            y = _draw_diagram(c, p["diagram"], left_x, y, content_w)
            page_text_parts.append(
                f"Diagram ({p['diagram'].get('caption', '')}): " + " -> ".join(p["diagram"].get("nodes", []))
            )

        # Worked Example Code Block + Expected Output
        if p.get("code"):
            c.setFont("HandHeading", 11.5)
            c.setFillColorRGB(*GREEN_SUB)
            c.drawString(left_x, y, f"Worked Example: {p.get('example_title', 'Program Trace')}")
            y -= 12

            code_lines = []
            for raw in p["code"].strip("\n").split("\n"):
                code_lines.extend(textwrap.wrap(raw, width=76, replace_whitespace=False) or [""])
            code_h = len(code_lines) * 11.5 + 14
            c.setFillColorRGB(*CODE_BG)
            c.setStrokeColorRGB(*CODE_BORDER)
            c.setLineWidth(0.9)
            c.roundRect(left_x, y - code_h, content_w, code_h, 5, fill=1, stroke=1)
            cy = y - 12
            c.setFont("CodeMono", 8.6)
            c.setFillColorRGB(*CODE_INK)
            for cl in code_lines:
                c.drawString(left_x + 9, cy, cl)
                cy -= 11.5
            page_text_parts.append("Code Example:\n" + p["code"])
            y -= code_h + 6

        if p.get("output"):
            out_lines = []
            for raw in p["output"].strip("\n").split("\n"):
                out_lines.extend(textwrap.wrap(raw, width=76) or [""])
            out_h = len(out_lines) * 11 + 18
            c.setFillColorRGB(*OUT_BG)
            c.setStrokeColorRGB(*OUT_BORDER)
            c.setLineWidth(1.0)
            c.roundRect(left_x, y - out_h, content_w, out_h, 5, fill=1, stroke=1)
            c.setFont("HandBodyBold", 8.2)
            c.setFillColorRGB(*TEAL_PRIMARY)
            c.drawString(left_x + 8, y - 11, "Expected Output:")
            oy = y - 22
            c.setFont("CodeMono", 8.4)
            c.setFillColorRGB(*HEAD_NAVY)
            for ol in out_lines:
                c.drawString(left_x + 9, oy, ol)
                oy -= 11
            page_text_parts.append("Expected Output:\n" + p["output"])
            y -= out_h + 7

        # Red Important Point / Pitfall box
        if p.get("important") and y > 135:
            imp_wrapped = textwrap.wrap(p["important"], width=78) or [""]
            imp_h = len(imp_wrapped) * 12 + 18
            c.setFillColorRGB(1.0, 0.96, 0.96)
            c.setStrokeColorRGB(*RED_IMPORTANT)
            c.setLineWidth(0.9)
            c.roundRect(left_x, y - imp_h, content_w, imp_h, 5, fill=1, stroke=1)
            c.setFont("HandBodyBold", 8.8)
            c.setFillColorRGB(*RED_IMPORTANT)
            c.drawString(left_x + 8, y - 12, "Important Exam & Debugging Note:")
            iy = y - 24
            c.setFont("HandBody", 9.0)
            for il in imp_wrapped:
                c.drawString(left_x + 8, iy, il)
                iy -= 12
            page_text_parts.append("Important Note: " + p["important"])
            y -= imp_h + 7

        # Practice & Summary Footer Section (stays above y=48)
        if p.get("practice") and y > 68:
            c.setFont("HandHeading", 11)
            c.setFillColorRGB(*GREEN_SUB)
            c.drawString(left_x, y, "Practice / Interview Check:")
            y -= 13
            y, _ = _draw_wrapped(c, p["practice"], left_x, y, 86, "HandBody", 9.0, INK_BLUE, leading=12.0)
            page_text_parts.append("Practice & Summary: " + p["practice"])

        if y < 44:
            print(f"WARN OVERFLOW: {course_title} p{idx} ({p['title']}) bottom y={y:.1f}")

        c.showPage()
        extracted_pages.append({
            "pageNumber": idx,
            "extractedText": "\n".join(page_text_parts),
        })

    c.save()
    pages_json_path = out_pdf_path + ".pages.json"
    with open(pages_json_path, "w", encoding="utf-8") as f:
        json.dump({"title": course_title, "pageCount": total, "pages": extracted_pages}, f, indent=2)
    return total, os.path.getsize(out_pdf_path)
