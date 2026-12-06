#!/bin/bash
# Recreates the working layout the scripts expect. Run from the repo root: bash aquafun/scripts/restore.sh
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"
S=/tmp/aquafun-work; A=/home/user/aquafun
mkdir -p $S/audio $A/tmp $A/fonts
cp $R/scripts/* $S/; cp $R/audio/*.wav $S/audio/; cp $R/fonts/*.ttf $A/fonts/; cp $R/scenes/s?.png $A/
cp $R/clips/m?.mp4 $A/tmp/
# styles.py / edit.py reference the old scratchpad path; point them at $S
sed -i "s#/tmp/claude-0/s/856267717095/scratchpad#$S#g" $S/*.py
# 1080p 30fps clean clips used by edit.py
for i in 1 2 3 4 5; do ffmpeg -loglevel error -y -i $A/tmp/m$i.mp4 -vf "minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1,scale=-2:1920:flags=lanczos,crop=1080:1920,eq=saturation=1.12:contrast=1.04:gamma=1.02" -an -c:v libx264 -crf 16 -preset fast $A/tmp/clean$i.mp4; done
echo "ready: cd $S && python3 edit.py /home/user/aquafun/tmp/pro_video.mp4 && python3 mix.py"
