#!/usr/bin/env python3
"""Convert Qwen-Image PNG sprites to TypeScript sprite arrays using PIL."""
from PIL import Image
import sys, math

def nearest_color(r, g, b):
    """Quantize RGB to nearest clean pixel-art hex."""
    # Round to nearest 16-level step for cleaner pixel art
    r = round(r / 16) * 16
    g = round(g / 16) * 16
    b = round(b / 16) * 16
    r = max(0, min(255, r))
    g = max(0, min(255, g))
    b = max(0, min(255, b))
    return f"#{r:02x}{g:02x}{b:02x}"

def sprite_to_ts(image_path, var_name, target_size=32):
    """Convert PNG to TypeScript sprite array, targeting a square grid."""
    img = Image.open(image_path).convert('RGBA')
    orig_w, orig_h = img.size
    
    # Scale to target size using LANCZOS for quality, then nearest for pixel look
    img = img.resize((target_size, target_size), Image.LANCZOS)
    pixels = img.load()
    
    # Build grid
    rows = []
    for y in range(target_size):
        row = []
        for x in range(target_size):
            r, g, b, a = pixels[x, y]
            if a < 64:
                row.append(None)  # transparent
            else:
                row.append(nearest_color(r, g, b))
        rows.append(row)
    
    # Check if fish faces left (eye on left side) - if so flip for consistency
    # Fish should face right: eye on the right side
    eye_col = None
    for r_idx, row in enumerate(rows):
        for c_idx, col in enumerate(row):
            if col and col in ('#000000', '#000001', '#010000', '#020202', '#101010'):
                if eye_col is None:
                    eye_col = c_idx
    
    flip = False
    if eye_col is not None and eye_col < target_size // 3:
        # Eye is on the left side, flip the sprite
        flip = True
        rows = [row[::-1] for row in rows]
    
    # Pad rows to same length
    max_len = max(len(r) for r in rows)
    for row in rows:
        row.extend([None] * (max_len - len(row)))
    
    # Remove all-null rows from bottom
    while rows and all(c is None for c in rows[-1]):
        rows.pop()
    
    # Generate TypeScript
    code = f"// Auto-generated: {var_name} from {image_path}\n"
    code += f"// Original: {orig_w}x{orig_h}, scaled to {len(rows[0])}x{len(rows)}, flip={flip}\n"
    code += f"const {var_name}Data: (string | null)[][] = [\n"
    for row in rows:
        cells = ', '.join(f'"{c}"' if c else 'null' for c in row)
        code += f"  [{cells}],\n"
    code += f"];\n\n"
    
    return code, flip

if __name__ == '__main__':
    sprites = [
        ('/tmp/qwen-image/1796268349_t2i_42.png', 'goldfishSpriteData'),
        ('/tmp/qwen-image/1796268416_t2i_13.png', 'neonTetraSpriteData'),
        ('/tmp/qwen-image/1796268486_t2i_7.png', 'bettaSpriteData'),
    ]
    
    for path, name in sprites:
        code, flip = sprite_to_ts(path, name)
        print(f"// {name} flip={flip}")
        print(code)
        print()
