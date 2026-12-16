"""Fail on changes to the text of the five original sections or the brand."""
from pathlib import Path
import re
import subprocess

baseline = 'a81af15292e46a8e9c4c6e0c55975ef1ddfe1e83'

def source(name):
    return subprocess.check_output(['git', 'show', baseline + ':' + name])

def sections(html):
    tags = re.findall(r'<section .*?</section>', html, re.S)
    return [re.sub(r'<[^>]*>', '', section).split() for section in tags]

for page in ['index.html', 'en.html']:
    old = sections(source('immersive-lab/' + page).decode())
    assert len(old) == 5
    assert old == sections(Path(page).read_text())
    print(page, 'all five sections unchanged')

for path in ['img/brand/logo-horizontal.svg', 'media/cidade-loop.mp4',
             'media/entrada-16x9.mp4', 'media/entrada-9x16.mp4']:
    assert source('assets/' + path) == (Path('../assets') / path).read_bytes()
    print(path, 'identical to V4')
