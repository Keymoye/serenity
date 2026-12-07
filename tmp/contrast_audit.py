"""WCAG 2.x contrast-ratio calculator used by the mobile-menu audit.

Temporary, read-only helper: computes relative luminance and contrast ratios for
the exact token values found in components/layout/MobileMenu.tsx, SpaNavbar.tsx
and app/globals.css. Run: python3 tmp/contrast_audit.py
"""


def _lin(channel: float) -> float:
    c = channel / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def ratio(fg: str, bg: str) -> float:
    a, b = luminance(fg), luminance(bg)
    hi, lo = max(a, b), min(a, b)
    return round((hi + 0.05) / (lo + 0.05), 2)


def blend(fg: str, bg: str, alpha: float) -> str:
    f = [int(fg.lstrip("#")[i : i + 2], 16) for i in (0, 2, 4)]
    b = [int(bg.lstrip("#")[i : i + 2], 16) for i in (0, 2, 4)]
    return "#" + "".join(f"{round(f[i] * alpha + b[i] * (1 - alpha)):02x}" for i in range(3))


PAIRS = [
    # (label, foreground, background, WCAG AA threshold)
    ("Hamburger icon stone-900 / white header", "#1c1917", "#ffffff", 3.0),
    ("Hamburger icon stone-900 / cream page", "#1c1917", "#fbf7ef", 3.0),
    ("Close icon slate-500 / white", "#64748b", "#ffffff", 3.0),
    ("Close icon stone-600 hover / white", "#57534e", "#ffffff", 3.0),
    ("Drawer title stone-800 / white", "#292524", "#ffffff", 4.5),
    ("Nav link stone-600 / white", "#57534e", "#ffffff", 4.5),
    ("Nav link stone-600 hover bg stone-50", "#57534e", "#fafaf9", 4.5),
    ("Nav link stone-900 hover / stone-50", "#1c1917", "#fafaf9", 4.5),
    ("Active nav stone-900 / stone-100", "#1c1917", "#f5f5f5", 4.5),
    ("Auth link stone-700 / white", "#44403c", "#ffffff", 4.5),
    ("Auth link stone-700 / stone-50 hover", "#44403c", "#fafaf9", 4.5),
    ("Login border stone-200 / white (boundary)", "#e7e5e4", "#ffffff", 3.0),
    ("Section border stone-100 / white (boundary)", "#f5f5f5", "#ffffff", 3.0),
    ("Sign up white / stone-800", "#ffffff", "#292524", 4.5),
    ("Sign up white / stone-700 hover", "#ffffff", "#44403c", 4.5),
    ("Logout slate-700 / white", "#334155", "#ffffff", 4.5),
    ("Logout border slate-300 / white (boundary)", "#cbd5e1", "#ffffff", 3.0),
    ("Desktop nav slate-700 / cream (80% white)", "#334155", "#fbf7ef", 4.5),
    ("Desktop Sign up white / sky-600", "#ffffff", "#0284c7", 4.5),
    ("Focus ring sky-500 / white (3:1 needed)", "#0ea5e9", "#ffffff", 3.0),
    ("Focus ring brand-500 / white (3:1 needed)", "#178f88", "#ffffff", 3.0),
    ("Amber profile chip amber-800 / amber-50", "#92400e", "#fffbeb", 4.5),
]

BACKDROP = [
    ("Backdrop black/20 over white page", blend("#000000", "#ffffff", 0.2)),
    ("Backdrop black/20 over cream page", blend("#000000", "#fbf7ef", 0.2)),
]

if __name__ == "__main__":
    print(f"{'ratio':>7}  {'need':>5}  result  element")
    for label, fg, bg, need in PAIRS:
        r = ratio(fg, bg)
        verdict = "PASS" if r >= need else "FAIL"
        print(f"{r:>7}:1  {need:>5}  {verdict:6}  {label}  (fg {fg} / bg {bg})")

    print("\nBackdrop composite colours (page shows through at 20% black):")
    for label, bg in BACKDROP:
        # drawer is opaque white, so this only matters for the page behind it
        print(f"  {label}: {bg} -> white text on it = {ratio('#ffffff', bg)}:1")