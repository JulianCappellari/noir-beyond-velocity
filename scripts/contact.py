"""Builds per-chapter contact sheets from docs/visual-review/<label>/*.png (3 columns)."""
import sys, glob, os
from PIL import Image
label = sys.argv[1] if len(sys.argv) > 1 else "desktop"
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 3
tw = int(sys.argv[3]) if len(sys.argv) > 3 else 640
d = f"docs/visual-review/{label}"
groups = {}
for f in sorted(glob.glob(f"{d}/*.png")):
    n = os.path.basename(f)
    if n.startswith("sheet-"): continue
    groups.setdefault(n.split("-")[0], []).append(f)
for g, files in groups.items():
    ims = []
    for f in files:
        im = Image.open(f).convert("RGB"); r = tw / im.width; ims.append(im.resize((tw, int(im.height * r))))
    rows = (len(ims) + cols - 1) // cols; h = ims[0].height
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * 6, rows * h + (rows + 1) * 6), (40, 40, 44))
    for i, im in enumerate(ims):
        sheet.paste(im, (6 + (i % cols) * (tw + 6), 6 + (i // cols) * (h + 6)))
    sheet.save(f"{d}/sheet-{g}.png"); print(g, len(ims))
