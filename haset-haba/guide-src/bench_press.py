"""Barbell bench press (flat). Run: python bench_press.py <mpfb2 data dir> <out.glb> [report.json]

Technique targets (sources in src/guide/catalog.ts):
  * five-point contact: head, upper back, buttocks on the bench, both feet flat on the floor (NSCA)
  * closed pronated grip, a little wider than shoulder width, under 1.5x shoulder width (NSCA, ACE, Green & Comfort 2007)
  * start/end: bar over the shoulders, elbows extended but not forced (NSCA)
  * bar lightly touches the chest at about nipple level, no bounce (NSCA)
  * upper arm about 45-70 deg from the torso at the bottom, forearms near vertical (NSCA, Noteboom 2024)
  * lower in ~2 s under control, short pause, press in ~1 s drifting back over the shoulders (J-shaped path)
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from flat_barbell import build
from gymlib.paint import MAIN, HELP

build(dict(
    grip_half=0.325, elbow_abd=58, touch_dy=0.02, touch_point='nipple line',
    muscles={'pec': MAIN, 'delt': HELP, 'tri': HELP},
))
