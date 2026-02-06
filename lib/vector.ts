/**
 * 2D Vector Math Utilities
 * Minimal vector operations for particle physics simulations
 */

export interface Vector2D {
  x: number;
  y: number;
}

/**
 * Create a new vector
 */
export function create(x: number = 0, y: number = 0): Vector2D {
  return { x, y };
}

/**
 * Add two vectors
 */
export function add(a: Vector2D, b: Vector2D): Vector2D {
  return { x: a.x + b.x, y: a.y + b.y };
}

/**
 * Subtract vector b from vector a
 */
export function subtract(a: Vector2D, b: Vector2D): Vector2D {
  return { x: a.x - b.x, y: a.y - b.y };
}

/**
 * Multiply vector by a scalar
 */
export function multiply(v: Vector2D, scalar: number): Vector2D {
  return { x: v.x * scalar, y: v.y * scalar };
}

/**
 * Calculate the magnitude (length) of a vector
 */
export function magnitude(v: Vector2D): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

/**
 * Normalize a vector (make it unit length)
 * Returns zero vector if magnitude is zero
 */
export function normalize(v: Vector2D): Vector2D {
  const mag = magnitude(v);
  if (mag === 0) {
    return { x: 0, y: 0 };
  }
  return { x: v.x / mag, y: v.y / mag };
}

/**
 * Limit the magnitude of a vector to a maximum value
 */
export function limit(v: Vector2D, max: number): Vector2D {
  const mag = magnitude(v);
  if (mag > max) {
    return multiply(normalize(v), max);
  }
  return { x: v.x, y: v.y };
}

/**
 * Create a vector from an angle (in radians)
 * Optionally specify the magnitude (default is 1)
 */
export function fromAngle(angle: number, length: number = 1): Vector2D {
  return {
    x: Math.cos(angle) * length,
    y: Math.sin(angle) * length,
  };
}

/**
 * Calculate the distance between two vectors
 */
export function distance(a: Vector2D, b: Vector2D): number {
  return magnitude(subtract(a, b));
}

/**
 * Calculate the dot product of two vectors
 */
export function dot(a: Vector2D, b: Vector2D): number {
  return a.x * b.x + a.y * b.y;
}

/**
 * Get the angle of a vector (in radians)
 */
export function angle(v: Vector2D): number {
  return Math.atan2(v.y, v.x);
}

/**
 * Rotate a vector by an angle (in radians)
 */
export function rotate(v: Vector2D, angle: number): Vector2D {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: v.x * cos - v.y * sin,
    y: v.x * sin + v.y * cos,
  };
}

/**
 * Linear interpolation between two vectors
 */
export function lerp(a: Vector2D, b: Vector2D, t: number): Vector2D {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

/**
 * Clone a vector
 */
export function clone(v: Vector2D): Vector2D {
  return { x: v.x, y: v.y };
}

/**
 * Check if two vectors are equal
 */
export function equals(a: Vector2D, b: Vector2D): boolean {
  return a.x === b.x && a.y === b.y;
}

/**
 * Create a random vector with components in range [-1, 1]
 * Optionally normalize to create a random unit vector
 */
export function random(normalized: boolean = false): Vector2D {
  const v = {
    x: Math.random() * 2 - 1,
    y: Math.random() * 2 - 1,
  };
  return normalized ? normalize(v) : v;
}
