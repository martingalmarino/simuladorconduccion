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


def circ_blue(inner: str = "", r: int = 140, ring: str | None = WHITE) -> str:
    stroke = f' stroke="{ring}" stroke-width="8"' if ring else ""
    return f'<circle cx="{CX}" cy="{CY}" r="{r}" fill="{BLUE}"{stroke}/>' + inner


def circ_blue_red(inner: str = "", r: int = 140) -> str:
    """R.16–R.18: círculo azul con orla roja, como el catálogo ANSV."""
    return (
        f'<circle cx="{CX}" cy="{CY}" r="{r}" fill="{BLUE}" stroke="{RED}" stroke-width="22"/>'
        + inner
    )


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
    """Máximo peligro (Anexo L pts. 13.a.2 y 14): triángulo equilátero blanco, orla roja, base abajo."""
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


def car_side(x, y, s=1.0, fill=BLACK, tilt=0) -> str:
    return (
        f'<g transform="translate({x},{y}) rotate({tilt}) scale({s})">'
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


def person_stand(x, y, s=1.0, fill=BLACK) -> str:
    """Figura peatonal detenida, de frente (semáforo peatonal en rojo)."""
    return (
        f'<g transform="translate({x},{y}) scale({s})" fill="{fill}">'
        f'<circle cx="0" cy="-34" r="9"/>'
        f'<rect x="-8" y="-24" width="16" height="28" rx="4"/>'
        f'<rect x="-7" y="4" width="6" height="24" rx="2"/>'
        f'<rect x="1" y="4" width="6" height="24" rx="2"/>'
        f'<rect x="-16" y="-20" width="7" height="20" rx="2"/>'
        f'<rect x="9" y="-20" width="7" height="20" rx="2"/>'
        f"</g>"
    )


def person_walk_filled(x, y, s=1.0, fill=BLACK, flip: bool = False) -> str:
    """Silueta de perfil caminando (hacia +x); flip=True la orienta a la izquierda.

    Cabeza adelantada, pierna de paso adelante y brazo delantero al frente —
    el sentido se lee claro a gran tamaño, sin huecos en el torso.
    """
    sx = -abs(s) if flip else abs(s)
    return (
        f'<g transform="translate({x},{y}) scale({sx},{abs(s)})" fill="{fill}">'
        # Cabeza adelantada (perfil hacia +x).
        f'<circle cx="14" cy="-40" r="10"/>'
        # Contorno cerrado, sin autointersecciones ni muescas.
        f'<path d="'
        f'M4 -30 '
        f'L14 -28 L18 -18 '  # cuello/hombro delantero
        f'L32 -8 L36 -14 L20 -22 '  # brazo delantero
        f'L16 -8 L14 2 '  # costado delantero hasta cadera
        f'L36 28 L28 34 L10 12 '  # pierna de paso (+x)
        f'L4 34 L-10 32 L-2 8 '  # pierna de apoyo
        f'L-6 -6 L-22 6 L-26 0 L-8 -18 '  # brazo trasero
        f'L-2 -28 Z"/>'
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


def pic_truck_stuck_rail() -> str:
    """P.11-1: camión largo + acoplado atascado en rampa con vías en perspectiva."""
    # Rampa del cruce (perfil): sube, meseta sobre las vías, baja.
    ramp = (
        f'<path d="M160 258 '
        f'L208 258 L246 214 L318 214 L356 258 L480 258" '
        f'fill="none" stroke="{BLACK}" stroke-width="6" stroke-linejoin="round"/>'
    )
    # Vías en perspectiva sobre la meseta (rieles convergentes + durmientes).
    rails = (
        f'<path d="M252 226 L340 232" stroke="{BLACK}" stroke-width="5"/>'
        f'<path d="M248 246 L344 252" stroke="{BLACK}" stroke-width="5"/>'
        + "".join(
            f'<path d="M{252 + i * 14} {226 + i * 0.9:.1f} '
            f'L{248 + i * 15} {246 + i * 0.9:.1f}" stroke="{BLACK}" stroke-width="4"/>'
            for i in range(7)
        )
    )
    # Camión + acoplado, perfil, orientado a la izquierda (cabina a la izquierda).
    truck = (
        f'<g transform="translate(312,188)">'
        f'<path d="M-122 18 L-102 -10 H-46 L-34 18 Z" fill="{BLACK}"/>'
        f'<rect x="-114" y="-10" width="74" height="36" rx="3" fill="{BLACK}"/>'
        f'<rect x="-104" y="-4" width="24" height="12" fill="{WHITE}"/>'
        f'<circle cx="-100" cy="30" r="9" fill="{BLACK}"/>'
        f'<circle cx="-64" cy="30" r="9" fill="{BLACK}"/>'
        f'<rect x="-44" y="8" width="18" height="8" fill="{BLACK}"/>'
        f'<rect x="-30" y="-18" width="138" height="42" rx="3" fill="{BLACK}"/>'
        f'<circle cx="-4" cy="30" r="9" fill="{BLACK}"/>'
        f'<circle cx="40" cy="30" r="9" fill="{BLACK}"/>'
        f'<circle cx="84" cy="30" r="9" fill="{BLACK}"/>'
        f"</g>"
    )
    return ramp + rails + truck


def pic_no_lane_change() -> str:
    """R.10: línea de carril continua + flecha vertical en S (dos curvas opuestas).

    Línea sólida a la izquierda; flecha en S a su derecha, con holgura blanca
    entre ambos (no se cruzan ni se funden). La S cambia de lado respecto de
    su propio eje (dos curvas opuestas) y remata arriba. Trazos ~18–22 como
    el resto de las R.
    """
    # Línea: x=278 ± 9 → borde derecho 287.
    lane = (
        f'<path d="M278 102 V278" stroke="{BLACK}" stroke-width="18" '
        f'stroke-linecap="butt"/>'
    )
    # S: x entre ~330 y ~400; borde izquierdo del trazo ≈ 319 → hueco ≥ 30 px.
    arrow = (
        f'<path d="M400 270 '
        f'C400 242 330 228 330 188 '
        f'C330 148 400 134 400 106" fill="none" stroke="{BLACK}" '
        f'stroke-width="22" stroke-linecap="butt" stroke-linejoin="round"/>'
        f'<polygon points="400,84 374,118 426,118" fill="{BLACK}"/>'
    )
    return lane + arrow


def pic_bus() -> str:
    """Catálogo R.18: colectivo de costado, mirando a la izquierda."""
    return (
        f'<g transform="translate(320,198) scale(-1,1)">'
        f'<path d="M-72 -8 Q-74 -34 -48 -36 H52 Q74 -36 74 -8 V18 Q74 28 62 28 H-60 Q-74 28 -72 8 Z" fill="{WHITE}"/>'
        f'<rect x="-58" y="-26" width="22" height="18" rx="2" fill="{BLUE}"/>'
        f'<rect x="-30" y="-26" width="22" height="18" rx="2" fill="{BLUE}"/>'
        f'<rect x="-2" y="-26" width="22" height="18" rx="2" fill="{BLUE}"/>'
        f'<rect x="26" y="-26" width="22" height="18" rx="2" fill="{BLUE}"/>'
        f'<rect x="52" y="-22" width="14" height="28" rx="2" fill="{BLUE}"/>'
        f'<circle cx="-40" cy="30" r="11" fill="{WHITE}"/>'
        f'<circle cx="38" cy="30" r="11" fill="{WHITE}"/>'
        f'<circle cx="-40" cy="30" r="5" fill="{BLUE}"/>'
        f'<circle cx="38" cy="30" r="5" fill="{BLUE}"/>'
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
    """Letra E abierta, legible bajo la X roja de R.9 (catálogo ANSV)."""
    return (
        f'<rect x="248" y="112" width="28" height="156" fill="{BLACK}"/>'
        f'<rect x="248" y="112" width="132" height="28" fill="{BLACK}"/>'
        f'<rect x="248" y="176" width="108" height="28" fill="{BLACK}"/>'
        f'<rect x="248" y="240" width="132" height="28" fill="{BLACK}"/>'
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


def car_front_at(x, y, s=1.0, fill=BLACK) -> str:
    return (
        f'<g transform="translate({x},{y}) scale({s})">'
        f'<rect x="-40" y="-26" width="80" height="46" rx="10" fill="{fill}"/>'
        f'<rect x="-28" y="-18" width="56" height="16" rx="3" fill="{WHITE}"/>'
        f'<circle cx="-24" cy="24" r="9" fill="{fill}"/>'
        f'<circle cx="24" cy="24" r="9" fill="{fill}"/>'
        f"</g>"
    )


def car_front_r6(x, y, s=1.0) -> str:
    """Auto de frente para R.6: techo, parabrisas, capó, faros y ruedas."""
    return (
        f'<g transform="translate({x},{y}) scale({s})">'
        f'<path d="M-26 -32 H26 L34 -6 H-34 Z" fill="{BLACK}"/>'
        f'<rect x="-20" y="-26" width="40" height="14" rx="2" fill="{WHITE}"/>'
        f'<rect x="-42" y="-6" width="84" height="26" rx="4" fill="{BLACK}"/>'
        f'<rect x="-36" y="2" width="16" height="8" rx="1" fill="{WHITE}"/>'
        f'<rect x="20" y="2" width="16" height="8" rx="1" fill="{WHITE}"/>'
        f'<rect x="-38" y="18" width="16" height="14" rx="2" fill="{BLACK}"/>'
        f'<rect x="22" y="18" width="16" height="14" rx="2" fill="{BLACK}"/>'
        f"</g>"
    )


def pic_two_cars_overtake() -> str:
    # Catálogo R.6: dos autos de frente, lado a lado; el de la izquierda va un poco más adelante.
    return car_front_r6(276, 198, 0.78) + car_front_r6(366, 188, 0.78)


def pic_headlight() -> str:
    """Catálogo: faro en D a la derecha y haces inclinados hacia la izquierda."""
    return (
        f'<path d="M352 146 Q404 190 352 234 H328 Q312 190 328 146 Z" fill="{BLACK}"/>'
        f'<path d="M326 162 L248 142 M326 180 L238 176 M326 198 L244 210 M326 216 L258 238" '
        f'stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
    )


def pic_chains() -> str:
    """Catálogo R.19: neumático en tres cuartos, con dibujo de banda."""
    grooves = "".join(
        f'<path d="M{-18 + i * 8} -46 Q{-10 + i * 8} 0 {-18 + i * 8} 46" fill="none" '
        f'stroke="{WHITE}" stroke-width="3"/>'
        for i in range(6)
    )
    return (
        f'<g transform="translate(328,190) rotate(-16)">'
        f'<ellipse cx="0" cy="0" rx="40" ry="62" fill="{BLACK}"/>'
        f'<ellipse cx="0" cy="0" rx="16" ry="30" fill="{WHITE}"/>'
        f"{grooves}"
        f"</g>"
    )


def pic_pedestrian_white() -> str:
    return person_walk(300, 214, 1.35, WHITE) + person_walk(348, 222, 1.05, WHITE)


def pic_horse_rider() -> str:
    """Catálogo P.26: jinete de perfil, caballo mirando a la izquierda."""
    return (
        f'<g transform="translate(318,208)" fill="{BLACK}">'
        # cuerpo, pecho y grupa
        f'<path d="M-46 6 Q-50 -16 -18 -18 Q18 -20 42 -8 Q54 2 46 16 Q10 24 -28 20 Q-50 16 -46 6 Z"/>'
        # cuello y cabeza
        f'<path d="M-40 -8 Q-52 -28 -46 -46 Q-38 -40 -34 -22 L-28 -6 Z"/>'
        f'<path d="M-48 -44 Q-62 -50 -58 -36 Q-50 -34 -44 -40 Z"/>'
        f'<path d="M-50 -48 L-54 -58 M-42 -48 L-40 -58" stroke="{BLACK}" stroke-width="3" '
        f'stroke-linecap="round"/>'
        # cola
        f'<path d="M42 -4 Q62 2 56 28" fill="none" stroke="{BLACK}" stroke-width="6" '
        f'stroke-linecap="round"/>'
        # patas
        f'<path d="M-34 16 L-40 42 M-16 18 L-18 44 M16 18 L20 44 M36 14 L44 40" '
        f'stroke="{BLACK}" stroke-width="6" stroke-linecap="round"/>'
        # jinete
        f'<circle cx="2" cy="-40" r="8"/>'
        f'<path d="M2 -32 L-2 -8" stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M-2 -22 L-16 -14" stroke="{BLACK}" stroke-width="5" stroke-linecap="round"/>'
        f'<path d="M0 -10 L-8 12" stroke="{BLACK}" stroke-width="6" stroke-linecap="round"/>'
        f"</g>"
    )


def pic_cow() -> str:
    """Catálogo P.27: vaca de costado, mirando a la izquierda."""
    return (
        f'<g transform="translate(322,206) scale(-1,1)">'
        f'<ellipse cx="0" cy="0" rx="52" ry="24" fill="{BLACK}"/>'
        f'<ellipse cx="48" cy="-10" rx="16" ry="12" fill="{BLACK}"/>'
        f'<path d="M40 -20 L36 -34 M56 -20 L62 -34" stroke="{BLACK}" stroke-width="5"/>'
        f'<path d="M-36 18 L-40 42 M-12 20 L-12 44 M16 20 L18 44 M40 16 L46 40" '
        f'stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M-50 -4 Q-62 -18 -48 -22" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f"</g>"
    )


def pic_deer() -> str:
    """Catálogo P.27: ciervo de perfil saltando hacia la izquierda."""
    return (
        f'<g transform="translate(326,198)" fill="{BLACK}">'
        # cuerpo alargado
        f'<path d="M-28 2 Q-6 -18 30 -10 Q52 -4 48 12 Q22 22 -8 18 Q-34 14 -28 2 Z"/>'
        # cuello y cabeza
        f'<path d="M-24 -4 L-46 -26 L-64 -20 L-54 -6 L-34 12 Z"/>'
        f'<ellipse cx="-60" cy="-18" rx="11" ry="6.5"/>'
        # cornamenta abierta
        f'<path d="M-56 -26 L-62 -50 M-56 -26 L-44 -50 '
        f'M-60 -40 L-74 -44 M-48 -40 L-36 -46" fill="none" stroke="{BLACK}" '
        f'stroke-width="3.2" stroke-linecap="round"/>'
        # patas: delanteras recogidas adelante, traseras extendidas atrás
        f'<path d="M-20 12 L-46 18 L-58 8" fill="none" stroke="{BLACK}" stroke-width="6" '
        f'stroke-linecap="round" stroke-linejoin="round"/>'
        f'<path d="M-8 16 L-18 34 L-30 30" fill="none" stroke="{BLACK}" stroke-width="6" '
        f'stroke-linecap="round" stroke-linejoin="round"/>'
        f'<path d="M24 12 L46 28" stroke="{BLACK}" stroke-width="6" stroke-linecap="round"/>'
        f'<path d="M36 6 L62 16 L70 8" fill="none" stroke="{BLACK}" stroke-width="6" '
        f'stroke-linecap="round" stroke-linejoin="round"/>'
        # cola corta
        f'<path d="M46 -2 Q58 -12 50 -18" fill="none" stroke="{BLACK}" stroke-width="4" '
        f'stroke-linecap="round"/>'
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
    """Catálogo P.29: tranvía de costado, frente a la izquierda, con pantógrafo."""
    return (
        f'<g transform="translate(318,198)">'
        f'<rect x="-70" y="-22" width="132" height="44" rx="3" fill="{BLACK}"/>'
        f'<rect x="-78" y="-8" width="12" height="24" fill="{BLACK}"/>'
        f'<rect x="-66" y="-14" width="18" height="22" fill="{YELLOW}"/>'
        f'<rect x="-28" y="-14" width="22" height="16" fill="{YELLOW}"/>'
        f'<rect x="0" y="-14" width="22" height="16" fill="{YELLOW}"/>'
        f'<rect x="28" y="-14" width="22" height="16" fill="{YELLOW}"/>'
        f'<circle cx="-40" cy="28" r="8" fill="{BLACK}"/>'
        f'<circle cx="-22" cy="28" r="8" fill="{BLACK}"/>'
        f'<circle cx="28" cy="28" r="8" fill="{BLACK}"/>'
        f'<circle cx="46" cy="28" r="8" fill="{BLACK}"/>'
        f'<path d="M8 -22 L28 -48" fill="none" stroke="{BLACK}" stroke-width="4" '
        f'stroke-linecap="round"/>'
        f'<path d="M18 -48 H52" stroke="{BLACK}" stroke-width="4" stroke-linecap="round"/>'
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
    """Catálogo P.30: palmera con la copa volada a la derecha y ráfagas."""
    return (
        f'<path d="M292 268 Q300 210 328 168" fill="none" stroke="{BLACK}" stroke-width="11" '
        f'stroke-linecap="round"/>'
        f'<path d="M286 268 H312" stroke="{BLACK}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M328 168 Q300 150 286 172 Q312 158 330 176 Q308 138 338 128 '
        f'Q332 156 336 174 Q356 140 378 158 Q350 160 340 180 Q368 168 386 188 '
        f'Q352 176 338 186 Q360 198 352 214 Q330 190 324 180 Z" fill="{BLACK}"/>'
        f'<path d="M352 150 H396" stroke="{BLACK}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M358 166 H404" stroke="{BLACK}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M354 182 H398" stroke="{BLACK}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M348 198 H388" stroke="{BLACK}" stroke-width="4" stroke-linecap="round"/>'
    )


def pic_locomotive(fill: str = BLACK, cut: str = WHITE) -> str:
    """Locomotora a vapor de costado, mirando a la izquierda (catálogo ANSV P.1).

    Silueta compacta: penacho de humo, chimenea, caldera redondeada, cabina
    con ventana, quitapiedras y ruedas. No es un camión.
    """
    return (
        f'<g fill="{fill}">'
        # humo
        f'<circle cx="292" cy="96" r="15"/>'
        f'<circle cx="316" cy="82" r="18"/>'
        f'<circle cx="342" cy="94" r="16"/>'
        f'<circle cx="326" cy="70" r="12"/>'
        f'<circle cx="354" cy="78" r="10"/>'
        # chimenea
        f'<rect x="268" y="118" width="18" height="28"/>'
        f'<rect x="260" y="112" width="34" height="10" rx="1"/>'
        # caldera
        f'<rect x="252" y="146" width="108" height="52" rx="24"/>'
        # cabina
        f'<rect x="352" y="128" width="58" height="70" rx="3"/>'
        f'<rect x="346" y="122" width="70" height="12" rx="2"/>'
        # quitapiedras
        f'<polygon points="214,206 246,162 256,162 256,214 224,224"/>'
        # ruedas
        f'<circle cx="274" cy="214" r="20"/>'
        f'<circle cx="316" cy="214" r="20"/>'
        f'<circle cx="378" cy="216" r="15"/>'
        f'<rect x="258" y="208" width="132" height="8" rx="2"/>'
        f'<rect x="258" y="224" width="138" height="6" rx="2"/>'
        f"</g>"
        f'<rect x="364" y="140" width="34" height="28" rx="2" fill="{cut}"/>'
        f'<circle cx="274" cy="214" r="7" fill="{cut}"/>'
        f'<circle cx="316" cy="214" r="7" fill="{cut}"/>'
        f'<circle cx="378" cy="216" r="5" fill="{cut}"/>'
    )


def pic_roundabout() -> str:
    """Catálogo P.21: tres flechas curvas en sentido antihorario."""
    return (
        # arco superior: la punta queda a la izquierda y mira hacia abajo-izquierda
        f'<path d="M368 142 A70 70 0 0 0 268 156" fill="none" stroke="{BLACK}" stroke-width="15" '
        f'stroke-linecap="butt"/>'
        f'<polygon points="248,168 278,142 286,176" fill="{BLACK}"/>'
        # arco derecho: la punta queda arriba y mira hacia arriba
        f'<path d="M378 214 A70 70 0 0 0 352 132" fill="none" stroke="{BLACK}" stroke-width="15" '
        f'stroke-linecap="butt"/>'
        f'<polygon points="348,112 328,146 366,142" fill="{BLACK}"/>'
        # arco inferior: la punta queda a la derecha y mira hacia la derecha
        f'<path d="M286 252 A70 70 0 0 0 368 236" fill="none" stroke="{BLACK}" stroke-width="15" '
        f'stroke-linecap="butt"/>'
        f'<polygon points="392,228 356,214 364,250" fill="{BLACK}"/>'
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


def pic_schoolgirl(x: float, y: float, s: float = 1.0, fill: str = BLACK) -> str:
    """Silueta escolar del catálogo P.25: paso adelante y libro en la mano."""
    return (
        f'<g transform="translate({x},{y}) scale({s})" fill="{fill}" stroke="{fill}" '
        f'stroke-linecap="round" stroke-linejoin="round">'
        f'<circle cx="8" cy="-58" r="14" stroke="none"/>'
        # torso y vestido
        f'<path d="M-2 -40 L22 -40 L30 -8 L16 -4 L12 -40" stroke="none"/>'
        f'<polygon points="-6,-38 26,-38 34,2 -10,2" stroke="none"/>'
        # brazos: libro a la izquierda, brazo extendido a la derecha
        f'<path d="M-2 -34 L-28 -22" fill="none" stroke-width="9"/>'
        f'<rect x="-48" y="-30" width="24" height="18" rx="2" stroke="none"/>'
        f'<path d="M22 -34 L46 -18" fill="none" stroke-width="9"/>'
        # piernas: una adelante, otra flexionada
        f'<path d="M4 0 L-8 36" fill="none" stroke-width="10"/>'
        f'<path d="M16 0 L28 18 L18 40" fill="none" stroke-width="10"/>'
        f"</g>"
    )


def pic_schoolkids() -> str:
    return pic_schoolgirl(318, 214, 1.55)


def pic_kids_ball() -> str:
    """Catálogo P.25 Niños: misma silueta y una pelota junto al pie."""
    return (
        pic_schoolgirl(332, 210, 1.5)
        + f'<circle cx="268" cy="248" r="13" fill="{BLACK}"/>'
    )


def pic_cyclist_diamond() -> str:
    """Catálogo P.26: ciclista de perfil, mirando a la izquierda."""
    return (
        f'<g transform="translate(320,214) scale(-1,1)">'
        f'<circle cx="-36" cy="18" r="20" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<circle cx="38" cy="18" r="20" fill="none" stroke="{BLACK}" stroke-width="7"/>'
        f'<path d="M-36 18 L-8 -8 H20 L38 18" fill="none" stroke="{BLACK}" stroke-width="6" '
        f'stroke-linecap="round"/>'
        f'<path d="M-8 -8 L2 18 L20 -8" fill="none" stroke="{BLACK}" stroke-width="6"/>'
        f'<path d="M-4 -12 L8 -36 L22 -28 L10 -8 Z" fill="{BLACK}"/>'
        f'<circle cx="16" cy="-46" r="9" fill="{BLACK}"/>'
        f'<path d="M8 -8 L-6 16" stroke="{BLACK}" stroke-width="7" stroke-linecap="round"/>'
        f'<path d="M18 -22 L34 -8" stroke="{BLACK}" stroke-width="6" stroke-linecap="round"/>'
        f"</g>"
    )


def pic_curve_arrow(kind: str, fill: str = BLACK) -> str:
    if kind == "right":
        return (
            f'<path d="M300 252 C300 188 318 148 368 140" fill="none" stroke="{fill}" stroke-width="18"/>'
            f'<polygon points="392,132 356,118 362,158" fill="{fill}"/>'
        )
    if kind == "left":
        # Catálogo P.7: el asta nace abajo y la punta mira arriba-izquierda.
        return (
            f'<path d="M338 258 C338 196 318 150 278 136" fill="none" stroke="{fill}" '
            f'stroke-width="18" stroke-linecap="butt"/>'
            f'<polygon points="252,118 292,124 268,158" fill="{fill}"/>'
        )
    if kind == "closed":
        # Anexo L P.4: una sola flecha curvada en ángulo cerrado.
        # El asta nace abajo a la derecha, va a la izquierda, se curva hacia
        # atrás (gancho) y la única punta mira arriba-derecha, del lado de la curva.
        return (
            f'<path d="M396 268 '
            f'C340 268 292 250 278 210 '
            f'C266 176 292 150 340 142" fill="none" stroke="{fill}" '
            f'stroke-width="22" stroke-linecap="butt" stroke-linejoin="round"/>'
            f'<polygon points="372,128 328,134 352,172" fill="{fill}"/>'
        )
    if kind == "counter":
        return (
            f'<path d="M300 260 V200 Q300 160 340 150 Q372 142 372 118" fill="none" stroke="{fill}" stroke-width="16"/>'
            f'<polygon points="372,98 354,128 390,128" fill="{fill}"/>'
        )
    if kind == "s":
        return (
            f'<path d="M292 260 Q292 210 330 200 Q368 190 368 150 Q368 120 330 112" fill="none" '
            f'stroke="{fill}" stroke-width="16"/>'
            f'<polygon points="318,96 348,112 322,132" fill="{fill}"/>'
        )
    if kind == "winding":
        # Catálogo P.8: la ese arranca abajo a la derecha, el primer quiebre
        # va a la izquierda y la punta mira hacia arriba.
        return (
            f'<path d="M348 270 C348 238 292 234 292 206 C292 178 348 174 348 148 '
            f'C348 126 318 116 312 106" fill="none" stroke="{fill}" stroke-width="16" '
            f'stroke-linecap="butt"/>'
            f'<polygon points="312,88 294,114 330,114" fill="{fill}"/>'
        )
    raise ValueError(kind)


def pic_slope(desc: bool) -> str:
    """Catálogo P.9: la cuesta baja hacia la derecha en la descendente y sube en la ascendente."""
    if desc:
        hill = f'<polygon points="228,146 228,252 414,252" fill="{BLACK}"/>'
        car = car_side(262, 118, 0.92, BLACK, 28)
    else:
        hill = f'<polygon points="226,252 414,146 414,252" fill="{BLACK}"/>'
        car = car_side(258, 168, 0.92, BLACK, -28)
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
    """Catálogo P.11: perfiles rellenos, con base plana."""
    if kind == "irregular":
        # Catálogo P.11: cuatro lomos redondeados y base plana.
        bumps = ["M232 228"]
        x = 232
        for _ in range(4):
            bumps.append(f"V214 Q{x + 8} 198 {x + 22} 198 Q{x + 36} 198 {x + 44} 214 V228")
            x += 44
        bumps.append("V248 H232 Z")
        return f'<path d="{" ".join(bumps)}" fill="{BLACK}"/>'
    if kind == "baden":
        # Catálogo P.11 badén: extremos altos y una depresión suave.
        return (
            f'<path d="M228 208 H250 Q268 208 286 222 Q320 242 354 222 Q372 208 390 208 '
            f'H412 V240 H228 Z" fill="{BLACK}"/>'
        )
    # Catálogo P.11 lomada: lomo redondeado y base plana.
    return (
        f'<path d="M228 236 H258 Q320 188 382 236 H412 V252 H228 Z" fill="{BLACK}"/>'
    )


def pic_stones() -> str:
    """Catálogo P.13: auto de frente y piedras proyectadas hacia la derecha."""
    return (
        car_front_at(286, 196, 1.05)
        + f'<circle cx="368" cy="176" r="7" fill="{BLACK}"/>'
        + f'<circle cx="390" cy="198" r="6" fill="{BLACK}"/>'
        + f'<circle cx="362" cy="214" r="5" fill="{BLACK}"/>'
        + f'<circle cx="404" cy="168" r="4" fill="{BLACK}"/>'
        + f'<path d="M348 206 L366 214 M350 190 L370 186" stroke="{BLACK}" stroke-width="4"/>'
    )


def pic_landslide() -> str:
    """Catálogo P.14: auto de frente y derrumbe desde el talud derecho."""
    return (
        f'<polygon points="368,118 418,252 338,252" fill="{BLACK}"/>'
        f'<circle cx="352" cy="168" r="8" fill="{BLACK}"/>'
        f'<circle cx="336" cy="196" r="7" fill="{BLACK}"/>'
        f'<circle cx="348" cy="220" r="5" fill="{BLACK}"/>'
        + car_front_at(286, 204, 1.0)
    )


def pic_tunnel() -> str:
    """Catálogo P.15: arco relleno y auto de frente dentro del túnel."""
    return (
        f'<path d="M236 256 V196 Q236 118 320 118 Q404 118 404 196 V256 Z" fill="{BLACK}"/>'
        f'<path d="M262 256 V200 Q262 146 320 146 Q378 146 378 200 V256 Z" fill="{YELLOW}"/>'
        + car_front_at(320, 214, 1.05)
    )


def pic_narrow_bridge() -> str:
    return (
        f'<path d="M286 120 V168 L308 200 V260" fill="none" stroke="{BLACK}" stroke-width="14"/>'
        f'<path d="M354 120 V168 L332 200 V260" fill="none" stroke="{BLACK}" stroke-width="14"/>'
        f'<path d="M286 120 H250 M354 120 H390 M286 260 H250 M354 260 H390" stroke="{BLACK}" stroke-width="10"/>'
    )


def pic_drawbridge() -> str:
    """Catálogo P.17: dos tableros en rampa hacia el vano y tres olas en zigzag."""
    waves = []
    for y in (236, 252, 268):
        waves.append(
            f'<path d="M268 {y} L280 {y - 8} L292 {y} L304 {y - 8} L316 {y} '
            f'L328 {y - 8} L340 {y} L352 {y - 8} L364 {y}" fill="none" '
            f'stroke="{BLACK}" stroke-width="5" stroke-linejoin="miter"/>'
        )
    return (
        f'<polygon points="226,214 292,214 308,168 248,176" fill="{BLACK}"/>'
        f'<polygon points="414,214 348,214 332,168 392,176" fill="{BLACK}"/>'
        + "".join(waves)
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
    """Catálogo P.20: las dos flechas miran hacia arriba; se abren o se cierran en la isla."""
    if start:
        island = (
            f'<path d="M320 118 Q340 156 332 206 Q326 224 320 224 Q314 224 308 206 '
            f'Q300 156 320 118 Z" fill="{BLACK}"/>'
        )
        return (
            island
            + f'<path d="M300 252 C278 226 262 196 266 158" fill="none" stroke="{BLACK}" '
            f'stroke-width="14" stroke-linecap="butt"/>'
            + f'<polygon points="266,132 246,164 286,164" fill="{BLACK}"/>'
            + f'<path d="M340 252 C362 226 378 196 374 158" fill="none" stroke="{BLACK}" '
            f'stroke-width="14" stroke-linecap="butt"/>'
            + f'<polygon points="374,132 354,164 394,164" fill="{BLACK}"/>'
        )
    island = (
        f'<path d="M320 168 Q340 204 332 250 Q326 268 320 268 Q314 268 308 250 '
        f'Q300 204 320 168 Z" fill="{BLACK}"/>'
    )
    return (
        island
        + f'<path d="M262 252 C262 214 278 186 300 160" fill="none" stroke="{BLACK}" '
        f'stroke-width="14" stroke-linecap="butt"/>'
        + f'<polygon points="308,136 284,160 322,168" fill="{BLACK}"/>'
        + f'<path d="M378 252 C378 214 362 186 340 160" fill="none" stroke="{BLACK}" '
        f'stroke-width="14" stroke-linecap="butt"/>'
        + f'<polygon points="332,136 318,168 356,160" fill="{BLACK}"/>'
    )


def pic_merge() -> str:
    return (
        f'<path d="M320 260 V130" stroke="{BLACK}" stroke-width="18"/>'
        f'<polygon points="320,108 298,142 342,142" fill="{BLACK}"/>'
        f'<path d="M250 230 L308 188" stroke="{BLACK}" stroke-width="12"/>'
        f'<polygon points="318,180 286,184 304,208" fill="{BLACK}"/>'
    )


def pic_two_way() -> str:
    # Catálogo: flecha izquierda hacia abajo, derecha hacia arriba.
    return (
        f'<path d="M292 128 V232" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="292,254 274,222 310,222" fill="{BLACK}"/>'
        f'<path d="M348 252 V148" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="348,126 330,158 366,158" fill="{BLACK}"/>'
    )


def pic_cross() -> str:
    return f'<path d="M320 118 V262 M248 190 H392" stroke="{BLACK}" stroke-width="28"/>'


def pic_t_join() -> str:
    # Catálogo P.24 empalme: el ramal sale hacia la izquierda.
    return f'<path d="M320 118 V262 M320 190 H248" stroke="{BLACK}" stroke-width="28"/>'


def pic_y_fork() -> str:
    return (
        f'<path d="M320 262 V200 L268 132 M320 200 L372 132" fill="none" stroke="{BLACK}" '
        f'stroke-width="26" stroke-linejoin="round" stroke-linecap="butt"/>'
    )


def pic_cross_rail() -> str:
    """P.24-1: encrucijada P.24 + vía férrea vertical separada a la derecha (Anexo L)."""
    # Cruz de encrucijada (mismo trazo que P.24); el brazo derecho no se solapa con la vía.
    cross = f'<path d="M320 118 V262 M248 190 H372" stroke="{BLACK}" stroke-width="28"/>'
    # Vía vertical con durmientes, separada a la derecha de la cruz.
    rails = (
        f'<path d="M402 128 V252" stroke="{BLACK}" stroke-width="7" stroke-linecap="butt"/>'
        f'<path d="M422 128 V252" stroke="{BLACK}" stroke-width="7" stroke-linecap="butt"/>'
        + "".join(
            f'<path d="M394 {y} H430" stroke="{BLACK}" stroke-width="5" stroke-linecap="butt"/>'
            for y in range(136, 252, 16)
        )
    )
    # Continuación de la vía más a la derecha (rectángulo negro del catálogo).
    continuation = f'<rect x="444" y="168" width="28" height="44" fill="{BLACK}"/>'
    return cross + rails + continuation


def _zebra_row(y: float, h: float, x0: float, x1: float, n: int = 6) -> str:
    """Franjas de senda en perspectiva, recortadas al ancho útil del triángulo."""
    gap = (x1 - x0) / n
    bar = gap * 0.52
    skew = 4.0
    parts = []
    for i in range(n):
        left = x0 + i * gap
        right = left + bar
        parts.append(
            f'<polygon points="{left:.1f},{y:.1f} {right:.1f},{y:.1f} '
            f'{right - skew:.1f},{y + h:.1f} {left - skew:.1f},{y + h:.1f}" fill="{BLACK}"/>'
        )
    return "".join(parts)


def pic_ped_crosswalk() -> str:
    """P.5: peatón entero sobre la senda, caminando hacia la izquierda (figura oficial)."""
    # Base interior del triángulo ≈ y=327; las franjas quedan por encima.
    stripes = (
        _zebra_row(268, 12, 248, 400)
        + _zebra_row(284, 13, 236, 412)
        + _zebra_row(301, 14, 224, 424)
    )
    # flip=True: cabeza y pierna de paso hacia la izquierda.
    person = person_walk_filled(322, 250, 1.42, BLACK, flip=True)
    return stripes + person


def pic_bang() -> str:
    return (
        f'<rect x="308" y="148" width="24" height="92" rx="8" fill="{BLACK}"/>'
        f'<circle cx="320" cy="268" r="14" fill="{BLACK}"/>'
    )


def pic_locomotive_triangle() -> str:
    """Locomotora centrada dentro del triángulo de máximo peligro (P.1 / P.1-1)."""
    return f'<g transform="translate(8,48) scale(0.88) translate(22,6)">{pic_locomotive()}</g>'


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
    """Catálogo T.5: silueta rellena con bandera en la mano derecha."""
    return (
        f'<g fill="{BLACK}">'
        f'<circle cx="292" cy="128" r="16"/>'
        f'<polygon points="274,148 314,148 322,214 268,214"/>'
        f'<polygon points="276,210 268,276 294,276 304,210"/>'
        f'<polygon points="306,210 318,276 344,276 322,210"/>'
        f'<path d="M274 160 L236 176" fill="none" stroke="{BLACK}" stroke-width="14" '
        f'stroke-linecap="round"/>'
        f'<path d="M314 158 L352 132" fill="none" stroke="{BLACK}" stroke-width="14" '
        f'stroke-linecap="round"/>'
        f'<polygon points="348,118 404,104 396,146 344,142"/>'
        f"</g>"
    )


def pic_heavy_equip() -> str:
    """Catálogo T.7: excavadora de oruga, brazo curvo y balde. Sin leyenda."""
    return (
        f'<g transform="translate(328,204)" fill="{BLACK}">'
        f'<rect x="-70" y="10" width="108" height="26" rx="12"/>'
        f'<circle cx="-48" cy="23" r="7" fill="{ORANGE}"/>'
        f'<circle cx="-22" cy="23" r="7" fill="{ORANGE}"/>'
        f'<circle cx="4" cy="23" r="7" fill="{ORANGE}"/>'
        f'<circle cx="28" cy="23" r="7" fill="{ORANGE}"/>'
        f'<rect x="-36" y="-22" width="58" height="34" rx="3"/>'
        f'<rect x="8" y="-48" width="32" height="30" rx="2"/>'
        f'<rect x="16" y="-40" width="16" height="14" fill="{ORANGE}"/>'
        f'<path d="M-30 -16 C-58 -28 -78 -8 -86 18" fill="none" stroke="{BLACK}" '
        f'stroke-width="11" stroke-linecap="round"/>'
        f'<path d="M-98 8 Q-86 28 -68 22 L-78 4 Z"/>'
        f"</g>"
    )


def pic_shoulder_work() -> str:
    """Catálogo T.8: el mismo operario y la leyenda EN LA BANQUINA, dentro del rombo."""
    return (
        f'<g transform="translate(320,168) scale(0.78) translate(-320,-196)">{pic_digger()}</g>'
        + f'<path d="M268 248 H392" stroke="{BLACK}" stroke-width="6"/>'
        + text(320, 272, "EN LA", 15)
        + text(320, 292, "BANQUINA", 15)
    )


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


def orange_rect(title_lines, band=True, arrow=False) -> str:
    body = f'<rect x="150" y="70" width="340" height="250" rx="10" fill="{ORANGE}" stroke="{BLACK}" stroke-width="6"/>'
    if band:
        body += stripe_band(158, 78, 324, 52)
    y = 200 if band else 190
    if arrow:
        body += (
            f'<path d="M188 {y + 8} V{y - 28}" stroke="{BLACK}" stroke-width="8"/>'
            f'<polygon points="188,{y - 46} 174,{y - 24} 202,{y - 24}" fill="{BLACK}"/>'
        )
    for i, line in enumerate(title_lines):
        body += text(332 if arrow else 320, y + i * 42, line, 32 if len(line) > 12 else 40, BLACK)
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
    # Hub: siete grupos etiquetados, sin solapes (incluye ferroviarias con P.1 triangular).
    add(
        "senales-resumen-grupos",
        "Lámina resumen con una señal de cada grupo",
        # Fila 1 — cuatro grupos
        # Reglamentarias (PARE)
        f'<polygon points="56,42 104,42 126,64 126,112 104,134 56,134 34,112 34,64" fill="{RED}"/>'
        + text(80, 98, "PARE", 14, WHITE)
        + text(80, 158, "Reglamentarias", 12, BLACK, "normal")
        # Preventivas (rombo amarillo genérico)
        + f'<polygon points="214,40 254,84 214,128 174,84" fill="{YELLOW}" stroke="{BLACK}" stroke-width="4"/>'
        + f'<path d="M214 62 V98" stroke="{BLACK}" stroke-width="6"/>'
        + f'<circle cx="214" cy="108" r="4" fill="{BLACK}"/>'
        + text(214, 158, "Preventivas", 12, BLACK, "normal")
        # Informativas
        + f'<rect x="300" y="42" width="72" height="82" rx="5" fill="{BLUE}"/>'
        + f'<rect x="328" y="58" width="16" height="50" fill="{WHITE}"/>'
        + f'<rect x="318" y="50" width="36" height="12" fill="{RED}"/>'
        + text(336, 158, "Informativas", 12, BLACK, "normal")
        # Horizontales
        + f'<rect x="416" y="42" width="110" height="82" rx="6" fill="{ASPHALT}"/>'
        + f'<path d="M471 50 V116" stroke="{YLINE}" stroke-width="5"/>'
        + text(471, 158, "Horizontales", 12, BLACK, "normal")
        # Fila 2 — tres grupos
        # Semáforos (carcasa oscura para que se lean las tres luces)
        + f'<rect x="118" y="196" width="44" height="108" rx="7" fill="{BLACK}"/>'
        + f'<circle cx="140" cy="220" r="11" fill="{RED}"/>'
        + f'<circle cx="140" cy="250" r="11" fill="{YELLOW}"/>'
        + f'<circle cx="140" cy="280" r="11" fill="#1f9d4a"/>'
        + text(140, 334, "Semáforos", 12, BLACK, "normal")
        # Transitorias (rombo naranja + pala simplificada)
        + f'<polygon points="280,196 324,240 280,284 236,240" fill="{ORANGE}" stroke="{BLACK}" stroke-width="4"/>'
        + f'<circle cx="272" cy="228" r="7" fill="{BLACK}"/>'
        + f'<rect x="266" y="234" width="14" height="22" rx="2" fill="{BLACK}"/>'
        + f'<path d="M280 250 L298 268" stroke="{BLACK}" stroke-width="5" stroke-linecap="round"/>'
        + f'<polygon points="294,264 308,272 300,280" fill="{BLACK}"/>'
        + text(280, 334, "Transitorias", 12, BLACK, "normal")
        # Ferroviarias (P.1 triangular de máximo peligro)
        + f'<polygon points="460,188 510,278 410,278" fill="{WHITE}" stroke="{RED}" stroke-width="8" stroke-linejoin="round"/>'
        + f'<g transform="translate(460,248) scale(0.22) translate(-320,-190)">{pic_locomotive()}</g>'
        + text(460, 334, "Ferroviarias", 12, BLACK, "normal"),
    )

    # Regulatory prohibitions
    add("r1-no-avanzar", "No avanzar", prohib(arrow_dir(320, 190, "up", 110, 26)))
    add(
        "r2-contramano",
        "Contramano",
        circ_red(f'<rect x="214" y="168" width="212" height="44" fill="{WHITE}"/>'),
    )
    add(
        "r3-no-circular",
        "Prohibición de circular (autos)",
        prohib(car_side(268, 168, 1.15)),
    )
    # R.4 izquierda: banda de prohibición NE→SO (arriba-derecha a abajo-izquierda),
    # distinta de la de giro a la derecha (NO→SE). Anexo L, figura R.4.
    add(
        "r4-no-girar-izquierda",
        "No girar a la izquierda",
        circ_white(bent_arrow("left") + slash(412, 98, 228, 282)),
    )
    add("r4-no-girar-derecha", "No girar a la derecha", prohib(bent_arrow("right")))
    add("r5-no-girar-en-u", "No girar en U", prohib(bent_arrow("u")))
    add("r6-no-adelantar", "Prohibido adelantar", prohib(pic_two_cars_overtake()))
    add("r7-no-ruidos-molestos", "No ruidos molestos", prohib(pic_horn()))
    add("r8-no-estacionar", "No estacionar", prohib(pic_e()))
    add(
        "r9-no-estacionar-ni-detenerse",
        "No estacionar ni detenerse",
        circ_white(pic_e_block() + slash(236, 108, 404, 276, 18) + slash(404, 108, 236, 276, 18)),
    )
    add(
        "r10-prohibicion-cambiar-carril",
        "Prohibición de cambiar de carril",
        prohib(pic_no_lane_change()),
    )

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
        circ_white(
            f'<g transform="translate(640,0) scale(-1,1)">{pic_truck()}</g>'
            f'<path d="M248 248 H392" stroke="{BLACK}" stroke-width="4"/>'
            f'<polygon points="248,248 262,241 262,255" fill="{BLACK}"/>'
            f'<polygon points="392,248 378,241 378,255" fill="{BLACK}"/>'
            + text(320, 278, "20m", 28)
        ),
    )
    add(
        "r16-velocidad-minima",
        "Límite de velocidad mínima",
        circ_blue_red(text(320, 228, "35", 110, WHITE)),
    )
    add("r17-estacionamiento-exclusivo", "Estacionamiento exclusivo", circ_blue_red(text(320, 230, "E", 120, WHITE)))
    add("r18-circulacion-exclusiva", "Circulación exclusiva (transporte público)", circ_blue_red(pic_bus()))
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
            f'<g transform="rotate(-45 320 190)">{arrow_dir(320, 190, "down", 120, 28)}</g>'
        ),
    )
    add(
        "r23-transito-pesado-derecha",
        "Tránsito pesado a la derecha",
        circ_white(
            # Catálogo R.23: flecha a la izquierda apunta a la derecha; camión visto de atrás.
            f'<rect x="228" y="182" width="34" height="16" fill="{BLACK}"/>'
            f'<polygon points="286,190 256,166 256,214" fill="{BLACK}"/>'
            f'<rect x="314" y="112" width="92" height="86" rx="3" fill="{BLACK}"/>'
            f'<rect x="322" y="122" width="34" height="52" fill="{BLACK}" stroke="{WHITE}" stroke-width="3"/>'
            f'<rect x="364" y="122" width="34" height="52" fill="{BLACK}" stroke="{WHITE}" stroke-width="3"/>'
            f'<rect x="322" y="182" width="16" height="8" rx="1" fill="{WHITE}"/>'
            f'<rect x="382" y="182" width="16" height="8" rx="1" fill="{WHITE}"/>'
            f'<rect x="318" y="198" width="18" height="22" fill="{BLACK}"/>'
            f'<rect x="384" y="198" width="18" height="22" fill="{BLACK}"/>'
            f'<circle cx="334" cy="226" r="10" fill="{BLACK}"/>'
            f'<circle cx="360" cy="226" r="10" fill="{BLACK}"/>'
            f'<circle cx="386" cy="226" r="10" fill="{BLACK}"/>'
            f'<circle cx="334" cy="226" r="4" fill="{WHITE}"/>'
            f'<circle cx="360" cy="226" r="4" fill="{WHITE}"/>'
            f'<circle cx="386" cy="226" r="4" fill="{WHITE}"/>'
        ),
    )
    add(
        "r24-peatones-izquierda",
        "Peatones por la izquierda",
        circ_white(
            # Catálogo R.24: peatón relleno camina a la izquierda; flecha a la derecha apunta a la izquierda.
            f'<g transform="translate(572,0) scale(-1,1)">{person_walk_filled(286, 216, 1.35)}</g>'
            + f'<rect x="338" y="182" width="42" height="16" fill="{BLACK}"/>'
            + f'<polygon points="316,190 344,166 344,214" fill="{BLACK}"/>'
        ),
    )
    add(
        "r25-puesto-control",
        "Puesto de control",
        circ_white(f'<rect x="230" y="174" width="180" height="32" fill="{BLACK}"/>'),
    )
    add(
        "r26-comienzo-doble-mano",
        "Comienzo de doble mano",
        circ_white(pic_two_way()),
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
        f'<defs><clipPath id="r31clip"><circle cx="320" cy="190" r="132"/></clipPath></defs>'
        f'<circle cx="320" cy="190" r="140" fill="{WHITE}" stroke="{GRAY}" stroke-width="10"/>'
        f'<g clip-path="url(#r31clip)">'
        + "".join(
            f'<line x1="{196 + i * 16}" y1="302" x2="{276 + i * 16}" y2="78" '
            f'stroke="{GRAY}" stroke-width="7"/>'
            for i in range(7)
        )
        + car_front_r6(276, 198, 0.78)
        + car_front_r6(366, 188, 0.78)
        + f'<path d="M236 222 H404" stroke="{BLACK}" stroke-width="4"/>'
        + "</g>",
    )
    add(
        "r32-fin-imposicion",
        "Fin de prescripción",
        circ_blue(text(320, 228, "35", 110, WHITE) + slash(232, 102, 408, 278, 22), ring=None),
    )
    add(
        "luces-bajas-cartel",
        "Transitar con luces bajas encendidas",
        circ_white(pic_headlight()),
    )

    # Máximo peligro (Anexo L, Decreto 196/2025, pts. 13.a.2 y 14):
    # triángulo blanco con orla roja y símbolo negro. El resto de las
    # preventivas es rombo amarillo; P.2, P.3, P.31 y P.34 conservan su forma.
    add(
        "p1-cruce-ferrovial",
        "Cruce ferrovial",
        tri_max(pic_locomotive_triangle()),
    )
    add(
        "p1-1-cruce-ferrovial-en-giro",
        "Cruce ferrovial en giro",
        # Anexo L P.1-1: P.1 + placa "EN GIRO" con flecha horizontal a la derecha.
        f'<g transform="translate(320,8) scale(0.86) translate(-320,-8)">'
        + tri_max(pic_locomotive_triangle())
        + "</g>"
        + f'<rect x="214" y="348" width="212" height="36" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + text(300, 373, "EN GIRO", 16)
        + f'<path d="M360 366 H388" stroke="{BLACK}" stroke-width="5" stroke-linecap="butt"/>'
        + f'<polygon points="402,366 384,356 384,376" fill="{BLACK}"/>',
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
        # Aspas en punta, como el catálogo P.3.
        f'<g transform="translate(320,190) rotate(45)">'
        f'<polygon points="-168,0 -140,-28 140,-28 168,0 140,28 -140,28" fill="{WHITE}" stroke="{RED}" stroke-width="10" stroke-linejoin="round"/>'
        f'<polygon points="0,-168 28,-140 28,140 0,168 -28,140 -28,-140" fill="{WHITE}" stroke="{RED}" stroke-width="10" stroke-linejoin="round"/>'
        f'<rect x="-18" y="-18" width="36" height="36" fill="{WHITE}"/>'
        f"</g>",
    )
    add("p4-curva-cerrada", "Curva cerrada", tri_max(pic_curve_arrow("closed")))
    add("p5-cruce-peatones", "Cruce de peatones", tri_max(pic_ped_crosswalk()))
    add("p6-atencion", "Atención", tri_max(pic_bang()))

    # Yellow diamonds (preventivas generales)
    add("p7-curva", "Curva", diamond() + pic_curve_arrow("left"))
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
        + pic_truck_stuck_rail()
        + f'<rect x="180" y="356" width="280" height="28" fill="{YELLOW}" stroke="{BLACK}" stroke-width="3"/>'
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
        # Catálogo P.31, variante izquierda: flecha y cheurones apuntan a la izquierda.
        f'<rect x="90" y="110" width="460" height="180" fill="{YELLOW}" stroke="{BLACK}" stroke-width="8"/>'
        f'<path d="M90 200 H550" stroke="{BLACK}" stroke-width="6"/>'
        f'<path d="M200 156 H470" stroke="{BLACK}" stroke-width="16"/>'
        f'<polygon points="168,156 206,134 206,178" fill="{BLACK}"/>'
        + "".join(
            f'<path d="M{168 + i * 48} 214 L{140 + i * 48} 246 L{168 + i * 48} 278" '
            f'fill="none" stroke="{BLACK}" stroke-width="10" stroke-linecap="square" '
            f'stroke-linejoin="miter"/>'
            for i in range(8)
        ),
    )
    add("p32-proximidad-semaforo", "Proximidad de semáforo", diamond() + pic_traffic_light_diamond())
    add(
        "p33-proximidad-senal-restrictiva",
        "Proximidad de señal restrictiva (PARE)",
        diamond()
        + text(320, 118, "a 200 m", 22)
        + f'<polygon points="278,148 362,148 392,178 392,250 362,280 278,280 248,250 248,178" fill="{RED}"/>'
        + text(320, 226, "PARE", 26, WHITE),
    )
    add(
        "p34-fin-prevencion",
        "Fin de prevención",
        diamond(WHITE, BLACK, 8)
        + pic_curve_arrow("winding", GRAY)
        + f'<g stroke="{GRAY}" stroke-width="4">'
        + "".join(
            f'<line x1="{236 + i * 14}" y1="268" x2="{292 + i * 14}" y2="118"/>'
            for i in range(6)
        )
        + "</g>",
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
        f'<rect x="70" y="56" width="500" height="210" fill="{WHITE}" stroke="{BLACK}" stroke-width="8"/>'
        + text(150, 168, "CUIDADO", 26, RED)
        + f'<g transform="translate(148,56) scale(0.48)">{pic_locomotive()}</g>'
        + text(500, 168, "TRENES", 26, RED)
        + f'<rect x="150" y="286" width="340" height="58" fill="{WHITE}" stroke="{BLACK}" stroke-width="4"/>'
        + text(230, 324, "MIRE", 22)
        + f'<circle cx="340" cy="314" r="16" fill="#7ec8e3"/>'
        + f'<circle cx="332" cy="310" r="3" fill="{WHITE}"/>'
        + f'<circle cx="348" cy="310" r="3" fill="{WHITE}"/>'
        + f'<path d="M328 322 Q340 330 352 322" fill="none" stroke="{WHITE}" stroke-width="3"/>'
        + f'<polygon points="300,314 318,304 318,324" fill="{WHITE}"/>'
        + f'<polygon points="380,314 362,304 362,324" fill="{WHITE}"/>',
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
        f'<path d="M206 118 Q220 78 248 96 Q276 70 320 92 Q364 70 392 96 Q420 78 434 118 '
        f'V188 Q438 250 392 292 Q356 328 320 342 Q284 328 248 292 Q202 250 206 188 Z" '
        f'fill="{WHITE}" stroke="{BLACK}" stroke-width="8"/>'
        + text(320, 128, "ARGENTINA", 16)
        # silueta simplificada del mapa, como en el catálogo I.1
        + f'<path d="M312 148 L338 156 L332 176 L348 188 L340 214 L352 236 L336 268 '
        f'L328 300 L318 292 L322 262 L308 240 L316 214 L304 196 L312 176 Z" fill="{BLACK}"/>',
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
        # Anexo L I.4 / figuras BO p.64 y ANSV p.11: principio ("1") a la izquierda y fin ("100") a la derecha.
        f'<rect x="80" y="130" width="480" height="140" fill="{BLACK}"/>'
        f'<rect x="96" y="146" width="90" height="108" fill="{BLACK}" stroke="{WHITE}" stroke-width="4"/>'
        f'<polygon points="150,200 118,178 118,222" fill="{WHITE}"/>'
        + text(360, 186, "San Martín", 32, WHITE)
        + text(250, 236, "1", 36, WHITE)
        + text(470, 236, "100", 36, WHITE),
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
        # Anexo L I.10 / figuras BO p.64 y ANSV p.11: punta piramidal arriba.
        f'<polygon points="250,110 320,52 390,110 390,340 250,340" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + text(320, 170, "3", 36)
        + text(320, 220, "5", 36)
        + text(320, 270, "5", 36),
    )
    add(
        "i-nomenclatura-autopista",
        "Nomenclatura de autopista",
        f'<rect x="120" y="110" width="400" height="180" rx="8" fill="{BLUE}"/>'
        + text(230, 220, "AU 1", 48, WHITE)
        + f'<path d="M368 248 L392 158 H428 L452 248 Z" fill="{WHITE}"/>'
        + f'<rect x="378" y="168" width="64" height="12" fill="{WHITE}"/>'
        + f'<rect x="404" y="148" width="12" height="22" fill="{WHITE}"/>',
    )
    add(
        "i-comienzo-autopista",
        "Comienzo de autopista",
        f'<rect x="200" y="50" width="240" height="300" rx="10" fill="{BLUE}"/>'
        f'<path d="M236 318 L292 168 H348 L404 318 Z" fill="{WHITE}"/>'
        f'<path d="M318 188 V310" stroke="{BLUE}" stroke-width="8"/>'
        f'<rect x="248" y="150" width="144" height="22" fill="{WHITE}"/>'
        f'<rect x="268" y="172" width="16" height="36" fill="{WHITE}"/>'
        f'<rect x="356" y="172" width="16" height="36" fill="{WHITE}"/>',
    )
    add(
        "i-fin-autopista",
        "Fin de autopista",
        # Anexo L I.13 a): banda roja diagonal NE-SO (abajo-izquierda → arriba-derecha); BO p.64 / ANSV p.12.
        f'<rect x="200" y="50" width="240" height="300" rx="10" fill="{BLUE}"/>'
        f'<path d="M236 318 L292 168 H348 L404 318 Z" fill="{WHITE}"/>'
        f'<path d="M318 188 V310" stroke="{BLUE}" stroke-width="8"/>'
        f'<rect x="248" y="150" width="144" height="22" fill="{WHITE}"/>'
        f'<rect x="268" y="172" width="16" height="36" fill="{WHITE}"/>'
        f'<rect x="356" y="172" width="16" height="36" fill="{WHITE}"/>'
        + slash(214, 336, 426, 64, 22),
    )
    add(
        "i-utilizacion-carriles",
        "Indicación de utilización de carriles",
        # Catálogo I.14: orla blanca, tres flechas, autos y colectivo, y base de carriles.
        f'<rect x="86" y="64" width="468" height="272" fill="{GREEN}" stroke="{WHITE}" stroke-width="10"/>'
        + arrow_up(176, 124, 58, 18, WHITE)
        + arrow_up(320, 124, 58, 18, WHITE)
        + arrow_up(464, 124, 58, 18, WHITE)
        + f'<rect x="140" y="188" width="72" height="48" rx="8" fill="{WHITE}"/>'
        + f'<rect x="152" y="198" width="48" height="16" rx="2" fill="{GREEN}"/>'
        + f'<circle cx="158" cy="238" r="7" fill="{WHITE}"/>'
        + f'<circle cx="194" cy="238" r="7" fill="{WHITE}"/>'
        + f'<rect x="284" y="188" width="72" height="48" rx="8" fill="{WHITE}"/>'
        + f'<rect x="296" y="198" width="48" height="16" rx="2" fill="{GREEN}"/>'
        + f'<circle cx="302" cy="238" r="7" fill="{WHITE}"/>'
        + f'<circle cx="338" cy="238" r="7" fill="{WHITE}"/>'
        + f'<rect x="422" y="176" width="84" height="62" rx="6" fill="{WHITE}"/>'
        + f'<rect x="432" y="186" width="28" height="18" fill="{GREEN}"/>'
        + f'<rect x="468" y="186" width="28" height="18" fill="{GREEN}"/>'
        + f'<circle cx="442" cy="240" r="7" fill="{WHITE}"/>'
        + f'<circle cx="486" cy="240" r="7" fill="{WHITE}"/>'
        + f'<path d="M118 292 H522 V268 H500 V280 H392 V268 H370 V280 H270 V268 H248 V280 H140 V268 H118 Z" fill="{WHITE}"/>',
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
        # Catálogo I.16: CERRADO en franja roja y ABIERTO en franja verde.
        f'<rect x="78" y="58" width="220" height="284" rx="8" fill="{BLACK}"/>'
        + text(188, 108, "PUYEHUE", 26, WHITE)
        + f'<rect x="104" y="124" width="168" height="40" fill="{RED}"/>'
        + text(188, 152, "CERRADO", 22, WHITE)
        + f'<rect x="104" y="184" width="168" height="52" fill="{WHITE}"/>'
        + f'<rect x="104" y="254" width="168" height="52" fill="{WHITE}"/>'
        + f'<rect x="342" y="58" width="220" height="284" rx="8" fill="{BLACK}"/>'
        + text(452, 108, "PUYEHUE", 26, WHITE)
        + f'<rect x="368" y="124" width="168" height="40" fill="{GREEN}"/>'
        + text(452, 152, "ABIERTO", 22, WHITE)
        + f'<rect x="368" y="180" width="168" height="64" fill="{WHITE}"/>'
        + text(452, 206, "Transitable", 16, BLACK)
        + text(452, 228, "hasta", 16, BLACK)
        + f'<rect x="368" y="258" width="168" height="52" fill="{WHITE}"/>',
    )
    add(
        "i-velocidades-maximas-permitidas",
        "Velocidades máximas permitidas",
        # I.17 / BO p.65 y ANSV p.12: 90 sin pictograma; autopista vista desde arriba (cruz/persona); camión con acoplado.
        f'<rect x="168" y="34" width="304" height="332" rx="6" fill="{BLACK}"/>'
        + f'<rect x="184" y="48" width="272" height="62" fill="{WHITE}"/>'
        + text(214, 90, "RA", 28, BLACK, anchor="start")
        + f'<rect x="292" y="62" width="86" height="34" fill="#5eb3e4"/>'
        + f'<rect x="292" y="73" width="86" height="12" fill="{WHITE}"/>'
        + f'<rect x="184" y="122" width="272" height="68" fill="{WHITE}"/>'
        + f'<circle cx="400" cy="156" r="26" fill="{WHITE}" stroke="{RED}" stroke-width="7"/>'
        + text(400, 164, "90", 22)
        + f'<rect x="184" y="202" width="272" height="68" fill="{WHITE}"/>'
        # Pictograma de autopista vista desde arriba: trazo vertical con dos brazos (cruz/persona).
        + f'<path d="M248 214 V258" stroke="{BLACK}" stroke-width="10" stroke-linecap="round"/>'
        + f'<path d="M232 228 H264" stroke="{BLACK}" stroke-width="10" stroke-linecap="round"/>'
        + f'<path d="M236 248 L220 258 M260 248 L276 258" stroke="{BLACK}" stroke-width="8" stroke-linecap="round"/>'
        + f'<circle cx="400" cy="236" r="26" fill="{WHITE}" stroke="{RED}" stroke-width="7"/>'
        + text(400, 244, "100", 20)
        + f'<rect x="184" y="282" width="272" height="68" fill="{WHITE}"/>'
        # Camión con acoplado de perfil.
        + f'<g transform="translate(248,318)" fill="{BLACK}">'
        + f'<rect x="-58" y="-14" width="34" height="22" rx="2"/>'
        + f'<path d="M-24 -6 H-4 L4 8 H-24 Z"/>'
        + f'<rect x="2" y="-10" width="48" height="18" rx="2"/>'
        + f'<circle cx="-46" cy="14" r="5"/>'
        + f'<circle cx="-28" cy="14" r="5"/>'
        + f'<circle cx="14" cy="14" r="5"/>'
        + f'<circle cx="36" cy="14" r="5"/>'
        + f"</g>"
        + f'<circle cx="400" cy="316" r="24" fill="{WHITE}" stroke="{RED}" stroke-width="6"/>'
        + text(400, 324, "80", 18),
    )
    add(
        "i-esquema-recorrido",
        "Esquema de recorrido",
        # Catálogo I.18: manzanas verdes y recorrido que sube, gira y termina a la izquierda.
        f'<rect x="120" y="70" width="400" height="260" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + f'<rect x="140" y="88" width="70" height="36" fill="{GREEN}"/>'
        + f'<rect x="236" y="88" width="150" height="36" fill="{GREEN}"/>'
        + f'<rect x="412" y="88" width="88" height="36" fill="{GREEN}"/>'
        + f'<rect x="140" y="148" width="52" height="150" fill="{GREEN}"/>'
        + f'<rect x="250" y="148" width="90" height="70" fill="{GREEN}"/>'
        + f'<rect x="400" y="148" width="100" height="70" fill="{GREEN}"/>'
        + f'<rect x="250" y="250" width="90" height="58" fill="{GREEN}"/>'
        + f'<rect x="400" y="250" width="100" height="58" fill="{GREEN}"/>'
        + f'<path d="M214 308 V268 Q214 236 250 236 H330 Q366 236 366 200 V168 Q366 132 330 132 H188" '
        f'fill="none" stroke="{BLACK}" stroke-width="16" stroke-linejoin="round"/>'
        + f'<polygon points="156,132 196,112 196,152" fill="{BLACK}"/>',
    )
    add(
        "i-desvio-cambio-sentido",
        "Desvío por cambio de sentido de circulación",
        # Catálogo I.19: manzanas azules, desvío hacia arriba y contramano a la izquierda.
        f'<rect x="120" y="70" width="400" height="260" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + f'<rect x="140" y="88" width="70" height="28" fill="{BLUE}"/>'
        + f'<rect x="250" y="88" width="120" height="28" fill="{BLUE}"/>'
        + f'<rect x="430" y="88" width="70" height="28" fill="{BLUE}"/>'
        + f'<rect x="140" y="140" width="70" height="168" fill="{BLUE}"/>'
        + f'<rect x="268" y="140" width="110" height="70" fill="{BLUE}"/>'
        + f'<rect x="430" y="140" width="70" height="70" fill="{BLUE}"/>'
        + f'<rect x="268" y="248" width="110" height="60" fill="{BLUE}"/>'
        + f'<rect x="430" y="248" width="70" height="60" fill="{BLUE}"/>'
        + f'<path d="M232 308 V230 Q232 198 268 198 H340 Q376 198 376 162 V118" '
        f'fill="none" stroke="{BLACK}" stroke-width="16" stroke-linejoin="round"/>'
        + f'<polygon points="376,92 356,124 396,124" fill="{BLACK}"/>'
        + f'<circle cx="232" cy="176" r="22" fill="{WHITE}" stroke="{RED}" stroke-width="7"/>'
        + f'<rect x="218" y="170" width="28" height="12" fill="{RED}"/>',
    )
    add("i-estacionamiento-permitido", "Estacionamiento permitido", circ_blue(text(320, 230, "E", 120, WHITE)))
    add(
        "i-permitido-girar",
        "Permitido girar (derecha)",
        # I.21 / BO p.65 y ANSV p.13: flecha blanca curva (mandan las figuras, no el texto de "ángulo recto").
        circ_blue(
            f'<path d="M278 268 C278 168 292 118 392 118" fill="none" stroke="{WHITE}" '
            f'stroke-width="22" stroke-linecap="butt"/>'
            f'<polygon points="392,98 436,118 392,138" fill="{WHITE}"/>'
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
        # H.7 / texto Anexo L + ANSV p.17: líneas blancas transversales continuas, espaciamiento variable.
        asphalt_panel()
        + "".join(
            f'<path d="M150 {y} H490" stroke="{WHITE}" stroke-width="8" stroke-linecap="butt"/>'
            for y in (58, 98, 132, 160, 184, 204, 220, 234, 246, 256, 264, 272, 279, 285, 290)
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
        asphalt_panel()
        # Catálogo H.10: P arriba y E abajo; cada letra va girada.
        + "".join(
            f'<g transform="translate(320,{118 + i * 58}) rotate(90)">{text(0, 16, ch, 52, WHITE)}</g>'
            for i, ch in enumerate("PARE")
        ),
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
        # H.13 / texto Anexo L + ANSV p.18: F y C en los ángulos izquierdo y derecho de la X.
        asphalt_panel()
        + f'<path d="M110 70 H530" stroke="{WHITE}" stroke-width="10"/>'
        + f'<path d="M110 330 H530" stroke="{WHITE}" stroke-width="10"/>'
        + f'<path d="M210 130 L430 270 M430 130 L210 270" stroke="{WHITE}" stroke-width="16" stroke-linecap="butt"/>'
        + text(168, 210, "F", 42, WHITE)
        + text(472, 210, "C", 42, WHITE),
    )
    add(
        "h14-separador-transito",
        "Separador de tránsito",
        # H.14 / texto Anexo L + ANSV p.18: elevaciones redondeadas (corrugados) alineadas, amarillas.
        asphalt_panel()
        + "".join(
            f'<ellipse cx="{140 + i * 40}" cy="200" rx="16" ry="22" fill="{YLINE}" '
            f'stroke="{BLACK}" stroke-width="2"/>'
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
        # Catálogo H.16: calzada con flechas, líneas y la tacha en un recuadro.
        + f'<path d="M110 118 H530" stroke="{WHITE}" stroke-width="4" stroke-dasharray="16 12"/>'
        + f'<path d="M430 96 H500" stroke="{WHITE}" stroke-width="8"/>'
        + f'<polygon points="410,96 438,82 438,110" fill="{WHITE}"/>'
        + f'<path d="M430 140 H500" stroke="{WHITE}" stroke-width="8"/>'
        + f'<polygon points="410,140 438,126 438,154" fill="{WHITE}"/>'
        + f'<path d="M110 196 H530" stroke="{YLINE}" stroke-width="6" stroke-dasharray="18 12"/>'
        + f'<circle cx="300" cy="196" r="10" fill="{YLINE}" stroke="{BLACK}" stroke-width="2"/>'
        + f'<circle cx="390" cy="196" r="10" fill="{YLINE}" stroke="{BLACK}" stroke-width="2"/>'
        + f'<path d="M150 250 H230" stroke="{WHITE}" stroke-width="8"/>'
        + f'<polygon points="250,250 222,236 222,264" fill="{WHITE}"/>'
        + f'<path d="M110 292 H530" stroke="{WHITE}" stroke-width="4" stroke-dasharray="16 12"/>'
        + f'<path d="M150 330 H230" stroke="{WHITE}" stroke-width="8"/>'
        + f'<polygon points="250,330 222,316 222,344" fill="{WHITE}"/>'
        + f'<circle cx="188" cy="128" r="52" fill="{YLINE}" stroke="{BLACK}" stroke-width="4"/>'
        + f'<rect x="150" y="104" width="76" height="16" fill="{YLINE}"/>'
        + f'<rect x="150" y="120" width="76" height="16" fill="{RED}"/>'
        + f'<rect x="150" y="136" width="76" height="16" fill="{YLINE}"/>'
        + f'<circle cx="188" cy="128" r="52" fill="none" stroke="{BLACK}" stroke-width="4"/>',
    )
    add(
        "h17-delineadores",
        "Delineadores de calzada",
        asphalt_panel()
        + f'<path d="M110 120 H530" stroke="{YLINE}" stroke-width="8"/>'
        + f'<path d="M110 160 H530" stroke="{WHITE}" stroke-width="5" stroke-dasharray="16 12"/>'
        + f'<rect x="110" y="268" width="420" height="64" fill="#d9dee6"/>'
        + "".join(
            (
                f'<polygon points="{150 + i * 80},318 {168 + i * 80},278 {186 + i * 80},318" fill="{ORANGE}"/>'
                f'<polygon points="{156 + i * 80},304 {168 + i * 80},286 {180 + i * 80},304" fill="{WHITE}"/>'
            )
            for i in range(5)
        ),
    )
    add(
        "h18-marcas-niebla",
        "Marcas para niebla",
        asphalt_panel()
        # Catálogo H.18: cheurones a la izquierda arriba y a la derecha abajo, con flechas.
        + "".join(
            f'<path d="M{176 + i * 42} 86 L{154 + i * 42} 112 L{176 + i * 42} 138" '
            f'fill="none" stroke="{WHITE}" stroke-width="8" stroke-linecap="square"/>'
            for i in range(3)
        )
        + f'<path d="M430 112 H500" stroke="{WHITE}" stroke-width="8"/>'
        + f'<polygon points="410,112 438,98 438,126" fill="{WHITE}"/>'
        + f'<path d="M110 176 H530" stroke="{WHITE}" stroke-width="4" stroke-dasharray="16 12"/>'
        + f'<path d="M110 200 H530" stroke="{YLINE}" stroke-width="7"/>'
        + f'<path d="M140 268 H220" stroke="{WHITE}" stroke-width="8"/>'
        + f'<polygon points="240,268 212,254 212,282" fill="{WHITE}"/>'
        + "".join(
            f'<path d="M{360 + i * 48} 248 L{384 + i * 48} 276 L{360 + i * 48} 304" '
            f'fill="none" stroke="{WHITE}" stroke-width="8" stroke-linecap="square"/>'
            for i in range(2)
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
    add("semaforo-rojo", "Semáforo: luz roja", lights("r"))
    add(
        "semaforo-amarillo-intermitente",
        "Semáforo: luz amarilla intermitente",
        lights("y") + text(320, 372, "Luz intermitente", 22, BLACK, "normal"),
    )
    add(
        "semaforo-rojo-intermitente",
        "Semáforo: luz roja intermitente",
        lights("r") + text(320, 372, "Luz intermitente", 22, BLACK, "normal"),
    )
    add("ar50-semaforo-rojo", "Semáforo con luz roja fija", lights("r") + text(320, 372, "Luz roja fija", 22, BLACK, "normal"))
    add(
        "ar50-semaforo-amarillo",
        "Semáforo con luz amarilla fija",
        lights("y") + text(320, 372, "Luz amarilla fija", 22, BLACK, "normal"),
    )
    add(
        "ar50-semaforo-amarillo-intermitente",
        "Semáforo con luz amarilla intermitente",
        lights("y") + text(320, 372, "Luz amarilla intermitente", 22, BLACK, "normal"),
    )
    add(
        "ar50-semaforo-rojo-intermitente",
        "Semáforo con luz roja intermitente",
        lights("r") + text(320, 372, "Luz roja intermitente", 22, BLACK, "normal"),
    )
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
        + person_stand(320, 128, 1.35, ORANGE)
        + f'<rect x="230" y="210" width="180" height="150" rx="10" fill="{YELLOW}" stroke="{BLACK}" stroke-width="6"/>'
        f'<rect x="250" y="228" width="140" height="114" rx="8" fill="{BLACK}"/>'
        + person_walk_filled(320, 292, 1.2, WHITE),
    )
    add(
        "semaforo-peatonal-ferroviario",
        "Semáforo peatonal ferroviario",
        # 36.a-1 / texto + BO p.63: unidad naranja (espera) + blanca (caminando) y cartel fijo debajo.
        f'<rect x="230" y="28" width="180" height="150" rx="8" fill="{ORANGE}" stroke="{BLACK}" stroke-width="6"/>'
        + person_stand(320, 112, 1.35, BLACK)
        + f'<rect x="230" y="188" width="180" height="150" rx="8" fill="{WHITE}" stroke="{BLACK}" stroke-width="6"/>'
        + person_walk_filled(320, 270, 1.15, BLACK)
        + f'<rect x="150" y="352" width="340" height="36" fill="{WHITE}" stroke="{BLACK}" stroke-width="3"/>'
        + text(320, 376, "APAGADO: PARE, MIRE Y ESCUCHE", 13, BLACK),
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
        # 36.d / ANSV p.19: carcasa negra (el Anexo L no fija el color; manda el catálogo).
        f'<rect x="118" y="78" width="190" height="244" rx="12" fill="{BLACK}" stroke="{GRAY}" stroke-width="4"/>'
        f'<rect x="138" y="100" width="150" height="200" rx="8" fill="{ASPHALT_DARK}"/>'
        f'<line x1="168" y1="140" x2="258" y2="260" stroke="{RED}" stroke-width="20" stroke-linecap="round"/>'
        f'<line x1="258" y1="140" x2="168" y2="260" stroke="{RED}" stroke-width="20" stroke-linecap="round"/>'
        f'<rect x="332" y="78" width="190" height="244" rx="12" fill="{BLACK}" stroke="{GRAY}" stroke-width="4"/>'
        f'<rect x="352" y="100" width="150" height="200" rx="8" fill="{ASPHALT_DARK}"/>'
        + arrow_dir(427, 200, "down", 120, 26, "#1f9d4a"),
    )

    # Temporary
    add(
        "t1-carretera-en-construccion",
        "Calle o carretera en construcción",
        orange_rect(["CALLE EN", "CONSTRUCCION", "A 150 m"], arrow=True),
    )
    add("t2-desvio", "Desvío", orange_rect(["DESVIO"]))
    add(
        "t3-un-solo-carril",
        "Carretera de un solo carril",
        orange_rect(["CARRETERA DE", "UN SOLO CARRIL"])
        + f'<path d="M190 292 H300 V268 H450" fill="none" stroke="{BLACK}" stroke-width="12"/>',
    )
    add("t4-estrechamiento-calzada", "Estrechamiento de calzada", diamond_orange() + pic_narrow(True))
    add("t5-banderillero", "Banderillero", diamond_orange() + pic_flagger())
    add("t6-hombres-trabajando", "Hombres trabajando", diamond_orange() + pic_digger())
    add("t7-equipo-pesado", "Equipo pesado en la vía", diamond_orange() + pic_heavy_equip())
    add("t8-trabajos-banquina", "Trabajos en banquina", diamond_orange() + pic_shoulder_work())
    add("t9-zona-explosivos", "Zona de explosivos", orange_rect(["ZONA DE", "EXPLOSIVOS"], arrow=True))
    add(
        "t10-longitud-construccion",
        "Longitud de la construcción",
        orange_rect(["CARRETERA EN", "CONSTRUCCION", "PROXIMOS ...km"], arrow=True),
    )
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
