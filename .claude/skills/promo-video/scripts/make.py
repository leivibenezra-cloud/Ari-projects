"""One command for the whole edit:  python3 make.py WD [--preview] [--frames 1,5.5,19]
brief.json -> timeline.json -> clean clips -> picture -> soundtrack -> WD/output/<name>.mp4"""
import os, subprocess, sys
S = os.path.dirname(os.path.abspath(__file__)); WD = os.path.abspath(sys.argv[1]); extra = sys.argv[2:]
def run(script, *a): subprocess.run([sys.executable, f'{S}/{script}', WD, *a], check=True)
run('timeline.py'); run('prep.py'); run('render.py', *extra)
if '--frames' not in extra: run('mix.py')
