"""Generate detail-page WebP assets, retaining source images and pixel dimensions."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
media = root / "public" / "media"
sources = sorted(
    path for path in (media / "portfolio").iterdir()
    if path.suffix.lower() in {".jpg", ".jpeg", ".png"}
) + [media / "q-logo.png"]
before = after = 0
for source in sources:
    destination = source.with_suffix(".webp")
    with Image.open(source) as image:
        image.save(destination, "WEBP", quality=92, method=6)
        with Image.open(destination) as converted:
            assert converted.size == image.size, source.name
            assert converted.format == "WEBP", source.name
    before += source.stat().st_size
    after += destination.stat().st_size
print(f"Converted {len(sources)} images; {before:,} -> {after:,} bytes ({(1-after/before)*100:.1f}% smaller).")
