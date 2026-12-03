// Living Fishtank — Lush Aquascape Edition
// 1280×720 canvas, pixel-art style, Qwen-Image sprites, layered plants

const W = 1280, H = 720;
const SAND_Y = H - 60;
const SURFACE_BASE = 22; // water surface Y
const canvas = document.createElement('canvas') as HTMLCanvasElement;
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
ctx.imageSmoothingEnabled = false;
const app = document.querySelector<HTMLElement>('#app')!;
canvas.style.cssText = 'width:100%;height:100%;image-rendering:pixelated;display:block;';
app.appendChild(canvas);

// ── Palette ──────────────────────────────────────────────
const G = { // greens
  bgPlant1: '#0a3d1a', bgPlant2: '#0d4a1e', bgPlant3: '#125a28', bgPlant4: '#1b6b34',
  bgAccent: '#8b3a1a', bgAccent2: '#a0522d', bgAccent3: '#c06030',
  midPlant1: '#14692b', midPlant2: '#1a7e35', midPlant3: '#209040', midPlant4: '#28a850',
  fgPlant1: '#1e8c3a', fgPlant2: '#25a844', fgPlant3: '#30c450', fgPlant4: '#40d860',
  fgBright: '#50e870', fgHighlight: '#70f090',
  grass: '#2a9a40', grassLight: '#3cba50',
  wood: '#3d2817', woodLight: '#5a4028', woodDark: '#2a1a0e',
  rock: '#4a5568', rockD: '#354050', rockL: '#6a7a8e',
  sand: '#d4c488', sandL: '#e8dca4', sandD: '#b8a460',
  water: '#1a5070', waterD: '#0e3050', waterDD: '#081a30',
  ray: 'rgba(180,230,255,0.04)',
  surf: '#a0d8ef', surfL: '#d0f0ff', foam: 'rgba(255,255,255,0.5)',
  bubble: '#8be0f0', bubbleL: '#e0f7fa',
  food: '#e8d44d',
};

// ── Seeded RNG ───────────────────────────────────────────
function seeded(x: number, y: number): () => number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return () => { h = Math.imul(h ^ (h >>> 16), 459187257); return (h >>> 0) / 4294967296; };
}
const rng = seeded(1337, 42);

// ── Plant generation ─────────────────────────────────────
// Plants are pre-generated: each plant is {x, y, type, colors[], swayBase, swayAmp}
interface Plant { x: number; y: number; type: string; colors: string[]; swayBase: number; swayAmp: number; seed: number; }
const plants: Plant[] = [];

function addPlant(x: number, y: number, type: string, colors: string[], swayBase: number, swayAmp: number) {
  plants.push({ x, y, type, colors, swayBase, swayAmp, seed: Math.floor(rng() * 10000) });
}

function generatePlants() {
  // === BACKGROUND LAYER (dense wall of plants, dark greens) ===
  for (let x = 0; x < W; x += 3) {
    const h = 120 + rng() * 180;
    const y = SAND_Y - h;
    const colors: string[] = [];
    const roll = rng();
    if (roll < 0.3) { // orange/red accent plant
      for (let i = 0; i < 4; i++) colors.push(i < 2 ? G.bgAccent : G.bgAccent2);
    } else if (roll < 0.6) {
      for (let i = 0; i < 4; i++) colors.push(i < 2 ? G.bgPlant1 : G.bgPlant2);
    } else if (roll < 0.8) {
      for (let i = 0; i < 4; i++) colors.push(i < 2 ? G.bgPlant2 : G.bgPlant3);
    } else {
      for (let i = 0; i < 4; i++) colors.push(i < 2 ? G.bgPlant3 : G.bgPlant4);
    }
    addPlant(x, y, 'bg-wall', colors, 0.0003, 1.5);
  }

  // === BACKGROUND ACCENT CLUSTERS (tall orange/red blooming plants) ===
  for (let i = 0; i < 14; i++) {
    const cx = 60 + rng() * (W - 120);
    const ch = 130 + rng() * 160;
    addPlant(cx, SAND_Y - ch, 'bg-cluster', [G.bgAccent, G.bgAccent2, G.bgAccent3, G.bgAccent2], 0.0002, 1.0);
  }

  // === BACKGROUND BLADES (tall thin grass) ===
  for (let i = 0; i < 80; i++) {
    const bx = rng() * W;
    const bh = 160 + rng() * 100;
    addPlant(bx, SAND_Y, 'bg-blade', [rng() > 0.5 ? G.bgPlant2 : G.bgPlant3, G.bgPlant1], 0.0004, 2.0);
  }

  // === DRIFTWOOD (branches) ===
  for (let i = 0; i < 2; i++) {
    const dx = 250 + i * 620 + rng() * 120;
    addPlant(dx, SAND_Y - 5, 'driftwood', [G.wood, G.woodDark, G.woodLight], 0, 0);
  }

  // === MIDGROUND (brighter green, medium height) ===
  for (let i = 0; i < 40; i++) {
    const mx = rng() * W;
    const mh = 80 + rng() * 100;
    addPlant(mx, SAND_Y - mh, 'mid', [G.midPlant1, G.midPlant2, G.midPlant3, G.midPlant4], 0.0003, 2.0);
  }

  // === MIDGROUND CLUSTER (leafy bushes) ===
  for (let i = 0; i < 25; i++) {
    addPlant(rng() * W, SAND_Y - 40 - rng() * 80, 'mid-bush', [G.midPlant2, G.midPlant3, G.midPlant4, G.grass], 0.0003, 1.5);
  }

  // === MIDGROUND BLADES ===
  for (let i = 0; i < 60; i++) {
    addPlant(rng() * W, SAND_Y, 'mid-blade', [G.midPlant2, G.grass], 0.0003, 2.0);
  }
  // === MIDGROUND LEAFY (wider leafy plants for variety) ===
  for (let i = 0; i < 30; i++) {
    addPlant(rng() * W, SAND_Y - 20 - rng() * 40, 'mid-leaf', [G.midPlant2, G.midPlant3, G.grass, G.grassLight], 0.00025, 1.2);
  }

  // Sand path: wavy band through the bottom, carpet skips it
  const inPath = (x: number) => Math.abs(x - (W * 0.55 + Math.sin(x * 0.004) * 250)) < 130;

  // === FOREGROUND CARPET (short, dense, bright) ===
  for (let x = 0; x < W; x += 2) {
    if (inPath(x)) continue;
    const h = 8 + rng() * 20;
    addPlant(x, SAND_Y - h, 'fg-carpet', [rng() > 0.7 ? G.fgBright : G.fgPlant2, rng() > 0.5 ? G.fgHighlight : G.fgPlant3], 0.0002, 1.0);
  }

  // === FOREGROUND BLADES (tall foreground grass) ===
  for (let i = 0; i < 50; i++) {
    const bx = rng() * W;
    if (inPath(bx)) continue;
    addPlant(bx, SAND_Y - 10 - rng() * 20, 'fg-blade', [G.fgPlant1, G.fgPlant2, G.fgBright], 0.0002, 1.0);
  }
}

generatePlants();

// ── Rocks ────────────────────────────────────────────────
interface Rock { x: number; y: number; w: number; h: number; color: string; }
const rocks: Rock[] = [];
const rockRng = seeded(99, 77);
for (let i = 0; i < 10; i++) {
  rocks.push({
    x: rockRng() * (W - 40),
    y: SAND_Y - 8 - rockRng() * 30,
    w: 16 + rockRng() * 40,
    h: 10 + rockRng() * 25,
    color: [G.rock, G.rockD, G.rockL][Math.floor(rockRng() * 3)]!, 
  });
}

// ── Sand ─────────────────────────────────────────────────
// Light path through center, darker edges
function drawSand() {
  // Base sand
  ctx.fillStyle = G.sandD;
  ctx.fillRect(0, SAND_Y, W, H - SAND_Y);
  ctx.fillStyle = G.sand;
  ctx.fillRect(0, SAND_Y, W, 18);
  // Wavy light path
  for (let x = 0; x < W; x += 4) {
    if (Math.abs(x - (W * 0.55 + Math.sin(x * 0.004) * 250)) < 130) {
      ctx.fillStyle = G.sandL;
      ctx.fillRect(x, SAND_Y, 4, 24);
    }
  }
  // Sand texture dots
  const texRng = seeded(7, 11);
  for (let x = 0; x < W; x += 3) {
    for (let y = SAND_Y + 2; y < H; y += 3) {
      if (texRng() > 0.7) {
        ctx.fillStyle = texRng() > 0.5 ? G.sandL : G.sandD;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
}

// ── Water background ─────────────────────────────────────
function drawWaterBG(time: number) {
  // Gradient water (darker at bottom)
  const grad = ctx.createLinearGradient(0, 0, 0, SAND_Y);
  grad.addColorStop(0, '#2a6a8a');
  grad.addColorStop(0.4, G.water);
  grad.addColorStop(1, G.waterDD);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SAND_Y);

  // Light rays (subtle)
  ctx.globalAlpha = 0.03;
  for (let i = 0; i < 5; i++) {
    const x = 150 + i * 220 + Math.sin(time * 0.0002 + i) * 40;
    ctx.fillStyle = '#c0e8ff';
    ctx.fillRect(Math.floor(x), 0, 30, SAND_Y);
  }
  ctx.globalAlpha = 1;
}

// ── Water surface waves ──────────────────────────────────
function drawSurface(time: number) {
  // Bright water surface area above the wave line
  ctx.fillStyle = '#1a4a6a';
  ctx.fillRect(0, 0, W, SURFACE_BASE + 5);

  // Wave line — draw per-column 4px band
  for (let x = 0; x < W; x++) {
    const wave = Math.sin(x * 0.006 + time * 0.002) * 3
      + Math.sin(x * 0.013 + time * 0.001) * 1.5
      + Math.sin(x * 0.002 - time * 0.0005) * 2;
    const wy = SURFACE_BASE + Math.floor(wave);
    // Wave band
    ctx.fillStyle = G.surf;
    ctx.fillRect(x, wy, 1, 3);
    // Foam highlight
    if (Math.sin(x * 0.02 + time * 0.003) > 0.7) {
      ctx.fillStyle = G.foam;
      ctx.fillRect(x, wy, 1, 1);
    }
  }

  // Surface gloss line
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  for (let x = 0; x < W; x += 4) {
    const wave = Math.sin(x * 0.006 + time * 0.002) * 3 + Math.sin(x * 0.013 + time * 0.001) * 1.5;
    ctx.fillRect(x, SURFACE_BASE + Math.floor(wave) - 1, 2, 1);
  }
}

// ── Driftwood ────────────────────────────────────────────
function drawDriftwood(time: number) {
  for (const p of plants) {
    if (p.type !== 'driftwood') continue;
    const px = p.x;

    // Main trunk (thick, slightly tapered, more visible)
    ctx.fillStyle = G.woodDark;
    for (let i = 0; i < 12; i++) {
      const segY = SAND_Y - 12 - i * 16;
      const w = 26 - Math.floor(i * 1.5);
      ctx.fillRect(px - w / 2 + i, segY - 16, w, 16);
    }
    ctx.fillStyle = G.wood;
    ctx.fillRect(px - 3, SAND_Y - 200, 6, 192);
    ctx.fillStyle = G.woodLight;
    ctx.fillRect(px - 1, SAND_Y - 195, 2, 180);

    // Branch left (thick, forked)
    ctx.fillStyle = G.woodDark;
    ctx.fillRect(px - 60, SAND_Y - 165, 60, 12);
    ctx.fillRect(px - 90, SAND_Y - 180, 30, 10);
    ctx.fillRect(px - 98, SAND_Y - 200, 10, 20);
    ctx.fillRect(px - 75, SAND_Y - 145, 22, 10);
    ctx.fillStyle = G.wood;
    ctx.fillRect(px - 57, SAND_Y - 162, 50, 6);
    ctx.fillRect(px - 87, SAND_Y - 177, 24, 5);

    // Branch right (thick, forked)
    ctx.fillStyle = G.woodDark;
    ctx.fillRect(px + 10, SAND_Y - 130, 65, 11);
    ctx.fillRect(px + 60, SAND_Y - 155, 32, 10);
    ctx.fillRect(px + 82, SAND_Y - 175, 8, 20);
    ctx.fillStyle = G.wood;
    ctx.fillRect(px + 12, SAND_Y - 127, 55, 5);
    ctx.fillRect(px + 62, SAND_Y - 152, 26, 5);
  }
}

// ── Draw a plant ─────────────────────────────────────────
function drawPlant(p: Plant, time: number) {
  const sway = Math.sin(time * p.swayBase + p.seed * 0.01) * p.swayAmp;
  const px = p.x + sway;

  const col = (i: number) => p.colors[(i % p.colors.length)]!;

  switch (p.type) {
    case 'bg-wall': {
      const h = 200 + p.seed % 100;
      const w = 6;
      for (let y = p.y; y < SAND_Y; y += 4) {
        const spread = ((y - p.y) / h) * 8;
        ctx.fillStyle = col(Math.floor((y - p.y) / h * p.colors.length));
        ctx.fillRect(px - spread, y, w + spread * 2, 4);
      }
      for (let i = 0; i < 5; i++) {
        const ly = p.y + (i * h / 5) + 10;
        const lx = px + (i % 2 === 0 ? -10 : 2);
        ctx.fillStyle = col(i);
        ctx.fillRect(lx, ly, 12, 6);
      }
      break;
    }
    case 'bg-cluster': {
      // Tall stem with red/orange bloom at the top
      const topY = p.y;
      const stemH = SAND_Y - topY;
      ctx.fillStyle = G.bgPlant1;
      ctx.fillRect(px, topY, 3, stemH);
      ctx.fillStyle = G.bgPlant2;
      ctx.fillRect(px + 1, topY + 10, 1, stemH - 10);
      const r = 14 + p.seed % 10;
      for (let i = 0; i < 9; i++) {
        const ox = (i % 4 - 1.5) * r * 0.55;
        const oy = -(i / 4 | 0) * r * 0.6 - r * 0.3;
        ctx.fillStyle = col(i);
        ctx.beginPath();
        ctx.arc(px + 1 + ox, topY + oy, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'bg-blade': {
      const h = 180 + p.seed % 50;
      ctx.fillStyle = col(0);
      ctx.fillRect(px, p.y, 4, h);
      ctx.fillStyle = col(1);
      ctx.fillRect(px + 1, p.y, 2, h - 10);
      for (let i = 0; i < 8; i++) {
        const ly = p.y + i * 20 + 10;
        const lx = px + (i % 2 === 0 ? -8 : 4);
        ctx.fillStyle = col(i);
        ctx.fillRect(lx, ly, 8, 3);
      }
      break;
    }
    case 'mid': {
      const h = 80 + p.seed % 80;
      ctx.fillStyle = col(0);
      ctx.fillRect(px, p.y, 6, h);
      ctx.fillStyle = col(1);
      ctx.fillRect(px + 1, p.y, 4, h - 8);
      for (let i = 0; i < 6; i++) {
        const ly = p.y + i * 12 + 5;
        const side = i % 2 === 0 ? -1 : 1;
        ctx.fillStyle = col(i);
        ctx.fillRect(px + side * 6, ly, 10, 3);
      }
      break;
    }
    case 'mid-bush': {
      const r = 12 + p.seed % 16;
      // Bushy shape with overlapping blobs of varying sizes
      for (let i = 0; i < 7; i++) {
        const bx = (i % 3 - 1) * (r * 0.7);
        const by = ((i / 3 | 0) - 0.5) * r * 0.8;
        const br = r * (0.5 + (i % 3) * 0.2);
        ctx.fillStyle = col(i % 4);
        ctx.beginPath();
        ctx.arc(px + bx, p.y + by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'mid-blade': {
      const h = 60 + p.seed % 70;
      ctx.fillStyle = col(0);
      ctx.fillRect(px, p.y, 3, h);
      ctx.fillStyle = col(1);
      ctx.fillRect(px + 1, p.y + 5, 1, h - 10);
      for (let i = 0; i < 4; i++) {
        const ly = p.y + i * 14;
        const side = i % 2 === 0 ? -6 : 4;
        ctx.fillStyle = col(i);
        ctx.fillRect(px + side, ly, 6, 2);
      }
      break;
    }
    case 'mid-leaf': {
      const h = 50 + p.seed % 60;
      ctx.fillStyle = col(0);
      ctx.fillRect(px, p.y, 4, h);
      // Wider leaves every other level
      for (let i = 0; i < 5; i++) {
        const ly = p.y + i * 14 + 8;
        const side = i % 2 === 0 ? -1 : 1;
        ctx.fillStyle = col(1 + (i % 3));
        ctx.fillRect(px + side * 4, ly, 8 * side, 5);
        ctx.fillRect(px + side * 8, ly + 1, 6 * side, 3);
      }
      break;
    }
    case 'fg-carpet': {
      const h = 8 + (p.seed % 12);
      ctx.fillStyle = col(0);
      ctx.fillRect(px, p.y + 20, 2, h);
      ctx.fillStyle = col(1);
      ctx.fillRect(px, p.y + 20, 1, h);
      break;
    }
    case 'fg-blade': {
      const h = 20 + p.seed % 30;
      ctx.fillStyle = col(0);
      ctx.fillRect(px, p.y, 3, h);
      ctx.fillStyle = col(1);
      ctx.fillRect(px + 1, p.y, 1, h - 5);
      break;
    }
  }
}

// ── Rocks drawing ────────────────────────────────────────
function drawRocks() {
  for (const r of rocks) {
    ctx.fillStyle = r.color;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = G.rockL;
    ctx.fillRect(r.x + 3, r.y + 2, r.w - 6, 3);
    ctx.fillStyle = G.rockD;
    ctx.fillRect(r.x, r.y + r.h - 3, r.w, 3);
  }
}

// ── Bubbles ──────────────────────────────────────────────
interface Bubble { x: number; y: number; speed: number; size: number; phase: number; }
const bubbles: Bubble[] = [];
function spawnBubble() {
  if (Math.random() < 0.04) {
    bubbles.push({
      x: 300 + Math.random() * 700,
      y: SAND_Y - Math.random() * 30,
      speed: 0.3 + Math.random() * 0.5,
      size: Math.random() > 0.6 ? 3 : 2,
      phase: Math.random() * Math.PI * 2,
    });
  }
}
function drawBubbles(time: number) {
  for (const b of bubbles) {
    b.y -= b.speed;
    b.x += Math.sin(time * 0.001 + b.phase) * 0.3;
    if (b.y < 10) b.y = SAND_Y;
    ctx.fillStyle = G.bubble;
    ctx.fillRect(Math.floor(b.x), Math.floor(b.y), b.size, b.size);
    if (b.size >= 3) ctx.fillRect(b.x + 1, b.y + 1, 1, 1);
  }
}

// ── Food ─────────────────────────────────────────────────
interface Food { x: number; y: number; vy: number; alive: boolean; }
const foods: Food[] = [];
canvas.addEventListener('click', (e: MouseEvent) => {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const cx = (e.clientX - rect.left) * (W / rect.width);
  for (let i = 0; i < 4; i++) {
    foods.push({
      x: cx + (Math.random() - 0.5) * 30,
      y: 5,
      vy: 0.2 + Math.random() * 0.2,
      alive: true,
    });
  }
});
function updateFood(time: number) {
  for (const f of foods) {
    f.y += f.vy;
    f.x += Math.sin(f.y * 0.01 + time * 0.001) * 0.1;
    for (const fish of fishes) {
      const dx = f.x - fish.x, dy = f.y - fish.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 80) {
        fish.vx += (dx / d) * 0.025;
        fish.vy += (dy / d) * 0.025;
        if (d < 12) f.alive = false;
      }
    }
    if (f.y > SAND_Y || !f.alive) f.alive = false;
  }
  for (let i = foods.length - 1; i >= 0; i--) if (!foods[i]!.alive) foods.splice(i, 1);
}
function drawFood() {
  for (const f of foods) {
    ctx.fillStyle = G.food;
    ctx.fillRect(Math.floor(f.x), Math.floor(f.y), 3, 2);
  }
}

// ── Fish sprites (Qwen-Image PNGs) ───────────────────────
type FishType = 'goldfish' | 'tetra' | 'betta';
interface FishImg { src: string; w: number; h: number; px: number; }
// Per-species pixel scale so relative sizes match real fish:
//   goldfish (96×40) > betta (63×60, big flowing fins) > neon tetra (44×12, slender & small).
const fishImages: Record<FishType, FishImg> = {
  goldfish: { src: './sprites/goldfish.png', w: 48, h: 20, px: 2.0 },
  tetra:    { src: './sprites/neon-tetra.png', w: 44, h: 12, px: 1.0 },
  betta:    { src: './sprites/betta.png', w: 42, h: 40, px: 1.5 },
};

// Preload images
const fishImgCache: Record<FishType, HTMLImageElement | null> = { goldfish: null, tetra: null, betta: null };
for (const [type, fi] of Object.entries(fishImages)) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = fi.src;
  img.onload = () => { fishImgCache[type as FishType] = img; };
}

// Also try the sprite names that might be used
const bettaImg = new Image(); bettaImg.crossOrigin = 'anonymous'; bettaImg.src = './sprites/betta.png';
const goldImg = new Image(); goldImg.crossOrigin = 'anonymous'; goldImg.src = './sprites/goldfish.png';
const tetraImg = new Image(); tetraImg.crossOrigin = 'anonymous'; tetraImg.src = './sprites/neon-tetra.png';

// ── Individual swaying plant sprites (Qwen-Image generated, chroma-keyed PNGs) ─────────────────────
// Each depth is ONE sprite (bg stem / mid bush / fg broad leaves). We place many instances of each
// along the bottom; every instance sways INDEPENDENTLY with its own amplitude/speed/phase via a
// smooth base-anchored shear transform (the plant's base stays put, the top leans with the current).
const plantImgCache: Record<string, HTMLImageElement | null> = { 'bg': null, 'mid': null, 'fg': null };
const plantImgSrcs: Record<string, string> = {
  'bg':  './sprites/plant-bg.png',
  'mid': './sprites/plant-mid.png',
  'fg':  './sprites/plant-fg.png',
};
for (const [key, src] of Object.entries(plantImgSrcs)) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => { plantImgCache[key] = img; };
  img.src = src;
}

interface PlantInstance {
  key: 'bg' | 'mid' | 'fg';
  x: number;      // base x (canvas)
  baseY: number;  // base y (canvas) — the fixed anchor the plant leans from
  scale: number;  // multiplies natural sprite size
  flip: boolean;  // horizontal mirror for variety
  amp: number;    // top-of-plant horizontal sway in px
  speed: number;  // angular frequency (time is ms)
  phase: number;  // phase offset (rad) so plants don't sync
}

// Layout: back (bg stems) → mid (bushes) → front (bold leaves). Front plants swing most.
const plantInstances: PlantInstance[] = [
  // ── Background: tall thin dark stems (dense, subtle) ──
  { key: 'bg', x: 45,   baseY: 667, scale: 0.34, flip: false, amp: 11, speed: 0.0011, phase: 0.3 },
  { key: 'bg', x: 135,  baseY: 669, scale: 0.42, flip: true,  amp: 12, speed: 0.0012, phase: 1.7 },
  { key: 'bg', x: 225,  baseY: 664, scale: 0.37, flip: false, amp: 10, speed: 0.0010, phase: 2.9 },
  { key: 'bg', x: 315,  baseY: 668, scale: 0.44, flip: true,  amp: 13, speed: 0.0013, phase: 0.8 },
  { key: 'bg', x: 405,  baseY: 666, scale: 0.35, flip: false, amp: 11, speed: 0.0011, phase: 2.2 },
  { key: 'bg', x: 495,  baseY: 669, scale: 0.40, flip: true,  amp: 12, speed: 0.0012, phase: 3.4 },
  { key: 'bg', x: 585,  baseY: 663, scale: 0.38, flip: false, amp: 10, speed: 0.0010, phase: 4.1 },
  { key: 'bg', x: 675,  baseY: 668, scale: 0.43, flip: true,  amp: 13, speed: 0.0013, phase: 0.6 },
  { key: 'bg', x: 765,  baseY: 665, scale: 0.36, flip: false, amp: 11, speed: 0.0011, phase: 1.9 },
  { key: 'bg', x: 855,  baseY: 669, scale: 0.41, flip: true,  amp: 12, speed: 0.0012, phase: 2.7 },
  { key: 'bg', x: 945,  baseY: 664, scale: 0.34, flip: false, amp: 10, speed: 0.0010, phase: 3.9 },
  { key: 'bg', x: 1035, baseY: 668, scale: 0.42, flip: true,  amp: 13, speed: 0.0013, phase: 1.2 },
  { key: 'bg', x: 1125, baseY: 666, scale: 0.37, flip: false, amp: 11, speed: 0.0011, phase: 2.4 },
  { key: 'bg', x: 1215, baseY: 669, scale: 0.40, flip: true,  amp: 12, speed: 0.0012, phase: 3.1 },
  // ── Midground: bushy green clumps (compact, behind fg) ──
  { key: 'mid', x: 175,  baseY: 673, scale: 0.22, flip: false, amp: 10, speed: 0.0016, phase: 0.5 },
  { key: 'mid', x: 470,  baseY: 671, scale: 0.20, flip: true,  amp: 11, speed: 0.0017, phase: 2.0 },
  { key: 'mid', x: 760,  baseY: 673, scale: 0.24, flip: false, amp: 10, speed: 0.0015, phase: 1.1 },
  { key: 'mid', x: 1010, baseY: 671, scale: 0.21, flip: true,  amp: 11, speed: 0.0018, phase: 3.0 },
  { key: 'mid', x: 1215, baseY: 672, scale: 0.19, flip: false, amp: 10, speed: 0.0016, phase: 0.2 },
  // ── Foreground: bold bright broad leaves (quarter size, swing most) ──
  { key: 'fg', x: 115,  baseY: 682, scale: 0.060, flip: false, amp: 4, speed: 0.0021, phase: 1.4 },
  { key: 'fg', x: 415,  baseY: 684, scale: 0.055, flip: true,  amp: 4, speed: 0.0022, phase: 0.6 },
  { key: 'fg', x: 700,  baseY: 683, scale: 0.065, flip: false, amp: 4, speed: 0.0020, phase: 2.6 },
  { key: 'fg', x: 975,  baseY: 685, scale: 0.058, flip: true,  amp: 4, speed: 0.0023, phase: 3.7 },
  { key: 'fg', x: 1185, baseY: 683, scale: 0.053, flip: false, amp: 4, speed: 0.0021, phase: 1.9 },
];

// Smooth base-anchored shear: base fixed at (x, baseY), top leans by `sway` px.
function drawSwayingPlant(p: PlantInstance, time: number) {
  const img = plantImgCache[p.key];
  if (!img || !img.naturalWidth) return;
  const sway = p.amp * Math.sin(time * p.speed + p.phase);
  const iw = img.naturalWidth * p.scale;
  const ih = img.naturalHeight * p.scale;
  // Shear factor so the top (local y = -ih) shifts by `sway`: x' = x + k*y, k = -sway/ih.
  const k = -sway / ih;
  ctx.save();
  ctx.translate(p.x, p.baseY);
  if (p.flip) ctx.scale(-1, 1);
  ctx.transform(1, 0, k, 1, 0, 0);
  ctx.drawImage(img, -iw / 2, -ih, iw, ih);
  ctx.restore();
}

// Draw all plants back-to-front (instances are already grouped bg → mid → fg).
function drawAllPlants(time: number) {
  for (const p of plantInstances) drawSwayingPlant(p, time);
}

// ── Scape background (fallback: Qwen-Image aquascape) ──────────────────────────────────────────────
const scapeImg = new Image();
scapeImg.crossOrigin = 'anonymous';
scapeImg.src = './sprites/scape-bg.png';
const scapeLoaded = { ok: false };
scapeImg.onload = () => { scapeLoaded.ok = true };

interface Fish {
  x: number; y: number; vx: number; vy: number;
  type: FishType; facing: 1 | -1; speed: number;
  wobble: number; wobbleSpd: number;
  targetX: number; targetY: number;
  tailPhase: number; tailSpd: number;
  darting: boolean; dartTimer: number;
}

function makeFish(type: FishType): Fish {
  const hz = type === 'goldfish' ? [80, 250] as const : type === 'betta' ? [50, 300] as const : [100, 450] as const;
  const minY = hz[0];
  const maxY = hz[1];
  return {
    x: 100 + Math.random() * (W - 200),
    y: minY + Math.random() * (maxY - minY),
    vx: (Math.random() > 0.5 ? 1 : -1) * (0.3 + Math.random() * 0.6),
    vy: (Math.random() - 0.5) * 0.2,
    type,
    facing: Math.random() > 0.5 ? 1 : -1,
    speed: type === 'betta' ? 0.4 : type === 'tetra' ? 1.0 : 0.6,
    wobble: Math.random() * Math.PI * 2,
    wobbleSpd: 0.012 + Math.random() * 0.008,
    targetX: 100 + Math.random() * (W - 200),
    targetY: minY + Math.random() * (maxY - minY),
    tailPhase: Math.random() * Math.PI * 2,
    tailSpd: 0.05 + Math.random() * 0.03,
    darting: false,
    dartTimer: Math.random() * 200 + 100,
  };
}

// Draw a fish sprite with tail animation
function drawFish(fish: Fish, time: number) {
  const img = fishImgCache[fish.type];
  if (!img || !img.complete) return;

  const fi = fishImages[fish.type];
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const sw = Math.round(iw * fi.px); // per-species pixel scale
  const sh = Math.round(ih * fi.px);
  const dx = Math.floor(fish.x - sw / 2);
  const dy = Math.floor(fish.y - sh / 2);

  // Tail region: left 25% of image (fish faces right)
  const tailW = Math.max(4, Math.floor(iw * 0.25));
  const tailDy = Math.floor(Math.sin(fish.tailPhase) * 1.5) * 2; // stepped 2px

  ctx.save();
  if (fish.facing === -1) {
    ctx.translate(dx + sw, dy);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(dx, dy);
  }

  // Draw tail first (bottom layer), then body with overlap for seamless join
  const tScale = sw / iw;
  const bodyX = Math.floor(tailW * 0.7);
  ctx.drawImage(img, 0, 0, tailW, ih, 0, tailDy, Math.floor(tailW * tScale), sh);
  ctx.drawImage(img, bodyX, 0, iw - bodyX, ih, Math.floor(bodyX * tScale), 0, sw - Math.floor(bodyX * tScale), sh);

  ctx.restore();
}

// ── Fish list ────────────────────────────────────────────
const fishes: Fish[] = [];
for (let i = 0; i < 5; i++) fishes.push(makeFish('goldfish'));
for (let i = 0; i < 12; i++) fishes.push(makeFish('tetra'));
for (let i = 0; i < 3; i++) fishes.push(makeFish('betta'));

// ── Fish AI ──────────────────────────────────────────────
function updateFish(time: number) {
  for (const fish of fishes) {
    fish.wobble += fish.wobbleSpd;
    fish.tailPhase += fish.tailSpd;
    fish.dartTimer--;

    if (fish.dartTimer <= 0) {
      fish.darting = !fish.darting;
      fish.dartTimer = fish.darting ? 15 + Math.random() * 20 : 100 + Math.random() * 150;
    }

    // Steer to target
    const tdx = fish.targetX - fish.x;
    const tdy = fish.targetY - fish.y;
    const tdist = Math.sqrt(tdx * tdx + tdy * tdy);
    if (tdist > 10) {
      fish.vx += (tdx / tdist) * 0.012;
      fish.vy += (tdy / tdist) * 0.012;
    }
    if (Math.random() < 0.003) {
      fish.targetX = 80 + Math.random() * (W - 160);
      fish.targetY = 40 + Math.random() * 500;
    }

    // Dart
    if (fish.darting) {
      fish.vx *= 1.02;
      fish.vy *= 1.01;
    }

    // Speed cap
    const spd = Math.sqrt(fish.vx ** 2 + fish.vy ** 2);
    const maxSpd = fish.darting ? fish.speed * 2.0 : fish.speed;
    if (spd > maxSpd) {
      fish.vx = (fish.vx / spd) * maxSpd;
      fish.vy = (fish.vy / spd) * maxSpd;
    }

    // Tetra schooling
    if (fish.type === 'tetra') {
      for (const other of fishes) {
        if (other === fish || other.type !== 'tetra') continue;
        const dx = other.x - fish.x, dy = other.y - fish.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130 && d > 25) {
          fish.vx += (dx / d) * 0.01;
          fish.vy += (dy / d) * 0.01;
        }
      }
    }

    // Bounds
    if (fish.x < 20) { fish.facing = 1; fish.vx = Math.max(fish.vx, 0.1); }
    if (fish.x > W - 20) { fish.facing = -1; fish.vx = Math.min(fish.vx, -0.1); }
    if (fish.y < 35) fish.vy = Math.abs(fish.vy) * 0.5;
    if (fish.y > SAND_Y - 10) fish.vy = -Math.abs(fish.vy) * 0.5;

    fish.x += fish.vx;
    fish.y += fish.vy + Math.sin(fish.wobble) * 0.12;

    if (Math.abs(fish.vx) > 0.12) {
      fish.facing = fish.vx > 0 ? 1 : -1;
    }
  }
}

// ── Main loop ────────────────────────────────────────────
function animate(time: number) {
  // Water background gradient
  drawWaterBG(time);

  // ── Scape backdrop (static lush scene — sand/rocks/bottom plants baked in) ──
  if (scapeLoaded.ok) {
    ctx.drawImage(scapeImg, 0, 0, W, H);
  } else {
    // Fallback procedural scene if scape not loaded
    drawSand();
    drawRocks();
    for (const p of plants) if (p.type.startsWith('bg-')) drawPlant(p, time);
    drawDriftwood(time);
    for (const p of plants) {
      if (p.type === 'mid' || p.type === 'mid-bush' || p.type === 'mid-blade' || p.type === 'mid-leaf') drawPlant(p, time);
    }
    for (const p of plants) if (p.type.startsWith('fg-')) drawPlant(p, time);
  }

  // ── Animated individual plants (the living layer — back to front) ──
  drawAllPlants(time);

  // Surface waves on top
  drawSurface(time);

  // Fish + food + bubbles on top
  drawBubbles(time);
  updateFish(time);
  for (const fish of fishes) drawFish(fish, time);
  updateFood(time);
  drawFood();
  spawnBubble();

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
