"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FlowFieldCanvas,
  ControlsPanel,
  type ColorMode,
} from "@/components";

/**
 * Color modes for cycling through with keyboard shortcut
 */
const COLOR_MODES: ColorMode[] = ["velocity", "position", "noise", "monochrome"];

/**
 * Flow Fields Page Header
 *
 * Stacked "FLOW FIELDS" header with multiple colored layers
 * Matches the sandbox page styling pattern
 */
function FlowFieldsHeader() {
  return (
    <section className="mt-8 mb-8 relative overflow-hidden">
      <div className="flex flex-col">
        {/* Stacked text layers - scale up on larger screens */}
        <span className="text-3xl md:text-5xl lg:text-6xl stack-text text-accent-teal opacity-30 select-none">
          FLOW FIELDS
        </span>
        <span className="text-3xl md:text-5xl lg:text-6xl stack-text text-accent-pink opacity-50 select-none -mt-3 md:-mt-5 lg:-mt-6">
          FLOW FIELDS
        </span>
        <h1 className="text-4xl md:text-6xl lg:text-7xl stack-text text-foreground -mt-3 md:-mt-5 lg:-mt-6 relative z-10">
          FLOW FIELDS
        </h1>
        <span className="text-3xl md:text-5xl lg:text-6xl stack-text text-accent-blue opacity-50 select-none -mt-3 md:-mt-5 lg:-mt-6">
          FLOW FIELDS
        </span>
        <span className="text-3xl md:text-5xl lg:text-6xl stack-text text-surface opacity-30 select-none -mt-3 md:-mt-5 lg:-mt-6">
          FLOW FIELDS
        </span>
      </div>
      <p className="mt-6 text-sm md:text-base text-muted font-medium tracking-tight max-w-[300px] md:max-w-md">
        Particle systems driven by Perlin noise vector fields with dynamic color
        mapping.
      </p>
    </section>
  );
}

/**
 * Flow Fields Experiment Page
 *
 * Interactive generative art experiment featuring particle systems
 * driven by Perlin noise vector fields
 */
export default function FlowFieldsPage() {
  // Canvas parameters state
  const [particleCount, setParticleCount] = useState(1500);
  const [noiseScale, setNoiseScale] = useState(0.005);
  const [flowStrength, setFlowStrength] = useState(0.1);
  const [maxSpeed, setMaxSpeed] = useState(2);
  const [colorMode, setColorMode] = useState<ColorMode>("velocity");

  // Reset key to force canvas re-render
  const [resetKey, setResetKey] = useState(0);

  /**
   * Reset the canvas by incrementing the reset key
   */
  const handleReset = useCallback(() => {
    setResetKey((prev) => prev + 1);
  }, []);

  /**
   * Cycle through color modes
   */
  const cycleColorMode = useCallback(() => {
    setColorMode((prev) => {
      const currentIndex = COLOR_MODES.indexOf(prev);
      const nextIndex = (currentIndex + 1) % COLOR_MODES.length;
      return COLOR_MODES[nextIndex];
    });
  }, []);

  /**
   * Handle keyboard shortcuts
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          handleReset();
          break;
        case "KeyC":
          cycleColorMode();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleReset, cycleColorMode]);

  return (
    <div className="max-w-md md:max-w-3xl lg:max-w-6xl mx-auto px-6 pb-24">
      {/* Stacked header */}
      <FlowFieldsHeader />

      {/* Canvas container */}
      <section className="relative">
        <div
          id="canvas-container"
          className="w-full aspect-[4/3] md:aspect-[16/9] bg-black rounded-lg border border-border overflow-hidden"
        >
          <FlowFieldCanvas
            key={resetKey}
            particleCount={particleCount}
            noiseScale={noiseScale}
            flowStrength={flowStrength}
            maxSpeed={maxSpeed}
            colorMode={colorMode}
          />
        </div>

        {/* Controls panel - positioned over canvas */}
        <ControlsPanel
          particleCount={particleCount}
          setParticleCount={setParticleCount}
          noiseScale={noiseScale}
          setNoiseScale={setNoiseScale}
          flowStrength={flowStrength}
          setFlowStrength={setFlowStrength}
          maxSpeed={maxSpeed}
          setMaxSpeed={setMaxSpeed}
          colorMode={colorMode}
          setColorMode={setColorMode}
          onReset={handleReset}
        />

        {/* Keyboard shortcuts hint */}
        <div className="mt-4 flex gap-4 text-xs text-muted">
          <span>
            <kbd className="px-1.5 py-0.5 bg-surface border border-border rounded text-foreground font-mono">
              Space
            </kbd>{" "}
            Reset
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-surface border border-border rounded text-foreground font-mono">
              C
            </kbd>{" "}
            Cycle colors
          </span>
        </div>
      </section>

      {/* Description section */}
      <section className="mt-12 pt-8 border-t border-border">
        <p className="text-xs text-muted font-medium uppercase tracking-widest mb-2">
          About This Experiment
        </p>
        <p className="text-sm text-muted font-medium max-w-prose">
          Flow fields use Perlin noise to create smooth, organic-looking vector
          fields. Particles follow these vectors, creating mesmerizing patterns
          that emerge from simple mathematical rules. Adjust the parameters to
          explore different visual styles and behaviors.
        </p>
      </section>
    </div>
  );
}
