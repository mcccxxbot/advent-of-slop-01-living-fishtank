import subprocess, sys
sys.path.insert(0, 'skills/qwen-image')
from generate import main
sys.argv = ['generate.py', 't2i'] + sys.argv[1:]
main()
