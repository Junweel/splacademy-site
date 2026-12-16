#!/usr/bin/env bash
set -euo pipefail
for cut in portrait wide; do
  ffmpeg -loglevel error -y -i "$1/$cut.mp4" -an -c:v libx264 -threads 2 -preset fast \
    -crf 21 -maxrate 4800k -bufsize 6800k -g 48 -movflags +faststart \
    -pix_fmt yuv420p "media/film/$cut.web.mp4"
  mv "media/film/$cut.web.mp4" "media/film/$cut.mp4"
done
