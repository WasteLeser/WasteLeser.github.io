"""Local prepublication checks. No file contents or coordinates are printed."""
from pathlib import Path
import re
from PIL import Image

root = Path(__file__).resolve().parents[1]
warnings = 0


def flag(path, reason):
    global warnings
    warnings += 1
    print(path.relative_to(root), reason)


for path in (root / "assets").rglob("*"):
    if path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}:
        continue
    try:
        with Image.open(path) as image:
            if 34853 in image.getexif() or "gpslatitude" in str(image.info.get("xmp", "")).lower():
                flag(path, "图片包含位置元数据")
    except (OSError, ValueError):
        flag(path, "图片未能读取，请手动复核")

contact = re.compile(r"(?<!\d)(?:\+?86[ -]?)?1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?!\d)|[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}")
for path in [*(root / "_posts").glob("*"), *(root / "pages").glob("*"), root / "_data/now.yml"]:
    if path.is_file():
        for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
            if contact.search(line):
                flag(path, f"第 {number} 行可能含联系方式")

print(f"需复核 {warnings} 项。请另查真实姓名、聊天授权、截图和视频中的可识别信息。")
