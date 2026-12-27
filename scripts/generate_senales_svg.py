#!/usr/bin/env python3
"""Generate original SVG traffic signs for Práctica Vial (Anexo L / ANSV)."""

from __future__ import annotations

import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIRS = [
    ROOT / "public" / "images" / "questions",
    ROOT / "app" / "public" / "images" / "questions",
]
INVENTORY = Path("/cursor/stores/bot/practicavial-datos/svg-pendientes-senales.md")
MISSING_PATH = Path("/tmp/senales-missing.txt")
# Coordinator-owned pictograms: never overwrite these files.
PROTECTED_SVGS = {
    "t5-banderillero",
    "t6-hombres-trabajando",
    "h15-cordon-pintado",
}

RED = "#c51f32"
YELLOW = "#f5d000"
ORANGE = "#f07800"
BLUE = "#0b3d91"
GREEN = "#0a7a3e"
BLACK = "#121212"
WHITE = "#fff"
BG = "#f5f7fb"
ASPHALT = "#3f4654"
ASPHALT_DARK = "#2c313c"
YLINE = "#ffd333"
GRAY = "#8b919c"
NAVY = "#14233e"
INFO_BLUE = "#1a3a8a"

CX, CY = 320, 190


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def svg(title: str, inner: str) -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" '
        'viewBox="0 0 640 400" role="img" aria-labelledby="title">'
        f'<title id="title">{esc(title)}</title>'
        f'<rect width="640" height="400" fill="{BG}"/>'
        f"{inner}</svg>"
    )


def circ_white(inner: str = "", r: int = 140, sw: int = 24) -> str:
    return (
        f'<circle cx="{CX}" cy="{CY}" r="{r}" fill="{WHITE}" stroke="{RED}" stroke-width="{sw}"/>'
        + inner
    )


def circ_blue(inner: str = "", r: int = 140) -> str:
    return f'<circle cx="{CX}" cy="{CY}" r="{r}" fill="{BLUE}"/>' + inner


def circ_red(inner: str = "") -> str:
    return f'<circle cx="{CX}" cy="{CY}" r="140" fill="{RED}"/>' + inner


def slash(x1=228, y1=98, x2=412, y2=282, sw=22) -> str:
    return (
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{RED}" '
        f'stroke-width="{sw}" stroke-linecap="butt"/>'
    )


def prohib(inner: str) -> str:
    return circ_white(inner + slash())


def diamond(fill: str = YELLOW, stroke: str = BLACK, sw: int = 8) -> str:
    return (
        f'<polygon points="320,26 512,190 320,354 128,190" fill="{fill}" '
        f'stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
    )


def diamond_orange() -> str:
    return diamond(ORANGE, BLACK, 8)


def tri_max(inner: str = "") -> str:
    return (
        f'<polygon points="320,34 516,338 124,338" fill="{WHITE}" stroke="{RED}" '
        f'stroke-width="22" stroke-linejoin="round"/>'
        + inner
    )


def text(x, y, content, size=42, fill=BLACK, weight="bold", anchor="middle") -> str:
    return (
        f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="Arial,sans-serif" '
        f'font-weight="{weight}" font-size="{size}" fill="{fill}">{esc(content)}</text>'
    )


def arrow_up(cx, cy, h=90, w=28, fill=BLACK) -> str:
    hw = w / 2
    head = w * 0.95
    return (
        f'<polygon points="{cx},{cy - h / 2} {cx + head},{cy - h / 2 + head} '
        f'{cx + hw},{cy - h / 2 + head} {cx + hw},{cy + h / 2} {cx - hw},{cy + h / 2} '
        f'{cx - hw},{cy - h / 2 + head} {cx - head},{cy - h / 2 + head}" fill="{fill}"/>'
    )


def arrow_dir(cx, cy, direction: str, length=100, thick=22, fill=BLACK) -> str:
    """Cardinal arrow: up/down/left/right."""
    if direction == "up":
        return arrow_up(cx, cy, length, thick, fill)
    if direction == "down":
        return f'<g transform="rotate(180 {cx} {cy})">{arrow_up(cx, cy, length, thick, fill)}</g>'
    if direction == "right":
        return f'<g transform="rotate(90 {cx} {cy})">{arrow_up(cx, cy, length, thick, fill)}</g>'
    if direction == "left":
        return f'<g transform="rotate(-90 {cx} {cy})">{arrow_up(cx, cy, length, thick, fill)}</g>'
    raise ValueError(direction)


def bent_arrow(kind: str, fill=BLACK) -> str:
    """Turn arrows used on regulatory signs."""
    if kind == "right":
        return (
            f'<path d="M292 250 V168 Q292 138 322 138 H368" fill="none" stroke="{fill}" '
            f'stroke-width="22" stroke-linecap="square"/>'
            f'<polygon points="368,118 412,138 368,158" fill="{fill}"/>'
        )
    if kind == "left":
        return (
            f'<path d="M348 250 V168 Q348 138 318 138 H272" fill="none" stroke="{fill}" '
            f'stroke-width="22" stroke-linecap="square"/>'
            f'<polygon points="272,118 228,138 272,158" fill="{fill}"/>'
        )
    if kind == "u":
        return (
            f'<path d="M292 250 V168 Q292 128 320 128 Q348 128 348 168 V210" fill="none" '
            f'stroke="{fill}" stroke-width="20"/>'
            f'<polygon points="328,210 348,250 368,210" fill="{fill}"/>'
        )
    raise ValueError(kind)


def car_side(x, y, s=1.0, fill=BLACK) -> str:
    return (
        f'<g transform="translate({x},{y}) scale({s})">'
        f'<path d="M8 28 H78 L70 14 H28 L18 28 Z" fill="{fill}"/>'
        f'<rect x="4" y="26" width="80" height="16" rx="3" fill="{fill}"/>'
        f'<circle cx="22" cy="44" r="8" fill="{fill}"/>'
        f'<circle cx="66" cy="44" r="8" fill="{fill}"/>'
        f'<circle cx="22" cy="44" r="3.5" fill="{WHITE}"/>'
        f'<circle cx="66" cy="44" r="3.5" fill="{WHITE}"/>'
        f"</g>"
    )


def car_rear(x, y, s=1.0, fill=BLACK, tilt=0) -> str:
    return (
        f'<g transform="translate({x},{y}) rotate({tilt}) scale({s})">'
        f'<rect x="-28" y="-38" width="56" height="52" rx="8" fill="{fill}"/>'
        f'<rect x="-22" y="-32" width="44" height="18" rx="3" fill="{WHITE}"/>'
        f'<rect x="-30" y="8" width="12" height="16" rx="2" fill="{fill}"/>'
        f'<rect x="18" y="8" width="12" height="16" rx="2" fill="{fill}"/>'
        f'<circle cx="-16" cy="22" r="7" fill="{fill}"/>'
        f'<circle cx="16" cy="22" r="7" fill="{fill}"/>'
        f"</g>"
    )


def person_walk(x, y, s=1.0, fill=BLACK, flip=False) -> str:
    sx = -s if flip else s
    return (
        f'<g transform="translate({x},{y}) scale({sx},{s})">'
        f'<circle cx="0" cy="-34" r="9" fill="{fill}"/>'
        f'<path d="M0 -24 L-2 6 L-16 28 M-2 6 L14 28 M-2 -10 L-16 4 M-2 -10 L16 2" '
        f'fill="none" stroke="{fill}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
        f"</g>"
    )


def child_walk(x, y, s=1.0, fill=BLACK) -> str:
    return (
        f'<g transform="translate({x},{y}) scale({s})">'
        f'<circle cx="0" cy="-26" r="8" fill="{fill}"/>'
        f'<path d="M0 -17 L0 8 L-12 26 M0 8 L12 26 M0 -6 L-12 6 M0 -6 L14 0" '
        f'fill="none" stroke="{fill}" stroke-width="6.5" stroke-linecap="round"/>'
        f'<rect x="10" y="-4" width="12" height="10" rx="1" fill="{fill}"/>'
        f"</g>"
    )


def asphalt_panel() -> str:
    return f'<rect x="70" y="28" width="500" height="344" rx="28" fill="{ASPHALT}"/>'


def road_full() -> str:
    return (
        f'<rect x="80" y="0" width="480" height="400" fill="{ASPHALT}"/>'
        f'<path d="M110 0V400 M530 0V400" stroke="{WHITE}" stroke-width="7"/>'
    )


# --- pictograms reused across signs -------------------------------------------------

def pic_car_front() -> str:
    return (
        f'<g transform="translate(320,198)">'
        f'<rect x="-46" y="-28" width="92" height="50" rx="10" fill="{BLACK}"/>'
        f'<rect x="-34" y="-20" width="68" height="18" rx="3" fill="{WHITE}"/>'
        f'<circle cx="-28" cy="26" r="10" fill="{BLACK}"/>'
        f'<circle cx="28" cy="26" r="10" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_moto() -> str:
    return (
        f'<g transform="translate(320,200)">'
        f'<circle cx="-32" cy="18" r="16" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<circle cx="34" cy="18" r="16" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<path d="M-32 18 L-8 -8 H18 L34 18 M-8 -8 L-18 -22 H-4" fill="none" '
        f'stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
        f'<circle cx="8" cy="-28" r="8" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_bike() -> str:
    return (
        f'<g transform="translate(320,204)">'
        f'<circle cx="-34" cy="16" r="18" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f'<circle cx="34" cy="16" r="18" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f'<path d="M-34 16 L-8 -10 L18 -10 L34 16 M-8 -10 L-4 16 L18 -10 M-8 -10 L-18 -24" '
        f'fill="none" stroke="{BLACK}" stroke-width="6" stroke-linecap="round"/>'
        f'<circle cx="-16" cy="-32" r="7" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_truck() -> str:
    return (
        f'<g transform="translate(300,198)">'
        f'<rect x="-70" y="-28" width="78" height="46" rx="3" fill="{BLACK}"/>'
        f'<path d="M8 -8 H48 L62 18 H8 Z" fill="{BLACK}"/>'
        f'<circle cx="-46" cy="24" r="10" fill="{BLACK}"/>'
        f'<circle cx="40" cy="24" r="10" fill="{BLACK}"/>'
        f'<rect x="18" y="-2" width="22" height="12" fill="{WHITE}"/>'
        f"</g>"
    )


def pic_bus() -> str:
    return (
        f'<g transform="translate(320,196)">'
        f'<rect x="-62" y="-32" width="124" height="58" rx="8" fill="{WHITE}"/>'
        f'<rect x="-52" y="-22" width="28" height="18" fill="{BLUE}"/>'
        f'<rect x="-18" y="-22" width="28" height="18" fill="{BLUE}"/>'
        f'<rect x="16" y="-22" width="28" height="18" fill="{BLUE}"/>'
        f'<circle cx="-36" cy="30" r="10" fill="{WHITE}"/>'
        f'<circle cx="36" cy="30" r="10" fill="{WHITE}"/>'
        f"</g>"
    )


def pic_horn() -> str:
    return (
        f'<g transform="translate(300,190)">'
        f'<rect x="-28" y="-10" width="28" height="20" rx="3" fill="{BLACK}"/>'
        f'<polygon points="0,-22 42,-38 42,38 0,22" fill="{BLACK}"/>'
        f'<path d="M52 -18 Q70 0 52 18" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f'<path d="M64 -28 Q90 0 64 28" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f"</g>"
    )


def pic_e() -> str:
    return text(CX, CY + 28, "E", 118, BLACK)


def pic_e_block() -> str:
    """Large block E so R.9 stays readable under the red X."""
    return (
        f'<rect x="246" y="108" width="32" height="164" fill="{BLACK}"/>'
        f'<rect x="246" y="108" width="148" height="32" fill="{BLACK}"/>'
        f'<rect x="246" y="174" width="124" height="32" fill="{BLACK}"/>'
        f'<rect x="246" y="240" width="148" height="32" fill="{BLACK}"/>'
    )


def pic_lane_change() -> str:
    return (
        f'<path d="M292 250 V150" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="292,128 274,158 310,158" fill="{BLACK}"/>'
        f'<path d="M348 130 V230" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="348,252 330,222 366,222" fill="{BLACK}"/>'
        f'<path d="M292 190 H348" stroke="{BLACK}" stroke-width="10"/>'
        f'<polygon points="348,190 328,178 328,202" fill="{BLACK}"/>'
    )


def pic_two_cars_overtake() -> str:
    return car_rear(286, 200, 0.92) + car_rear(356, 176, 0.92)


def pic_headlight() -> str:
    return (
        f'<ellipse cx="300" cy="190" rx="28" ry="36" fill="{BLACK}"/>'
        f'<path d="M328 160 L400 140 M332 190 H410 M328 220 L400 240" stroke="{BLACK}" '
        f'stroke-width="8" stroke-linecap="round"/>'
    )


def pic_chains() -> str:
    return (
        f'<circle cx="320" cy="190" r="52" fill="none" stroke="{BLACK}" stroke-width="16"/>'
        f'<circle cx="320" cy="190" r="22" fill="{BLACK}"/>'
        f'<path d="M278 160 L362 220 M278 220 L362 160 M268 190 H372 M320 138 V242" '
        f'stroke="{BLACK}" stroke-width="6"/>'
    )


def pic_pedestrian_white() -> str:
    return person_walk(300, 214, 1.35, WHITE) + person_walk(348, 222, 1.05, WHITE)


def pic_horse_rider() -> str:
    return (
        f'<g transform="translate(318,210)">'
        f'<ellipse cx="0" cy="10" rx="48" ry="18" fill="{BLACK}"/>'
        f'<path d="M40 4 Q62 -8 58 -28 Q50 -18 36 -10" fill="{BLACK}"/>'
        f'<path d="M-40 8 L-52 36 M-18 22 L-22 40 M18 22 L22 40 M40 16 L50 38" '
        f'stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
        f'<circle cx="8" cy="-28" r="8" fill="{BLACK}"/>'
        f'<path d="M8 -20 L4 2" stroke="{BLACK}" stroke-width="7"/>'
        f"</g>"
    )


def pic_cow() -> str:
    return (
        f'<g transform="translate(318,206)">'
        f'<ellipse cx="0" cy="0" rx="52" ry="24" fill="{BLACK}"/>'
        f'<ellipse cx="48" cy="-10" rx="16" ry="12" fill="{BLACK}"/>'
        f'<path d="M40 -20 L36 -34 M56 -20 L62 -34" stroke="{BLACK}" stroke-width="5"/>'
        f'<path d="M-36 18 L-40 42 M-12 20 L-12 44 M16 20 L18 44 M40 16 L46 40" '
        f'stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M-50 -4 Q-62 -18 -48 -22" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f"</g>"
    )


def pic_deer() -> str:
    return (
        f'<g transform="translate(318,214)">'
        f'<ellipse cx="0" cy="4" rx="40" ry="16" fill="{BLACK}"/>'
        f'<path d="M32 -2 Q52 -18 48 -40" fill="none" stroke="{BLACK}" stroke-width="8"/>'
        f'<path d="M48 -40 L40 -54 M48 -40 L58 -52 M48 -40 L50 -58" stroke="{BLACK}" stroke-width="4"/>'
        f'<path d="M-28 14 L-34 40 M-8 16 L-8 42 M12 16 L16 42 M30 12 L38 38" '
        f'stroke="{BLACK}" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M-38 0 Q-52 -10 -46 -22" fill="none" stroke="{BLACK}" stroke-width="5"/>'
        f"</g>"
    )


def pic_plane() -> str:
    return (
        f'<g transform="translate(320,190)">'
        f'<ellipse cx="0" cy="0" rx="14" ry="52" fill="{BLACK}"/>'
        f'<polygon points="-70,8 70,8 50,22 -50,22" fill="{BLACK}"/>'
        f'<polygon points="-22,40 22,40 12,54 -12,54" fill="{BLACK}"/>'
        f'<polygon points="-8,-52 8,-52 0,-68" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_tram() -> str:
    return (
        f'<g transform="translate(320,198)">'
        f'<rect x="-58" y="-28" width="116" height="50" rx="6" fill="{BLACK}"/>'
        f'<rect x="-46" y="-18" width="28" height="18" fill="{YELLOW}"/>'
        f'<rect x="-10" y="-18" width="28" height="18" fill="{YELLOW}"/>'
        f'<rect x="26" y="-18" width="22" height="18" fill="{YELLOW}"/>'
        f'<circle cx="-32" cy="28" r="9" fill="{BLACK}"/>'
        f'<circle cx="32" cy="28" r="9" fill="{BLACK}"/>'
        f'<path d="M0 -28 V-48 H18" stroke="{BLACK}" stroke-width="5"/>'
        f"</g>"
    )


def pic_tractor() -> str:
    return (
        f'<g transform="translate(318,206)">'
        f'<circle cx="-28" cy="18" r="22" fill="none" stroke="{BLACK}" stroke-width="8"/>'
        f'<circle cx="36" cy="24" r="14" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<rect x="-18" y="-18" width="50" height="28" rx="3" fill="{BLACK}"/>'
        f'<rect x="20" y="-8" width="28" height="22" fill="{BLACK}"/>'
        f'<path d="M-8 -18 V-36 H10" stroke="{BLACK}" stroke-width="6"/>'
        f"</g>"
    )


def pic_ambulance() -> str:
    return (
        f'<g transform="translate(318,200)">'
        f'<rect x="-62" y="-24" width="124" height="48" rx="6" fill="{BLACK}"/>'
        f'<rect x="18" y="-16" width="32" height="18" fill="{YELLOW}"/>'
        f'<path d="M-18 -8 H6 M-6 -20 V4" stroke="{YELLOW}" stroke-width="7"/>'
        f'<circle cx="-34" cy="28" r="10" fill="{BLACK}"/>'
        f'<circle cx="34" cy="28" r="10" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_wind_tree() -> str:
    return (
        f'<path d="M300 250 V150" stroke="{BLACK}" stroke-width="10"/>'
        f'<path d="M300 150 Q340 120 368 148 Q340 140 318 168 Q350 150 372 176 Q330 168 300 190" fill="{BLACK}"/>'
        f'<path d="M250 168 Q270 160 286 172" fill="none" stroke="{BLACK}" stroke-width="5"/>'
        f'<path d="M246 190 Q268 182 286 194" fill="none" stroke="{BLACK}" stroke-width="5"/>'
    )


def pic_locomotive() -> str:
    return (
        f'<g transform="translate(318,248)">'
        f'<rect x="-70" y="-28" width="78" height="36" rx="3" fill="{BLACK}"/>'
        f'<rect x="8" y="-18" width="40" height="26" fill="{BLACK}"/>'
        f'<rect x="-58" y="-48" width="18" height="22" fill="{BLACK}"/>'
        f'<circle cx="-48" cy="16" r="12" fill="{BLACK}"/>'
        f'<circle cx="-16" cy="16" r="12" fill="{BLACK}"/>'
        f'<circle cx="28" cy="16" r="10" fill="{BLACK}"/>'
        f'<path d="M-50 -48 Q-42 -62 -34 -48" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_roundabout() -> str:
    # counterclockwise: arrows chase leaving the island on the left
    return (
        f'<path d="M292 128 A70 70 0 0 0 248 198" fill="none" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="236,214 268,198 250,176" fill="{BLACK}"/>'
        f'<path d="M248 214 A70 70 0 0 0 332 262" fill="none" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="348,268 318,246 328,274" fill="{BLACK}"/>'
        f'<path d="M348 250 A70 70 0 0 0 372 168" fill="none" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="368,150 352,182 384,176" fill="{BLACK}"/>'
    )


def pic_skid() -> str:
    return (
        car_rear(320, 162, 1.05, BLACK, -18)
        + f'<path d="M286 242 Q302 256 288 270 Q274 284 290 298" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        + f'<path d="M338 240 Q354 254 340 268 Q326 282 342 296" fill="none" stroke="{BLACK}" stroke-width="7"/>'
    )


def pic_traffic_light_diamond() -> str:
    return (
        f'<rect x="292" y="108" width="56" height="150" rx="10" fill="{BLACK}"/>'
        f'<circle cx="320" cy="136" r="16" fill="{RED}"/>'
        f'<circle cx="320" cy="183" r="16" fill="{YELLOW}"/>'
        f'<circle cx="320" cy="230" r="16" fill="#1f9d4a"/>'
    )


def pic_schoolkids() -> str:
    return child_walk(292, 214, 1.25) + child_walk(348, 222, 1.05)


def pic_kids_ball() -> str:
    return (
        child_walk(292, 214, 1.2)
        + f'<circle cx="352" cy="236" r="14" fill="{BLACK}"/>'
        + f'<circle cx="352" cy="236" r="6" fill="{YELLOW}"/>'
    )


def pic_cyclist_diamond() -> str:
    return (
        f'<g transform="translate(320,214)">'
        f'<circle cx="-36" cy="18" r="20" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<circle cx="38" cy="18" r="20" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<path d="M-36 18 L-6 -16 H22 L38 18 M-6 -16 L0 18 L22 -16 M-6 -16 L-16 -34" '
        f'fill="none" stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
        f'<circle cx="-14" cy="-44" r="9" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_curve_arrow(kind: str) -> str:
    if kind == "right":
        return (
            f'<path d="M292 250 V190 Q292 140 340 140 H368" fill="none" stroke="{BLACK}" stroke-width="18"/>'
            f'<polygon points="368,118 412,140 368,162" fill="{BLACK}"/>'
        )
    if kind == "closed":
        return (
            f'<path d="M300 268 V200 L360 150" fill="none" stroke="{BLACK}" stroke-width="18" stroke-linejoin="miter"/>'
            f'<polygon points="372,128 392,168 348,162" fill="{BLACK}"/>'
        )
    if kind == "counter":
        return (
            f'<path d="M300 260 V200 Q300 160 340 150 Q372 142 372 118" fill="none" stroke="{BLACK}" stroke-width="16"/>'
            f'<polygon points="372,98 354,128 390,128" fill="{BLACK}"/>'
        )
    if kind == "s":
        return (
            f'<path d="M292 260 Q292 210 330 200 Q368 190 368 150 Q368 120 330 112" fill="none" '
            f'stroke="{BLACK}" stroke-width="16"/>'
            f'<polygon points="318,96 348,112 322,132" fill="{BLACK}"/>'
        )
    if kind == "winding":
        return (
            f'<path d="M300 268 Q340 240 300 214 Q260 188 300 162 Q340 136 308 112" fill="none" '
            f'stroke="{BLACK}" stroke-width="16"/>'
            f'<polygon points="292,96 322,112 292,128" fill="{BLACK}"/>'
        )
    raise ValueError(kind)


def pic_slope(desc: bool) -> str:
    if desc:
        hill = f'<polygon points="230,250 410,250 410,150" fill="{BLACK}"/>'
        car = car_side(292, 168, 0.95)
    else:
        hill = f'<polygon points="230,250 410,250 230,150" fill="{BLACK}"/>'
        car = car_side(292, 168, 0.95)
    return hill + car


def pic_narrow(one_side: bool) -> str:
    if one_side:
        return (
            f'<path d="M286 120 V260" stroke="{BLACK}" stroke-width="14"/>'
            f'<path d="M360 120 V168 L332 210 V260" fill="none" stroke="{BLACK}" stroke-width="14"/>'
        )
    return (
        f'<path d="M286 120 V168 L308 210 V260" fill="none" stroke="{BLACK}" stroke-width="14"/>'
        f'<path d="M354 120 V168 L332 210 V260" fill="none" stroke="{BLACK}" stroke-width="14"/>'
    )


def pic_profile(kind: str) -> str:
    if kind == "irregular":
        return f'<path d="M230 220 H260 L275 190 L295 230 L315 188 L335 228 L355 192 L375 220 H410" fill="none" stroke="{BLACK}" stroke-width="12" stroke-linejoin="round"/>'
    if kind == "baden":
        return f'<path d="M230 200 H270 Q320 250 370 200 H410" fill="none" stroke="{BLACK}" stroke-width="14"/>'
    return f'<path d="M230 230 H270 Q320 170 370 230 H410" fill="none" stroke="{BLACK}" stroke-width="14"/>'


def pic_stones() -> str:
    return (
        car_side(248, 188, 1.0)
        + f'<circle cx="372" cy="176" r="7" fill="{BLACK}"/>'
        + f'<circle cx="392" cy="198" r="6" fill="{BLACK}"/>'
        + f'<circle cx="368" cy="214" r="5" fill="{BLACK}"/>'
        + f'<circle cx="404" cy="168" r="4" fill="{BLACK}"/>'
    )


def pic_landslide() -> str:
    return (
        f'<polygon points="360,120 410,250 330,250" fill="{BLACK}"/>'
        f'<circle cx="348" cy="168" r="8" fill="{BLACK}"/>'
        f'<circle cx="332" cy="196" r="7" fill="{BLACK}"/>'
        + car_side(236, 198, 0.9)
    )


def pic_tunnel() -> str:
    return (
        f'<path d="M250 250 V190 Q250 130 320 130 Q390 130 390 190 V250" fill="none" stroke="{BLACK}" stroke-width="14"/>'
        + car_side(286, 196, 0.85)
    )


def pic_narrow_bridge() -> str:
    return (
        f'<path d="M286 120 V168 L308 200 V260" fill="none" stroke="{BLACK}" stroke-width="14"/>'
        f'<path d="M354 120 V168 L332 200 V260" fill="none" stroke="{BLACK}" stroke-width="14"/>'
        f'<path d="M286 120 H250 M354 120 H390 M286 260 H250 M354 260 H390" stroke="{BLACK}" stroke-width="10"/>'
    )


def pic_drawbridge() -> str:
    return (
        f'<rect x="236" y="214" width="50" height="18" fill="{BLACK}"/>'
        f'<rect x="354" y="214" width="50" height="18" fill="{BLACK}"/>'
        f'<polygon points="286,214 318,140 330,148 298,214" fill="{BLACK}"/>'
        f'<polygon points="354,214 322,140 310,148 342,214" fill="{BLACK}"/>'
        f'<path d="M250 250 Q320 268 390 250" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f'<path d="M258 262 Q320 278 382 262" fill="none" stroke="{BLACK}" stroke-width="5"/>'
    )


def pic_height_limit() -> str:
    return (
        f'<polygon points="320,118 300,148 340,148" fill="{BLACK}"/>'
        f'<polygon points="320,262 300,232 340,232" fill="{BLACK}"/>'
        + text(320, 206, "4,10m", 36, BLACK)
    )


def pic_width_limit() -> str:
    return (
        f'<polygon points="248,190 278,170 278,210" fill="{BLACK}"/>'
        f'<polygon points="392,190 362,170 362,210" fill="{BLACK}"/>'
        + text(320, 204, "3m", 40, BLACK)
    )


def pic_divided(start: bool) -> str:
    island = f'<ellipse cx="320" cy="190" rx="16" ry="48" fill="{BLACK}"/>'
    if start:
        return (
            island
            + f'<path d="M286 250 V150" stroke="{BLACK}" stroke-width="14"/>'
            + f'<polygon points="286,128 268,158 304,158" fill="{BLACK}"/>'
            + f'<path d="M354 130 V230" stroke="{BLACK}" stroke-width="14"/>'
            + f'<polygon points="354,252 336,222 372,222" fill="{BLACK}"/>'
        )
    return (
        island
        + f'<path d="M286 130 V230" stroke="{BLACK}" stroke-width="14"/>'
        + f'<polygon points="286,252 268,222 304,222" fill="{BLACK}"/>'
        + f'<path d="M354 250 V150" stroke="{BLACK}" stroke-width="14"/>'
        + f'<polygon points="354,128 336,158 372,158" fill="{BLACK}"/>'
    )


def pic_merge() -> str:
    return (
        f'<path d="M320 260 V130" stroke="{BLACK}" stroke-width="18"/>'
        f'<polygon points="320,108 298,142 342,142" fill="{BLACK}"/>'
        f'<path d="M250 230 L308 188" stroke="{BLACK}" stroke-width="12"/>'
        f'<polygon points="318,180 286,184 304,208" fill="{BLACK}"/>'
    )


def pic_two_way() -> str:
    return (
        f'<path d="M292 250 V150" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="292,128 274,158 310,158" fill="{BLACK}"/>'
        f'<path d="M348 130 V230" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="348,252 330,222 366,222" fill="{BLACK}"/>'
    )


def pic_cross() -> str:
    return f'<path d="M320 118 V262 M248 190 H392" stroke="{BLACK}" stroke-width="28"/>'


def pic_t_join() -> str:
    return f'<path d="M320 118 V262 M320 190 H392" stroke="{BLACK}" stroke-width="28"/>'


def pic_y_fork() -> str:
    return (
        f'<path d="M320 262 V200 L268 132 M320 200 L372 132" fill="none" stroke="{BLACK}" '
        f'stroke-width="26" stroke-linejoin="round" stroke-linecap="butt"/>'
    )


def pic_cross_rail() -> str:
    return (
        pic_cross()
        + f'<path d="M360 150 H392 M360 168 H392 M360 186 H392" stroke="{YELLOW}" stroke-width="5"/>'
        + f'<path d="M368 142 V194 M384 142 V194" stroke="{BLACK}" stroke-width="4"/>'
    )


def pic_ped_crosswalk() -> str:
    dashes = "".join(
        f'<rect x="{x}" y="268" width="18" height="8" fill="{BLACK}"/>' for x in range(268, 372, 26)
    )
    return person_walk(320, 236, 1.35) + dashes


def pic_bang() -> str:
    return (
        f'<rect x="308" y="148" width="24" height="92" rx="8" fill="{BLACK}"/>'
        f'<circle cx="320" cy="268" r="14" fill="{BLACK}"/>'
    )


def pic_digger() -> str:
    """ANSV T.6: standing worker, hand on hip, shovel into a dirt pile."""
    return (
        # dirt pile, trapezoid mound to the right of the blade
        f'<polygon points="378,270 418,270 406,238 386,242" fill="{BLACK}"/>'
        # shovel blade, distinct spade sitting in the pile
        f'<polygon points="340,228 372,238 364,262 332,250" fill="{BLACK}"/>'
        # shovel handle from the right hand down into the pile
        f'<path d="M328 168 L354 234" stroke="{BLACK}" stroke-width="9" stroke-linecap="round"/>'
        # head
        f'<circle cx="298" cy="124" r="15" fill="{BLACK}"/>'
        # torso
        f'<polygon points="282,140 318,140 326,214 276,214" fill="{BLACK}"/>'
        # left arm akimbo, hand on hip
        f'<path d="M282 154 L254 178 L278 208" fill="none" stroke="{BLACK}" '
        f'stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'
        # right arm holding the shovel handle
        f'<path d="M318 154 L336 176" fill="none" stroke="{BLACK}" '
        f'stroke-width="12" stroke-linecap="round"/>'
        # legs
        f'<polygon points="280,210 274,274 298,274 306,210" fill="{BLACK}"/>'
        f'<polygon points="308,210 324,274 348,274 322,210" fill="{BLACK}"/>'
    )


def pic_flagger() -> str:
    return (
        f'<g transform="translate(318,214)">'
        f'<circle cx="0" cy="-54" r="11" fill="{BLACK}"/>'
        f'<path d="M0 -42 L0 10 L-18 50 M0 10 L18 50 M0 -22 L-22 -6 M0 -22 L26 -40" '
        f'fill="none" stroke="{BLACK}" stroke-width="8" stroke-linecap="round"/>'
        f'<polygon points="26,-40 62,-52 58,-28" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_heavy_equip() -> str:
    return (
        f'<g transform="translate(318,214)">'
        f'<rect x="-48" y="-8" width="70" height="28" rx="3" fill="{BLACK}"/>'
        f'<rect x="10" y="-28" width="36" height="28" fill="{BLACK}"/>'
        f'<path d="M-48 -8 L-70 -36" stroke="{BLACK}" stroke-width="8"/>'
        f'<circle cx="-28" cy="28" r="12" fill="{BLACK}"/>'
        f'<circle cx="18" cy="28" r="12" fill="{BLACK}"/>'
        f'<circle cx="40" cy="28" r="10" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_shoulder_work() -> str:
    return pic_digger() + f'<path d="M268 286 H392" stroke="{BLACK}" stroke-width="8"/>'


def _clip_poly_rect(points, x0, y0, x1, y1):
    """Sutherland–Hodgman clip of a polygon to an axis-aligned rectangle."""

    def clip_edge(poly, inside, intersect):
        if not poly:
            return []
        out = []
        prev = poly[-1]
        prev_in = inside(prev)
        for cur in poly:
            cur_in = inside(cur)
            if cur_in:
                if not prev_in:
                    out.append(intersect(prev, cur))
                out.append(cur)
            elif prev_in:
                out.append(intersect(prev, cur))
            prev, prev_in = cur, cur_in
        return out

    def ix(p, q, x):
        dx = q[0] - p[0]
        t = 0 if dx == 0 else (x - p[0]) / dx
        return (x, p[1] + t * (q[1] - p[1]))

    def iy(p, q, y):
        dy = q[1] - p[1]
        t = 0 if dy == 0 else (y - p[1]) / dy
        return (p[0] + t * (q[0] - p[0]), y)

    poly = list(points)
    poly = clip_edge(poly, lambda p: p[0] >= x0, lambda p, q: ix(p, q, x0))
    poly = clip_edge(poly, lambda p: p[0] <= x1, lambda p, q: ix(p, q, x1))
    poly = clip_edge(poly, lambda p: p[1] >= y0, lambda p, q: iy(p, q, y0))
    poly = clip_edge(poly, lambda p: p[1] <= y1, lambda p, q: iy(p, q, y1))
    return poly


def stripe_band(x, y, w, h) -> str:
    parts = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{WHITE}"/>']
    step = 22
    i = -h
    x1, y1 = x + w, y + h
    while i < w + h:
        raw = [
            (x + i, y),
            (x + i + 12, y),
            (x + i + 12 - h, y + h),
            (x + i - h, y + h),
        ]
        clipped = _clip_poly_rect(raw, x, y, x1, y1)
        if len(clipped) >= 3:
            pts = " ".join(f"{px:.1f},{py:.1f}" for px, py in clipped)
            parts.append(f'<polygon points="{pts}" fill="{ORANGE}"/>')
        i += step
    parts.append(
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{BLACK}" stroke-width="3"/>'
    )
    return "".join(parts)


def orange_rect(title_lines, band=True) -> str:
    body = f'<rect x="150" y="70" width="340" height="250" rx="10" fill="{ORANGE}" stroke="{BLACK}" stroke-width="6"/>'
    if band:
        body += stripe_band(158, 78, 324, 52)
    y = 200 if band else 190
    for i, line in enumerate(title_lines):
        body += text(320, y + i * 42, line, 32 if len(line) > 12 else 40, BLACK)
    return body


def gas_pump() -> str:
    return (
        f'<rect x="286" y="148" width="52" height="78" rx="4" fill="{BLACK}"/>'
        f'<rect x="294" y="156" width="36" height="22" fill="{WHITE}"/>'
        f'<rect x="300" y="226" width="24" height="10" fill="{BLACK}"/>'
        f'<path d="M338 168 H356 V210 Q356 222 344 222" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<rect x="348" y="156" width="14" height="16" rx="2" fill="{BLACK}"/>'
    )


def shield_nacional(num: str = "2") -> str:
    return (
        f'<path d="M230 70 H410 V230 L320 330 L230 230 Z" fill="{WHITE}" stroke="{BLACK}" stroke-width="10"/>'
        + text(320, 210, num, 120, BLACK)
    )


def yellow_housing(inner: str, x=250, y=40, w=140, h=310) -> str:
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="{YELLOW}" stroke="{BLACK}" stroke-width="6"/>'
        + inner
    )


# --- sign catalogue ----------------------------------------------------------------

SIGNS: dict[str, tuple[str, str]] = {}


def add(sid: str, title: str, inner: str) -> None:
    SIGNS[sid] = (title, inner)


def build() -> None:
    # Hub
    add(
        "senales-resumen-grupos",
        "Lámina resumen con una señal de cada grupo",
        # mini PARE
        f'<polygon points="78,78 128,78 152,102 152,152 128,176 78,176 54,152 54,102" fill="{RED}"/>'
        + text(103, 136, "PARE", 16, WHITE)
        # mini diamond
        + f'<polygon points="250,70 292,118 250,166 208,118" fill="{YELLOW}" stroke="{BLACK}" stroke-width="4"/>'
        + f'<path d="M250 96 V140" stroke="{BLACK}" stroke-width="6"/>'
        + f'<circle cx="250" cy="148" r="4" fill="{BLACK}"/>'
        # mini blue info
        + f'<rect x="330" y="78" width="80" height="90" rx="6" fill="{BLUE}"/>'
        + f'<rect x="362" y="96" width="16" height="54" fill="{WHITE}"/>'
        + f'<rect x="350" y="88" width="40" height="12" fill="{RED}"/>'
        # mini asphalt
        + f'<rect x="448" y="78" width="120" height="90" rx="8" fill="{ASPHALT}"/>'
        + f'<path d="M508 86 V160" stroke="{YLINE}" stroke-width="5"/>'
        # mini light
        + f'<rect x="118" y="220" width="50" height="120" rx="8" fill="{YELLOW}" stroke="{BLACK}" stroke-width="3"/>'
        + f'<circle cx="143" cy="246" r="12" fill="{RED}"/>'
        + f'<circle cx="143" cy="280" r="12" fill="{YELLOW}"/>'
        + f'<circle cx="143" cy="314" r="12" fill="#1f9d4a"/>'
        # mini orange
        + f'<polygon points="320,214 372,266 320,318 268,266" fill="{ORANGE}" stroke="{BLACK}" stroke-width="4"/>'
        + pic_digger().replace("translate(318,214)", "translate(320,278)").replace("scale", "scale")
        + text(320, 368, "Reglamentarias · Preventivas · Informativas · Horizontal · Semáforos · Transitorias", 14, BLACK, "normal"),
    )

    # Regulatory prohibitions
    add("r1-no-avanzar", "No avanzar", prohib(arrow_dir(320, 190, "up", 110, 26)))
    add(
        "r2-contramano",
        "Contramano",
        circ_red(f'<rect x="214" y="168" width="212" height="44" fill="{WHITE}"/>'),
    )
    add("r3-no-circular", "Prohibición de circular (autos)", prohib(pic_car_front()))
    add("r4-no-girar-izquierda", "No girar a la izquierda", prohib(bent_arrow("left")))
    add("r4-no-girar-derecha", "No girar a la derecha", prohib(bent_arrow("right")))
    add("r5-no-girar-en-u", "No girar en U", prohib(bent_arrow("u")))
    add("r6-no-adelantar", "Prohibido adelantar", prohib(pic_two_cars_overtake()))
    add("r7-no-ruidos-molestos", "No ruidos molestos", prohib(pic_horn()))
    add("r8-no-estacionar", "No estacionar", prohib(pic_e()))
    add(
        "r9-no-estacionar-ni-detenerse",
        "No estacionar ni detenerse",
        circ_white(pic_e_block() + slash(232, 102, 408, 278, 20) + slash(408, 102, 232, 278, 20)),
    )
    add("r10-prohibicion-cambiar-carril", "Prohibición de cambiar de carril", prohib(pic_lane_change()))

    # Restrictions
    add("r11-limitacion-peso", "Limitación de peso", circ_white(text(320, 176, "4", 72) + text(320, 236, "tns", 48)))
    add(
        "r12-limitacion-altura",
        "Limitación de altura",
        circ_white(
            f'<polygon points="320,108 300,138 340,138" fill="{BLACK}"/>'
            f'<polygon points="320,272 300,242 340,242" fill="{BLACK}"/>'
            + text(320, 210, "4,10m", 40)
        ),
    )
    add(
        "r13-limitacion-ancho",
        "Limitación de ancho",
        circ_white(
            f'<polygon points="236,190 268,168 268,212" fill="{BLACK}"/>'
            f'<polygon points="404,190 372,168 372,212" fill="{BLACK}"/>'
            + text(320, 206, "3m", 44)
        ),
    )
    add(
        "r14-limitacion-largo",
        "Limitación de largo",
        circ_white(pic_truck() + text(320, 268, "20m", 32)),
    )
    add(
        "r16-velocidad-minima",
        "Límite de velocidad mínima",
        circ_blue(text(320, 228, "35", 110, WHITE)),
    )
    add("r17-estacionamiento-exclusivo", "Estacionamiento exclusivo", circ_blue(text(320, 230, "E", 120, WHITE)))
    add("r18-circulacion-exclusiva", "Circulación exclusiva (transporte público)", circ_blue(pic_bus()))
    add("r19-cadenas-nieve", "Uso de cadenas para nieve", circ_white(pic_chains()))
    add(
        "r20-giro-obligatorio",
        "Giro obligatorio (derecha)",
        circ_white(bent_arrow("right")),
    )
    add("r21-sentido-circulacion", "Sentido de circulación (derecha)", circ_white(arrow_dir(320, 190, "right", 120, 28)))
    add(
        "r22-paso-obligado",
        "Paso obligado (derecha)",
        circ_white(
            f'<g transform="rotate(45 320 190)">{arrow_dir(320, 190, "down", 120, 28)}</g>'
        ),
    )
    add(
        "r23-transito-pesado-derecha",
        "Tránsito pesado a la derecha",
        circ_white(pic_truck() + f'<polygon points="400,190 372,172 372,208" fill="{BLACK}"/>'),
    )
    add(
        "r24-peatones-izquierda",
        "Peatones por la izquierda",
        circ_white(person_walk(300, 214, 1.3) + f'<polygon points="372,190 348,174 348,206" fill="{BLACK}"/>'),
    )
    add(
        "r25-puesto-control",
        "Puesto de control",
        circ_white(f'<rect x="230" y="174" width="180" height="32" fill="{BLACK}"/>'),
    )
    add(
        "r26-comienzo-doble-mano",
        "Comienzo de doble mano",
        circ_white(
            f'<path d="M292 250 V150" stroke="{BLACK}" stroke-width="16"/>'
            f'<polygon points="292,128 274,158 310,158" fill="{BLACK}"/>'
            f'<path d="M348 130 V230" stroke="{BLACK}" stroke-width="16"/>'
            f'<polygon points="348,252 330,222 366,222" fill="{BLACK}"/>'
        ),
    )
    add(
        "r29-preferencia-avance",
        "Preferencia de avance",
        circ_white(
            f'<path d="M292 130 V230" stroke="{BLACK}" stroke-width="16"/>'
            f'<polygon points="292,252 274,222 310,222" fill="{BLACK}"/>'
            f'<path d="M348 250 V150" stroke="{RED}" stroke-width="16"/>'
            f'<polygon points="348,128 330,158 366,158" fill="{RED}"/>'
        ),
    )
    add(
        "r30-barrera-ferrovial",
        "Barreras ferroviales",
        f'<rect x="70" y="70" width="500" height="260" rx="8" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        f'<rect x="90" y="250" width="280" height="18" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + "".join(
            f'<rect x="{90 + i * 40}" y="250" width="20" height="18" fill="{RED}"/>' for i in range(7)
        )
        + f'<rect x="400" y="110" width="14" height="160" fill="{BLACK}"/>'
        + f'<circle cx="407" cy="130" r="22" fill="{WHITE}" stroke="{BLACK}" stroke-width="4"/>'
        + f'<circle cx="407" cy="130" r="10" fill="{RED}"/>'
        + f'<circle cx="455" cy="130" r="22" fill="{WHITE}" stroke="{BLACK}" stroke-width="4"/>'
        + f'<circle cx="455" cy="130" r="10" fill="{RED}"/>'
        + text(320, 360, "Barreras ferroviales", 20, BLACK, "normal"),
    )
    add(
        "r31-fin-prohibicion",
        "Fin de prohibición",
        f'<circle cx="320" cy="190" r="140" fill="{WHITE}" stroke="{GRAY}" stroke-width="10"/>'
        + "".join(
            f'<line x1="{200 + i * 18}" y1="80" x2="{280 + i * 18}" y2="300" stroke="{GRAY}" stroke-width="8"/>'
            for i in range(8)
        ),
    )
    add(
        "r32-fin-imposicion",
        "Fin de prescripción",
        circ_blue(text(320, 228, "35", 110, WHITE) + slash(232, 102, 408, 278, 22)),
    )
    add(
        "luces-bajas-cartel",
        "Transitar con luces bajas encendidas",
        circ_white(pic_headlight()),
    )

    # Max danger preventives — white triangle, red border (Anexo L / PDF p.6)
    add("p1-cruce-ferrovial", "Cruce ferrovial", tri_max(pic_locomotive()))
    add(
        "p1-1-cruce-ferrovial-en-giro",
        "Cruce ferrovial en giro",
        tri_max(pic_locomotive())
        + f'<rect x="230" y="348" width="180" height="36" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + text(300, 373, "EN GIRO", 16)
        + f'<polygon points="372,366 396,366 384,378" fill="{BLACK}"/>',
    )
    add(
        "p2-panel-aproximacion",
        "Panel de prevención (aproximación)",
        f'<rect x="250" y="40" width="140" height="320" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        f'<polygon points="250,200 390,80 390,140 250,260" fill="{RED}"/>',
    )
    add(
        "p2-panel-obstaculo-rigido",
        "Panel de prevención (obstáculo rígido)",
        f'<rect x="250" y="40" width="140" height="320" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + "".join(
            f'<polygon points="250,{70 + i * 70} 390,{20 + i * 70} 390,{60 + i * 70} 250,{110 + i * 70}" fill="{RED}"/>'
            for i in range(5)
        ),
    )
    add(
        "p2-chevron-curva",
        "Panel de prevención (curva)",
        f'<rect x="200" y="70" width="240" height="260" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        f'<polygon points="230,100 320,190 230,280 270,280 360,190 270,100" fill="{RED}"/>'
        f'<polygon points="300,100 390,190 300,280 340,280 430,190 340,100" fill="{RED}"/>',
    )
    add(
        "p3-cruz-san-andres",
        "Cruz de San Andrés",
        f'<g transform="translate(320,190) rotate(45)">'
        f'<rect x="-150" y="-22" width="300" height="44" rx="4" fill="{WHITE}" stroke="{RED}" stroke-width="10"/>'
        f'<rect x="-22" y="-150" width="44" height="300" rx="4" fill="{WHITE}" stroke="{RED}" stroke-width="10"/>'
        f"</g>",
    )
    add("p4-curva-cerrada", "Curva cerrada", tri_max(pic_curve_arrow("closed")))
    add("p5-cruce-peatones", "Cruce de peatones", tri_max(pic_ped_crosswalk()))
    add("p6-atencion", "Atención", tri_max(pic_bang()))

    # Yellow diamonds
    add("p7-curva", "Curva", diamond() + pic_curve_arrow("right"))
    add("p8-camino-sinuoso", "Camino sinuoso", diamond() + pic_curve_arrow("winding"))
    add("p9-pendiente-descendente", "Pendiente descendente", diamond() + pic_slope(True))
    add("p9-pendiente-ascendente", "Pendiente ascendente", diamond() + pic_slope(False))
    add("p10-estrechamiento", "Estrechamiento en las dos manos", diamond() + pic_narrow(False))
    add("p11-calzada-irregular", "Perfil irregular (calzada irregular)", diamond() + pic_profile("irregular"))
    add("p11-baden", "Perfil irregular (badén)", diamond() + pic_profile("baden"))
    add("p11-lomada", "Perfil irregular (lomada)", diamond() + pic_profile("lomada"))
    add(
        "p11-1-riesgo-atascamiento",
        "Riesgo de atascamiento",
        diamond()
        + pic_truck()
        + f'<path d="M250 250 H390" stroke="{BLACK}" stroke-width="6"/>'
        + f'<rect x="200" y="356" width="240" height="28" fill="{YELLOW}" stroke="{BLACK}" stroke-width="3"/>'
        + text(320, 376, "RIESGO DE ATASCAMIENTO", 13),
    )
    add("p12-calzada-resbaladiza", "Calzada resbaladiza", diamond() + pic_skid())
    add("p13-proyeccion-piedras", "Proyección de piedras", diamond() + pic_stones())
    add("p14-derrumbes", "Derrumbes", diamond() + pic_landslide())
    add("p15-tunel", "Túnel", diamond() + pic_tunnel())
    add("p16-puente-angosto", "Puente angosto", diamond() + pic_narrow_bridge())
    add("p17-puente-movil", "Puente móvil", diamond() + pic_drawbridge())
    add("p18-altura-limitada", "Altura limitada", diamond() + pic_height_limit())
    add("p19-ancho-limitado", "Ancho limitado", diamond() + pic_width_limit())
    add("p20-principio-calzada-dividida", "Principio de calzada dividida", diamond() + pic_divided(True))
    add("p20-fin-calzada-dividida", "Fin de calzada dividida", diamond() + pic_divided(False))
    add("p21-rotonda", "Rotonda", diamond() + pic_roundabout())
    add("p22-incorporacion-transito-lateral", "Incorporación de tránsito lateral", diamond() + pic_merge())
    add("p23-inicio-doble-circulacion", "Inicio de doble circulación", diamond() + pic_two_way())
    add("p24-cruce", "Encrucijada (cruce)", diamond() + pic_cross())
    add("p24-empalme", "Encrucijada (empalme)", diamond() + pic_t_join())
    add("p24-bifurcacion", "Encrucijada (bifurcación)", diamond() + pic_y_fork())
    add("p24-1-encrucijada-paso-a-nivel-en-giro", "Encrucijada con paso a nivel en giro", diamond() + pic_cross_rail())
    add("p25-escolares", "Escolares", diamond() + pic_schoolkids())
    add("p25-ninos", "Niños", diamond() + pic_kids_ball())
    add("p26-ciclistas", "Ciclistas", diamond() + pic_cyclist_diamond())
    add("p26-jinetes", "Jinetes", diamond() + pic_horse_rider())
    add("p27-animales-sueltos-vaca", "Animales sueltos (vaca)", diamond() + pic_cow())
    add("p27-animales-sueltos-ciervo", "Animales sueltos (ciervo)", diamond() + pic_deer())
    add("p28-corredor-aereo", "Corredor aéreo", diamond() + pic_plane())
    add("p29-vehiculos-extranos", "Presencia de vehículo extraño (tranvía)", diamond() + pic_tram())
    add("p30-vientos-fuertes-laterales", "Vientos fuertes laterales", diamond() + pic_wind_tree())
    add(
        "p31-flecha-direccional",
        "Flecha direccional",
        f'<rect x="90" y="110" width="460" height="180" fill="{YELLOW}" stroke="{BLACK}" stroke-width="8"/>'
        f'<path d="M160 170 H430" stroke="{BLACK}" stroke-width="18"/>'
        f'<polygon points="150,170 190,148 190,192" fill="{BLACK}"/>'
        + "".join(
            f'<polygon points="{110 + i * 50},230 {140 + i * 50},230 {120 + i * 50},270 {90 + i * 50},270" fill="{BLACK}"/>'
            for i in range(9)
        ),
    )
    add("p32-proximidad-semaforo", "Proximidad de semáforo", diamond() + pic_traffic_light_diamond())
    add(
        "p33-proximidad-senal-restrictiva",
        "Proximidad de señal restrictiva (PARE)",
        diamond()
        + text(320, 128, "a 200 m", 22)
        + f'<polygon points="286,150 334,150 358,174 358,222 334,246 286,246 262,222 262,174" fill="{RED}"/>'
        + text(320, 210, "PARE", 22, WHITE),
    )
    add(
        "p34-fin-prevencion",
        "Fin de prevención",
        diamond(WHITE, BLACK, 8)
        + pic_curve_arrow("winding")
        + f'<line x1="200" y1="280" x2="440" y2="100" stroke="{GRAY}" stroke-width="28"/>'
        + f'<line x1="200" y1="280" x2="440" y2="100" stroke="{WHITE}" stroke-width="8" stroke-dasharray="10 10"/>',
    )

    # Railway specials
    add(
        "f1-ramal-ferroviario-inactivo",
        "Ramal ferroviario inactivo",
        f'<rect x="90" y="110" width="460" height="180" fill="{WHITE}" stroke="{BLACK}" stroke-width="8"/>'
        + text(320, 190, "RAMAL FERROVIARIO", 32)
        + text(320, 236, "INACTIVO", 36),
    )
    add(
        "f2-cuidado-trenes-paso-peatonal",
        "Cuidado trenes (paso peatonal)",
        f'<rect x="90" y="70" width="460" height="260" fill="{WHITE}" stroke="{BLACK}" stroke-width="8"/>'
        + text(320, 130, "CUIDADO - TRENES", 32, RED)
        + pic_locomotive().replace("translate(318,248)", "translate(318,230)")
        + f'<rect x="200" y="300" width="240" height="36" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + text(320, 325, "MIRE", 20),
    )
    add(
        "f3-cruce-sin-barreras",
        "Cruce sin barreras",
        f'<rect x="80" y="70" width="480" height="260" fill="{WHITE}" stroke="{BLACK}" stroke-width="8"/>'
        + text(320, 140, "ATENCIÓN", 40, RED)
        + text(320, 196, "FERROCARRIL", 36)
        + text(320, 260, "A 150 m  CRUCE SIN BARRERAS", 22),
    )

    # Informative
    add(
        "i-ruta-panamericana",
        "Ruta Panamericana",
        f'<path d="M230 80 H410 L430 110 V200 Q430 300 320 330 Q210 300 210 200 V110 Z" fill="{WHITE}" stroke="{BLACK}" stroke-width="8"/>'
        + text(320, 130, "ARGENTINA", 18)
        + f'<path d="M300 160 Q340 190 310 230 Q280 260 320 290" fill="none" stroke="{BLACK}" stroke-width="10"/>',
    )
    add("i-ruta-nacional", "Ruta nacional", shield_nacional("2"))
    add(
        "i-ruta-provincial",
        "Ruta provincial",
        f'<rect x="220" y="70" width="200" height="250" fill="{WHITE}" stroke="{BLACK}" stroke-width="10"/>'
        + text(320, 230, "4", 120),
    )
    add(
        "i-nomenclatura-urbana",
        "Nomenclatura urbana",
        f'<rect x="80" y="130" width="480" height="140" fill="{BLACK}"/>'
        f'<rect x="96" y="146" width="90" height="108" fill="{BLACK}" stroke="{WHITE}" stroke-width="4"/>'
        f'<polygon points="150,200 118,178 118,222" fill="{WHITE}"/>'
        + text(360, 186, "San Martín", 32, WHITE)
        + text(360, 236, "100", 36, WHITE),
    )
    add(
        "i5-identificacion-localidades",
        "Identificación de localidades",
        f'<rect x="140" y="90" width="360" height="80" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + text(320, 144, "ROSARIO", 36)
        + f'<rect x="140" y="190" width="360" height="80" fill="{GREEN}"/>'
        + text(320, 244, "ROSARIO", 36, WHITE),
    )
    add(
        "i6-7-orientacion",
        "Orientación en caminos",
        f'<rect x="90" y="70" width="460" height="260" fill="{GREEN}"/>'
        + text(300, 130, "PILAR", 28, WHITE)
        + text(300, 190, "SAN ISIDRO", 28, WHITE)
        + text(300, 250, "MORON", 28, WHITE)
        + f'<polygon points="470,130 500,118 500,142" fill="{WHITE}"/>'
        + f'<polygon points="470,190 500,178 500,202" fill="{WHITE}"/>'
        + f'<polygon points="170,250 140,238 140,262" fill="{WHITE}"/>',
    )
    add(
        "i-comienzo-fin-zona-urbana",
        "Comienzo o fin de zona urbana",
        f'<rect x="120" y="140" width="400" height="120" fill="{GREEN}"/>'
        + text(320, 216, "BARILOCHE", 42, WHITE),
    )
    add(
        "i-jurisdiccion-accidente-geografico",
        "Identificación de jurisdicción o accidente geográfico",
        f'<rect x="150" y="140" width="340" height="120" fill="{GREEN}"/>'
        + text(320, 216, "MISIONES", 42, WHITE),
    )
    add(
        "i-mojon-kilometrico",
        "Mojón kilométrico",
        f'<polygon points="250,70 390,70 390,300 320,340 250,300" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + text(320, 170, "3", 36)
        + text(320, 220, "5", 36)
        + text(320, 270, "5", 36),
    )
    add(
        "i-nomenclatura-autopista",
        "Nomenclatura de autopista",
        f'<rect x="120" y="110" width="400" height="180" rx="8" fill="{BLUE}"/>'
        + text(230, 220, "AU 1", 48, WHITE)
        + f'<path d="M400 150 V250 M370 250 H430 M385 180 H415" stroke="{WHITE}" stroke-width="10"/>',
    )
    add(
        "i-comienzo-autopista",
        "Comienzo de autopista",
        f'<rect x="200" y="50" width="240" height="300" rx="10" fill="{BLUE}"/>'
        f'<path d="M250 300 L290 140 H350 L390 300" fill="{WHITE}"/>'
        f'<path d="M270 200 H370" stroke="{BLUE}" stroke-width="10"/>'
        f'<rect x="300" y="120" width="40" height="24" fill="{WHITE}"/>',
    )
    add(
        "i-fin-autopista",
        "Fin de autopista",
        f'<rect x="200" y="50" width="240" height="300" rx="10" fill="{BLUE}"/>'
        f'<path d="M250 300 L290 140 H350 L390 300" fill="{WHITE}"/>'
        f'<path d="M270 200 H370" stroke="{BLUE}" stroke-width="10"/>'
        f'<rect x="300" y="120" width="40" height="24" fill="{WHITE}"/>'
        + slash(214, 64, 426, 336, 22),
    )
    add(
        "i-utilizacion-carriles",
        "Indicación de utilización de carriles",
        f'<rect x="90" y="90" width="460" height="220" fill="{GREEN}"/>'
        + f'<polygon points="180,130 160,160 200,160" fill="{WHITE}"/>'
        + f'<polygon points="320,130 300,160 340,160" fill="{WHITE}"/>'
        + f'<polygon points="460,130 440,160 480,160" fill="{WHITE}"/>'
        + car_side(140, 200, 0.7, WHITE)
        + car_side(280, 200, 0.7, WHITE)
        + f'<rect x="430" y="200" width="70" height="36" rx="4" fill="{WHITE}"/>',
    )
    add(
        "i15-calle-sin-salida",
        "Camino o calle sin salida",
        f'<rect x="210" y="50" width="220" height="300" rx="8" fill="{BLUE}"/>'
        f'<rect x="292" y="150" width="56" height="160" fill="{WHITE}"/>'
        f'<rect x="250" y="110" width="140" height="40" fill="{RED}"/>',
    )
    add(
        "i-camino-paso-transitable",
        "Camino o paso transitable",
        f'<rect x="200" y="50" width="240" height="300" fill="{BLACK}"/>'
        + text(320, 110, "PUYEHUE", 28, WHITE)
        + text(320, 150, "CERRADO", 24, RED)
        + f'<rect x="230" y="180" width="180" height="50" fill="{WHITE}"/>'
        + f'<rect x="230" y="250" width="180" height="50" fill="{WHITE}"/>',
    )
    add(
        "i-velocidades-maximas-permitidas",
        "Velocidades máximas permitidas",
        f'<rect x="180" y="40" width="280" height="320" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + text(230, 90, "RA", 28)
        + circ_white(text(320, 168, "130", 28), r=36, sw=8).replace(f'cx="{CX}" cy="{CY}"', 'cx="400" cy="150"')
        + text(250, 230, "autos", 18, BLACK, "normal")
        + text(400, 300, "110", 28)
        + f'<circle cx="400" cy="280" r="36" fill="{WHITE}" stroke="{RED}" stroke-width="8"/>'
        + text(400, 290, "110", 22),
    )
    add(
        "i-esquema-recorrido",
        "Esquema de recorrido",
        f'<rect x="120" y="70" width="400" height="260" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        f'<path d="M180 280 V160 H300 V220 H420 V120" fill="none" stroke="{GREEN}" stroke-width="22"/>'
        f'<polygon points="420,100 400,130 440,130" fill="{GREEN}"/>',
    )
    add(
        "i-desvio-cambio-sentido",
        "Desvío por cambio de sentido de circulación",
        f'<rect x="120" y="70" width="400" height="260" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        f'<path d="M180 280 V140 H400 V220" fill="none" stroke="{BLUE}" stroke-width="22"/>'
        f'<circle cx="250" cy="200" r="28" fill="{WHITE}" stroke="{RED}" stroke-width="8"/>'
        f'<rect x="232" y="192" width="36" height="16" fill="{RED}"/>',
    )
    add("i-estacionamiento-permitido", "Estacionamiento permitido", circ_blue(text(320, 230, "E", 120, WHITE)))
    add(
        "i-permitido-girar",
        "Permitido girar (derecha)",
        circ_blue(
            f'<path d="M292 250 V168 Q292 138 322 138 H368" fill="none" stroke="{WHITE}" stroke-width="22"/>'
            f'<polygon points="368,118 412,138 368,158" fill="{WHITE}"/>'
        ),
    )
    add(
        "i-direcciones-permitidas",
        "Direcciones permitidas (derecha)",
        circ_blue(arrow_dir(320, 190, "right", 130, 30, WHITE)),
    )
    add(
        "i-servicio-estacion",
        "Estación de servicio",
        f'<rect x="200" y="40" width="240" height="320" rx="12" fill="{INFO_BLUE}"/>'
        f'<rect x="236" y="72" width="168" height="168" fill="{WHITE}"/>'
        + gas_pump()
        + text(320, 280, "Estación de", 22, WHITE)
        + text(320, 310, "Servicio", 22, WHITE),
    )
    add(
        "i-educativa-respete-las-senales",
        "Señal educativa: respete las señales",
        f'<rect x="70" y="120" width="500" height="160" fill="{WHITE}" stroke="{BLACK}" stroke-width="8"/>'
        + text(320, 216, "RESPETE LAS SEÑALES", 36),
    )

    # Horizontal
    add(
        "h1-separacion-sentidos",
        "Línea de separación de sentidos de circulación",
        road_full() + f'<path d="M320 0V400" stroke="{YLINE}" stroke-width="8"/>',
    )
    add(
        "h2-linea-carril",
        "Línea de carril discontinua",
        road_full()
        + f'<path d="M320 20 V70 M320 110 V160 M320 200 V250 M320 290 V340" stroke="{WHITE}" stroke-width="8"/>',
    )
    add(
        "h3-borde-calzada",
        "Línea de borde de calzada",
        road_full() + f'<path d="M130 0V400" stroke="{WHITE}" stroke-width="10"/>',
    )
    add(
        "h4-linea-detencion",
        "Línea de detención",
        road_full()
        + f'<path d="M320 0V250" stroke="{YLINE}" stroke-width="8"/>'
        + f'<rect x="110" y="268" width="420" height="22" fill="{WHITE}"/>',
    )
    add(
        "h5-senda-peatonal",
        "Senda peatonal (cebrado)",
        road_full()
        + "".join(f'<rect x="150" y="{40 + i * 36}" width="340" height="20" fill="{WHITE}"/>' for i in range(9)),
    )
    add(
        "h6-senda-ciclistas",
        "Senda para ciclistas (cebrado)",
        road_full()
        + "".join(f'<rect x="150" y="{40 + i * 36}" width="340" height="20" fill="{WHITE}"/>' for i in range(9))
        + pic_bike().replace("translate(320,204)", "translate(320,200)"),
    )
    add(
        "h7-lineas-reduccion-velocidad",
        "Líneas auxiliares para reducción de velocidad",
        asphalt_panel()
        + "".join(
            f'<path d="M110 {70 + i * 28} H530" stroke="{WHITE}" stroke-width="4" stroke-dasharray="10 10"/>'
            for i in range(4)
        )
        + f'<path d="M110 200 H530" stroke="{YLINE}" stroke-width="8"/>'
        + "".join(
            f'<path d="M110 {230 + i * 28} H530" stroke="{WHITE}" stroke-width="4" stroke-dasharray="10 10"/>'
            for i in range(4)
        ),
    )
    add(
        "h8-marcas-canalizadoras",
        "Marcas canalizadoras de tránsito",
        asphalt_panel()
        + f'<path d="M110 190 H250 M390 190 H530" stroke="{YLINE}" stroke-width="8"/>'
        + f'<circle cx="320" cy="190" r="28" fill="{WHITE}"/>'
        + "".join(
            f'<path d="M250 {150 + i * 16} L390 {170 + i * 16}" stroke="{YLINE}" stroke-width="6"/>'
            for i in range(5)
        ),
    )
    add(
        "h9-flechas",
        "Flecha simple de demarcación horizontal",
        asphalt_panel()
        + f'<path d="M250 200 H370" stroke="{WHITE}" stroke-width="18"/>'
        + f'<polygon points="390,200 350,176 350,224" fill="{WHITE}"/>',
    )
    add(
        "h10-inscripcion-pare",
        "Inscripción horizontal PARE",
        asphalt_panel() + text(320, 220, "PARE", 72, WHITE),
    )
    add(
        "h11-estacionamiento",
        "Demarcación de estacionamiento",
        asphalt_panel()
        + f'<path d="M120 280 H520" stroke="{WHITE}" stroke-width="8"/>'
        + "".join(f'<path d="M{160 + i * 80} 280 V180" stroke="{WHITE}" stroke-width="6"/>' for i in range(5)),
    )
    add(
        "h12-inscripcion-ceda-el-paso",
        "Inscripción horizontal CEDA EL PASO",
        asphalt_panel()
        + f'<polygon points="250,120 390,120 320,200" fill="none" stroke="{WHITE}" stroke-width="10"/>'
        + text(320, 250, "CEDA EL", 28, WHITE)
        + text(320, 286, "PASO", 28, WHITE),
    )
    add(
        "h13-cruce-ferroviario",
        "Demarcación de cruce ferroviario",
        asphalt_panel()
        + f'<path d="M160 80 V320 M480 80 V320" stroke="{WHITE}" stroke-width="10"/>'
        + text(320, 150, "X", 48, WHITE)
        + text(320, 200, "F C", 36, WHITE)
        + text(320, 270, "X", 48, WHITE),
    )
    add(
        "h14-separador-transito",
        "Separador de tránsito",
        asphalt_panel()
        + f'<rect x="110" y="176" width="420" height="28" fill="{YLINE}"/>'
        + "".join(
            f'<text x="{140 + i * 40}" y="196" font-size="14" fill="{BLACK}" font-family="Arial">◀</text>'
            for i in range(10)
        ),
    )
    add(
        "h15-cordon-pintado",
        "Cordón pintado rojo",
        asphalt_panel()
        # aerial street: yellow curb on the far edge, red curb on the near edge
        + f'<rect x="98" y="70" width="268" height="18" fill="{YLINE}"/>'
        + f'<path d="M366 79 H508 Q542 79 548 108" fill="none" stroke="{GRAY}" '
        f'stroke-width="18" stroke-linecap="butt"/>'
        + "".join(
            f'<rect x="{108 + (i % 4) * 16}" y="{52 + (i // 4) * 12}" width="12" height="8" fill="#d9dee6"/>'
            for i in range(8)
        )
        + f'<path d="M112 128 H500" stroke="{WHITE}" stroke-width="4" stroke-dasharray="16 12"/>'
        + f'<path d="M112 186 H468" stroke="{YLINE}" stroke-width="5"/>'
        + f'<path d="M112 198 H468" stroke="{YLINE}" stroke-width="5"/>'
        + f'<path d="M112 248 H500" stroke="{WHITE}" stroke-width="4" stroke-dasharray="16 12"/>'
        + f'<rect x="478" y="164" width="12" height="90" fill="{WHITE}"/>'
        + f'<polygon points="292,168 268,156 268,180" fill="{WHITE}"/>'
        + f'<rect x="292" y="162" width="36" height="12" fill="{WHITE}"/>'
        + f'<path d="M300 230 H268 V214" fill="none" stroke="{WHITE}" stroke-width="8" '
        f'stroke-linecap="square"/>'
        + f'<polygon points="268,206 256,222 280,222" fill="{WHITE}"/>'
        # prominent red painted curb along the near road edge
        + f'<rect x="98" y="312" width="286" height="22" fill="{RED}"/>'
        + f'<path d="M384 323 H508 Q542 323 548 294" fill="none" stroke="{GRAY}" '
        f'stroke-width="22" stroke-linecap="butt"/>',
    )
    add(
        "h16-tachas",
        "Tachas reflectivas",
        asphalt_panel()
        + f'<path d="M110 190 H530" stroke="{YLINE}" stroke-width="8"/>'
        + f'<circle cx="200" cy="190" r="16" fill="{YLINE}" stroke="{BLACK}" stroke-width="3"/>'
        + f'<circle cx="320" cy="190" r="16" fill="{YLINE}" stroke="{BLACK}" stroke-width="3"/>'
        + f'<circle cx="440" cy="190" r="16" fill="{YLINE}" stroke="{BLACK}" stroke-width="3"/>',
    )
    add(
        "h17-delineadores",
        "Delineadores de calzada",
        asphalt_panel()
        + f'<path d="M110 120 H530" stroke="{YLINE}" stroke-width="8"/>'
        + f'<path d="M110 160 H530" stroke="{WHITE}" stroke-width="5" stroke-dasharray="16 12"/>'
        + "".join(
            f'<circle cx="{160 + i * 80}" cy="300" r="10" fill="{ORANGE}"/>' for i in range(5)
        )
        + f'<rect x="110" y="250" width="420" height="70" fill="#d9dee6"/>',
    )
    add(
        "h18-marcas-niebla",
        "Marcas para niebla",
        asphalt_panel()
        + "".join(
            f'<polygon points="{140 + i * 50},120 {170 + i * 50},120 {155 + i * 50},150" fill="{WHITE}"/>'
            for i in range(6)
        )
        + f'<path d="M110 200 H530" stroke="{WHITE}" stroke-width="5" stroke-dasharray="16 12"/>'
        + f'<path d="M110 250 H530" stroke="{YLINE}" stroke-width="8"/>'
        + "".join(
            f'<polygon points="{300 + i * 50},280 {330 + i * 50},280 {315 + i * 50},310" fill="{WHITE}"/>'
            for i in range(4)
        ),
    )

    # Traffic lights — yellow housing per catalogue p.19
    def lights(on: str) -> str:
        cols = {"r": RED, "y": YELLOW, "g": "#1f9d4a"}
        off = "#3a3f2a"
        return yellow_housing(
            f'<circle cx="320" cy="100" r="32" fill="{cols["r"] if on == "r" else off}"/>'
            f'<circle cx="320" cy="190" r="32" fill="{cols["y"] if on == "y" else off}"/>'
            f'<circle cx="320" cy="280" r="32" fill="{cols["g"] if on == "g" else off}"/>'
        )

    add("semaforo-verde", "Semáforo: luz verde", lights("g"))
    add("semaforo-amarillo", "Semáforo: luz amarilla fija", lights("y"))
    add(
        "semaforo-flecha-direccional",
        "Semáforo con flecha direccional",
        yellow_housing(
            f'<circle cx="320" cy="100" r="32" fill="#3a3f2a"/>'
            f'<circle cx="320" cy="190" r="32" fill="#3a3f2a"/>'
            f'<circle cx="320" cy="280" r="32" fill="#1f9d4a"/>'
            f'<polygon points="320,258 308,286 332,286" fill="{YELLOW}"/>'
            f'<rect x="314" y="286" width="12" height="18" fill="{YELLOW}"/>'
        ),
    )
    add(
        "semaforo-peatonal",
        "Semáforo peatonal",
        f'<rect x="230" y="40" width="180" height="150" rx="10" fill="{YELLOW}" stroke="{BLACK}" stroke-width="6"/>'
        f'<rect x="250" y="58" width="140" height="114" rx="8" fill="{BLACK}"/>'
        + person_walk(320, 140, 1.15, ORANGE)
        + f'<rect x="230" y="210" width="180" height="150" rx="10" fill="{YELLOW}" stroke="{BLACK}" stroke-width="6"/>'
        f'<rect x="250" y="228" width="140" height="114" rx="8" fill="{BLACK}"/>'
        + person_walk(320, 310, 1.15, WHITE),
    )
    add(
        "semaforo-peatonal-ferroviario",
        "Semáforo peatonal ferroviario",
        f'<rect x="200" y="80" width="240" height="240" rx="12" fill="{YELLOW}" stroke="{BLACK}" stroke-width="6"/>'
        f'<rect x="224" y="104" width="192" height="192" rx="8" fill="{BLACK}"/>'
        + pic_locomotive().replace("translate(318,248)", "translate(318,230)")
        + text(320, 350, "TREN", 22, WHITE),
    )
    add(
        "semaforo-cruce-ferrovial",
        "Semáforos especiales para cruce ferrovial",
        f'<circle cx="250" cy="190" r="70" fill="{BLACK}"/>'
        f'<circle cx="250" cy="190" r="36" fill="{RED}"/>'
        f'<circle cx="390" cy="190" r="70" fill="{BLACK}"/>'
        f'<circle cx="390" cy="190" r="36" fill="{RED}"/>',
    )
    add(
        "semaforo-carril-reversible",
        "Semáforo de carril reversible: X roja",
        f'<rect x="200" y="90" width="240" height="220" rx="12" fill="{YELLOW}" stroke="{BLACK}" stroke-width="8"/>'
        f'<rect x="224" y="114" width="192" height="172" rx="8" fill="{BLACK}"/>'
        f'<line x1="260" y1="150" x2="380" y2="250" stroke="{RED}" stroke-width="22" stroke-linecap="round"/>'
        f'<line x1="380" y1="150" x2="260" y2="250" stroke="{RED}" stroke-width="22" stroke-linecap="round"/>',
    )

    # Temporary
    add("t1-carretera-en-construccion", "Calle o carretera en construcción", orange_rect(["CALLE EN", "CONSTRUCCION", "A 150 m"]))
    add("t2-desvio", "Desvío", orange_rect(["DESVIO"]))
    add(
        "t3-un-solo-carril",
        "Carretera de un solo carril",
        orange_rect(["CARRETERA DE", "UN SOLO CARRIL"])
        + f'<path d="M200 280 H360 Q400 280 420 250" fill="none" stroke="{BLACK}" stroke-width="10"/>',
    )
    add("t4-estrechamiento-calzada", "Estrechamiento de calzada", diamond_orange() + pic_narrow(True))
    add("t5-banderillero", "Banderillero", diamond_orange() + pic_flagger())
    add("t6-hombres-trabajando", "Hombres trabajando", diamond_orange() + pic_digger())
    add("t7-equipo-pesado", "Equipo pesado en la vía", diamond_orange() + pic_heavy_equip())
    add("t8-trabajos-banquina", "Trabajos en banquina", diamond_orange() + pic_shoulder_work())
    add("t9-zona-explosivos", "Zona de explosivos", orange_rect(["ZONA DE", "EXPLOSIVOS"]))
    add("t10-longitud-construccion", "Longitud de la construcción", orange_rect(["CARRETERA EN", "CONSTRUCCION", "PROXIMOS ...km"]))
    add(
        "t11-fin-construccion",
        "Fin de construcción",
        f'<rect x="150" y="90" width="340" height="220" rx="10" fill="{ORANGE}" stroke="{BLACK}" stroke-width="6"/>'
        + text(320, 190, "TERMINA", 36)
        + text(320, 240, "CONSTRUCCION", 32),
    )
    add(
        "transitoria-cono",
        "Cono de demarcación transitoria",
        f'<polygon points="320,50 250,320 390,320" fill="{ORANGE}"/>'
        f'<polygon points="292,150 348,150 360,200 280,200" fill="{WHITE}"/>'
        f'<polygon points="272,230 368,230 380,280 260,280" fill="{WHITE}"/>'
        f'<rect x="230" y="320" width="180" height="24" rx="4" fill="{ORANGE}"/>',
    )
    add(
        "transitoria-valla",
        "Valla de demarcación transitoria",
        stripe_band(140, 80, 360, 50)
        + f'<rect x="190" y="130" width="16" height="180" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + f'<rect x="434" y="130" width="16" height="180" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + f'<rect x="170" y="310" width="56" height="16" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + f'<rect x="414" y="310" width="56" height="16" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>',
    )
    add(
        "transitoria-tambor",
        "Tambor de demarcación transitoria",
        f'<rect x="250" y="70" width="140" height="250" rx="8" fill="{ORANGE}" stroke="{BLACK}" stroke-width="5"/>'
        f'<rect x="250" y="140" width="140" height="40" fill="{WHITE}"/>'
        f'<rect x="250" y="220" width="140" height="40" fill="{WHITE}"/>'
        f'<ellipse cx="320" cy="70" rx="70" ry="16" fill="{ORANGE}" stroke="{BLACK}" stroke-width="5"/>',
    )


OPTIONAL_SERVICE = [
    "i-servicio-puesto-sanitario",
    "i-servicio-telefono",
    "i-servicio-teleferico",
    "i-servicio-mecanico",
    "i-servicio-balneario",
    "i-servicio-playa",
    "i-servicio-hotel",
    "i-servicio-bar",
    "i-servicio-campamento",
    "i-servicio-restaurante",
    "i-servicio-aerodromo",
    "i-servicio-gomeria",
    "i-servicio-estacionamiento",
    "i-servicio-museo",
    "i-servicio-policia",
    "i-servicio-taxi",
]


def parse_inventory_ids() -> list[str]:
    text_md = INVENTORY.read_text(encoding="utf-8")
    ids = []
    in_new = False
    for line in text_md.splitlines():
        if line.startswith("## Nuevos"):
            in_new = True
            continue
        if in_new and line.startswith("## "):
            break
        m = re.match(r"\| ([a-z0-9-]+) \| NUEVO", line)
        if m:
            ids.append(m.group(1))
    return ids


def write_svg(sid: str, content: str) -> None:
    if sid in PROTECTED_SVGS:
        return
    for d in OUT_DIRS:
        d.mkdir(parents=True, exist_ok=True)
        (d / f"{sid}.svg").write_text(content, encoding="utf-8")


def main() -> None:
    build()
    inventory = parse_inventory_ids()
    written = []
    skipped = []

    # Unified id: inventory lists i-servicio-modelo; emit i-servicio-estacion.
    wanted = []
    for sid in inventory:
        if sid == "i-servicio-modelo":
            wanted.append("i-servicio-estacion")
        else:
            wanted.append(sid)

    for sid in wanted:
        if sid in SIGNS:
            title, inner = SIGNS[sid]
            write_svg(sid, svg(title, inner))
            written.append(sid)
        else:
            skipped.append((sid, "pictograma no definido en el generador"))

    # Also write any extra defined signs that are useful (optional tambor / luces).
    for sid, (title, inner) in SIGNS.items():
        if sid not in written:
            write_svg(sid, svg(title, inner))
            written.append(sid)

    missing_lines = [
        "SVG de señales omitidos o no generados",
        "",
        "Unificación: i-servicio-modelo → i-servicio-estacion (mismo dibujo).",
        "",
    ]
    if skipped:
        missing_lines.append("Omitidos del inventario:")
        for sid, reason in skipped:
            missing_lines.append(f"- {sid}: {reason}")
    else:
        missing_lines.append("Ningún ID obligatorio del inventario quedó sin SVG.")
    missing_lines.append("")
    missing_lines.append("Opcionales no generados (íconos de servicio de la tabla de informativas):")
    for sid in OPTIONAL_SERVICE:
        missing_lines.append(f"- {sid}: opcional; no pedido como ID de inventario")
    MISSING_PATH.write_text("\n".join(missing_lines) + "\n", encoding="utf-8")

    print(f"written: {len(written)}")
    print(f"skipped: {len(skipped)}")
    if skipped:
        for sid, reason in skipped:
            print(f"  skip {sid}: {reason}")
    missing_inv = [s for s in wanted if s not in SIGNS]
    print(f"inventory_missing: {missing_inv}")


if __name__ == "__main__":
    main()
