"""Bake the existing cubic scroll curve and its exact reverse, retaining alpha."""
from pathlib import Path
import subprocess
import sys

ffmpeg = sys.argv[1]
root = Path(__file__).resolve().parents[1]
source = root / 'media-backups/2026-11-30-segment-edit/page-05-to-06-4s.webm'
width, height = 1280, 710
decoded = subprocess.check_output([
    ffmpeg, '-v', 'error', '-c:v', 'libvpx-vp9', '-i', str(source),
    '-vf', f'scale={width}:{height},fps=30', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-',
])
stride = width * height * 4
count = len(decoded) // stride
assert count >= 119, f'Expected four seconds, found {count} frames'
frames = [round((i / 119) ** 3 * (count - 1)) for i in range(120)]
for direction, indices in [('enter', frames), ('return', frames[::-1])]:
    output = root / f'public/media/portfolio-five-six-{direction}-eased.webm'
    process = subprocess.Popen([
        ffmpeg, '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba',
        '-s', f'{width}x{height}', '-r', '60', '-i', '-', '-an',
        '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-auto-alt-ref', '0',
        '-crf', '26', '-b:v', '0', '-deadline', 'realtime', '-cpu-used', '6',
        str(output),
    ], stdin=subprocess.PIPE)
    for index in indices:
        process.stdin.write(decoded[index * stride:(index + 1) * stride])
    process.stdin.close()
    assert process.wait() == 0
    print(f'Created {output.name}: 120 frames / 60 FPS, cubic and reversed', flush=True)
