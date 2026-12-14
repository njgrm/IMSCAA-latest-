#!/usr/bin/env python3
"""Build the Word version of PROJECT_DOCUMENTATION.md.

Usage:
    python scripts/build-docx.py [source.md] [output.docx]

Requires python-docx (pip install python-docx). Images are read from the paths
written in the markdown, so run it from the repository root.
"""

from __future__ import annotations

import os
import re
import struct
import sys

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

NAVY = RGBColor(0x16, 0x30, 0x3F)
GREEN = RGBColor(0x2E, 0x9B, 0x63)
ORANGE = RGBColor(0xF4, 0x5D, 0x05)
MUTED = RGBColor(0x4A, 0x5F, 0x6A)
GRAY = RGBColor(0x6B, 0x72, 0x80)

BODY_FONT = "Calibri"
CODE_FONT = "Consolas"


def set_cell_shading(cell, hex_color: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tc_pr.append(shd)


def set_cell_margins(cell, top=40, bottom=40, left=80, right=80) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    mar = OxmlElement("w:tcMar")
    for tag, value in (("top", top), ("bottom", bottom), ("start", left), ("end", right)):
        node = OxmlElement(f"w:{tag}")
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")
        mar.append(node)
    tc_pr.append(mar)


def mark_header_row(row) -> None:
    tr_pr = row._tr.get_or_add_trPr()
    header = OxmlElement("w:tblHeader")
    header.set(qn("w:val"), "true")
    tr_pr.append(header)


def keep_row_whole(row) -> None:
    tr_pr = row._tr.get_or_add_trPr()
    cant = OxmlElement("w:cantSplit")
    cant.set(qn("w:val"), "true")
    tr_pr.append(cant)


def add_hyperlink(paragraph, url: str, text: str) -> None:
    part = paragraph.part
    r_id = part.relate_to(
        url,
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",
        is_external=True,
    )
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)
    hyperlink.set(qn("w:history"), "1")
    run = OxmlElement("w:r")
    r_pr = OxmlElement("w:rPr")
    color = OxmlElement("w:color")
    color.set(qn("w:val"), "1F6FEB")
    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    r_pr.append(color)
    r_pr.append(underline)
    run.append(r_pr)
    t = OxmlElement("w:t")
    t.set(qn("xml:space"), "preserve")
    t.text = text
    run.append(t)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


TOKEN = re.compile(r"(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\n]+\*)")


def add_inline(paragraph, text: str, bold: bool = False, italic: bool = False,
               size: float | None = None, color: RGBColor | None = None) -> None:
    for piece in TOKEN.split(text):
        if not piece:
            continue
        if piece.startswith("**") and piece.endswith("**") and len(piece) > 4:
            add_inline(paragraph, piece[2:-2], True, italic, size, color)
            continue
        if piece.startswith("`") and piece.endswith("`") and len(piece) > 2:
            run = paragraph.add_run(piece[1:-1])
            run.font.name = CODE_FONT
            run.font.size = Pt((size or 10.5) - 1)
            run.font.color.rgb = RGBColor(0x8A, 0x2F, 0x0B)
            continue
        link = re.fullmatch(r"\[([^\]]+)\]\(([^)]+)\)", piece)
        if link:
            label, url = link.group(1), link.group(2)
            if url.startswith("#"):
                run = paragraph.add_run(label)
                run.bold = bold
                run.italic = italic
                if color:
                    run.font.color.rgb = color
                if size:
                    run.font.size = Pt(size)
            else:
                add_hyperlink(paragraph, url, label)
            continue
        if piece.startswith("*") and piece.endswith("*") and len(piece) > 2:
            add_inline(paragraph, piece[1:-1], bold, True, size, color)
            continue
        run = paragraph.add_run(piece)
        run.bold = bold
        run.italic = italic
        if size:
            run.font.size = Pt(size)
        if color:
            run.font.color.rgb = color


def parse_table(lines, start):
    rows = []
    i = start
    while i < len(lines) and lines[i].lstrip().startswith("|"):
        raw = lines[i].strip()
        if not re.match(r"^\|[\s:|-]+\|$", raw):
            cells = [c.strip() for c in raw.strip("|").split("|")]
            rows.append(cells)
        i += 1
    return rows, i


def add_table(doc, rows):
    cols = max(len(r) for r in rows)
    rows = [r + [""] * (cols - len(r)) for r in rows]
    table = doc.add_table(rows=0, cols=cols)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    size = 8 if cols >= 5 else 9
    for idx, row in enumerate(rows):
        cells = table.add_row().cells
        for j, value in enumerate(row):
            cell = cells[j]
            cell.text = ""
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.line_spacing = 1.0
            if idx == 0:
                set_cell_shading(cell, "16303F")
                add_inline(p, value, bold=True, size=size, color=RGBColor(0xFF, 0xFF, 0xFF))
            else:
                if idx % 2 == 0:
                    set_cell_shading(cell, "F2F6F8")
                add_inline(p, value, size=size)
            set_cell_margins(cell)
        if idx == 0:
            mark_header_row(table.rows[0])
        keep_row_whole(table.rows[-1])
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def add_code_block(doc, lines):
    table = doc.add_table(rows=1, cols=1)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell = table.rows[0].cells[0]
    set_cell_shading(cell, "F6F8FA")
    set_cell_margins(cell, 100, 100, 120, 120)
    cell.text = ""
    first = True
    for line in lines:
        p = cell.paragraphs[0] if first else cell.add_paragraph()
        first = False
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        run = p.add_run(line if line else " ")
        run.font.name = CODE_FONT
        run.font.size = Pt(8)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def png_size(path):
    with open(path, "rb") as fh:
        head = fh.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", head[16:24])


def add_image(doc, path):
    size = png_size(path)
    max_w = 6.2
    max_h = 8.6
    width = max_w
    if size:
        w, h = size
        if h / w > max_h / max_w:
            width = max_h * (w / h)
        name = os.path.basename(path).lower()
        if "icon" in name or "splash" in name:
            width = 2.0
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(8)
    p.add_run().add_picture(path, width=Inches(width))


def add_footer(doc):
    section = doc.sections[0]
    footer = section.footer
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("IMSCCA — Project Documentation   ·   Page ")
    run.font.size = Pt(8)
    run.font.color.rgb = GRAY
    add_field(p, "PAGE")
    run = p.add_run(" of ")
    run.font.size = Pt(8)
    run.font.color.rgb = GRAY
    add_field(p, "NUMPAGES")


def add_field(paragraph, instr: str) -> None:
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    text = OxmlElement("w:instrText")
    text.set(qn("xml:space"), "preserve")
    text.text = instr
    sep = OxmlElement("w:fldChar")
    sep.set(qn("w:fldCharType"), "separate")
    placeholder = OxmlElement("w:t")
    placeholder.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(text)
    run._r.append(sep)
    run._r.append(placeholder)
    run._r.append(end)
    run.font.size = Pt(8)
    run.font.color.rgb = GRAY


def main() -> int:
    source = sys.argv[1] if len(sys.argv) > 1 else "PROJECT_DOCUMENTATION.md"
    output = sys.argv[2] if len(sys.argv) > 2 else "IMSCCA-Project-Documentation.docx"
    if not os.path.exists(source):
        print(f"Source not found: {source}")
        return 1

    text = open(source, encoding="utf-8-sig").read().replace("\r\n", "\n")
    lines = text.split("\n")

    doc = Document()

    # Page setup: A4, comfortable margins
    section = doc.sections[0]
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    section.top_margin = Inches(0.75)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.8)
    section.right_margin = Inches(0.8)

    normal = doc.styles["Normal"]
    normal.font.name = BODY_FONT
    normal.font.size = Pt(10.5)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.12
    rpr = normal.element.get_or_add_rPr()
    fonts = rpr.find(qn("w:rFonts"))
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        rpr.append(fonts)
    fonts.set(qn("w:eastAsia"), BODY_FONT)

    add_footer(doc)

    i = 0
    first_h1 = True
    in_cover = True
    code_buffer = []
    in_code = False

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if stripped.startswith("```"):
            if in_code:
                add_code_block(doc, code_buffer)
                code_buffer = []
                in_code = False
            else:
                in_code = True
            i += 1
            continue
        if in_code:
            code_buffer.append(line)
            i += 1
            continue

        if not stripped:
            i += 1
            continue

        if stripped == "---":
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(6)
            p_pr = p._p.get_or_add_pPr()
            border = OxmlElement("w:pBdr")
            bottom = OxmlElement("w:bottom")
            bottom.set(qn("w:val"), "single")
            bottom.set(qn("w:sz"), "6")
            bottom.set(qn("w:space"), "1")
            bottom.set(qn("w:color"), "D5DEE4")
            border.append(bottom)
            p_pr.append(border)
            i += 1
            continue

        if stripped.startswith("#"):
            level = len(stripped) - len(stripped.lstrip("#"))
            title = stripped[level:].strip()
            if level == 1:
                p = doc.add_paragraph()
                p.paragraph_format.space_before = Pt(90)
                p.paragraph_format.space_after = Pt(6)
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_inline(p, title, bold=True, size=30, color=NAVY)
                first_h1 = False
            elif level == 2:
                p = doc.add_paragraph(style="Heading 2")
                p.paragraph_format.page_break_before = bool(
                    re.match(r"^(\d+\.|Appendix|Chapter|References|Member)", title)
                ) and not in_cover
                p.paragraph_format.space_before = Pt(14)
                p.paragraph_format.space_after = Pt(6)
                p.paragraph_format.keep_with_next = True
                add_inline(p, title, bold=True, size=15, color=NAVY)
                p_pr = p._p.get_or_add_pPr()
                border = OxmlElement("w:pBdr")
                bottom = OxmlElement("w:bottom")
                bottom.set(qn("w:val"), "single")
                bottom.set(qn("w:sz"), "10")
                bottom.set(qn("w:space"), "2")
                bottom.set(qn("w:color"), "2E9B63")
                border.append(bottom)
                p_pr.append(border)
            else:
                p = doc.add_paragraph(style="Heading 3")
                p.paragraph_format.space_before = Pt(10)
                p.paragraph_format.space_after = Pt(3)
                p.paragraph_format.keep_with_next = True
                add_inline(p, title, bold=True, size=11.5, color=GREEN)
            i += 1
            continue

        if stripped.startswith("|"):
            rows, i = parse_table(lines, i)
            add_table(doc, rows)
            continue

        image = re.fullmatch(r"!\[([^\]]*)\]\(([^)]+)\)", stripped)
        if image:
            path = image.group(2)
            if os.path.exists(path):
                add_image(doc, path)
            else:
                p = doc.add_paragraph()
                add_inline(p, f"[missing image: {path}]", italic=True, color=GRAY)
            i += 1
            continue

        if stripped.startswith("> "):
            quote = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                quote.append(lines[i].strip().lstrip(">").strip())
                i += 1
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.18)
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(8)
            p_pr = p._p.get_or_add_pPr()
            border = OxmlElement("w:pBdr")
            left = OxmlElement("w:left")
            left.set(qn("w:val"), "single")
            left.set(qn("w:sz"), "18")
            left.set(qn("w:space"), "6")
            left.set(qn("w:color"), "2E9B63")
            border.append(left)
            p_pr.append(border)
            shd = OxmlElement("w:shd")
            shd.set(qn("w:val"), "clear")
            shd.set(qn("w:color"), "auto")
            shd.set(qn("w:fill"), "F4F9F6")
            p_pr.append(shd)
            for n, chunk in enumerate(quote):
                if n:
                    p.add_run("\n")
                add_inline(p, chunk, size=9.5, color=MUTED)
            if in_cover:
                doc.add_page_break()
                in_cover = False
            continue

        checkbox = re.match(r"^-\s+\[([ xX])\]\s+(.*)$", stripped)
        if checkbox:
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.28)
            p.paragraph_format.first_line_indent = Inches(-0.22)
            p.paragraph_format.space_after = Pt(2)
            add_inline(p, ("☒ " if checkbox.group(1).lower() == "x" else "☐ ") + checkbox.group(2))
            i += 1
            continue

        bullet = re.match(r"^[-*]\s+(.*)$", stripped)
        if bullet:
            p = doc.add_paragraph()
            indent = 0.28 + 0.2 * max(0, (len(line) - len(line.lstrip())) // 2)
            p.paragraph_format.left_indent = Inches(indent)
            p.paragraph_format.first_line_indent = Inches(-0.22)
            p.paragraph_format.space_after = Pt(2)
            add_inline(p, "•  " + bullet.group(1))
            i += 1
            continue

        ordered = re.match(r"^(\d+)\.\s+(.*)$", stripped)
        if ordered:
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.32)
            p.paragraph_format.first_line_indent = Inches(-0.26)
            p.paragraph_format.space_after = Pt(2)
            add_inline(p, f"{ordered.group(1)}.  {ordered.group(2)}")
            i += 1
            continue

        p = doc.add_paragraph()
        add_inline(p, stripped)
        if stripped.startswith("**Figure"):
            p.paragraph_format.keep_with_next = True
            p.paragraph_format.space_before = Pt(8)
        i += 1

    doc.save(output)
    print(f"Wrote {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
