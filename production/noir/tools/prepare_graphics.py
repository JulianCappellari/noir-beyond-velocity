"""Render the original NOIR identity, technical plates and material swatches."""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "public/assets/noir"
G = "#b8c1cb"
R = "#bd4858"
CAR = (
    "M34 326L45 306 65 280Q96 246 131 228T208 211L252 209"
    "Q290 190 324 175Q381 147 447 150Q512 152 558 165L613 182"
    "Q673 178 715 188Q768 198 805 213L804 273Q800 303 784 319"
    "L773 326A65 65 0 0 0 711 213A67 67 0 0 0 656 327"
    "L266 336A64 64 0 1 0 147 337L37 338Z"
)
GLASS = (
    "M260 211Q303 179 363 163Q427 139 493 159L555 172 577 188"
    "Q518 192 452 202Q343 207 260 211Z"
)
DUCT = "M271 326Q359 267 456 243Q543 221 630 212L639 221 574 283Q563 295 538 297Z"


def write_svg(name, svg):
    path = ASSETS / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(svg.rstrip() + "\n", encoding="utf-8")


def brand():
    # Shared 45° cuts repeat the vehicle's headlamp signature.
    paths = """
      <path d="M12 72V16h8l64 49V16h9v56h-8L21 23v49Z"/>
      <path fill-rule="evenodd" d="M116 27l11-11h66l11 11v34l-11 11h-66l-11-11Zm9 4v26l6 6h58l6-6V31l-6-6h-58Z"/>
      <path d="M226 16h10v56h-10Z"/>
      <path fill-rule="evenodd" d="M259 16h64l13 12v14l-11 11 18 19h-13l-20-21h-42v21h-9Zm9 9v17h51l8-5v-5l-8-7Z"/>
    """
    for suffix, color in (("", "#edeef0"), ("-dark", "#111216")):
        write_svg(f"engineering/noir-wordmark{suffix}.svg", f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 355 88" role="img" aria-labelledby="brand">
  <title id="brand">NOIR</title>
  <g fill="{color}">{paths}</g>
</svg>""")
    write_svg("engineering/noir-emblem.svg", """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-labelledby="emblem">
  <title id="emblem">Emblema NOIR</title>
  <path fill="#cdd1d5" d="M12 73 56 23h15L27 73Zm26 0 44-50h14L52 73Z"/>
</svg>""")


def wheel(x, y):
    spokes = "".join(
        f'<path d="M{x-3} {y-8}l-5-31 8-7 8 4-6 35Z" transform="rotate({72*i} {x} {y})"/>'
        for i in range(5)
    )
    return f"""<g fill="#11151a" stroke="{G}" stroke-width="1.1">
      <circle cx="{x}" cy="{y}" r="64"/><circle cx="{x}" cy="{y}" r="53"/>
      <circle cx="{x}" cy="{y}" r="40" stroke-dasharray=".8 4.5" fill="none"/>
      <g fill="#505a66">{spokes}</g><circle cx="{x}" cy="{y}" r="8"/>
    </g>"""


def vehicle():
    return f"""<g stroke-linejoin="round">
    <path d="{CAR}" fill="url(#body)" stroke="#bac3cd" stroke-width="1.8"/>
    <path d="{GLASS}" fill="#151c23" stroke="#7c8996"/>
    <path d="{DUCT}" fill="#0b1015" stroke="#a3aeb9" stroke-width="1.2"/>
    <path d="M38 330 132 326M266 331 648 330M559 173 510 190 479 202 454 234M138 228q52-23 115-19M696 198q60-3 104 17M273 317Q456 304 566 284" fill="none" stroke="#6b7582"/>
    <path d="M72 292l11-9m-2 9 11-9m-2 9 11-9" fill="none" stroke="#e2eaf1" stroke-width="2"/>
    <path d="M794 221l7 5m-9 0 7 5m-9 0 7 5" fill="none" stroke="{R}" stroke-width="1.7"/>
    {wheel(206, 277)}
    {wheel(721, 277)}
  </g>"""


def technical_plate(filename, airflow):
    title = "Flujo aerodinámico" if airflow else "Perfil de referencia"
    subtitle = "FLUJO CUALITATIVO · ESQUEMA CONCEPTUAL" if airflow else "PERFIL IZQUIERDO · COTAS DE DISEÑO"
    if airflow:
        overlay = f"""
    <g fill="none" stroke="#b4bfca" stroke-width="1.6" opacity=".9" marker-end="url(#arrow)">
      <path d="M-9 232C77 229 131 220 190 198C277 168 309 118 439 114S653 181 852 145"/>
      <path d="M-9 255C93 247 110 229 204 208C299 190 312 137 446 132S649 190 852 183"/>
      <path d="M-9 351C107 355 241 358 431 354S712 343 852 311"/>
    </g>
    <path d="M270 323C334 290 399 263 465 244S568 221 625 221" fill="none" stroke="{R}" stroke-width="2.6" marker-end="url(#red-arrow)"/>
    <g fill="#e0e5ea" font-size="12" font-family="Arial, sans-serif" letter-spacing="1.2">
      <text x="462" y="94">A · FLUJO SOBRE CABINA</text>
      <text x="449" y="303">B · CANAL LATERAL</text>
      <text x="465" y="388">C · FLUJO INFERIOR</text>
    </g>"""
    else:
        overlay = f"""
    <g stroke="#87939e" fill="none" stroke-width=".85">
      <path d="M34 348v57m771-57v57M34 392h771m-599-48v33m515-33v33M206 368h515M805 341h33m-304-191h304m-12 0v191"/>
    </g>
    <g fill="#edf0f4" font-size="12" font-family="Arial, sans-serif" letter-spacing="1.2">
      <text x="405" y="388">4.620 mm</text>
      <text x="410" y="364">3.050 mm</text>
      <text x="837" y="252">1.085 mm</text>
    </g>"""
    write_svg(filename, f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 690" role="img" aria-labelledby="title desc">
  <title id="title">NOIR NØ1 · {title}</title>
  <desc id="desc">Lámina editorial técnica del prototipo ficticio NOIR NØ1.</desc>
  <defs>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#59636e"/><stop offset=".46" stop-color="#353e48"/><stop offset="1" stop-color="#14191e"/></linearGradient>
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#9dafc0" stroke-opacity=".14"/></pattern>
    <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="m0 0 6 3-6 3z" fill="#bac3cd"/></marker>
    <marker id="red-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="m0 0 6 3-6 3z" fill="{R}"/></marker>
  </defs>
  <path fill="#101318" d="M0 0H1200V690H0Z"/><path fill="url(#grid)" d="M48 113H1152V619H48Z"/>
  <path d="M48 118H1152M48 620H1152" stroke="#43515e"/>
  <g font-family="Arial, sans-serif" fill="#e8edf1">
    <text x="52" y="77" font-size="34" letter-spacing="4">NØ1</text>
    <text x="1129" y="74" text-anchor="end" font-size="15" letter-spacing="2.5">{subtitle}</text>
    <text x="52" y="654" font-size="13" letter-spacing="2.3" fill="#a9b7c4">NOIR — BEYOND VELOCITY</text>
    <text x="1129" y="654" text-anchor="end" font-size="13" letter-spacing="2.3" fill="#a9b7c4">ESTUDIO DE DISEÑO</text>
  </g>
  <g transform="translate(97 28) scale(1.16)">{vehicle()}{overlay}</g>
</svg>""")


def packaging():
    modules = "".join(
        f'<rect x="{338 + col * 65}" y="{382 + row * 26}" width="57" height="20" rx="3"/>'
        for row in range(3) for col in range(8)
    )
    write_svg("engineering/architecture-study.svg", f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 740" role="img" aria-labelledby="title desc">
  <title id="title">NOIR NØ1 · Arquitectura eléctrica</title>
  <desc id="desc">Despiece conceptual en tres niveles: carrocería, batería y dos unidades de propulsión.</desc>
  <defs>
    <linearGradient id="body" x2="0" y2="1"><stop stop-color="#515d68"/><stop offset="1" stop-color="#171c22"/></linearGradient>
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#a7bacd" stroke-opacity=".14"/></pattern>
  </defs>
  <path fill="#101318" d="M0 0h1200v740H0Z"/>
  <path fill="url(#grid)" d="M48 114h1104v555H48Z"/>
  <g stroke="#465563" fill="none">
    <path d="M48 114h1104M48 669h1104M307 326v67M876 326v67M307 475v61M876 475v61" stroke-dasharray="4 5"/>
  </g>
  <g font-family="Arial, sans-serif" fill="#e9eef2" letter-spacing="2">
    <text x="52" y="76" font-size="34">NØ1</text>
    <text x="1147" y="72" text-anchor="end" font-size="15">ARQUITECTURA ELÉCTRICA · ESTUDIO CONCEPTUAL</text>
    <text x="52" y="318" font-size="14">A · ESTRUCTURA</text>
    <text x="52" y="425" font-size="14">B · BATERÍA</text>
    <text x="52" y="567" font-size="14">C · PROPULSIÓN</text>
    <text x="52" y="707" font-size="13" fill="#aab7c3">NOIR — BEYOND VELOCITY</text>
    <text x="1148" y="707" text-anchor="end" font-size="13" fill="#aab7c3">ESQUEMA SIN ESCALA</text>
  </g>
  <g transform="translate(196 6)">{vehicle()}</g>
  <g stroke="{G}" fill="#1f2933" stroke-width="1.6">
    <rect x="313" y="368" width="568" height="88" rx="14"/>
    <g stroke="#6a7b8a" fill="#35434f">{modules}</g>
    <path d="M318 573h553v21H318Z" fill="#1b2530"/>
    <rect x="273" y="546" width="129" height="72" rx="8"/>
    <rect x="797" y="546" width="129" height="72" rx="8"/>
    <circle cx="338" cy="582" r="22"/><circle cx="861" cy="582" r="22"/>
  </g>
  <path d="M338 551v10m0 42v10M861 551v10m0 42v10M370 582h427" stroke="{R}" stroke-width="1.8" fill="none"/>
</svg>""")


def textures():
    directory = ASSETS / "textures"
    directory.mkdir(parents=True, exist_ok=True)
    originals = ROOT / "production/noir/materials"
    originals.mkdir(parents=True, exist_ok=True)
    n = 512
    y, x = np.indices((n, n), dtype=np.float32)
    rng = np.random.default_rng(4105)
    noise = rng.normal(0, 1.0, (n, n))
    u, v = x / 32, y / 32
    over = (np.floor(u) - np.floor(v)) % 4 < 2
    vertical = np.sin(2 * np.pi * u) * 7 + np.sin(2 * np.pi * u * 8) * 2.5
    horizontal = np.sin(2 * np.pi * v) * 7 + np.sin(2 * np.pi * v * 8) * 2.5
    woven = np.where(over, vertical, horizontal) + np.sin(2 * np.pi * (u - v) / 4) * 3
    carbon = (23 + woven + noise)[:, :, None] + [0, 1, 3]
    brush = gaussian_filter(rng.normal(0, 1, (n, n)), sigma=(0.30, 15), mode="wrap")
    satin = (119 + brush * 58 + noise * 2)[:, :, None] + [0, 4, 8]
    lacquer = gaussian_filter(noise, 0.6, mode="wrap") * 6 + np.maximum(noise - 1.5, 0) * 13
    paint = lacquer[:, :, None] + [24, 25, 29]
    for name, rgb in (("carbon-twill", carbon), ("brushed-titanium", satin), ("obsidian-paint", paint)):
        image = Image.fromarray(np.clip(np.round(rgb), 0, 255).astype(np.uint8))
        image.save(originals / f"{name}.png", optimize=True)
        image.save(directory / f"{name}.webp", "WEBP", quality=91, method=6)


if __name__ == "__main__":
    brand()
    technical_plate("engineering/technical-profile.svg", airflow=False)
    technical_plate("engineering/aero-flow.svg", airflow=True)
    packaging()
    textures()
