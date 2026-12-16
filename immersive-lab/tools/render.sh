#!/usr/bin/env bash
set -euo pipefail
for cut in portrait wide; do
  dimensions=1080x1920
  if [[ "$cut" == wide ]]; then dimensions=1920x1080; fi
  python tools/film.py "$1" "$cut" | ffmpeg -loglevel error -y \
    -f rawvideo -pix_fmt bgr24 -s "$dimensions" -r 24 -i - \
    -an -c:v libx264 -preset veryfast -threads 2 -crf 18 -g 48 \
    -pix_fmt yuv420p -movflags +faststart "media/film/$cut.mp4"
done
