# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools[woff]==4.60.1"]
# ///
"""重建故事标题的中文字体子集：uv run scripts/title-font.py

标题里出现新汉字后，npm run validate 会列出缺少的字，再运行一次即可。
字形取自 node_modules/@fontsource/noto-serif-sc 的 600 字重，保留子集里已有的字。
"""
import io
import json
import subprocess
from pathlib import Path

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "public/fonts/munin-titles.woff2"
PACKAGE = ROOT / "node_modules/@fontsource/noto-serif-sc"

titles = subprocess.run(["node", ROOT / "scripts/title-chars.mjs"], capture_output=True, text=True, check=True).stdout
wanted = {ord(c) for c in titles}
wanted |= {c for c in TTFont(TARGET).getBestCmap() if c < 0xFFFF}


def covers(ranges: str) -> set[int]:
    out: set[int] = set()
    for part in ranges.split(","):
        lo, _, hi = part.strip()[2:].partition("-")
        out |= set(range(int(lo, 16), int(hi or lo, 16) + 1))
    return out


options = subset.Options(layout_features=["*"], hinting=False, notdef_outline=True)
pieces = []
left = set(wanted)
for key, ranges in json.loads((PACKAGE / "unicode.json").read_text()).items():
    path = PACKAGE / f"files/noto-serif-sc-{key.strip('[]')}-600-normal.woff2"
    font = TTFont(path)
    found = left & covers(ranges) & set(font.getBestCmap())
    if not found:
        continue
    left -= found
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=found)
    cutter.subset(font)
    font.flavor = None
    pieces.append(io.BytesIO())
    font.save(pieces[-1])
    pieces[-1].seek(0)
if left:
    raise SystemExit("字体包里没有这些字：" + "".join(map(chr, sorted(left))))

merged = Merger().merge(pieces)
merged.flavor = "woff2"
merged.save(TARGET)
print(f"✓ {TARGET.relative_to(ROOT)}：{len(merged.getBestCmap())} 个字，{TARGET.stat().st_size / 1024:.1f} KB")
