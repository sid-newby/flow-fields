"use client";

import { useEffect, useRef, useCallback } from "react";
import * as Vector from "@/lib/vector";
import type { Vector2D } from "@/lib/vector";
import { noiseAngle, fbmNormalized } from "@/lib/perlin";

/**
 * Color mode options for particle rendering
 */
export type ColorMode = "velocity" | "position" | "noise" | "monochrome";

/**
 * Site accent colors in HSL format for smooth interpolation
 */
const ACCENT_COLORS = {
  teal: { h: 168, s: 80, l: 40 }, // #14b8a6
  pink: { h: 292, s: 84, l: 61 }, // #d946ef
  blue: { h: 187, s: 82, l: 50 }, // #22d3ee
} as const;

interface HSL {
  h: number;
  s: number;
  l: number;
}

/**
 * Flow field grid cell size in pixels
 * Larger values = faster but less accurate particle movement
 */
const FLOW_FIELD_RESOLUTION = 20;

/**
 * FPS thresholds for adaptive performance
 */
const FPS_LOW_THRESHOLD = 30;
const FPS_HIGH_THRESHOLD = 55;
const FPS_SAMPLE_SIZE = 30; // Number of frames to average

/**
 * Linear interpolation between two values
 */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Interpolate between two HSL colors
 */
function lerpHSL(color1: HSL, color2: HSL, t: number): HSL {
  // Handle hue wrapping for shortest path
  let h1 = color1.h;
  let h2 = color2.h;
  const diff = h2 - h1;

  if (Math.abs(diff) > 180) {
    if (diff > 0) {
      h1 += 360;
    } else {
      h2 += 360;
    }
  }

  return {
    h: ((lerp(h1, h2, t) % 360) + 360) % 360,
    s: lerp(color1.s, color2.s, t),
    l: lerp(color1.l, color2.l, t),
  };
}

/**
 * Convert HSL to CSS string with optional alpha
 */
function hslToString(color: HSL, alpha: number = 1): string {
  if (alpha < 1) {
    return `hsla(${Math.round(color.h)}, ${Math.round(color.s)}%, ${Math.round(color.l)}%, ${alpha})`;
  }
  return `hsl(${Math.round(color.h)}, ${Math.round(color.s)}%, ${Math.round(color.l)}%)`;
}

/**
 * Interpolate through multiple colors based on a value 0-1
 */
function multiColorLerp(colors: HSL[], t: number): HSL {
  if (colors.length === 1) return colors[0];
  if (t <= 0) return colors[0];
  if (t >= 1) return colors[colors.length - 1];

  const segmentCount = colors.length - 1;
  const segment = Math.floor(t * segmentCount);
  const localT = t * segmentCount - segment;

  return lerpHSL(
    colors[segment],
    colors[Math.min(segment + 1, colors.length - 1)],
    localT
  );
}

/**
 * Props for the FlowFieldCanvas component
 */
export interface FlowFieldCanvasProps {
  /** Number of particles to simulate (default: 1000) */
  particleCount?: number;
  /** Scale of the noise field - smaller = larger patterns (default: 0.005) */
  noiseScale?: number;
  /** Strength of the flow field force (default: 0.1) */
  flowStrength?: number;
  /** Maximum velocity of particles (default: 2) */
  maxSpeed?: number;
  /** Trail opacity (0-1, default: 0.03) */
  trailOpacity?: number;
  /** Color mode for particle rendering (default: "velocity") */
  colorMode?: ColorMode;
  /** Base alpha for particle trails (0-1, default: 0.8) */
  particleAlpha?: number;
  /** Enable adaptive performance based on FPS (default: true) */
  adaptivePerformance?: boolean;
  /** Show debug overlay with FPS counter (default: false) */
  showDebug?: boolean;
}

/**
 * Flow field grid for caching noise calculations
 */
interface FlowField {
  grid: Float32Array; // Flat array of angles
  cols: number;
  rows: number;
  resolution: number;
  noiseScale: number;
  timeOffset: number;
}

/**
 * FPS monitor for performance tracking
 */
interface FPSMonitor {
  samples: number[];
  lastTime: number;
  currentFPS: number;
}

/**
 * Create or update the flow field grid
 */
function createFlowField(
  width: number,
  height: number,
  noiseScale: number,
  timeOffset: number,
  resolution: number = FLOW_FIELD_RESOLUTION
): FlowField {
  const cols = Math.ceil(width / resolution) + 1;
  const rows = Math.ceil(height / resolution) + 1;
  const grid = new Float32Array(cols * rows);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const worldX = x * resolution;
      const worldY = y * resolution;
      const angle = noiseAngle(
        worldX * noiseScale,
        worldY * noiseScale + timeOffset
      );
      grid[y * cols + x] = angle;
    }
  }

  return { grid, cols, rows, resolution, noiseScale, timeOffset };
}

/**
 * Get interpolated flow angle at a position from the cached grid
 */
function getFlowAngle(field: FlowField, x: number, y: number): number {
  const { grid, cols, rows, resolution } = field;

  // Get grid cell coordinates
  const gx = x / resolution;
  const gy = y / resolution;

  // Get integer and fractional parts
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(x0 + 1, cols - 1);
  const y1 = Math.min(y0 + 1, rows - 1);

  const fx = gx - x0;
  const fy = gy - y0;

  // Bilinear interpolation of angles
  const a00 = grid[y0 * cols + x0];
  const a10 = grid[y0 * cols + x1];
  const a01 = grid[y1 * cols + x0];
  const a11 = grid[y1 * cols + x1];

  // Interpolate horizontally then vertically
  const a0 = lerp(a00, a10, fx);
  const a1 = lerp(a01, a11, fx);

  return lerp(a0, a1, fy);
}

/**
 * Particle class representing a single particle in the flow field
 */
class Particle {
  position: Vector2D;
  velocity: Vector2D;
  acceleration: Vector2D;
  previousPosition: Vector2D;

  constructor(x: number, y: number) {
    this.position = Vector.create(x, y);
    this.velocity = Vector.create(0, 0);
    this.acceleration = Vector.create(0, 0);
    this.previousPosition = Vector.create(x, y);
  }

  /**
   * Apply a force to the particle
   */
  applyForce(force: Vector2D): void {
    this.acceleration = Vector.add(this.acceleration, force);
  }

  /**
   * Update particle position based on physics
   */
  update(maxSpeed: number): void {
    // Store previous position for trail rendering
    this.previousPosition = Vector.clone(this.position);

    // Update velocity with acceleration
    this.velocity = Vector.add(this.velocity, this.acceleration);

    // Limit velocity to max speed
    this.velocity = Vector.limit(this.velocity, maxSpeed);

    // Update position with velocity
    this.position = Vector.add(this.position, this.velocity);

    // Reset acceleration for next frame
    this.acceleration = Vector.create(0, 0);
  }

  /**
   * Get the current speed of the particle
   */
  getSpeed(): number {
    return Vector.magnitude(this.velocity);
  }

  /**
   * Wrap particle position at canvas edges
   */
  wrapEdges(width: number, height: number): void {
    if (this.position.x > width) {
      this.position.x = 0;
      this.previousPosition.x = 0;
    }
    if (this.position.x < 0) {
      this.position.x = width;
      this.previousPosition.x = width;
    }
    if (this.position.y > height) {
      this.position.y = 0;
      this.previousPosition.y = 0;
    }
    if (this.position.y < 0) {
      this.position.y = height;
      this.previousPosition.y = height;
    }
  }

  /**
   * Follow a flow field by looking up angle from cached grid
   */
  followFieldCached(field: FlowField, flowStrength: number): void {
    const angle = getFlowAngle(field, this.position.x, this.position.y);
    const force = Vector.fromAngle(angle, flowStrength);
    this.applyForce(force);
  }
}

/**
 * Get particle color based on the selected color mode
 */
function getParticleColor(
  particle: Particle,
  colorMode: ColorMode,
  maxSpeed: number,
  width: number,
  height: number,
  noiseScale: number,
  timeOffset: number,
  alpha: number
): string {
  const colorPalette: HSL[] = [
    ACCENT_COLORS.teal,
    ACCENT_COLORS.blue,
    ACCENT_COLORS.pink,
  ];

  let color: HSL;

  switch (colorMode) {
    case "velocity": {
      // Map speed to color spectrum (slow=teal, medium=blue, fast=pink)
      const speed = particle.getSpeed();
      const normalizedSpeed = Math.min(speed / maxSpeed, 1);
      // Apply easing for more dynamic color distribution
      const easedSpeed = normalizedSpeed * normalizedSpeed;
      color = multiColorLerp(colorPalette, easedSpeed);
      break;
    }

    case "position": {
      // Blend colors based on x/y position on canvas
      const xNorm = particle.position.x / width;
      const yNorm = particle.position.y / height;
      // Diagonal blend: top-left=teal, bottom-right=pink, middle=blue
      const diagonalT = (xNorm + yNorm) / 2;
      color = multiColorLerp(colorPalette, diagonalT);
      break;
    }

    case "noise": {
      // Use perlin noise at particle position to determine color
      const noiseValue = fbmNormalized(
        particle.position.x * noiseScale * 2,
        particle.position.y * noiseScale * 2 + timeOffset
      );
      color = multiColorLerp(colorPalette, noiseValue);
      break;
    }

    case "monochrome":
    default: {
      // Single teal accent color
      color = ACCENT_COLORS.teal;
      break;
    }
  }

  return hslToString(color, alpha);
}

/**
 * Create FPS monitor
 */
function createFPSMonitor(): FPSMonitor {
  return {
    samples: [],
    lastTime: performance.now(),
    currentFPS: 60,
  };
}

/**
 * Update FPS monitor with new frame
 */
function updateFPSMonitor(monitor: FPSMonitor): number {
  const now = performance.now();
  const delta = now - monitor.lastTime;
  monitor.lastTime = now;

  if (delta > 0) {
    const fps = 1000 / delta;
    monitor.samples.push(fps);

    // Keep only recent samples
    if (monitor.samples.length > FPS_SAMPLE_SIZE) {
      monitor.samples.shift();
    }

    // Calculate average FPS
    const avgFPS =
      monitor.samples.reduce((a, b) => a + b, 0) / monitor.samples.length;
    monitor.currentFPS = avgFPS;
  }

  return monitor.currentFPS;
}

/**
 * Draw debug overlay
 */
function drawDebugOverlay(
  ctx: CanvasRenderingContext2D,
  fps: number,
  particleCount: number,
  effectiveCount: number
): void {
  ctx.save();

  // Draw background
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(10, 10, 160, 70);

  // Draw text
  ctx.fillStyle = fps < FPS_LOW_THRESHOLD ? "#ef4444" : "#14b8a6";
  ctx.font = "14px monospace";
  ctx.fillText(`FPS: ${fps.toFixed(1)}`, 20, 30);

  ctx.fillStyle = "#ffffff";
  ctx.fillText(`Particles: ${effectiveCount}`, 20, 50);
  ctx.fillText(`Target: ${particleCount}`, 20, 70);

  ctx.restore();
}

/**
 * FlowFieldCanvas Component
 *
 * Renders an interactive particle system that follows a Perlin noise-based
 * flow field. Particles leave trails creating organic, flowing patterns.
 *
 * Performance optimizations:
 * - Pre-calculated flow field grid with bilinear interpolation
 * - Adaptive particle count based on FPS
 * - Batched color calculations for monochrome mode
 */
export function FlowFieldCanvas({
  particleCount = 1000,
  noiseScale = 0.005,
  flowStrength = 0.1,
  maxSpeed = 2,
  trailOpacity = 0.03,
  colorMode = "velocity",
  particleAlpha = 0.8,
  adaptivePerformance = true,
  showDebug = false,
}: FlowFieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const flowFieldRef = useRef<FlowField | null>(null);
  const fpsMonitorRef = useRef<FPSMonitor>(createFPSMonitor());
  const effectiveParticleCountRef = useRef<number>(particleCount);

  // Store animation parameters in refs to avoid dependency issues
  const paramsRef = useRef({
    particleCount,
    noiseScale,
    flowStrength,
    maxSpeed,
    trailOpacity,
    colorMode,
    particleAlpha,
    adaptivePerformance,
    showDebug,
  });

  // Update params ref when props change
  useEffect(() => {
    paramsRef.current = {
      particleCount,
      noiseScale,
      flowStrength,
      maxSpeed,
      trailOpacity,
      colorMode,
      particleAlpha,
      adaptivePerformance,
      showDebug,
    };
    // Reset effective count when target changes
    effectiveParticleCountRef.current = particleCount;
  }, [
    particleCount,
    noiseScale,
    flowStrength,
    maxSpeed,
    trailOpacity,
    colorMode,
    particleAlpha,
    adaptivePerformance,
    showDebug,
  ]);

  /**
   * Initialize particles with random positions
   */
  const initializeParticles = useCallback(
    (width: number, height: number) => {
      const particles: Particle[] = [];
      for (let i = 0; i < particleCount; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        particles.push(new Particle(x, y));
      }
      particlesRef.current = particles;
      effectiveParticleCountRef.current = particleCount;
    },
    [particleCount]
  );

  /**
   * Handle canvas resize to fill container
   */
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const { width, height } = parent.getBoundingClientRect();

    // Set canvas dimensions to match container
    canvas.width = width;
    canvas.height = height;

    // Reinitialize particles for new dimensions
    initializeParticles(width, height);

    // Invalidate flow field cache
    flowFieldRef.current = null;
  }, [initializeParticles]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Initial resize
    handleResize();

    // Get dimensions after resize
    const { width, height } = canvas;

    // Initialize canvas background
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, width, height);

    // Reset FPS monitor
    fpsMonitorRef.current = createFPSMonitor();

    /**
     * Main animation loop - defined inside useEffect to avoid circular dependency
     */
    const animate = () => {
      const params = paramsRef.current;

      // Update FPS monitor
      const currentFPS = updateFPSMonitor(fpsMonitorRef.current);

      // Adaptive particle count
      if (params.adaptivePerformance) {
        const currentEffective = effectiveParticleCountRef.current;

        if (
          currentFPS < FPS_LOW_THRESHOLD &&
          currentEffective > params.particleCount * 0.3
        ) {
          // Reduce particle count gradually
          effectiveParticleCountRef.current = Math.max(
            Math.floor(currentEffective * 0.95),
            Math.floor(params.particleCount * 0.3)
          );
        } else if (
          currentFPS > FPS_HIGH_THRESHOLD &&
          currentEffective < params.particleCount
        ) {
          // Increase particle count gradually
          effectiveParticleCountRef.current = Math.min(
            Math.floor(currentEffective * 1.02) + 1,
            params.particleCount
          );
        }
      } else {
        effectiveParticleCountRef.current = params.particleCount;
      }

      // Apply semi-transparent background for trail effect
      ctx.fillStyle = `rgba(0, 0, 0, ${params.trailOpacity})`;
      ctx.fillRect(0, 0, width, height);

      // Slowly evolve the flow field over time
      timeRef.current += 0.0005;

      // Update or create flow field cache if needed
      const needsNewField =
        !flowFieldRef.current ||
        flowFieldRef.current.noiseScale !== params.noiseScale ||
        Math.abs(flowFieldRef.current.timeOffset - timeRef.current) > 0.01;

      if (needsNewField) {
        flowFieldRef.current = createFlowField(
          width,
          height,
          params.noiseScale,
          timeRef.current
        );
      }

      const field = flowFieldRef.current!;
      const effectiveCount = effectiveParticleCountRef.current;

      ctx.lineWidth = 1;

      // Batch rendering for monochrome mode (all same color)
      if (params.colorMode === "monochrome") {
        const color = hslToString(ACCENT_COLORS.teal, params.particleAlpha);
        ctx.strokeStyle = color;
        ctx.beginPath();

        // Update and collect paths for all particles
        for (let i = 0; i < effectiveCount; i++) {
          const particle = particlesRef.current[i];
          if (!particle) continue;

          // Follow the cached flow field
          particle.followFieldCached(field, params.flowStrength);

          // Update physics
          particle.update(params.maxSpeed);

          // Wrap at edges
          particle.wrapEdges(width, height);

          // Add to batch path
          ctx.moveTo(particle.previousPosition.x, particle.previousPosition.y);
          ctx.lineTo(particle.position.x, particle.position.y);
        }

        // Single stroke call for all particles
        ctx.stroke();
      } else {
        // Individual colors per particle
        for (let i = 0; i < effectiveCount; i++) {
          const particle = particlesRef.current[i];
          if (!particle) continue;

          // Follow the cached flow field
          particle.followFieldCached(field, params.flowStrength);

          // Update physics
          particle.update(params.maxSpeed);

          // Wrap at edges
          particle.wrapEdges(width, height);

          // Get dynamic color based on color mode
          const color = getParticleColor(
            particle,
            params.colorMode,
            params.maxSpeed,
            width,
            height,
            params.noiseScale,
            timeRef.current,
            params.particleAlpha
          );

          // Set stroke style with dynamic color
          ctx.strokeStyle = color;

          // Draw trail line from previous to current position
          ctx.beginPath();
          ctx.moveTo(particle.previousPosition.x, particle.previousPosition.y);
          ctx.lineTo(particle.position.x, particle.position.y);
          ctx.stroke();
        }
      }

      // Draw debug overlay if enabled
      if (params.showDebug) {
        drawDebugOverlay(
          ctx,
          currentFPS,
          params.particleCount,
          effectiveCount
        );
      }

      // Continue animation loop
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    // Start animation
    animate();

    // Handle window resize
    const resizeObserver = new ResizeObserver(handleResize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(animationFrameRef.current);
      resizeObserver.disconnect();
      // Clear refs to help garbage collection
      flowFieldRef.current = null;
      particlesRef.current = [];
    };
  }, [handleResize]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: "block",
        width: "100%",
        height: "100%",
      }}
    />
  );
}

export default FlowFieldCanvas;
