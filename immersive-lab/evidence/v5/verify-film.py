"""Compare decoded frames to the original institutional masters in both orientations."""
from pathlib import Path
import cv2 as cv
import numpy as np

cv.setNumThreads(1)
media = Path('../assets/media')
for cut, original, dimensions in [('portrait','entrada-9x16',(1080,1920)),
                                  ('wide','entrada-16x9',(1920,1080))]:
    rendered = cv.VideoCapture('media/film/'+cut+'.mp4')
    reference = cv.VideoCapture(str(media/(original+'.mp4')))
    assert rendered.get(cv.CAP_PROP_FRAME_COUNT) == 600
    assert rendered.get(cv.CAP_PROP_FPS) == 24
    _, first = rendered.read()
    assert first.shape[:2] == dimensions[::-1]
    poster = cv.imread('media/film/'+cut+'.webp')
    assert poster.shape == first.shape
    mae = cv.absdiff(poster,first).mean()
    assert mae < 10 and first.mean() > 35
    # Last 80 frames contain the original logo reveal and square at unchanged cadence.
    rendered.set(cv.CAP_PROP_POS_FRAMES,520)
    reference.set(cv.CAP_PROP_POS_FRAMES,208)
    errors = []
    for i in range(80):
        _, src = reference.read()
        _, result = rendered.read()
        diff = cv.absdiff(cv.resize(src,dimensions,interpolation=cv.INTER_LANCZOS4),result)
        errors.append(diff.mean())
    assert max(errors)<8
    print(cut, dimensions, '600 frames @24fps, mean absolute channel error',
          'first frame vs poster %.2f, worst signature frame %.2f' % (mae,max(errors)))
