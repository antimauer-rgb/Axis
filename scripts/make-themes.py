#!/usr/bin/env python3
"""Generuje pliki SVG motywów Axis: public/themes/<id>/{emblem,extra,pattern,accent}.svg
(+ kopia do site/assets/themes). accent.svg jest jednokolorowy (maska CSS, kolorowany akcentem motywu)."""
import math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NS = 'xmlns="http://www.w3.org/2000/svg"'


def write(theme, name, body, vb="0 0 256 256", w=256, h=256):
    for base in ("public/themes", "site/assets/themes"):
        d = os.path.join(ROOT, base, theme)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, name), "w", encoding="utf-8") as f:
            f.write(f'<svg {NS} viewBox="{vb}" width="{w}" height="{h}">{body}</svg>\n')


def poly(pts):
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)


def ring_pts(cx, cy, r, n, off=0):
    return [(cx + r * math.cos(off + i * 2 * math.pi / n), cy + r * math.sin(off + i * 2 * math.pi / n)) for i in range(n)]


def glow(id_, color, std=4):
    return f'<filter id="{id_}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="{std}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'


# ------------------------------------------------------------------ IRON MAN
R, G = "#ff2a3d", "#ffc83d"
seg = ""
for i in range(10):
    a0 = math.radians(i * 36 + 4)
    a1 = math.radians(i * 36 + 32)
    p = [(128 + 62 * math.cos(a0), 128 + 62 * math.sin(a0)), (128 + 86 * math.cos(a0), 128 + 86 * math.sin(a0)),
         (128 + 86 * math.cos(a1), 128 + 86 * math.sin(a1)), (128 + 62 * math.cos(a1), 128 + 62 * math.sin(a1))]
    seg += f'<polygon points="{poly(p)}" fill="{G}" opacity="0.9"/>'
tri = poly([(128, 84), (166, 150), (90, 150)])
write("ironman", "emblem.svg", f'''<defs>{glow("g", G, 5)}<radialGradient id="c"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.6" stop-color="#9be8ff" stop-opacity="0.9"/><stop offset="1" stop-color="#2aa7ff" stop-opacity="0"/></radialGradient></defs>
<g filter="url(#g)"><circle cx="128" cy="128" r="116" fill="none" stroke="{G}" stroke-width="4"/><circle cx="128" cy="128" r="100" fill="none" stroke="{R}" stroke-width="2" stroke-dasharray="6 6"/>
{seg}<circle cx="128" cy="128" r="56" fill="none" stroke="{G}" stroke-width="5"/><polygon points="{tri}" fill="none" stroke="#bff3ff" stroke-width="4"/>
<circle cx="128" cy="128" r="30" fill="url(#c)"/></g>''')
write("ironman", "extra.svg", f'''<defs>{glow("g", R, 4)}<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{R}"/><stop offset="1" stop-color="#8c0b18"/></linearGradient></defs>
<g filter="url(#g)"><path d="M128 18 C 70 18 44 64 44 120 C 44 170 60 214 100 238 L 156 238 C 196 214 212 170 212 120 C 212 64 186 18 128 18 Z" fill="url(#h)" stroke="{G}" stroke-width="4"/>
<path d="M62 100 L 120 118 L 120 142 L 70 134 Z" fill="#dff7ff"/><path d="M194 100 L 136 118 L 136 142 L 186 134 Z" fill="#dff7ff"/>
<path d="M104 176 L 152 176 M110 190 L 146 190 M116 204 L 140 204" stroke="{G}" stroke-width="5" stroke-linecap="round"/>
<path d="M128 18 L 128 90" stroke="{G}" stroke-width="3"/></g>''')
hud = "".join(f'<path d="M{x} {y} h26 v10" fill="none" stroke="{G}" stroke-width="1.2" opacity="0.5"/>' for x, y in [(10, 12), (130, 130)])
hex_ = "".join(f'<polygon points="{poly(ring_pts(x, y, 14, 6))}" fill="none" stroke="{R}" stroke-width="1" opacity="0.45"/>' for x, y in [(60, 40), (84, 54), (60, 68), (180, 160), (204, 174), (180, 188)])
write("ironman", "pattern.svg", f'{hud}{hex_}<circle cx="200" cy="40" r="22" fill="none" stroke="{G}" stroke-width="1" opacity="0.4"/><path d="M0 120 H60 M196 220 H240" stroke="{R}" stroke-width="1" opacity="0.5"/>', "0 0 240 240", 240, 240)
write("ironman", "accent.svg", f'<polygon points="{poly(ring_pts(32, 32, 26, 6))}" fill="#000"/><polygon points="{poly(ring_pts(32, 32, 14, 3, -math.pi/2))}" fill="none" stroke="#000" stroke-width="4"/>'.replace('fill="#000"/><polygon', 'fill="none" stroke="#000" stroke-width="5"/><polygon'), "0 0 64 64", 64, 64)

# ------------------------------------------------------------------ SPIDER-MAN
SR, SB = "#ff2b35", "#2f6bff"
legs = ""
for sx in (-1, 1):
    for k, (dy, ex, ey) in enumerate([(-34, 100, -80), (-12, 118, -30), (12, 118, 34), (34, 98, 88)]):
        mx = sx * (ex * 0.55)
        legs += f'<path d="M{128 + sx * 14} {128 + dy * 0.5} Q {128 + mx} {128 + ey * 0.6 - 24} {128 + sx * ex} {128 + ey}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'
write("spiderman", "emblem.svg", f'''<defs>{glow("g", SR, 5)}</defs><g filter="url(#g)">{legs}
<ellipse cx="128" cy="150" rx="20" ry="32" fill="{SR}" stroke="#fff" stroke-width="4"/><ellipse cx="128" cy="108" rx="13" ry="16" fill="{SR}" stroke="#fff" stroke-width="4"/></g>''')
web = ""
for i in range(12):
    a = i * math.pi / 6
    web += f'<line x1="128" y1="128" x2="{128 + 116 * math.cos(a):.1f}" y2="{128 + 116 * math.sin(a):.1f}" stroke="#fff" stroke-width="2" opacity="0.9"/>'
for r in (22, 44, 66, 88, 110):
    pts = [(128 + r * math.cos(i * math.pi / 6) * (0.93 if i % 2 else 1), 128 + r * math.sin(i * math.pi / 6) * (0.93 if i % 2 else 1)) for i in range(12)]
    web += f'<polygon points="{poly(pts)}" fill="none" stroke="{SB}" stroke-width="2.2"/>'
write("spiderman", "extra.svg", f'<defs>{glow("g", SB, 3)}</defs><g filter="url(#g)">{web}</g>')
write("spiderman", "pattern.svg", f'''<g stroke="#fff" stroke-width="1" fill="none" opacity="0.35"><path d="M0 0 L70 70 M0 30 L40 70 M30 0 L70 40"/><path d="M10 10 Q25 40 40 40 Q40 25 70 10" /><path d="M240 240 L170 170 M240 210 L200 170 M210 240 L170 200"/><path d="M230 230 Q215 200 200 200 Q200 215 170 230"/></g>
<circle cx="150" cy="60" r="2.5" fill="{SR}" opacity="0.6"/><circle cx="60" cy="170" r="2.5" fill="{SB}" opacity="0.6"/>''', "0 0 240 240", 240, 240)
write("spiderman", "accent.svg", '<ellipse cx="32" cy="38" rx="9" ry="14" fill="#000"/><ellipse cx="32" cy="22" rx="6" ry="7" fill="#000"/><g stroke="#000" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M24 32 L8 16 M23 38 L4 38 M24 44 L8 58 M40 32 L56 16 M41 38 L60 38 M40 44 L56 58"/></g>', "0 0 64 64", 64, 64)

# ------------------------------------------------------------------ SCARLET WITCH
SC, CO = "#ff2d55", "#ff8a7a"
crown = f'<path d="M40 190 L 52 90 L 92 134 L 128 54 L 164 134 L 204 90 L 216 190 Z" fill="none" stroke="{SC}" stroke-width="6" stroke-linejoin="round"/><path d="M40 190 H216 V210 H40 Z" fill="{SC}" opacity="0.85"/>' \
        + "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="{CO}"/>' for x, y in [(52, 84), (128, 46), (204, 84)]) \
        + f'<path d="M96 200 L128 150 L160 200" fill="none" stroke="{CO}" stroke-width="3"/>'
write("scarletwitch", "emblem.svg", f'<defs>{glow("g", SC, 6)}</defs><g filter="url(#g)">{crown}</g>')
runes = ""
glyphs = ["M0 -10 L0 10 M0 -10 L8 -2 M0 2 L8 10", "M-6 -10 L6 -10 L-6 10 L6 10", "M-7 10 L0 -10 L7 10 M-4 2 H4", "M0 -10 V10 M-7 -4 L7 4", "M-7 -8 L7 8 M7 -8 L-7 8", "M-6 10 V-10 L6 0 L-6 10"]
for i in range(18):
    a = i * 2 * math.pi / 18
    x, y = 128 + 98 * math.cos(a), 128 + 98 * math.sin(a)
    runes += f'<path d="{glyphs[i % len(glyphs)]}" transform="translate({x:.1f} {y:.1f}) rotate({math.degrees(a) + 90:.1f})" stroke="{CO}" stroke-width="3" fill="none" stroke-linecap="round"/>'
write("scarletwitch", "extra.svg", f'<defs>{glow("g", SC, 4)}</defs><g filter="url(#g)"><circle cx="128" cy="128" r="120" fill="none" stroke="{SC}" stroke-width="3"/><circle cx="128" cy="128" r="76" fill="none" stroke="{SC}" stroke-width="2"/>{runes}<polygon points="{poly(ring_pts(128, 128, 76, 5, -math.pi/2))}" fill="none" stroke="{SC}" stroke-width="2"/></g>')
sparks = "".join(f'<path d="M{x} {y-9} Q{x} {y} {x+9} {y} Q{x} {y} {x} {y+9} Q{x} {y} {x-9} {y} Q{x} {y} {x} {y-9}Z" fill="{c}" opacity="0.7"/>' for x, y, c in [(40, 50, SC), (170, 36, CO), (110, 120, SC), (200, 150, CO), (60, 200, SC)])
write("scarletwitch", "pattern.svg", sparks + f'<path d="M0 140 C 60 110 90 190 160 150 S 220 120 240 130" fill="none" stroke="{SC}" stroke-width="1.5" opacity="0.4"/><path d="M0 60 C 50 90 100 20 150 70 S 210 40 240 60" fill="none" stroke="{CO}" stroke-width="1" opacity="0.35"/>', "0 0 240 240", 240, 240)
write("scarletwitch", "accent.svg", '<path d="M32 4 Q34 30 60 32 Q34 34 32 60 Q30 34 4 32 Q30 30 32 4Z" fill="#000"/>', "0 0 64 64", 64, 64)

# ------------------------------------------------------------------ SEGESTA SUNSET
V, GO, PK = "#9b6bff", "#ffb347", "#ff6fa5"
write("segesta", "emblem.svg", f'''<defs>{glow("g", GO, 6)}<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{GO}"/><stop offset="1" stop-color="{PK}"/></linearGradient></defs>
<g filter="url(#g)"><circle cx="128" cy="116" r="62" fill="url(#s)"/>{"".join(f'<rect x="60" y="{y}" width="136" height="{h}" fill="#1a0f33"/>' for y, h in [(120, 3), (134, 5), (150, 7)])}
<path d="M20 214 L 84 112 L 118 164 L 150 96 L 236 214 Z" fill="#2a1860" stroke="{V}" stroke-width="3"/><path d="M84 112 L 100 138 L 70 138 Z M150 96 L 172 132 L 130 132 Z" fill="#e8dcff" opacity="0.9"/></g>''')
write("segesta", "extra.svg", f'<defs>{glow("g", V, 4)}</defs><g filter="url(#g)" fill="none" stroke="{V}" stroke-width="3" stroke-linejoin="round"><path d="M8 190 L 70 100 L 104 148 L 140 80 L 190 150 L 214 120 L 248 190"/><path d="M8 214 H248 M30 234 H226" stroke="{PK}" opacity="0.8"/></g>')
dots = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" opacity="{o}"/>' for x, y, r, c, o in [(30, 40, 2, "#fff", .6), (120, 22, 1.5, "#fff", .5), (200, 70, 2.5, GO, .5), (70, 120, 1.5, "#fff", .4), (160, 150, 2, PK, .5), (30, 200, 2.5, V, .5), (210, 214, 1.5, "#fff", .5), (110, 190, 2, GO, .4)])
write("segesta", "pattern.svg", dots + f'<path d="M0 230 L40 190 L70 215 L120 170 L170 220 L240 180" fill="none" stroke="{V}" stroke-width="1" opacity="0.35"/>', "0 0 240 240", 240, 240)
write("segesta", "accent.svg", '<path d="M32 4 L60 32 L32 60 L4 32 Z" fill="#000"/>', "0 0 64 64", 64, 64)

# ------------------------------------------------------------------ CYBER NEON
CY, MG = "#17e7ff", "#ff2bd6"
tri_c = poly([(128, 30), (226, 204), (30, 204)])
write("cyberneon", "emblem.svg", f'''<defs>{glow("g", CY, 5)}</defs>
<g filter="url(#g)"><polygon points="{tri_c}" fill="none" stroke="{MG}" stroke-width="5" transform="translate(5 -2)" opacity="0.8"/><polygon points="{tri_c}" fill="none" stroke="{CY}" stroke-width="5" transform="translate(-5 2)"/>
<circle cx="128" cy="150" r="30" fill="none" stroke="#fff" stroke-width="4"/><circle cx="128" cy="150" r="10" fill="{CY}"/><path d="M20 118 H70 M186 100 H236 M0 176 H46" stroke="{MG}" stroke-width="3"/><rect x="150" y="60" width="46" height="6" fill="{CY}"/><rect x="60" y="82" width="30" height="6" fill="{MG}"/></g>''')
cube = [(88, 88), (168, 88), (168, 168), (88, 168)]
cube2 = [(112, 64), (192, 64), (192, 144), (112, 144)]
write("cyberneon", "extra.svg", f'<defs>{glow("g", CY, 3)}</defs><g filter="url(#g)" fill="none" stroke="{CY}" stroke-width="3"><polygon points="{poly(cube)}"/><polygon points="{poly(cube2)}" stroke="{MG}"/>' + "".join(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="#fff" stroke-width="2"/>' for a, b in zip(cube, cube2)) + '</g>')
grid = "".join(f'<path d="M{i*30} 0 V240 M0 {i*30} H240" stroke="{CY}" stroke-width="0.8" opacity="0.28"/>' for i in range(9))
write("cyberneon", "pattern.svg", grid + f'<rect x="60" y="90" width="60" height="5" fill="{MG}" opacity="0.7"/><rect x="66" y="98" width="34" height="3" fill="{CY}" opacity="0.7"/><rect x="150" y="150" width="50" height="5" fill="{CY}" opacity="0.6"/>', "0 0 240 240", 240, 240)
write("cyberneon", "accent.svg", '<path d="M6 22 V6 H22 M42 6 H58 V22 M58 42 V58 H42 M22 58 H6 V42" fill="none" stroke="#000" stroke-width="7"/><rect x="26" y="26" width="12" height="12" fill="#000"/>', "0 0 64 64", 64, 64)

# ------------------------------------------------------------------ QUANTUM FROST
IC, BL = "#b5f0ff", "#4aa3ff"
flake = ""
for i in range(6):
    a = math.degrees(i * math.pi / 3)
    flake += f'<g transform="rotate({a} 128 128)"><path d="M128 128 V16" stroke="{IC}" stroke-width="6" stroke-linecap="round"/><path d="M128 52 L100 28 M128 52 L156 28 M128 86 L104 66 M128 86 L152 66" stroke="{IC}" stroke-width="4" stroke-linecap="round"/></g>'
write("quantumfrost", "emblem.svg", f'<defs>{glow("g", BL, 6)}</defs><g filter="url(#g)">{flake}<polygon points="{poly(ring_pts(128, 128, 20, 6))}" fill="{IC}" opacity="0.9"/><circle cx="128" cy="128" r="116" fill="none" stroke="{BL}" stroke-width="2" stroke-dasharray="3 9"/></g>')
write("quantumfrost", "extra.svg", f'<defs>{glow("g", BL, 4)}<linearGradient id="k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="{BL}" stop-opacity=".6"/></linearGradient></defs><g filter="url(#g)"><polygon points="128,14 188,96 160,236 96,236 68,96" fill="url(#k)" stroke="{IC}" stroke-width="3"/><path d="M128 14 L 128 236 M68 96 L 188 96 M96 236 L 128 96 L 160 236" stroke="#fff" stroke-width="1.5" fill="none" opacity="0.8"/></g>')
crys = "".join(f'<polygon points="{poly(ring_pts(x, y, r, 6, 0.3))}" fill="none" stroke="{IC}" stroke-width="1.2" opacity="{o}"/>' for x, y, r, o in [(40, 50, 14, .5), (160, 40, 9, .4), (110, 130, 18, .35), (200, 170, 12, .5), (50, 200, 10, .4)])
write("quantumfrost", "pattern.svg", crys + f'<path d="M20 160 L60 140 M180 90 L220 70" stroke="{BL}" stroke-width="1" opacity="0.5"/>', "0 0 240 240", 240, 240)
fl = "".join(f'<path d="M32 32 L{32 + 26 * math.cos(math.radians(a)):.1f} {32 + 26 * math.sin(math.radians(a)):.1f}" stroke="#000" stroke-width="5" stroke-linecap="round"/>' for a in range(0, 360, 60))
write("quantumfrost", "accent.svg", fl + '<circle cx="32" cy="32" r="5" fill="#000"/>', "0 0 64 64", 64, 64)
print("OK motywy SVG")
