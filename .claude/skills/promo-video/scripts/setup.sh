#!/bin/bash
# Installs what the edit needs (fast). Add "ai" to also install the optional music/SFX generators (slow, ~2 GB).
pip install -q scipy numpy pillow gradio_client 2>&1 | grep -v -i warning
if [ "$1" = "ai" ]; then
  export HF_HUB_DISABLE_XET=1
  pip install -q torch --index-url https://download.pytorch.org/whl/cpu 2>&1 | grep -v -i warning
  pip install -q transformers diffusers accelerate 2>&1 | grep -v -i warning
fi
which ffmpeg >/dev/null || echo "ffmpeg missing: apt-get install -y ffmpeg"
python3 -c "from PIL import features; assert features.check('raqm'), 'no raqm: Hebrew text will not shape'" && echo setup ok
