#!/usr/bin/env python3
"""Render contact-sheet PNGs for the ANSV sign catalogue (docs/senales/)."""

from __future__ import annotations

import json
from collections import defaultdict
from io import BytesIO
from pathlib import Path

import cairosvg
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = json.loads((ROOT / "data" / "assets.json").read_text(encoding="utf-8"))
SVG_DIR = ROOT / "public" / "images" / "questions"
OUT = ROOT / "docs" / "senales"

FAMILY_ORDER = ["P", "R", "I", "H", "S", "T", "F", "group"]
FAMILY_LABEL = {
    "P": "Preventivas (P)",
    "R": "Reglamentarias (R)",
    "I": "Informativas (I)",
    "H": "Horizontales (H)",
    "S": "Semáforos (S)",
    "T": "Transitorias (T)",
    "F": "Ferroviarias (F)",
    "group": "Resumen",
}

COLS = 8
PAD = 24
GAP = 14
CARD_W = 266
CARD_H = 236
IMG_H = 168
HEADER_H = 100
SECTION_H = 42
BG = (244, 246, 250)
CARD_BG = (255, 255, 255)
NAVY = (20, 35, 62)
TITLE = (18, 32, 58)
MUTED = (110, 118, 130)
BORDER = (216, 222, 232)


def font(size: int, bold: bool = False):
    path = (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
        if bold
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
    )
    if Path(path).exists():
        return ImageFont.truetype(path, size)
    return ImageFont.load_default()


FONT_TITLE = font(28, True)
FONT_SUB = font(14, False)
FONT_SEC = font(16, True)
FONT_ID = font(12, False)


def render_svg(path: Path, width: int, height: int) -> Image.Image:
    png = cairosvg.svg2png(url=str(path), output_width=width, output_height=height)
    return Image.open(BytesIO(png)).convert("RGBA")


def layout_assets(assets):
    by_family = defaultdict(list)
    for asset in assets:
        by_family[asset.get("signFamily", "group")].append(asset)
    for fam in by_family:
        by_family[fam].sort(key=lambda a: a["id"])
    return [(fam, by_family[fam]) for fam in FAMILY_ORDER if by_family.get(fam)]


def measure(sections):
    width = PAD * 2 + COLS * CARD_W + (COLS - 1) * GAP
    height = HEADER_H + PAD
    for _, items in sections:
        rows = (len(items) + COLS - 1) // COLS
        height += SECTION_H + rows * CARD_H + (rows - 1) * GAP + PAD
    return width, height


def draw_sheet(assets, title: str, subtitle: str, out_path: Path) -> None:
    sections = layout_assets(assets)
    width, height = measure(sections)
    im = Image.new("RGB", (width, height), BG)
    draw = ImageDraw.Draw(im)
    draw.text((PAD, 28), title, fill=TITLE, font=FONT_TITLE)
    draw.text((PAD, 64), subtitle, fill=MUTED, font=FONT_SUB)
    y = HEADER_H
    for fam, items in sections:
        draw.rectangle((0, y, width, y + SECTION_H), fill=NAVY)
        draw.text(
            (PAD, y + 11),
            f"{FAMILY_LABEL.get(fam, fam)} · {len(items)}",
            fill=(255, 255, 255),
            font=FONT_SEC,
        )
        y += SECTION_H + 8
        for i, asset in enumerate(items):
            col, row = i % COLS, i // COLS
            x = PAD + col * (CARD_W + GAP)
            yy = y + row * (CARD_H + GAP)
            draw.rectangle(
                (x, yy, x + CARD_W, yy + CARD_H - 28),
                fill=CARD_BG,
                outline=BORDER,
            )
            svg_path = SVG_DIR / f"{asset['id']}.svg"
            if svg_path.exists():
                thumb = render_svg(svg_path, CARD_W - 16, IMG_H)
                im.paste(thumb, (x + 8, yy + 8), thumb)
            bbox = draw.textbbox((0, 0), asset["id"], font=FONT_ID)
            tw = bbox[2] - bbox[0]
            draw.text(
                (x + (CARD_W - tw) / 2, yy + CARD_H - 22),
                asset["id"],
                fill=TITLE,
                font=FONT_ID,
            )
        rows = (len(items) + COLS - 1) // COLS
        y += rows * CARD_H + (rows - 1) * GAP + PAD
    im = im.crop((0, 0, width, y))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    im.save(out_path, "PNG", optimize=True)
    print(f"wrote {out_path} {im.size}")


def draw_zoom(ids: list[str], title: str, out_path: Path) -> None:
    zoom_w = PAD * 2 + len(ids) * CARD_W + (len(ids) - 1) * GAP
    zoom_h = 80 + CARD_H + PAD
    zoom = Image.new("RGB", (zoom_w, zoom_h), BG)
    draw = ImageDraw.Draw(zoom)
    draw.text((PAD, 24), title, fill=TITLE, font=FONT_TITLE)
    for i, sid in enumerate(ids):
        x = PAD + i * (CARD_W + GAP)
        y = 70
        draw.rectangle(
            (x, y, x + CARD_W, y + CARD_H - 28),
            fill=CARD_BG,
            outline=BORDER,
        )
        thumb = render_svg(SVG_DIR / f"{sid}.svg", CARD_W - 16, IMG_H)
        zoom.paste(thumb, (x + 8, y + 8), thumb)
        bbox = draw.textbbox((0, 0), sid, font=FONT_ID)
        tw = bbox[2] - bbox[0]
        draw.text(
            (x + (CARD_W - tw) / 2, y + CARD_H - 22),
            sid,
            fill=TITLE,
            font=FONT_ID,
        )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    zoom.save(out_path, "PNG", optimize=True)
    print(f"wrote {out_path} {zoom.size}")


def draw_max_peligro_zoom(out_path: Path) -> None:
    draw_zoom(
        [
            "p1-cruce-ferrovial",
            "p1-1-cruce-ferrovial-en-giro",
            "p4-curva-cerrada",
            "p5-cruce-peatones",
            "p6-atencion",
        ],
        "Detalle: 5 señales de máximo peligro corregidas",
        out_path,
    )


def draw_correcciones_zoom(out_path: Path) -> None:
    draw_zoom(
        [
            "r4-no-girar-izquierda",
            "r10-prohibicion-cambiar-carril",
            "p11-1-riesgo-atascamiento",
            "p24-1-encrucijada-paso-a-nivel-en-giro",
            "p4-curva-cerrada",
            "p1-1-cruce-ferrovial-en-giro",
            "p5-cruce-peatones",
        ],
        "Detalle: 7 SVG corregidos (R.4, R.10, P.11-1, P.24-1, P.4, P.1-1, P.5)",
        out_path,
    )


def main() -> None:
    catalog = [a for a in ASSETS if a.get("usageStatus") == "catalog"]
    draw_sheet(
        catalog,
        f"Lámina completa — {len(catalog)} señales de catálogo ANSV",
        "SVG originales CC BY 4.0 · agrupadas por familia · cada celda lleva el id registrado",
        OUT / "lamina-completa.png",
    )
    preventivas = [a for a in catalog if a.get("signFamily") == "P"]
    draw_sheet(
        preventivas,
        f"Lámina preventivas — {len(preventivas)} señales (familia P)",
        "Incluye las de máximo peligro (triángulo blanco/rojo) · cada celda lleva el id",
        OUT / "lamina-preventivas.png",
    )
    draw_max_peligro_zoom(OUT / "maximo-peligro-detalle.png")
    draw_correcciones_zoom(OUT / "correcciones-7-svg.png")


if __name__ == "__main__":
    main()
