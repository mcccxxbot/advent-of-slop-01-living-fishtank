// Living fishtank — classic old school pixel art aquarium
// Internal resolution 1280×720 (4× the original 320×180), scaled to fit viewport

const W = 1280, H = 720;
const SCALE = 1; // no extra scale — internal resolution IS the display resolution

const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;
const app = document.querySelector<HTMLElement>('#app')!;
canvas.style.width = '100%';
canvas.style.height = '100%';
canvas.style.imageRendering = 'pixelated';
canvas.style.display = 'block';
app.appendChild(canvas);

// --- Color palette ---
const C = {
  water1: '#3fa5d6', water2: '#246b9e', water3: '#1a3a5c', water4: '#143850', water5: '#0e2840',
  surface: '#a0d8ef',
  sand: '#c4a45a', sandDark: '#9e8542', sandLight: '#d8c078',
  rock: '#5a6b7a', rockDark: '#3c4a56', rockLight: '#7d8fa0',
  kelp1: '#2f9e44', kelp2: '#237032', kelp3: '#1b5e20',
  bubble: '#8be0f0', bubbleL: '#e0f7fa',
  ray: 'rgba(255,255,255,0.05)',
  goldB: '#ff8c42', goldD: '#e06a20', goldL: '#ffb060', goldE: '#1c1c1c',
  tetra: '#4cc9f0', tetraS: '#f72585', tetraE: '#1c1c1c',
  betta: '#b565d8', bettaL: '#d8a1f0', bettaD: '#8e3fb0', bettaE: '#1c1c1c',
  food: '#e8d44d',
};

// --- Drawing helpers ---
function rect(x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}

// Sprite: each row is an array of color strings (or null for transparent)
// We pre-render sprites to offscreen canvases for performance
type PixelSprite = { data: (string | null)[][]; w: number; h: number };

function createPixelSprite(data: (string | null)[][]): PixelSprite {
  const rows = data.length;
  const cols = Math.max(...data.map(r => r.length));
  return { data, w: cols, h: rows };
}

function drawPixelSprite(sprite: PixelSprite, ox: number, oy: number, scale: number, flip: boolean): void {
  ctx.save();
  if (flip) {
    ctx.translate(ox + sprite.w * scale, oy);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(ox, oy);
  }
  const data = sprite.data;
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const col = row[c];
      if (col) rect(c * scale, r * scale, scale, scale, col);
    }
  }
  ctx.restore();
}

// --- Fish sprites (hand-drawn pixel art) ---
// Goldfish: 10w × 6h, facing right
const goldfishSprite: PixelSprite = createPixelSprite([
  // row 0 (back/top)
  [null,null,null,null,null,null,'','#fff','#fff',null],
  // row 1 (upper body + dorsal fin)
  [null,null,null,null,null,'#e06a20','#ff8c42','#ff8c42','#ff8c42','#ff8c42'],
  // row 2 (eye row)
  ['#e06a20','#e06a20','#e06a20','#ff8c42','#ff8c42','#ff8c42','#fff','#1c1c1c','#ff8c42','#ff8c42'],
  // row 3 (belly)
  [null,'#e06a20','#ff8c42','#ff8c42','#ffb060','#ffb060','#ff8c42','#ff8c42','#ff8c42','#ff8c42'],
  // row 4 (bottom)
  [null,null,'#e06a20','#e06a20','#e06a20','#ff8c42','#ff8c42','#ff8c42','#ff8c42','#ff8c42'],
  // row 5 (tail/base)
  [null,null,null,'#e06a20','#e06a20','#e06a20','#e06a20','#e06a20','#e06a20','#e06a20'],
]);

// Tetra: 6w × 4h, smaller
const tetraSprite: PixelSprite = createPixelSprite([
  // row 0
  [null,null,null,null,'#4cc9f0','#4cc9f0'],
  // row 1 (eye)
  [null,null,'#4cc9f0','#4cc9f0','#4cc9f0','#1c1c1c'],
  // row 2
  [null,'#4cc9f0','#4cc9f0','#f72585','#4cc9f0','#4cc9f0'],
  // row 3
  [null,null,'#4cc9f0','#4cc9f0','#4cc9f0','#4cc9f0'],
]);

// Betta: 8w × 7h, larger with flowing fins
const bettaSprite: PixelSprite = createPixelSprite([
  // row 0 (top fin)
  [null,null,null,null,null,null,'#d8a1f0',null],
  // row 1
  [null,null,null,null,'#b565d8','#b565d8','#b565d8','#b565d8'],
  // row 2 (eye)
  [null,'#b565d8','#b565d8','#b565d8','#b565d8','#fff','#1c1c1c','#b565d8'],
  // row 3
  [null,null,'#b565d8','#d8a1f0','#d8a1f0','#b565d8','#b565d8','#b565d8'],
  // row 4
  [null,'#d8a1f0','#d8a1f0','#b565d8','#b565d8','#b565d8','#b565d8','#b565d8'],
  // row 5 (bottom + tail)
  [null,null,'#8e3fb0','#8e3fb0','#8e3fb0','#8e3fb0','#8e3fb0','#8e3fb0'],
  // row 6 (tail)
  [null,null,null,'#8e3fb0','#8e3fb0','#8e3fb0','#8e3fb0','#8e3fb0'],
]);

// --- Fish ---
interface Fish {
  x: number; y: number;
  vx: number; vy: number;
  facing: 1 | -1;
  sprite: PixelSprite;
  color: string;
  size: number;
  speed: number;
  darting: boolean;
  dartTimer: number;
  wobble: number;
  wobbleSpd: number;
  targetX: number; targetY: number;
}

function makeFish(type: 'goldfish' | 'tetra' | 'betta'): Fish {
  const prefers: 'top' | 'mid' = Math.random() > 0.5 ? 'top' : 'mid';
  let minY = 60, maxY = 240;
  if (prefers === 'mid') { minY = 200; maxY = 400; }
  const yCenter = minY + Math.random() * (maxY - minY);
  return {
    x: 100 + Math.random() * (W - 200),
    y: yCenter,
    vx: (Math.random() > 0.5 ? 1 : -1) * (0.5 + Math.random() * 0.8),
    vy: (Math.random() - 0.5) * 0.3,
    facing: Math.random() > 0.5 ? 1 : -1,
    sprite: type === 'goldfish' ? goldfishSprite : type === 'tetra' ? tetraSprite : bettaSprite,
    color: type === 'goldfish' ? C.goldB : type === 'tetra' ? C.tetra : C.betta,
    size: type === 'goldfish' ? 10 : type === 'tetra' ? 7 : 10,
    speed: type === 'tetra' ? 1.2 : type === 'betta' ? 0.5 : 0.7,
    darting: false,
    dartTimer: Math.random() * 200 + 100,
    wobble: Math.random() * Math.PI * 2,
    wobbleSpd: 0.015 + Math.random() * 0.01,
    targetX: 100 + Math.random() * (W - 200),
    targetY: minY + Math.random() * (maxY - minY),
  };
}

const fishList: Fish[] = [];
for (let i = 0; i < 4; i++) fishList.push(makeFish('goldfish'));
for (let i = 0; i < 5; i++) fishList.push(makeFish('tetra'));
for (let i = 0; i < 2; i++) fishList.push(makeFish('betta'));

// --- Background ---
function drawBackground(time: number): void {
  const bandH = H / 5;
  const bands = [C.water1, C.water2, C.water3, C.water4, C.water5] as const;
  for (let i = 0; i < bands.length; i++) {
    rect(0, i * bandH, W, bandH, bands[i]!);
  }
  // Light rays
  for (let i = 0; i < 6; i++) {
    const x = 100 + i * 200 + Math.sin(time * 0.0003 + i) * 30;
    rect(Math.floor(x), 0, 40, H - 60, C.ray);
  }
}

function drawSurface(time: number): void {
  for (let x = 0; x < W; x += 2) {
    const wave = Math.sin(x * 0.003 + time * 0.002) * 4 + Math.sin(x * 0.005 + time * 0.001) * 3;
    const h = 10 + Math.floor(wave);
    if (h > 0) rect(x, 0, 2, h, C.surface);
  }
}

// --- Sand ---
function drawSand(): void {
  const sandY = H - 60;
  rect(0, sandY, W, 60, C.sand);
  // Top edge highlight
  rect(0, sandY, W, 4, C.sandLight);
  // Texture
  let seed = 42;
  for (let x = 0; x < W; x += 4) {
    for (let y = sandY + 4; y < H; y += 4) {
      seed = (seed * 9301 + 49297) % 233280;
      if (seed > 140000) {
        rect(x, y, 4, 4, seed > 180000 ? C.sandLight : C.sandDark);
      }
    }
  }
}

// --- Rocks ---
function drawRocks(): void {
  const sandY = H - 60;
  interface Rock { x: number; y: number; w: number; h: number; color: string; }
  const rocks: Rock[] = [
    { x: 120, y: sandY - 24, w: 48, h: 28, color: C.rock },
    { x: 400, y: sandY - 18, w: 36, h: 22, color: C.rockDark },
    { x: 750, y: sandY - 22, w: 40, h: 26, color: C.rock },
    { x: 1050, y: sandY - 14, w: 32, h: 18, color: C.rockLight },
    { x: 250, y: sandY - 12, w: 28, h: 16, color: C.rockDark },
    { x: 950, y: sandY - 16, w: 34, h: 20, color: C.rock },
  ];
  for (const r of rocks) {
    rect(r.x, r.y, r.w, r.h, r.color);
    rect(r.x + 4, r.y + 3, r.w - 8, 4, C.rockLight);
    rect(r.x, r.y + r.h - 3, r.w, 3, C.rockDark);
  }
}

// --- Seaweed ---
function drawSeaweed(time: number): void {
  const sandY = H - 60;
  type Kelp = { x: number; h: number; col: string };
  const kelp: Kelp[] = [
    { x: 180, h: 120, col: C.kelp1 },
    { x: 350, h: 100, col: C.kelp2 },
    { x: 580, h: 130, col: C.kelp1 },
    { x: 800, h: 110, col: C.kelp3 },
    { x: 1000, h: 95, col: C.kelp2 },
    { x: 1150, h: 115, col: C.kelp1 },
  ];
  for (const k of kelp) {
    const segs = Math.floor(k.h / 4);
    for (let seg = 0; seg < segs; seg++) {
      const y = sandY - seg * 4;
      const sway = Math.sin(time * 0.001 + seg * 0.5 + k.x * 0.001) * (seg * 1.2);
      const cx = Math.floor(k.x + sway);
      const col = seg % 3 === 2 ? C.kelp3 : k.col;
      rect(cx, y, 8, 4, col);
      rect(cx + 8, y + 2, 6, 3, k.col);
      if (seg > segs - 8 && seg % 2 === 0) {
        rect(cx + 14, y, 6, 4, k.col);
      }
    }
  }
}

// --- Bubbles ---
interface Bubble {
  x: number; y: number; speed: number; size: number;
  wobble: number; wobbleSpd: number;
}
const bubbles: Bubble[] = [];

function spawnBubbles(): void {
  if (Math.random() < 0.05) {
    bubbles.push({
      x: 600 + Math.random() * 300,
      y: H - 70,
      speed: 0.3 + Math.random() * 0.4,
      size: Math.random() > 0.6 ? 3 : 2,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpd: 0.02 + Math.random() * 0.02,
    });
  }
}

function updateBubbles(): void {
  const arr = bubbles;
  for (let i = arr.length - 1; i >= 0; i--) {
    const b = arr[i]!;
    b.y -= b.speed;
    b.wobble += b.wobbleSpd;
    b.x += Math.sin(b.wobble) * 0.4;
    if (b.y < 10 || b.y < 0) arr.splice(i, 1);
  }
}

function drawBubbles(): void {
  const arr = bubbles;
  for (let i = 0; i < arr.length; i++) {
    const b = arr[i]!;
    rect(Math.floor(b.x), Math.floor(b.y), b.size, b.size, C.bubble);
    if (b.size >= 3) rect(Math.floor(b.x) + 1, Math.floor(b.y) + 1, 1, 1, C.bubbleL);
  }
}

// --- Shells ---
function drawShells(): void {
  const sandY = H - 60;
  interface Shell { x: number; y: number; }
  const shells: Shell[] = [
    { x: 300, y: sandY - 4 },
    { x: 700, y: sandY - 5 },
    { x: 1050, y: sandY - 4 },
  ];
  for (const s of shells) {
    rect(s.x, s.y, 6, 4, C.sandLight);
    rect(s.x + 2, s.y + 4, 3, 2, C.sandDark);
  }
}

// --- Food ---
interface Food {
  x: number; y: number; vx: number; vy: number; alive: boolean;
}
const foods: Food[] = [];

canvas.addEventListener('click', (e: MouseEvent) => {
  // Convert screen coords to canvas coords
  const rect = canvas.getBoundingClientRect();
  const scaleX = W / rect.width;
  const scaleY = H / rect.height;
  const cx = (e.clientX - rect.left) * scaleX;
  const cy = (e.clientY - rect.top) * scaleY;
  for (let i = 0; i < 4; i++) {
    foods.push({
      x: cx + (Math.random() - 0.5) * 20,
      y: 5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: 0.3 + Math.random() * 0.3,
      alive: true,
    });
  }
});

function updateFood(): void {
  const arr = foods;
  for (let i = 0; i < arr.length; i++) {
    const f = arr[i]!;
    f.y += f.vy;
    f.x += f.vx + Math.sin(f.y * 0.005) * 0.15;
    for (const fish of fishList) {
      const dx = f.x - fish.x, dy = f.y - fish.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 80) {
        fish.vx += (dx / dist) * 0.02;
        fish.vy += (dy / dist) * 0.02;
        if (dist < 10) f.alive = false;
      }
    }
    if (f.y > H - 60 || !f.alive) f.alive = false;
  }
  for (let i = arr.length - 1; i >= 0; i--) {
    if (!arr[i]!.alive) arr.splice(i, 1);
  }
}

function drawFood(): void {
  const arr = foods;
  for (let i = 0; i < arr.length; i++) {
    const f = arr[i]!;
    rect(Math.floor(f.x), Math.floor(f.y), 3, 2, C.food);
  }
}

// --- Fish update ---
function updateFish(time: number): void {
  for (const fish of fishList) {
    fish.wobble += fish.wobbleSpd;
    fish.dartTimer--;
    if (fish.dartTimer <= 0) {
      fish.darting = !fish.darting;
      fish.dartTimer = fish.darting ? 15 + Math.random() * 20 : 120 + Math.random() * 180;
    }

    // Steering toward target
    const tdx = fish.targetX - fish.x;
    const tdy = fish.targetY - fish.y;
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy);
    if (tdist > 5) {
      fish.vx += (tdx / tdist) * 0.015;
      fish.vy += (tdy / tdist) * 0.015;
    }
    // Pick new target occasionally
    if (Math.random() < 0.003) {
      fish.targetX = 100 + Math.random() * (W - 200);
      fish.targetY = 60 + Math.random() * 500;
    }
    // Dart burst
    if (fish.darting) {
      fish.vx *= 1.02;
      fish.vy *= 1.01;
    }
    // Speed limits
    const spd = Math.sqrt(fish.vx ** 2 + fish.vy ** 2);
    const maxSpd = fish.darting ? fish.speed * 2.0 : fish.speed;
    if (spd > maxSpd) {
      fish.vx = (fish.vx / spd) * maxSpd;
      fish.vy = (fish.vy / spd) * maxSpd;
    }
    // School (tetra): attract to nearby fish
    if (fish.sprite === tetraSprite) {
      for (const other of fishList) {
        if (other !== fish && other.sprite === tetraSprite) {
          const dx = other.x - fish.x, dy = other.y - fish.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 120 && d > 20) {
            fish.vx += (dx / d) * 0.01;
            fish.vy += (dy / d) * 0.01;
          }
        }
      }
    }
    // Bounds
    if (fish.x < 30) { fish.facing = 1; fish.vx = Math.max(fish.vx, 0.1); }
    if (fish.x > W - 30) { fish.facing = -1; fish.vx = Math.min(fish.vx, -0.1); }
    if (fish.y < 40) fish.vy = Math.abs(fish.vy) * 0.5;
    if (fish.y > H - 80) fish.vy = -Math.abs(fish.vy) * 0.5;
    // Update position
    fish.x += fish.vx;
    fish.y += fish.vy + Math.sin(fish.wobble) * 0.15;
    // Face velocity direction
    if (Math.abs(fish.vx) > 0.15) {
      fish.facing = fish.vx > 0 ? 1 : -1;
    }
  }
}

// --- Main loop ---
function animate(time: number): void {
  drawBackground(time);
  drawSurface(time);
  drawSeaweed(time);
  drawRocks();
  drawSand();
  drawShells();
  drawBubbles();

  updateFish(time);
  for (const fish of fishList) {
    drawPixelSprite(fish.sprite, Math.floor(fish.x), Math.floor(fish.y), fish.size, fish.facing === -1);
  }

  updateFood();
  drawFood();

  spawnBubbles();
  updateBubbles();

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
