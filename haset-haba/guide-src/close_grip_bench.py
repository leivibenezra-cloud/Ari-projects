"""Close-grip barbell bench press (the plan says: "בנץ אחיזה צרה רוחב הכתפיים", grip at shoulder width).
Run: python close_grip_bench.py <mpfb2 data dir> <out.glb> [report.json]

Technique targets (sources in src/guide/catalog.ts):
  * same set-up as the bench press: five points of contact, closed pronated grip (NSCA)
  * hands at about shoulder width (the coach's plan; NASM, Muscle & Strength), never touching (BarBend)
  * elbows kept closer to the body than in the regular bench press, not glued to the ribs (BarBend, Strength Level)
  * bar touches a little lower on the chest, around the bottom of the breastbone (Strength Level, Legion)
  * forearms near vertical; triceps work more than with a wide grip (Barnett 1995, Lehman 2005)
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from flat_barbell import build
from gymlib.paint import MAIN, HELP

build(dict(
    grip_half=0.22, elbow_abd=38, touch_dy=0.08, touch_point='bottom of the breastbone (lower chest)',
    muscles={'pec': MAIN, 'tri': MAIN, 'delt': HELP},
    plates=((0.045, 0.450), (0.026, 0.228)),   # 70 kg on Avi's plan: 20 + 5 kg a side
))
