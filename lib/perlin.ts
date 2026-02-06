/**
 * Classic Perlin Noise Implementation
 * Self-contained 2D Perlin noise with configurable octaves and persistence
 */

// Permutation table for pseudo-random gradient selection
const PERM = new Uint8Array(512);
const GRAD = [
  [1, 1], [-1, 1], [1, -1], [-1, -1],
  [1, 0], [-1, 0], [0, 1], [0, -1],
];

// Initialize permutation table with default seed
let initialized = false;

function initPermutation(seed: number = 0): void {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;

  // Fisher-Yates shuffle with seed
  let s = seed;
  for (let i = 255; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }

  // Duplicate for overflow handling
  for (let i = 0; i < 512; i++) {
    PERM[i] = p[i & 255];
  }
  initialized = true;
}

// Smoothstep interpolation (6t^5 - 15t^4 + 10t^3)
function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

// Linear interpolation
function lerp(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

// Dot product of gradient and distance vector
function grad(hash: number, x: number, y: number): number {
  const g = GRAD[hash & 7];
  return g[0] * x + g[1] * y;
}

/**
 * 2D Perlin noise function
 * @param x - X coordinate
 * @param y - Y coordinate
 * @returns Noise value in range [-1, 1]
 */
export function noise2D(x: number, y: number): number {
  if (!initialized) initPermutation();

  // Grid cell coordinates
  const xi = Math.floor(x) & 255;
  const yi = Math.floor(y) & 255;

  // Relative position within cell
  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);

  // Fade curves
  const u = fade(xf);
  const v = fade(yf);

  // Hash coordinates of 4 corners
  const aa = PERM[PERM[xi] + yi];
  const ab = PERM[PERM[xi] + yi + 1];
  const ba = PERM[PERM[xi + 1] + yi];
  const bb = PERM[PERM[xi + 1] + yi + 1];

  // Gradient dot products and interpolation
  const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
  const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);

  return lerp(x1, x2, v);
}

export interface NoiseOptions {
  octaves?: number;
  persistence?: number;
  lacunarity?: number;
  scale?: number;
}

/**
 * Fractal Brownian Motion (fBm) using Perlin noise
 * Combines multiple octaves for more natural-looking noise
 * @param x - X coordinate
 * @param y - Y coordinate
 * @param options - Configuration options
 * @returns Noise value (approximately in range [-1, 1])
 */
export function fbm(x: number, y: number, options: NoiseOptions = {}): number {
  const {
    octaves = 4,
    persistence = 0.5,
    lacunarity = 2,
    scale = 1,
  } = options;

  let total = 0;
  let amplitude = 1;
  let frequency = scale;
  let maxValue = 0;

  for (let i = 0; i < octaves; i++) {
    total += noise2D(x * frequency, y * frequency) * amplitude;
    maxValue += amplitude;
    amplitude *= persistence;
    frequency *= lacunarity;
  }

  return total / maxValue;
}

/**
 * Convert noise value to angle (useful for flow fields)
 * @param x - X coordinate
 * @param y - Y coordinate
 * @param options - Noise configuration options
 * @returns Angle in radians [0, 2*PI]
 */
export function noiseAngle(x: number, y: number, options: NoiseOptions = {}): number {
  const n = fbm(x, y, options);
  // Map from [-1, 1] to [0, 2*PI]
  return (n + 1) * Math.PI;
}

/**
 * Reinitialize noise with a specific seed
 * @param seed - Seed value for reproducible noise
 */
export function setSeed(seed: number): void {
  initPermutation(seed);
}

/**
 * Get noise value normalized to [0, 1] range
 * @param x - X coordinate
 * @param y - Y coordinate
 * @param options - Noise configuration options
 * @returns Normalized noise value [0, 1]
 */
export function fbmNormalized(x: number, y: number, options: NoiseOptions = {}): number {
  return (fbm(x, y, options) + 1) * 0.5;
}
