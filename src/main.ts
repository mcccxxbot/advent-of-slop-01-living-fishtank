// Living fishtank — classic old school pixel art aquarium
// Canvas 2D, internal resolution 320×180 scaled up with pixelated rendering

const W = 320, H = 180;
const SCALE = 4;

const canvas = document.createElement('canvas');
canvas.width = W * SCALE;
canvas.height = H * SCALE;
canvas.style.cssText = 'width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;display:block;';
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;
const app = document.querySelector<HTMLElement>('#app')!;
app.appendChild(canvas);

// --- Color palette ---
const C = {
  deep: '#1a3a5c', mid: '#246b9e', top: '#3fa5d6', surface: '#a0d8ef',
  sand: '#c4a45a', sandDark: '#9e8542', sandLight: '#d8c078',
  rock: '#5a6b7a', rockDark: '#3c4a56', rockLight: '#7d8fa0',
  kelp1: '#2f9e44', kelp2: '#237032', kelp3: '#1b5e20',
  bubble: '#8be0f0', bubbleL: '#e0f7fa',
  ray: 'rgba(255,255,255,0.06)',
  goldB: '#ff8c42', goldD: '#e06a20', goldL: '#ffb060',
  tetra: '#4cc9f0', tetraS: '#f72585',
  betta: '#b565d8', bettaL: '#d8a1f0',
  food: '#e8d44d',
};

// --- Drawing helpers ---
function rect(x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}

function drawSprite(data: (string|null)[], ox: number, oy: number, s: number, flip: boolean): void {
  ctx.save();
  if (flip) {
    ctx.translate(ox + (data[0]?.length ?? 0) * s, oy);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(ox, oy);
  }
  for (let r = 0; r < data.length; r++) {
    const row = data[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const col = row[c];
      if (col) rect(c * s, r * s, s, s, col);
    }
  }
  ctx.restore();
}

// --- Fish sprites ---
const SPRITE_GOLDFISH: (string|null)[] = [
  // tail + body, facing right
  null, null, null, null, '','','','',  null, null, null, null,
  null, null,'','','','',  '', null, null, null, null, null,
  null,'','','','',  '', null, null, null, null, null, null,
  '','','','','','',  '','','','','','', '',
  '','','','','','','',  '','','','','','',
  null,'','','','',  '', null, null, null, null, null, null,
  null, null,'','','','',  '', null, null, null, null, null,
];

const SPRITE_TETRA: (string|null)[] = [
  null, null, null, null, null,
  null, null, '','','','',  null,
  null, '','','','','','',  null,
  '','','','','','','','',  '',
  null, '','','','','','',  null,
  null, null, '','','','',  null,
  null, null, null, null, null,
];

const SPRITE_BETTA: (string|null)[] = [
  null, null, null, null, null, null, null, null,
  null, null, null, '','','','',  null, null,
  null, '','','','','','',  null, null,
  '','','','','','','','',  '',
  '','','','','','','','',  '',
  null, '','','','','','',  null, null,
  null, null, null, '','','','',  null, null,
];

// --- Fish ---
interface Fish {
  x: number; y: number;
  vx: number; vy: number;
  facing: 1 | -1;
  sprite: (string|null)[];
  color: string;
  size: number;
  speed: number;
  darting: boolean;
  dartTimer: number;
  wobble: number;
  wobbleSpd: number;
  prefers: 'top' | 'mid' | 'bottom';
  targetX: number; targetY: number;
  schoolmates: number;
}

function makeFish(type: 'goldfish' | 'tetra' | 'betta'): Fish {
  const prefers: Fish['prefers'] = Math.random() > 0.5 ? 'top' : 'mid';
  return {
    x: 30 + Math.random() * (W - 60),
    y: prefers === 'top' ? 15 + Math.random() * 40 : prefers === 'mid' ? 40 + Math.random() * 60 : 70 + Math.random() * 40,
    vx: (Math.random() > 0.5 ? 1 : -1) * (0.3 + Math.random() * 0.5),
    vy: (Math.random() - 0.5) * 0.2,
    facing: Math.random() > 0.5 ? 1 : -1,
    sprite: type === 'goldfish' ? SPRITE_GOLDFISH : type === 'tetra' ? SPRITE_TETRA : SPRITE_BETTA,
    color: type === 'goldfish' ? C.goldB : type === 'tetra' ? C.tetra : C.betta,
    size: type === 'goldfish' ? 3 : type === 'tetra' ? 2 : 3,
    speed: type === 'tetra' ? 1.0 : type === 'betta' ? 0.4 : 0.6,
    darting: false,
    dartTimer: Math.random() * 200 + 100,
    wobble: Math.random() * Math.PI * 2,
    wobbleSpd: 0.015 + Math.random() * 0.01,
    prefers,
    targetX: Math.random() * W,
    targetY: 20 + Math.random() * 100,
    schoolmates: 0,
  };
}

const fishList: Fish[] = [];
for (let i = 0; i < 3; i++) fishList.push(makeFish('goldfish'));
for (let i = 0; i < 4; i++) fishList.push(makeFish('tetra'));
for (let i = 0; i < 2; i++) fishList.push(makeFish('betta'));

// --- Background ---
function drawBackground(time: number): void {
  // Water bands
  const bands = [C.top, C.mid, C.deep, '#143850', '#0e2840'] as const;
  for (let i = 0; i < bands.length; i++) {
    rect(0, i * (H / bands.length), W, H / bands.length, bands[i]!);
  }
  // Light rays (subtle)
  for (let i = 0; i < 4; i++) {
    const x = 50 + i * 70 + Math.sin(time * 0.0003 + i) * 12;
    rect(Math.floor(x), 0, 6, H - 28, C.ray);
  }
}

function drawSurface(time: number): void {
  for (let x = 0; x < W; x++) {
    const wave = Math.sin(x * 0.12 + time * 0.002) * 2 + Math.sin(x * 0.07 + time * 0.001) * 1.5;
    rect(x, 0, 1, 4 + Math.floor(wave), C.surface);
  }
}

// --- Sand ---
function drawSand(): void {
  const sandY = H - 28;
  rect(0, sandY, W, 28, C.sand);
  // Texture
  let seed = 42;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let x = 0; x < W; x += 2) {
    for (let y = sandY; y < sandY + 28; y += 2) {
      if (rnd() > 0.6) {
        rect(x, y, 2, 2, rnd() > 0.5 ? C.sandDark : C.sandLight);
      }
    }
  }
  // Top edge
  rect(0, sandY, W, 2, C.sandLight);
}

// --- Rocks ---
function drawRocks(): void {
  const rocks: [number, number, number, number, string][] = [
    [28, H - 42, 20, 14, C.rock],
    [80, H - 38, 16, 10, C.rockDark],
    [180, H - 40, 18, 12, C.rock],
    [250, H - 36, 14, 8, C.rockLight],
  ];
  for (const [rx, ry, rw, rh, color] of rocks) {
    rect(rx, ry, rw, rh, color);
    rect(rx + 2, ry + 2, rw - 4, 2, C.rockLight);
    rect(rx, ry + rh - 2, rw, 2, C.rockDark);
  }
}

// --- Seaweed ---
function drawSeaweed(time: number): void {
  const sandY = H - 28;
  const kelp: [number, number, string][] = [
    [40, 60, C.kelp1], [70, 50, C.kelp2], [150, 65, C.kelp1],
    [220, 55, C.kelp3], [280, 48, C.kelp2],
  ];
  for (const [kx, kh, kcolor] of kelp) {
    const segs = Math.floor(kh / 3);
    for (let seg = 0; seg < segs; seg++) {
      const y = sandY - seg * 3;
      const sway = Math.sin(time * 0.001 + seg * 0.5 + kx * 0.01) * (seg * 0.6);
      const cx = Math.floor(kx + sway);
      const col = seg % 3 === 2 ? C.kelp3 : kcolor;
      rect(cx, y, 3, 3, col);
      rect(cx + 3, y + 1, 2, 2, col);
      if (seg > segs - 5 && seg % 2 === 0) {
        rect(cx + 5, y, 2, 2, col);
      }
    }
  }
}

// --- Bubbles ---
interface Bubble {
  x: number; y: number; speed: number; size: 1 | 2;
  wobble: number; wobbleSpd: number;
}
const bubbles: Bubble[] = [];

function spawnBubbles(): void {
  if (Math.random() < 0.06) {
    bubbles.push({
      x: 120 + Math.random() * 100,
      y: H - 30,
      speed: 0.25 + Math.random() * 0.35,
      size: Math.random() > 0.7 ? 2 : 1,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpd: 0.015 + Math.random() * 0.025,
    });
  }
}

function updateBubbles(): void {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i]!;
    b.y -= b.speed;
    b.wobble += b.wobbleSpd;
    b.x += Math.sin(b.wobble) * 0.3;
    if (b.y < 5 || b.y < 0) bubbles.splice(i, 1);
  }
}

function drawBubbles(): void {
  for (const b of bubbles) {
    rect(Math.floor(b.x), Math.floor(b.y), b.size, b.size, C.bubble);
    if (b.size === 2) rect(Math.floor(b.x), Math.floor(b.y), 1, 1, C.bubbleL);
  }
}

function safePop<T>(arr: T[]): T | undefined {
  return arr.pop();
}

// --- Shells ---
function drawShells(): void {
  const shells: [number, number][] = [[120, H - 31], [200, H - 32]];
  for (const [sx, sy] of shells) {
    rect(sx, sy, 3, 2, C.sandLight);
    rect(sx + 1, sy + 2, 2, 1, C.sandDark);
  }
}

// --- Food ---
interface Food {
  x: number; y: number; vx: number; vy: number; alive: boolean;
}
const foods: Food[] = [];

function dropFood(x: number, y: number): void {
  const sx = (x - (canvas.width - W * SCALE) / 2) / SCALE;
  for (let i = 0; i < 3; i++) {
    foods.push({
      x: sx + (Math.random() - 0.5) * 10,
      y: 5,
      vx: (Math.random() - 0.5) * 0.2,
      vy: 0.2 + Math.random() * 0.2,
      alive: true,
    });
  }
}

canvas.addEventListener('click', (e) => { dropFood(e.clientX, e.clientY); });

function updateFood(): void {
  for (const f of foods) {
    f.y += f.vy;
    f.x += f.vx + Math.sin(f.y * 0.1) * 0.1;
    for (const fish of fishList) {
      const dx = f.x - fish.x, dy = f.y - fish.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 35) {
        fish.vx += (dx / dist) * 0.03;
        fish.vy += (dy / dist) * 0.03;
        if (dist < 5) f.alive = false;
      }
    }
    if (f.y > H - 30 || !f.alive) f.alive = false;
  }
  for (let i = foods.length - 1; i >= 0; i--) {
    const f = foods[i]!;
    if (!f.alive) foods.splice(i, 1);
  }
}

function drawFood(): void {
  for (const f of foods) rect(Math.floor(f.x), Math.floor(f.y), 1, 1, C.food);
}

// --- Main loop ---
function animateFish(time: number): void {
  const dt = 1;
  for (const fish of fishList) {
    // Wobble
    fish.wobble += fish.wobbleSpd;
    // Darting
    fish.dartTimer -= dt;
    if (fish.dartTimer <= 0) {
      fish.darting = !fish.darting;
      fish.dartTimer = fish.darting ? 12 + Math.random() * 18 : 120 + Math.random() * 180;
    }
    // Steering toward target
    const tdx = fish.targetX - fish.x;
    const tdy = fish.targetY - fish.y;
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy);
    if (tdist > 3) {
      fish.vx += (tdx / tdist) * 0.02;
      fish.vy += (tdy / tdist) * 0.02;
    }
    // Pick new target occasionally
    if (Math.random() < 0.003) {
      fish.targetX = 20 + Math.random() * (W - 40);
      fish.targetY = 15 + Math.random() * 110;
    }
    // Dart burst
    if (fish.darting) {
      fish.vx *= 1.02;
      fish.vy *= 1.01;
    }
    // Speed limits
    const spd = Math.sqrt(fish.vx ** 2 + fish.vy ** 2);
    const maxSpd = fish.darting ? fish.speed * 2.2 : fish.speed;
    if (spd > maxSpd) {
      fish.vx = (fish.vx / spd) * maxSpd;
      fish.vy = (fish.vy / spd) * maxSpd;
    }
    // School (tetra): attract to nearby fish
    if (fish.sprite === SPRITE_TETRA) {
      for (const other of fishList) {
        if (other !== fish && other.sprite === SPRITE_TETRA) {
          const dx = other.x - fish.x, dy = other.y - fish.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 60 && d > 8) {
            fish.vx += (dx / d) * 0.015;
            fish.vy += (dy / d) * 0.015;
          }
        }
      }
    }
    // Bounds
    if (fish.x < 5) { fish.facing = 1; fish.vx = Math.max(fish.vx, 0.1); }
    if (fish.x > W - 10) { fish.facing = -1; fish.vx = Math.min(fish.vx, -0.1); }
    if (fish.y < 8) fish.vy = Math.abs(fish.vy) * 0.5;
    if (fish.y > H - 35) fish.vy = -Math.abs(fish.vy) * 0.5;
    // Update
    fish.x += fish.vx;
    fish.y += fish.vy + Math.sin(fish.wobble) * 0.12;
    // Face velocity direction
    if (Math.abs(fish.vx) > 0.1) {
      fish.facing = fish.vx > 0 ? 1 : -1;
    }
  }
}

function drawFish(fish: Fish, time: number): void {
  const flip = fish.facing === -1;
  drawSprite(fish.sprite, Math.floor(fish.x), Math.floor(fish.y), fish.size, flip);
}

function animate(time: number): void {
  // Background
  drawBackground(time);
  drawSurface(time);
  drawSeaweed(time);
  drawRocks();
  drawSand();
  drawShells();
  drawBubbles();
  // Fish
  animateFish(time);
  for (const fish of fishList) drawFish(fish, time);
  // Food
  updateFood();
  drawFood();
  // Bubbles
  spawnBubbles();
  updateBubbles();
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
