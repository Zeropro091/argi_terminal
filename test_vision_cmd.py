#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quick test for vision command in agri_ai.py
"""
import sys
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

from agri_ai import AgriAITerminal

print("=" * 60)
print("Testing AGRI AI Terminal Vision Command")
print("=" * 60)

terminal = AgriAITerminal()

# Test vision command
img_path = "C:/Users/Putu Ari/Desktop/argi_terminal/data/closeup-unhealthy-corn-ear-displaying-600nw-2671082459.webp"
result = terminal.analyze_image(img_path)

if result:
    print("\n[SUCCESS] Vision analysis completed!")
    print(result)
else:
    print("\n[FAILED] Vision analysis failed!")
