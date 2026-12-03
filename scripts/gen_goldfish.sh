#!/bin/bash
cd /home/ubuntu/.openclaw/workspace/advent-of-slop-01-living-fishtank
python3 skills/qwen-image/generate.py t2i --prompt "pixel art goldfish, side view facing right, classic 16-bit retro style, orange and white scales, dark eye, small fins, transparent background, clean pixel art on transparent background, 16x10 pixels" --aspect 3:2 --seed 42
